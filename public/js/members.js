document.addEventListener("DOMContentLoaded", async () => {
    await initMembersPage();
});

async function initMembersPage() {
    const container = document.querySelector(".member-container");
    if (!container) return;

    try {
        const res = await fetch("/api/members");
        const members = await res.json();

        if (!Array.isArray(members) || members.length === 0) {
            container.innerHTML = "<p class='empty'>暂无成员信息，请管理员添加。</p>";
            return;
        }

        const teachers = members.filter(m => m.category === "指导老师");
        const leaders = members.filter(m => m.category === "学生负责人");
        const cores = members.filter(m => m.category === "核心成员");

        let html = "";

        // ---------- 指导老师 ----------
        if (teachers.length > 0) {
            html += `
                <section class="member-group teachers-group">
                    <h2>指导老师</h2>
                    <div class="teachers-section">
                        ${teachers.map(m => memberCardHTML(m)).join("")}
                    </div>
                </section>
            `;
        }

        // ---------- 学生负责人 ----------
        if (leaders.length > 0) {
            leaders.sort((a, b) => (a.generation || 0) - (b.generation || 0));

            const groupedLeaders = {};
            leaders.forEach(m => {
                const gen = m.generation || "未注明代数";
                if (!groupedLeaders[gen]) groupedLeaders[gen] = [];
                groupedLeaders[gen].push(m);
            });

            html += `
                <section class="member-group leaders-group">
                    <h2>历届学生负责人</h2>
                    <div class="leaders-section-wrapper">
                        ${Object.entries(groupedLeaders).map(([gen, list]) => `
                            <div class="generation-block">
                                <div class="generation-title">第 ${gen} 届学生负责人</div>
                                <div class="generation-members">
                                    ${list.map(m => memberCardHTML(m)).join("")}
                                </div>
                            </div>
                        `).join("")}
                    </div>
                </section>
            `;
        }

        // ---------- 核心成员 ----------
        if (cores.length > 0) {
            html += `
                <section class="member-group core-members-group">
                    <h2>团队核心成员</h2>
                    <div class="members-section">
                        ${cores.map(m => memberCardHTML(m)).join("")}
                    </div>
                </section>
            `;
        }

        container.innerHTML = html;

        // ✅ 绑定点击事件
        document.querySelectorAll(".member-card").forEach(card => {
            card.addEventListener("click", () => {
                const id = card.dataset.id;
                const member = members.find(m => m.id.toString() === id);
                if (member) showMemberDetail(member);
            });
        });

    } catch (err) {
        console.error("加载成员失败：", err);
        container.innerHTML = "<p class='error'>加载失败，请稍后再试。</p>";
    }
}

window.initMembersPage = initMembersPage;

// ✅ 转义HTML，防止XSS
function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ✅ 成员卡片模板
function memberCardHTML(m) {
    return `
        <div class="member-card" data-id="${m.id}">
            <div class="card-decoration"></div>
            <img src="${m.avatar || 'img/default-avatar.png'}" alt="${m.name}">
            <h3>${m.name}</h3>
            ${m.class ? `<p class="class-text">${m.class}</p>` : ""}
            <p class="role-text">${m.role || ""}</p>
        </div>
    `;
}

// ✅ 展示详情弹窗
function showMemberDetail(member) {
    // 如果 modal 已存在，先移除它（确保使用最新结构）
    let existingModal = document.getElementById("memberDetailModal");
    if (existingModal) {
        existingModal.remove();
    }
    
    // 创建新的 modal
    const modal = document.createElement("div");
        modal.id = "memberDetailModal";
        modal.className = "member-modal";
        modal.innerHTML = `
            <div class="modal-content">
                <button class="close-btn" onclick="closeMemberModal()">×</button>
                <div class="modal-left">
                    <img id="detailAvatar" src="" alt="成员头像">
                    <h2 id="detailName"></h2>
                    <p id="detailClass"></p>
                    <p id="detailRole"></p>
                <div class="resume-section">
                    <h3>个人简介</h3>
                    <p id="detailResume">暂无简介</p>
                </div>
                </div>
                <div class="modal-right">
                    <h3>荣誉与奖项</h3>
                    <ul id="detailAwards"></ul>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

    // 填充内容
    document.getElementById("detailAvatar").src = member.avatar || "img/default-avatar.png";
    document.getElementById("detailName").textContent = member.name || "未命名";
    document.getElementById("detailClass").textContent = member.class ? `专业：${member.class}` : "";
    document.getElementById("detailRole").textContent = member.role ? `角色：${member.role}` : "";

    // 个人简介已在左侧显示，不需要单独设置
    document.getElementById("detailResume").textContent = member.resume || "暂无简介";

    const awardsList = document.getElementById("detailAwards");
    awardsList.innerHTML = "";
    if (member.awards && member.awards.length > 0) {
        // 按级别排序：国际级 > 国家级 > 省部级
        const sortedAwards = [...member.awards].sort((a, b) => {
            // 获取奖项级别
            const getLevel = (award) => {
                if (typeof award === 'string') return '';
                if (typeof award === 'object' && award !== null) {
                    return award.level || '';
                }
                return '';
            };
            
            const levelA = getLevel(a);
            const levelB = getLevel(b);
            
            // 定义级别优先级
            const levelPriority = {
                '国际级': 1,
                '国家级': 2,
                '省部级': 3
            };
            
            const priorityA = levelPriority[levelA] || 999;
            const priorityB = levelPriority[levelB] || 999;
            
            return priorityA - priorityB;
        });
        
        sortedAwards.forEach(a => {
            const li = document.createElement("li");
            li.className = "award-item";
            
            // 兼容旧数据格式（字符串）和新数据格式（对象）
            let awardText = '';
            let awardRole = '';
            let awardLevel = '';
            
            if (typeof a === 'string') {
                awardText = a;
                awardRole = '';
                awardLevel = '';
            } else if (typeof a === 'object' && a !== null) {
                awardText = a.text || a || '';
                awardRole = a.role || '';
                awardLevel = a.level || '';
            } else {
                awardText = String(a);
                awardRole = '';
                awardLevel = '';
            }
            
            // 构建显示内容
            let badgesHTML = '';
            if (awardRole) {
                badgesHTML += `<span class="award-role-badge">${escapeHTML(awardRole)}</span>`;
            }
            if (awardLevel) {
                const levelClass = awardLevel === '国际级' ? 'international' : 
                                  (awardLevel === '国家级' ? 'national' : 'provincial');
                badgesHTML += `<span class="award-level-badge level-${levelClass}">${escapeHTML(awardLevel)}</span>`;
            }
            
            if (badgesHTML) {
                li.innerHTML = `
                    <div class="award-content">
                        <span class="award-text">${escapeHTML(awardText)}</span>
                        <div class="award-badges">${badgesHTML}</div>
                    </div>
                    
                `;
            } else {
                li.innerHTML = `
                    <div class="award-content">
                        <span class="award-text">${escapeHTML(awardText)}</span>
                    </div>
                    
                `;
            }
            
            awardsList.appendChild(li);
        });
    } else {
        awardsList.innerHTML = "<li class='no-awards'>暂无奖项</li>";
    }

    modal.classList.add("active");
}

// ✅ 关闭弹窗
function closeMemberModal() {
    const modal = document.getElementById("memberDetailModal");
    if (modal) modal.classList.remove("active");
}
