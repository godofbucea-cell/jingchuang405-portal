let memberId = null;
let awards = [];
let removeAvatar = false; // ✅ 标志是否清空头像

// ✅ 页面加载：获取成员信息
window.onload = async () => {
    const params = new URLSearchParams(window.location.search);
    memberId = params.get("id");
    if (!memberId) return alert("未找到成员ID！");

    try {
        const res = await fetch(`/api/members/${memberId}`);
        const member = await res.json();

        if (!member) return alert("未找到该成员");

        // ✅ 填充基础信息
        document.getElementById("memberAvatarPreview").src = member.avatar || "img/default-avatar.png";
        document.getElementById("memberName").value = member.name || "";
        document.getElementById("memberClass").value = member.class || "";
        document.getElementById("memberRole").value = member.role || "";
        document.getElementById("memberCategory").value = member.category || "";
        document.getElementById("memberGeneration").value = member.generation || "";
        document.getElementById("memberBio").value = member.resume || "";

        // 兼容旧数据格式（字符串数组）和新数据格式（对象数组）
        const rawAwards = member.awards || [];
        awards = rawAwards.map(award => {
            if (typeof award === 'string') {
                return { text: award, role: '', level: '' };
            } else if (typeof award === 'object' && award !== null) {
                return { 
                    text: award.text || award || '', 
                    role: award.role || '', 
                    level: award.level || '' 
                };
            } else {
                return { text: '', role: '', level: '' };
            }
        });
        renderAwards();
    } catch (err) {
        console.error("加载成员信息失败：", err);
        alert("加载失败，请检查网络或接口！");
    }
};

// ✅ 头像上传预览
function handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const preview = document.getElementById("memberAvatarPreview");
    const reader = new FileReader();
    reader.onload = e => (preview.src = e.target.result);
    reader.readAsDataURL(file);

    removeAvatar = false; // ✅ 新上传头像时，取消“移除”状态
}

// ✅ 一键移除头像
function clearAvatar() {
    const preview = document.getElementById("memberAvatarPreview");
    preview.src = "img/default-avatar.png";

    // 清空文件选择框内容
    document.getElementById("avatarUpload").value = "";
    removeAvatar = true; // ✅ 标记为移除头像
}

// ✅ 渲染荣誉输入区（支持获奖信息、获奖身份和获奖级别）
function renderAwards() {
    const container = document.getElementById("awardsList");
    container.innerHTML = "";

    awards.forEach((award, index) => {
        // 兼容旧数据格式（字符串）和新数据格式（对象）
        const awardText = typeof award === 'string' ? award : (award.text || '');
        const awardRole = typeof award === 'object' ? (award.role || '') : '';
        const awardLevel = typeof award === 'object' ? (award.level || '') : '';
        
        const div = document.createElement("div");
        div.className = "award-field";
        div.innerHTML = `
            <div class="award-input-group">
                <input 
                    type="text" 
                    class="award-text"
                    value="${escapeHTML(awardText)}" 
                    placeholder="请输入获奖信息"
                    oninput="updateAwardText(${index}, this.value)"
                >
                <input 
                    type="text" 
                    class="award-role"
                    value="${escapeHTML(awardRole)}" 
                    placeholder="获奖身份（如：队长、队员等）"
                    oninput="updateAwardRole(${index}, this.value)"
                >
                <select 
                    class="award-level"
                    onchange="updateAwardLevel(${index}, this.value)"
                >
                    <option value="">获奖级别（可选）</option>
                    <option value="国际级" ${awardLevel === '国际级' ? 'selected' : ''}>国际级</option>
                    <option value="国家级" ${awardLevel === '国家级' ? 'selected' : ''}>国家级</option>
                    <option value="省部级" ${awardLevel === '省部级' ? 'selected' : ''}>省部级</option>
                </select>
            </div>
            <button type="button" class="remove-award-btn" onclick="removeAward(${index})">删除</button>
        `;
        container.appendChild(div);
    });
}

// ✅ 转义HTML，防止XSS
function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ✅ 同步输入框
function syncAwardsFromInputs() {
    const containers = document.querySelectorAll(".award-field");
    awards = Array.from(containers).map(container => {
        const textInput = container.querySelector(".award-text");
        const roleInput = container.querySelector(".award-role");
        const levelSelect = container.querySelector(".award-level");
        return {
            text: textInput ? textInput.value.trim() : '',
            role: roleInput ? roleInput.value.trim() : '',
            level: levelSelect ? levelSelect.value.trim() : ''
        };
    });
}

function updateAwardText(index, value) {
    // 确保 awards[index] 是对象
    if (typeof awards[index] === 'string') {
        awards[index] = { text: awards[index], role: '', level: '' };
    } else if (!awards[index] || typeof awards[index] !== 'object') {
        awards[index] = { text: '', role: '', level: '' };
    }
    awards[index].text = value;
}

function updateAwardRole(index, value) {
    // 确保 awards[index] 是对象
    if (typeof awards[index] === 'string') {
        awards[index] = { text: awards[index], role: '', level: '' };
    } else if (!awards[index] || typeof awards[index] !== 'object') {
        awards[index] = { text: '', role: '', level: '' };
    }
    awards[index].role = value;
}

function updateAwardLevel(index, value) {
    // 确保 awards[index] 是对象
    if (typeof awards[index] === 'string') {
        awards[index] = { text: awards[index], role: '', level: '' };
    } else if (!awards[index] || typeof awards[index] !== 'object') {
        awards[index] = { text: '', role: '', level: '' };
    }
    awards[index].level = value;
}

function addAwardField() {
    syncAwardsFromInputs();
    awards.push({ text: '', role: '', level: '' });
    renderAwards();
}

function removeAward(index) {
    syncAwardsFromInputs();
    awards.splice(index, 1);
    renderAwards();
}

// ✅ 保存修改（FormData 版本，支持图片上传 + 删除头像）
async function saveMemberResume() {
    syncAwardsFromInputs();

    const name = document.getElementById("memberName").value.trim();
    const memberClass = document.getElementById("memberClass").value.trim();
    const role = document.getElementById("memberRole").value.trim();
    const category = document.getElementById("memberCategory").value.trim();
    const generation = document.getElementById("memberGeneration").value.trim();
    const resume = document.getElementById("memberBio").value.trim();
    const avatarFile = document.getElementById("avatarUpload").files[0];

    // ✅ 使用 FormData 构造体，和后端字段匹配
    const formData = new FormData();
    formData.append("name", name);
    formData.append("class", memberClass);
    formData.append("role", role);
    formData.append("category", category);
    formData.append("generation", generation);
    formData.append("resume", resume);

    // ✅ 统一为 JSON 格式字符串（和后端 server.js 中 JSON.parse 匹配）
    formData.append("awards", JSON.stringify(awards));

    // ✅ 头像逻辑
    if (removeAvatar) {
        formData.append("avatar", "remove"); // ✅ 明确告诉后端“删除头像”
    } else if (avatarFile) {
        formData.append("avatar", avatarFile); // ✅ 上传新头像
    }

    try {
        const res = await fetch(`/api/members/${memberId}`, {
            method: "PUT",
            body: formData
        });

        const data = await res.json();
        if (data.success) {
            alert("✅ 修改已保存！");
            removeAvatar = false; // 保存后重置标志
        } else {
            alert("❌ 保存失败：" + (data.error || "未知错误"));
        }
    } catch (err) {
        console.error("保存失败：", err);
        alert("网络错误或接口异常，无法保存。");
    }
}

// ✅ 返回按钮
function goBackToAdmin() {
    if (confirm("确定返回管理员控制台？未保存的修改将丢失。")) {
        window.location.href = "admin.html";
    }
}
