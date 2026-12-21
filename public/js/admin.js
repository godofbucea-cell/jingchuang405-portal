// =================== 工具函数 ===================

// HTML实体转义 - 防止XSS攻击
function escapeHTML(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// 显示消息提示
function showMessage(message, type = 'info', containerId = 'message-container') {
    // 创建消息容器（如果不存在）
    let container = document.getElementById(containerId);
    if (!container) {
        container = document.createElement('div');
        container.id = containerId;
        container.className = 'message-container';
        document.body.appendChild(container);
    }
    
    // 创建消息元素
    const messageEl = document.createElement('div');
    messageEl.className = `message message-${type}`;
    messageEl.textContent = message;
    
    // 添加到容器
    container.appendChild(messageEl);
    
    // 动画显示
    setTimeout(() => {
        messageEl.classList.add('visible');
    }, 10);
    
    // 自动消失
    setTimeout(() => {
        messageEl.classList.remove('visible');
        setTimeout(() => {
            container.removeChild(messageEl);
            if (container.children.length === 0) {
                document.body.removeChild(container);
            }
        }, 300);
    }, 3000);
}

// 设置加载状态
function setLoadingState(elementId, isLoading, loadingText = '加载中...') {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    if (isLoading) {
        element.dataset.originalContent = element.innerHTML;
        element.innerHTML = `<div class="loading-spinner"></div> ${loadingText}`;
        element.disabled = true;
        element.classList.add('loading');
    } else {
        element.innerHTML = element.dataset.originalContent || '';
        element.disabled = false;
        element.classList.remove('loading');
    }
}

// 表单验证
function validateForm(formData, rules) {
    const errors = [];
    
    for (const field in rules) {
        const value = formData.get(field)?.toString().trim() || '';
        const fieldRules = rules[field];
        
        // 必填验证
        if (fieldRules.required && !value) {
            errors.push(`${fieldRules.label || field}不能为空`);
            continue;
        }
        
        // 最小长度验证
        if (fieldRules.minLength && value.length < fieldRules.minLength) {
            errors.push(`${fieldRules.label || field}长度不能少于${fieldRules.minLength}个字符`);
        }
        
        // 最大长度验证
        if (fieldRules.maxLength && value.length > fieldRules.maxLength) {
            errors.push(`${fieldRules.label || field}长度不能超过${fieldRules.maxLength}个字符`);
        }
        
        // 数字验证
        if (fieldRules.isNumber && isNaN(Number(value))) {
            errors.push(`${fieldRules.label || field}必须是数字`);
        }
    }
    
    return { isValid: errors.length === 0, errors };
}

// =================== 退出登录 ===================
async function logout() {
    try {
        await fetch("/api/logout", {
            method: "POST",
            credentials: 'include' // 包含session cookie
        });
    showMessage('正在退出登录...', 'info');
    setTimeout(() => {
        window.location.href = "admin-login.html";
    }, 500);
    } catch (err) {
        console.error('登出失败:', err);
        // 即使登出失败也跳转
        window.location.href = "admin-login.html";
    }
}

// =================== 添加竞赛 ===================
async function addCompetition() {
    const name = document.getElementById("competitionName").value.trim();
    
    // 验证输入
    if (!name) {
        showMessage('请输入竞赛名称！', 'error');
        return;
    }
    
    if (name.length > 50) {
        showMessage('竞赛名称不能超过50个字符！', 'error');
        return;
    }

    try {
        setLoadingState('addCompetitionBtn', true, '添加中...');
        
        const res = await fetch("/api/competitions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: escapeHTML(name) }),
            credentials: 'include' // 包含session cookie
        });

        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || "竞赛添加失败");
        }
        
        showMessage('✅ 竞赛添加成功！', 'success');
        document.getElementById("competitionName").value = "";
        await loadCompetitions();
    } catch (err) {
        console.error('添加竞赛失败:', err);
        showMessage(`❌ 添加竞赛失败：${err.message}`, 'error');
    } finally {
        setLoadingState('addCompetitionBtn', false);
    }
}

// =================== 加载竞赛列表 ===================
async function loadCompetitions() {
    const container = document.getElementById("competitionList");
    if (!container) return;
    
    container.innerHTML = "<div class='loading-container'><div class='loading-spinner'></div><p>加载竞赛数据中...</p></div>";

    try {
        const res = await fetch("/api/competitions", {
            credentials: 'include' // 包含session cookie
        });
        
        if (!res.ok) {
            throw new Error("加载竞赛数据失败");
        }
        
        const competitions = await res.json();

        if (!Array.isArray(competitions) || competitions.length === 0) {
            container.innerHTML = `<p style="text-align:center;opacity:0.7;">暂无竞赛，请添加。</p>`;
            return;
        }

        container.innerHTML = competitions.map(
                (c) => `
<div class="competition-card" data-id="${escapeHTML(c.id)}" onclick="goToCompetitionDetails('${escapeHTML(c.id)}')">
  <div class="card-glow"></div>
  <!-- 卡片头部 -->
  <div class="card-header">
    <div class="card-icon">🏆</div>
    <h3 class="competition-title">
      ${escapeHTML(c.title || "未命名竞赛")}
    </h3>
  </div>
  
  <!-- 卡片内容区 -->
  <div class="card-body">
    <p class="competition-desc">
      ${escapeHTML(c.description || "暂无描述")}
    </p>
  </div>
  
  <!-- 卡片底部 -->
  <div class="card-footer">
    <div class="card-actions">
      <button class="icon-btn delete" onclick="event.stopPropagation(); deleteCompetition('${escapeHTML(c.id)}')" title="删除">
        🗑️
      </button>
    </div>
  </div>
</div>
        `).join("");

    } catch (err) {
        console.error('加载竞赛失败:', err);
        container.innerHTML = `<div style="color:red;text-align:center;padding:20px;">
            <p>❌ 加载竞赛失败，请刷新页面重试</p>
            <button onclick="loadCompetitions()" class="retry-btn">重试</button>
        </div>`;
    }
}

// =================== 跳转到竞赛详情管理页面 ===================
function goToCompetitionDetails(competitionId) {
    // 跳转到带有竞赛ID参数的独立编辑页面
    window.location.href = `competition-edit.html?id=${competitionId}`;
}

// =================== 添加管理员页面样式 ===================
// 样式已移至admin.css，此处保留函数结构但清空内容以避免样式冲突
function addAdminStyles() {
    // 样式已移至admin.css文件
}

// =================== 删除竞赛 ===================
async function deleteCompetition(id) {
    if (!confirm("确定删除该竞赛及其所有奖项吗？此操作不可恢复！")) return;
    
        try {
            const res = await fetch(`/api/competitions/${id}`, {
            method: "DELETE",
            credentials: 'include' // 包含session cookie
            });
        if (!res.ok) throw new Error("删除失败");
            
        showMessage('✅ 竞赛删除成功！', 'success');
            await loadCompetitions();
        } catch (err) {
        console.error('删除竞赛失败:', err);
        showMessage(`❌ 删除竞赛失败：${err.message}`, 'error');
    }
}

// =================== 检查登录状态 ===================
async function checkAuth() {
    try {
        const res = await fetch("/api/auth/check", {
            credentials: 'include'
        });
        const data = await res.json();
        
        if (!data.isAuthenticated) {
            showMessage('请先登录', 'error');
            setTimeout(() => {
                window.location.href = "admin-login.html";
            }, 1500);
            return false;
        }
        return true;
    } catch (err) {
        console.error('检查登录状态失败:', err);
        showMessage('登录状态检查失败', 'error');
        setTimeout(() => {
            window.location.href = "admin-login.html";
        }, 1500);
        return false;
    }
}

// =================== 成员管理 ===================
window.addEventListener("DOMContentLoaded", async () => {
    // 首先检查登录状态
    const isAuthenticated = await checkAuth();
    if (!isAuthenticated) {
        return; // 未登录，不继续初始化
    }
    
    // 初始化成员类别选择器
    const categorySelect = document.getElementById("memberCategory");
    const generationBox = document.getElementById("generationBox");

    if (categorySelect && generationBox) {
        categorySelect.addEventListener("change", () => {
            generationBox.style.display = categorySelect.value === "学生负责人" ? "block" : "none";
            if (categorySelect.value !== "学生负责人") {
                const genInput = document.getElementById("memberGeneration");
                if (genInput) genInput.value = "";
            }
        });
    }

    // 添加管理员样式
    addAdminStyles();
    
    // 初始化竞赛列表和成员列表
    Promise.all([loadCompetitions(), loadMembers()]);
    
    // 添加全局样式
    addGlobalStyles();
    
    // 设置图片预览功能
    setupAwardImagePreview();
});

// =================== 设置奖项图片预览 ===================
function setupAwardImagePreview() {
    const imageInput = document.getElementById("modalAwardImage");
    const previewDiv = document.getElementById("awardImagePreview");
    const previewImg = document.getElementById("awardPreviewImg");
    
    if (imageInput && previewDiv && previewImg) {
        imageInput.addEventListener("change", function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    previewImg.src = e.target.result;
                    previewDiv.style.display = "block";
                };
                reader.readAsDataURL(file);
            } else {
                previewDiv.style.display = "none";
            }
        });
    }
}

// =================== 添加成员 ===================
async function addMember() {
    const form = document.getElementById("memberForm");
    if (!form) return;
    
    const formData = new FormData(form);
    
    // 基本验证
    const name = formData.get("name")?.toString().trim();
    const role = formData.get("role")?.toString().trim();
    
    if (!name) {
        showMessage('请输入成员姓名！', 'error');
        return;
    }
    
    if (!role) {
        showMessage('请输入成员职务！', 'error');
        return;
    }

    // 处理学生负责人的代数信息
    const category = document.getElementById("memberCategory").value;
    if (category === "学生负责人") {
        const gen = document.getElementById("memberGeneration").value.trim();
        if (!gen || isNaN(Number(gen))) {
            showMessage('学生负责人必须输入有效的代数！', 'error');
            return;
        }
        formData.set("generation", gen);
    } else {
        formData.delete("generation");
    }

    const classInput = document.getElementById("memberClass");
    if (classInput) formData.set("class", escapeHTML(classInput.value.trim()));

    try {
        setLoadingState('addMemberBtn', true, '添加中...');
        
        const res = await fetch("/api/members", { 
            method: "POST", 
            body: formData,
            credentials: 'include' // 包含session cookie
        });
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || "添加成员失败");
        }
        
        showMessage('✅ 成员添加成功！', 'success');
        form.reset();
        
        const generationBox = document.getElementById("generationBox");
        if (generationBox) generationBox.style.display = "none";
        
        await loadMembers();
    } catch (err) {
        console.error('添加成员失败:', err);
        showMessage(`❌ 添加成员失败：${err.message}`, 'error');
    } finally {
        setLoadingState('addMemberBtn', false);
    }
}

// =================== 加载成员 ===================
async function loadMembers() {
    // 显示加载状态
    const sections = ['teacherMembers', 'leaderMembers', 'coreMembers'];
    sections.forEach(id => {
        const container = document.getElementById(id);
        if (container) {
            container.innerHTML = "<div class='loading-container'><div class='loading-spinner'></div><p>加载成员数据...</p></div>";
        }
    });

    try {
        const res = await fetch("/api/members", {
            credentials: 'include' // 包含session cookie
        });
        if (!res.ok) throw new Error("加载成员数据失败");
        
        const data = await res.json();
        
        if (!Array.isArray(data)) {
            throw new Error("无效的成员数据格式");
        }

        const teacherContainer = document.getElementById("teacherMembers");
        const leaderContainer = document.getElementById("leaderMembers");
        const coreContainer = document.getElementById("coreMembers");

        // 清空容器
        if (teacherContainer) teacherContainer.innerHTML = "";
        if (leaderContainer) leaderContainer.innerHTML = "";
        if (coreContainer) coreContainer.innerHTML = "";

        // 分类成员
        const teachers = data.filter(m => m.category === "指导老师");
        const leaders = data.filter(m => m.category === "学生负责人");
        const cores = data.filter(m => m.category === "核心成员");
        
        // 显示指导老师
        if (teacherContainer) {
            if (teachers.length === 0) {
                teacherContainer.innerHTML = "<p style='text-align:center;opacity:0.7;'>暂无指导老师</p>";
            } else {
                teachers.forEach(m => teacherContainer.innerHTML += memberCardHTML(m));
            }
        }

        // 显示学生负责人（按代数分组）
        if (leaderContainer) {
            if (leaders.length === 0) {
                leaderContainer.innerHTML = "<p style='text-align:center;opacity:0.7;'>暂无学生负责人</p>";
            } else {
                // 按代数排序
                const sortedLeaders = [...leaders].sort((a, b) => (Number(a.generation) || 0) - (Number(b.generation) || 0));

                // 分组
                const groupedLeaders = {};
                sortedLeaders.forEach(m => {
                    const gen = m.generation || "未注明代数";
                    if (!groupedLeaders[gen]) groupedLeaders[gen] = [];
                    groupedLeaders[gen].push(m);
                });

                // 渲染分组
                for (const gen in groupedLeaders) {
                    leaderContainer.innerHTML += `
                      <div class="generation-group">
                        <h4 class="generation-title">第 ${escapeHTML(gen)} 届学生负责人</h4>
                        <div class="generation-members">
                          ${groupedLeaders[gen].map(memberCardHTML).join("")}
                        </div>
                      </div>`;
                }
            }
        }

        // 显示核心成员
        if (coreContainer) {
            if (cores.length === 0) {
                coreContainer.innerHTML = "<p style='text-align:center;opacity:0.7;'>暂无核心成员</p>";
            } else {
                cores.forEach(m => coreContainer.innerHTML += memberCardHTML(m));
            }
        }

    } catch (err) {
        console.error('加载成员失败:', err);
        sections.forEach(id => {
            const container = document.getElementById(id);
            if (container) {
                container.innerHTML = `<p style="color:red;text-align:center;">
                    ❌ 加载失败，请重试
                </p>`;
            }
        });
    }
}

function memberCardHTML(m) {
    return `
      <div class="member-card" onclick="openEditMember(${m.id})">
        <img src="${m.avatar || 'img/default-avatar.png'}" alt="${escapeHTML(m.name)}" class="member-avatar"/>
        <div class="member-info">
          <h3>${escapeHTML(m.name)}</h3>
          ${m.class ? `<p class="class-text">${escapeHTML(m.class)}</p>` : ""}
          <p class="role-text">${escapeHTML(m.role)}</p>
        </div>
        <button class="delete-btn" onclick="event.stopPropagation(); deleteMember('${m.id}')">删除</button>
      </div>`;
}

function openEditMember(id) {
    window.location.href = `edit-member.html?id=${id}`;
}

async function deleteMember(id) {
    if (!confirm("确定要删除此成员吗？此操作不可恢复。")) return;
    
    try {
        const res = await fetch(`/api/members/${id}`, { 
            method: "DELETE",
            credentials: 'include' // 包含session cookie
        });
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || "删除失败");
        }
        
        showMessage('✅ 成员删除成功！', 'success');
        await loadMembers();
    } catch (err) {
        console.error('删除成员失败:', err);
        showMessage(`❌ 删除成员失败：${err.message}`, 'error');
    }
}

// =================== 添加全局样式 ===================
function addGlobalStyles() {
    const style = document.createElement('style');
    style.textContent = `
        /* 消息提示样式 */
        .message-container {
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            max-width: 300px;
        }
        .message {
            background: #f5f5f5;
            padding: 12px 16px;
            margin-bottom: 10px;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            font-size: 14px;
        }
        .message.visible {
            opacity: 1;
            transform: translateX(0);
        }
        .message-success {
            background: #4CAF50;
            color: white;
        }
        .message-error {
            background: #f44336;
            color: white;
        }
        .message-info {
            background: #2196F3;
            color: white;
        }
        
        /* 加载状态样式 */
        .loading-spinner {
            display: inline-block;
            width: 16px;
            height: 16px;
            border: 2px solid rgba(255,255,255,0.3);
            border-radius: 50%;
            border-top-color: white;
            animation: spin 1s ease-in-out infinite;
            vertical-align: middle;
            margin-right: 8px;
        }
        .loading {
            opacity: 0.7;
            cursor: not-allowed;
        }
        .loading-container {
            text-align: center;
            padding: 40px 20px;
            color: #666;
        }
        .loading-container .loading-spinner {
            margin: 0 auto 10px;
            border-color: #ccc;
            border-top-color: #666;
        }
        
        /* 按钮样式 */
        .retry-btn,
        .edit-btn {
            background: #2196F3;
            color: white;
            border: none;
            padding: 6px 12px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
            margin-right: 8px;
        }
        .retry-btn:hover,
        .edit-btn:hover {
            background: #0b7dda;
        }
        
        /* 奖项缩略图 */
        .award-thumbnail {
            max-width: 80px;
            max-height: 80px;
            border-radius: 4px;
            margin: 8px 0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        /* 奖项操作按钮容器 */
        .award-actions {
            margin-top: 8px;
            display: flex;
            gap: 8px;
        }
        
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(style);
}

// =================== 导出函数到全局作用域 ===================
// 奖项管理相关函数已移至 competition-edit.js，不再需要导出

// =================== 侧边栏控制 ===================
function toggleSidebar() {
    const sidebar = document.getElementById('adminSidebar');
    const content = document.querySelector('.admin-content');
    if (sidebar) {
        sidebar.classList.toggle('collapsed');
        const isCollapsed = sidebar.classList.contains('collapsed');
        // 保存状态到localStorage
        localStorage.setItem('adminSidebarCollapsed', isCollapsed);
        // 调整内容区域的左边距
        if (content) {
            content.style.marginLeft = isCollapsed ? '70px' : '260px';
        }
    }
}

// =================== 切换内容区域 ===================
function switchSection(section) {
    // 隐藏所有section
    const sections = document.querySelectorAll('.admin-section');
    sections.forEach(sec => sec.classList.remove('active'));
    
    // 显示选中的section
    const targetSection = document.getElementById(section + 'Section');
    if (targetSection) {
        targetSection.classList.add('active');
        
        // 如果是新闻管理，加载新闻列表并初始化编辑器
        if (section === 'news') {
            loadNews();
            // 延迟初始化编辑器，确保DOM已渲染
            setTimeout(() => {
                if (!newsQuillEditor) {
                    initNewsRichEditor();
                }
                setupCoverImageUpload();
                setupCharCounters();
                setupAttachments();
            }, 100);
        }
        
        // 如果是IP管理，初始化选项卡并加载数据
        if (section === 'ip') {
            // 延迟执行，确保DOM已渲染
            setTimeout(() => {
                setupIPForm();
                loadIPs();
                
                // 文件选择显示文件名
                const ipImageInput = document.getElementById('ipImageInput');
                if (ipImageInput) {
                    ipImageInput.addEventListener('change', function() {
                        const fileNameEl = document.getElementById('ipFileName');
                        if (fileNameEl) {
                            fileNameEl.innerText = this.files[0] ? this.files[0].name : '';
                        }
                    });
                }
            }, 100);
        }
        
        // 如果是留言管理，加载留言列表
        if (section === 'messages') {
            setTimeout(() => {
                loadMessages();
            }, 100);
        }
        
        // 如果是倒计时管理，加载倒计时列表
        if (section === 'countdowns') {
            setTimeout(() => {
                loadCountdowns();
            }, 100);
        }
        
    }
    
    // 更新导航项状态
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => item.classList.remove('active'));
    
    // 查找对应的导航项并激活
    const activeNav = document.querySelector(`.nav-item[onclick*="${section}"]`);
    if (activeNav) {
        activeNav.classList.add('active');
    }
}

// =================== 新闻管理 ===================

// 富文本编辑器实例
let newsQuillEditor = null;

// 初始化富文本编辑器
function initNewsRichEditor() {
    const editorContainer = document.getElementById('newsRichEditor');
    if (!editorContainer) return;
    
    if (newsQuillEditor) {
        newsQuillEditor = null;
    }
    
    newsQuillEditor = new Quill('#newsRichEditor', {
        theme: 'snow',
        modules: {
            toolbar: {
                container: [
                    [{ 'header': [1, 2, 3, false] }],
                    ['bold', 'italic', 'underline', 'strike'],
                    [{ 'color': [] }, { 'background': [] }],
                    [{ 'align': [] }],
                    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                    ['blockquote', 'code-block'],
                    ['link', 'image', 'video'],
                    ['clean']
                ],
                handlers: {
                    'image': function() {
                        uploadEditorFile('image');
                    },
                    'video': function() {
                        uploadEditorFile('video');
                    },
                    'link': function(value) {
                        // 保持原有的链接功能，但也可以上传附件
                        if (value) {
                            const href = prompt('请输入链接地址:');
                            if (href) {
                                this.quill.format('link', href);
                            }
                        } else {
                            this.quill.format('link', false);
                        }
                    }
                }
            }
        },
        placeholder: '请输入正文内容...'
    });
    
    // 监听内容变化，同步到隐藏的textarea
    newsQuillEditor.on('text-change', function() {
        const content = newsQuillEditor.root.innerHTML;
        const textContent = newsQuillEditor.getText();
        const textarea = document.getElementById('newsContent');
        if (textarea) {
            textarea.value = textContent; // 纯文本用于验证
        }
    });
}

// 上传编辑器文件（图片/视频）
function uploadEditorFile(type) {
    const input = document.createElement('input');
    input.setAttribute('type', 'file');
    input.setAttribute('accept', type === 'image' ? 'image/*' : 'video/*');
    input.style.display = 'none';
    document.body.appendChild(input);
    
    input.click();
    
    input.addEventListener('change', async function() {
        const file = this.files[0];
        if (!file) {
            document.body.removeChild(input);
            return;
        }
        
        // 验证文件大小（图片最大5MB，视频最大50MB）
        const maxSize = type === 'image' ? 5 * 1024 * 1024 : 50 * 1024 * 1024;
        if (file.size > maxSize) {
            showMessage(`文件大小不能超过 ${type === 'image' ? '5MB' : '50MB'}`, 'error');
            document.body.removeChild(input);
            return;
        }
        
        // 验证文件类型
        if (type === 'image' && !file.type.startsWith('image/')) {
            showMessage('请选择图片文件', 'error');
            document.body.removeChild(input);
            return;
        }
        if (type === 'video' && !file.type.startsWith('video/')) {
            showMessage('请选择视频文件', 'error');
            document.body.removeChild(input);
            return;
        }
        
        try {
            // 显示上传提示
            const range = newsQuillEditor.getSelection(true);
            const index = range.index;
            newsQuillEditor.insertText(index, `[上传中...]`, 'user');
            newsQuillEditor.setSelection(index + 10);
            
            // 上传文件
            const formData = new FormData();
            formData.append('file', file);
            
            const res = await fetch('/api/editor/upload', {
                method: 'POST',
                body: formData,
                credentials: 'include'
            });
            
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ message: '上传失败' }));
                throw new Error(errorData.message || '上传失败');
            }
            
            const result = await res.json();
            
            if (!result.success || !result.url) {
                throw new Error('服务器返回数据格式错误');
            }
            
            // 删除上传中提示
            newsQuillEditor.deleteText(index, 10);
            
            // 插入图片或视频
            if (type === 'image') {
                newsQuillEditor.insertEmbed(index, 'image', result.url);
            } else {
                newsQuillEditor.insertEmbed(index, 'video', result.url);
            }
            
            showMessage('✅ 文件上传成功', 'success');
        } catch (err) {
            console.error('上传文件失败:', err);
            showMessage(`❌ 上传失败：${err.message}`, 'error');
            
            // 删除上传中提示
            const currentIndex = newsQuillEditor.getSelection(true).index;
            if (currentIndex >= 10) {
                newsQuillEditor.deleteText(currentIndex - 10, 10);
            }
        } finally {
            document.body.removeChild(input);
        }
    });
}

// 设置封面图上传
function setupCoverImageUpload() {
    const coverInput = document.getElementById('newsCoverImage');
    const coverArea = document.getElementById('coverUploadArea');
    const placeholder = document.getElementById('coverUploadPlaceholder');
    const preview = document.getElementById('coverPreview');
    const previewImg = document.getElementById('coverPreviewImg');
    
    if (!coverInput || !coverArea) return;
    
    // 点击上传
    placeholder?.addEventListener('click', () => coverInput.click());
    coverArea?.addEventListener('click', (e) => {
        if (e.target === coverArea || e.target === placeholder) {
            coverInput.click();
        }
    });
    
    // 文件选择
    coverInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                if (previewImg) previewImg.src = e.target.result;
                if (placeholder) placeholder.style.display = 'none';
                if (preview) preview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });
    
    // 拖拽上传
    coverArea?.addEventListener('dragover', (e) => {
        e.preventDefault();
        coverArea.style.borderColor = '#00c6ff';
    });
    
    coverArea?.addEventListener('dragleave', () => {
        coverArea.style.borderColor = 'rgba(0, 198, 255, 0.2)';
    });
    
    coverArea?.addEventListener('drop', (e) => {
        e.preventDefault();
        coverArea.style.borderColor = 'rgba(0, 198, 255, 0.2)';
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            coverInput.files = e.dataTransfer.files;
            const event = new Event('change', { bubbles: true });
            coverInput.dispatchEvent(event);
        }
    });
}

// 移除封面图
function removeCoverImage() {
    const coverInput = document.getElementById('newsCoverImage');
    const placeholder = document.getElementById('coverUploadPlaceholder');
    const preview = document.getElementById('coverPreview');
    
    if (coverInput) coverInput.value = '';
    if (placeholder) placeholder.style.display = 'block';
    if (preview) preview.style.display = 'none';
}

// 设置字符计数
function setupCharCounters() {
    const titleInput = document.getElementById('newsTitle');
    const summaryInput = document.getElementById('newsSummary');
    const titleCount = document.getElementById('titleCharCount');
    const summaryCount = document.getElementById('summaryCharCount');
    
    titleInput?.addEventListener('input', function() {
        if (titleCount) titleCount.textContent = `${this.value.length}/50`;
    });
    
    summaryInput?.addEventListener('input', function() {
        if (summaryCount) summaryCount.textContent = `${this.value.length}/200`;
    });
}

// 附件管理
let newsAttachments = []; // 存储附件列表
let attachmentsSetupDone = false; // 防止重复初始化

// 设置附件上传
function setupAttachments() {
    const addBtn = document.getElementById('addAttachmentBtn');
    const attachmentInput = document.getElementById('attachmentInput');
    const attachmentsList = document.getElementById('attachmentsList');
    
    if (!addBtn || !attachmentInput || !attachmentsList) return;
    
    // 如果已经初始化过，先移除旧的事件监听器
    if (attachmentsSetupDone) {
        // 克隆节点来移除所有事件监听器
        const newAddBtn = addBtn.cloneNode(true);
        addBtn.parentNode.replaceChild(newAddBtn, addBtn);
        
        const newInput = attachmentInput.cloneNode(true);
        attachmentInput.parentNode.replaceChild(newInput, attachmentInput);
        
        // 重新获取元素
        const newAddBtnEl = document.getElementById('addAttachmentBtn');
        const newInputEl = document.getElementById('attachmentInput');
        
        // 重新绑定事件
        newAddBtnEl.addEventListener('click', handleAttachmentClick);
        newInputEl.addEventListener('change', handleAttachmentChange);
        
        renderAttachmentsList();
        return;
    }
    
    // 点击按钮触发文件选择
    addBtn.addEventListener('click', handleAttachmentClick);
    
    // 文件选择
    attachmentInput.addEventListener('change', handleAttachmentChange);
    
    attachmentsSetupDone = true;
    renderAttachmentsList();
}

// 处理附件按钮点击
function handleAttachmentClick() {
    const attachmentInput = document.getElementById('attachmentInput');
    if (attachmentInput) {
        attachmentInput.click();
    }
}

// 处理附件文件选择
async function handleAttachmentChange(e) {
    const attachmentInput = document.getElementById('attachmentInput');
    if (!attachmentInput) return;
    
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    for (const file of files) {
        await uploadAttachment(file);
    }
    
    // 清空input，允许重复选择同一文件
    attachmentInput.value = '';
    renderAttachmentsList();
}

// 上传附件
async function uploadAttachment(file) {
    // 验证文件大小（最大100MB）
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
        showMessage(`文件 "${file.name}" 大小超过100MB限制`, 'error');
        return;
    }
    
    try {
        showMessage(`正在上传 "${file.name}"..."`, 'info');
        
        const formData = new FormData();
        formData.append('file', file);
        
        console.log('开始上传附件:', file.name, '大小:', file.size);
        
        const res = await fetch('/api/editor/upload', {
            method: 'POST',
            body: formData,
            credentials: 'include'
        });
        
        console.log('上传响应状态:', res.status, res.statusText);
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({ message: '上传失败' }));
            console.error('上传失败响应:', errorData);
            throw new Error(errorData.message || `上传失败: ${res.status} ${res.statusText}`);
        }
        
        const result = await res.json();
        console.log('上传成功响应:', result);
        
        if (!result.success || !result.url) {
            throw new Error('服务器返回数据格式错误');
        }
        
        // 添加到附件列表
        newsAttachments.push({
            name: file.name,
            url: result.url,
            size: file.size,
            type: file.type
        });
        
        showMessage(`✅ 附件 "${file.name}" 上传成功`, 'success');
    } catch (err) {
        console.error('上传附件失败:', err);
        showMessage(`❌ 附件 "${file.name}" 上传失败：${err.message}`, 'error');
    }
}

// 删除附件
function removeAttachment(index) {
    newsAttachments.splice(index, 1);
    renderAttachmentsList();
}

// 渲染附件列表
function renderAttachmentsList() {
    const attachmentsList = document.getElementById('attachmentsList');
    if (!attachmentsList) return;
    
    if (newsAttachments.length === 0) {
        attachmentsList.innerHTML = '<div class="attachments-empty">暂无附件</div>';
        return;
    }
    
    let html = '';
    newsAttachments.forEach((attachment, index) => {
        const sizeText = formatFileSize(attachment.size);
        html += `
            <div class="attachment-item">
                <span class="attachment-icon">📎</span>
                <span class="attachment-name" title="${attachment.name}">${escapeHTML(attachment.name)}</span>
                <span class="attachment-size">${sizeText}</span>
                <button type="button" class="attachment-remove-btn" onclick="removeAttachment(${index})" title="删除附件">×</button>
            </div>
        `;
    });
    
    attachmentsList.innerHTML = html;
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// 预览新闻
function previewNews() {
    const title = document.getElementById('newsTitle')?.value;
    const summary = document.getElementById('newsSummary')?.value;
    const richContent = newsQuillEditor ? newsQuillEditor.root.innerHTML : '';
    const coverImage = document.getElementById('coverPreviewImg')?.src;
    
    if (!title || !richContent) {
        showMessage('请填写标题和正文内容', 'error');
        return;
    }
    
    // 在新窗口打开预览
    const previewWindow = window.open('', '_blank');
    previewWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>预览：${escapeHTML(title)}</title>
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; background: #f5f5f5; }
                .preview-container { background: #fff; padding: 30px; border-radius: 8px; }
                .preview-cover { width: 100%; margin-bottom: 20px; border-radius: 4px; }
                .preview-title { font-size: 24px; font-weight: 600; margin-bottom: 15px; color: #333; }
                .preview-summary { color: #666; font-size: 14px; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 1px solid #e5e5e5; }
                .preview-content { line-height: 1.8; color: #333; }
                .preview-content img { max-width: 100%; height: auto; }
            </style>
        </head>
        <body>
            <div class="preview-container">
                ${coverImage ? `<img src="${coverImage}" class="preview-cover" alt="封面">` : ''}
                <h1 class="preview-title">${escapeHTML(title)}</h1>
                ${summary ? `<p class="preview-summary">${escapeHTML(summary)}</p>` : ''}
                <div class="preview-content">${richContent}</div>
            </div>
        </body>
        </html>
    `);
    previewWindow.document.close();
}

// 加载新闻列表
async function loadNews() {
    const newsList = document.getElementById('newsList');
    if (!newsList) return;
    
    newsList.innerHTML = '<div class="loading-container"><div class="loading-spinner"></div><p>加载新闻数据...</p></div>';
    
    try {
        const res = await fetch('/api/news', {
            credentials: 'include'
        });
        if (!res.ok) throw new Error('加载新闻数据失败');
        
        const news = await res.json();
        
        if (!Array.isArray(news) || news.length === 0) {
            newsList.innerHTML = '<p style="text-align:center;opacity:0.7;">暂无新闻，请添加。</p>';
            return;
        }
        
        let html = '';
        news.forEach(item => {
            const publishDate = item.publishDate || new Date(item.createdAt).toISOString().split('T')[0];
            const date = new Date(publishDate);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const displayDate = `${year}年${month}月${day}日`;
            const coverImage = item.coverImageUrl || item.imageUrl;
            const excerpt = item.summary || (item.content ? item.content.substring(0, 50).replace(/\n/g, ' ') : '');
            
            html += `
                <div class="news-list-item admin-news-item">
                    ${coverImage ? `
                        <div class="news-item-thumb">
                            <img src="${escapeHTML(coverImage)}" alt="${escapeHTML(item.title)}">
                        </div>
                    ` : `
                        <div class="news-item-thumb placeholder">无图</div>
                    `}
                    <div class="news-item-info">
                        <h3 class="news-item-title">${escapeHTML(item.title)}</h3>
                        ${excerpt ? `<p class="news-item-excerpt">${escapeHTML(excerpt)}${excerpt.length >= 50 ? '...' : ''}</p>` : ''}
                        <div class="news-item-meta">
                            <span class="news-item-date">${escapeHTML(displayDate)}</span>
                            <div class="news-item-actions">
                                <button class="edit-news-btn" onclick="event.stopPropagation(); editNews('${escapeHTML(item.id)}')">编辑</button>
                                <button class="delete-news-btn" onclick="event.stopPropagation(); deleteNews('${escapeHTML(item.id)}')">删除</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        newsList.innerHTML = html;
    } catch (err) {
        console.error('加载新闻失败:', err);
        newsList.innerHTML = '<p style="color:red;text-align:center;">加载失败，请刷新重试</p>';
    }
}

// 添加新闻
async function addNews() {
    const title = document.getElementById('newsTitle')?.value.trim();
    const summary = document.getElementById('newsSummary')?.value.trim();
    const publishDate = document.getElementById('newsPublishDate')?.value;
    const coverImage = document.getElementById('newsCoverImage')?.files[0];
    
    if (!title) {
        showMessage('请填写新闻标题！', 'error');
        return;
    }
    
    if (!newsQuillEditor) {
        showMessage('富文本编辑器未初始化！', 'error');
        return;
    }
    
    const richContent = newsQuillEditor.root.innerHTML;
    const textContent = newsQuillEditor.getText().trim();
    
    // 检查内容是否为空（去除HTML标签后检查，与服务器端验证逻辑一致）
    const hasRichContent = richContent && richContent.trim() && richContent.trim() !== '<p><br></p>' && richContent.trim() !== '<p></p>';
    const hasTextContent = textContent && textContent.trim();
    
    if (!hasRichContent && !hasTextContent) {
        showMessage('请填写新闻正文内容！', 'error');
        return;
    }
    
    try {
        setLoadingState('addNewsBtn', true, '发布中...');
        
        console.log('准备发送新闻数据:', {
            title,
            summary,
            publishDate,
            textContentLength: textContent.length,
            richContentLength: richContent.length,
            hasCoverImage: !!coverImage
        });
        
        const formData = new FormData();
        formData.append('title', title);
        formData.append('content', textContent);
        formData.append('richContent', richContent);
        if (summary) formData.append('summary', summary);
        if (publishDate) formData.append('publishDate', publishDate);
        if (coverImage) formData.append('image', coverImage);
        // 添加附件列表
        if (newsAttachments.length > 0) {
            const attachmentsJson = JSON.stringify(newsAttachments);
            formData.append('attachments', attachmentsJson);
            console.log('📎 添加附件到表单:', newsAttachments);
            console.log('📎 附件JSON:', attachmentsJson);
        } else {
            console.log('⚠️ 没有附件需要上传');
        }
        
        console.log('发送请求到 /api/news');
        const res = await fetch('/api/news', {
            method: 'POST',
            body: formData,
            credentials: 'include'
        });
        
        console.log('收到响应:', res.status, res.statusText);
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => {
                console.error('无法解析错误响应');
                return { message: `HTTP ${res.status}: ${res.statusText}` };
            });
            console.error('服务器返回错误:', errorData);
            throw new Error(errorData.message || `HTTP ${res.status}: ${res.statusText}`);
        }
        
        const result = await res.json();
        console.log('新闻发布成功:', result);
        
        showMessage('✅ 新闻发布成功！', 'success');
        resetNewsForm();
        await loadNews();
    } catch (err) {
        console.error('添加新闻失败:', err);
        console.error('错误堆栈:', err.stack);
        showMessage(`❌ 发布新闻失败：${err.message}`, 'error');
    } finally {
        setLoadingState('addNewsBtn', false);
    }
}

// 编辑新闻
async function editNews(newsId) {
    try {
        const res = await fetch(`/api/news/${newsId}`, {
            credentials: 'include'
        });
        if (!res.ok) throw new Error('加载新闻详情失败');
        
        const news = await res.json();
        
        // 填充表单
        const titleInput = document.getElementById('newsTitle');
        const summaryInput = document.getElementById('newsSummary');
        const publishDateInput = document.getElementById('newsPublishDate');
        
        if (titleInput) {
            titleInput.value = news.title || '';
            const titleCount = document.getElementById('titleCharCount');
            if (titleCount) titleCount.textContent = `${titleInput.value.length}/50`;
        }
        if (summaryInput) {
            summaryInput.value = news.summary || '';
            const summaryCount = document.getElementById('summaryCharCount');
            if (summaryCount) summaryCount.textContent = `${summaryInput.value.length}/200`;
        }
        if (publishDateInput) publishDateInput.value = news.publishDate || '';
        
        // 填充富文本编辑器
        if (newsQuillEditor) {
            const content = news.richContent || news.content || '';
            newsQuillEditor.root.innerHTML = content;
        }
        
        // 显示封面图预览
        const coverImage = news.coverImageUrl || news.imageUrl;
        const placeholder = document.getElementById('coverUploadPlaceholder');
        const preview = document.getElementById('coverPreview');
        const previewImg = document.getElementById('coverPreviewImg');
        
        if (coverImage && preview && previewImg) {
            previewImg.src = coverImage;
            if (placeholder) placeholder.style.display = 'none';
            preview.style.display = 'block';
        }
        
        // 加载附件列表
        newsAttachments = news.attachments || [];
        renderAttachmentsList();
        
        // 保存编辑的新闻ID
        const addBtn = document.getElementById('addNewsBtn');
        const updateBtn = document.getElementById('updateNewsBtn');
        const cancelBtn = document.getElementById('cancelNewsEditBtn');
        
        if (addBtn) addBtn.dataset.editingNewsId = newsId;
        if (updateBtn) updateBtn.dataset.editingNewsId = newsId;
        
        // 切换按钮显示
        if (addBtn) addBtn.style.display = 'none';
        if (updateBtn) updateBtn.style.display = 'inline-block';
        if (cancelBtn) cancelBtn.style.display = 'inline-block';
        
        const formTitle = document.getElementById('newsFormTitle');
        if (formTitle) formTitle.textContent = '编辑新闻';
        
        // 滚动到表单
        document.querySelector('.news-form-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
        console.error('加载新闻详情失败:', err);
        showMessage(`❌ 加载新闻详情失败：${err.message}`, 'error');
    }
}

// 更新新闻
async function updateNewsFromForm() {
    const updateBtn = document.getElementById('updateNewsBtn');
    const newsId = updateBtn?.dataset.editingNewsId;
    
    if (!newsId) {
        showMessage('❌ 未找到编辑的新闻信息', 'error');
        return;
    }
    
    const title = document.getElementById('newsTitle')?.value.trim();
    const summary = document.getElementById('newsSummary')?.value.trim();
    const publishDate = document.getElementById('newsPublishDate')?.value;
    const coverImage = document.getElementById('newsCoverImage')?.files[0];
    
    if (!title) {
        showMessage('请填写新闻标题！', 'error');
        return;
    }
    
    if (!newsQuillEditor) {
        showMessage('富文本编辑器未初始化！', 'error');
        return;
    }
    
    const richContent = newsQuillEditor.root.innerHTML;
    const textContent = newsQuillEditor.getText().trim();
    
    // 检查内容是否为空（去除HTML标签后检查）
    const hasContent = textContent.length > 0 || (richContent && richContent.trim() !== '<p><br></p>' && richContent.trim() !== '<p></p>');
    
    if (!hasContent) {
        showMessage('请填写新闻正文内容！', 'error');
        return;
    }
    
    try {
        setLoadingState('updateNewsBtn', true, '更新中...');
        
        const formData = new FormData();
        formData.append('title', title);
        formData.append('content', textContent);
        formData.append('richContent', richContent);
        if (summary) formData.append('summary', summary);
        if (publishDate) formData.append('publishDate', publishDate);
        if (coverImage) formData.append('image', coverImage);
        // 添加附件列表
        if (newsAttachments.length > 0) {
            formData.append('attachments', JSON.stringify(newsAttachments));
        }
        
        const res = await fetch(`/api/news/${newsId}`, {
            method: 'PUT',
            body: formData,
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || '更新新闻失败');
        }
        
        showMessage('✅ 新闻更新成功！', 'success');
        resetNewsForm();
        await loadNews();
    } catch (err) {
        console.error('更新新闻失败:', err);
        showMessage(`❌ 更新新闻失败：${err.message}`, 'error');
    } finally {
        setLoadingState('updateNewsBtn', false);
    }
}

// 删除新闻
async function deleteNews(newsId) {
    if (!confirm('确定要删除这条新闻吗？此操作不可恢复。')) {
        return;
    }
    
    try {
        const res = await fetch(`/api/news/${newsId}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || '删除新闻失败');
        }
        
        showMessage('✅ 新闻删除成功！', 'success');
        await loadNews();
    } catch (err) {
        console.error('删除新闻失败:', err);
        showMessage(`❌ 删除新闻失败：${err.message}`, 'error');
    }
}

// 取消编辑
function cancelNewsEdit() {
    resetNewsForm();
}

// 重置新闻表单
function resetNewsForm() {
    const titleInput = document.getElementById('newsTitle');
    const summaryInput = document.getElementById('newsSummary');
    const publishDateInput = document.getElementById('newsPublishDate');
    const coverInput = document.getElementById('newsCoverImage');
    
    if (titleInput) {
        titleInput.value = '';
        const titleCount = document.getElementById('titleCharCount');
        if (titleCount) titleCount.textContent = '0/50';
    }
    if (summaryInput) {
        summaryInput.value = '';
        const summaryCount = document.getElementById('summaryCharCount');
        if (summaryCount) summaryCount.textContent = '0/200';
    }
    if (publishDateInput) publishDateInput.value = '';
    if (coverInput) coverInput.value = '';
    
    // 重置富文本编辑器
    if (newsQuillEditor) {
        newsQuillEditor.setText('');
    }
    
    // 重置封面预览
    removeCoverImage();
    
    // 重置附件列表
    newsAttachments = [];
    renderAttachmentsList();
    
    const addBtn = document.getElementById('addNewsBtn');
    const updateBtn = document.getElementById('updateNewsBtn');
    const cancelBtn = document.getElementById('cancelNewsEditBtn');
    
    if (addBtn) {
        addBtn.style.display = 'inline-block';
        delete addBtn.dataset.editingNewsId;
    }
    if (updateBtn) {
        updateBtn.style.display = 'none';
        delete updateBtn.dataset.editingNewsId;
    }
    if (cancelBtn) cancelBtn.style.display = 'none';
    
    const formTitle = document.getElementById('newsFormTitle');
    if (formTitle) formTitle.textContent = '添加新闻';
}

// 页面加载时恢复侧边栏状态
document.addEventListener('DOMContentLoaded', function() {
    const sidebar = document.getElementById('adminSidebar');
    const content = document.querySelector('.admin-content');
    const isCollapsed = localStorage.getItem('adminSidebarCollapsed') === 'true';
    if (sidebar && isCollapsed) {
        sidebar.classList.add('collapsed');
    }
    // 设置内容区域的初始左边距
    if (content) {
        content.style.marginLeft = isCollapsed ? '70px' : '260px';
    }
    
        // 默认显示团队成员管理
        switchSection('members');
        
        // 初始化新闻管理相关功能
        initNewsRichEditor();
        setupCoverImageUpload();
        setupCharCounters();
        setupAttachments();
        
        // 如果当前在 IP 管理页面，确保加载数据
        const ipSection = document.getElementById('ipSection');
        if (ipSection && ipSection.classList.contains('active')) {
            setupIPForm();
            loadIPs();
            
            // 文件选择显示文件名
            const ipImageInput = document.getElementById('ipImageInput');
            if (ipImageInput) {
                ipImageInput.addEventListener('change', function() {
                    const fileNameEl = document.getElementById('ipFileName');
                    if (fileNameEl) {
                        fileNameEl.innerText = this.files[0] ? this.files[0].name : '';
                    }
                });
            }
        }
    });

// 导出到全局
window.addNews = addNews;
window.editNews = editNews;
window.updateNewsFromForm = updateNewsFromForm;
window.deleteNews = deleteNews;
window.cancelNewsEdit = cancelNewsEdit;
window.loadNews = loadNews;
window.removeCoverImage = removeCoverImage;
window.previewNews = previewNews;

// 导出竞赛管理函数到全局
window.addCompetition = addCompetition;
window.loadCompetitions = loadCompetitions;
window.goToCompetitionDetails = goToCompetitionDetails;
window.deleteCompetition = deleteCompetition;

// 导出成员管理函数到全局
window.addMember = addMember;
window.loadMembers = loadMembers;
window.deleteMember = deleteMember;
window.openEditMember = openEditMember;

// 导出其他函数到全局
window.logout = logout;

// 导出到全局
window.toggleSidebar = toggleSidebar;
window.switchSection = switchSection;

// =================== 知识产权管理 ===================

let currentIPType = 'copyright'; // 默认显示软著

// 1. 切换 Tab
function switchIPTab(type) {
    currentIPType = type;
    
    // 更新按钮样式
    document.querySelectorAll('.ip-tab').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // 更新表单 UI
    document.getElementById('ipTypeInput').value = type;
    document.getElementById('ipFormTitle').innerText = type === 'copyright' ? '添加软件著作权' : '添加专利';
    
    // 专利特有字段显示/隐藏
    const patentSelect = document.getElementById('patentTypeSelect');
    if (type === 'patent') {
        patentSelect.style.display = 'block';
    } else {
        patentSelect.style.display = 'none';
    }

    // 重新加载列表
    loadIPs();
}

// 2. 加载并渲染列表
async function loadIPs() {
    const container = document.getElementById('ipList');
    if (!container) {
        console.error('ipList 容器不存在');
        return;
    }
    
    container.innerHTML = "<div class='loading-container'><div class='loading-spinner'></div><p>加载数据中...</p></div>";
    
    try {
        const res = await fetch('/api/ips', {
            credentials: 'include'
        });
        
        // 先读取响应文本
        const responseText = await res.text();
        let json;
        
        try {
            json = JSON.parse(responseText);
        } catch (e) {
            console.error('解析JSON失败:', e, '响应内容:', responseText);
            throw new Error(`服务器返回格式错误: ${responseText.substring(0, 100)}`);
        }
        
        if (!res.ok) {
            throw new Error(json.message || `加载失败: ${res.status} ${res.statusText}`);
        }
        
        const allIPs = json.data || [];
        
        // 过滤当前类型的 IP
        const list = allIPs.filter(item => item.type === currentIPType);
        
        if (list.length === 0) {
            container.innerHTML = '<div class="empty-state" style="text-align:center;padding:40px;color:#666;">暂无数据</div>';
            return;
        }
        
        container.innerHTML = list.map(item => {
            const isPatent = item.type === 'patent';
            const icon = isPatent ? '🛡️' : '📜';
            const statusClass = (item.status && (item.status.includes('授权') || item.status.includes('登记'))) ? 'status-ok' : 'status-wait';
            
            return `
                <div class="ip-card type-${item.type}">
                    <div class="ip-header">
                        <div class="ip-icon">${icon}</div>
                        <button class="delete-btn" onclick="deleteIP('${item.id}')" style="background:rgba(245,101,101,0.2);color:#f56565;border:1px solid rgba(245,101,101,0.3);border-radius:4px;padding:5px 10px;cursor:pointer;">×</button>
                    </div>
                    ${item.imageUrl ? `
                    <div class="ip-img-box" onclick="openIPImageModal('${escapeHTML(item.imageUrl)}', '${escapeHTML(item.name || '证书预览')}')" style="cursor:pointer;">
                        <img src="${escapeHTML(item.imageUrl)}" alt="证书预览">
                        <div class="image-zoom-hint" style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.7);color:#fff;padding:5px 10px;border-radius:4px;font-size:12px;opacity:0;transition:opacity 0.3s;">🔍 点击放大查看</div>
                    </div>` : ''}
                    <h4 class="ip-title">${escapeHTML(item.name)}</h4>
                    <div style="margin-bottom:8px;">
                        <span class="ip-number">${escapeHTML(item.number || '无编号')}</span>
                        ${isPatent && item.patentType ? `<span class="ip-badge" style="border:1px solid #555; margin-left:5px;">${escapeHTML(item.patentType)}</span>` : ''}
                    </div>
                    <div class="ip-detail">
                        <span>👤 ${escapeHTML(item.authors || '未填写')}</span>
                        <span>📅 ${escapeHTML(item.date || '未填写')}</span>
                    </div>
                    <div style="margin-top:8px;">
                        <span class="ip-badge ${statusClass}">${escapeHTML(item.status || '已受理')}</span>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error('加载失败:', err);
        container.innerHTML = `<div style="color:red;text-align:center;padding:20px;">
            <p>❌ ${err.message || '加载失败，请刷新页面重试'}</p>
            <button onclick="loadIPs()" class="retry-btn" style="margin-top:10px;padding:8px 16px;background:#4299e1;color:white;border:none;border-radius:4px;cursor:pointer;">重试</button>
        </div>`;
    }
}

// 3. 处理添加 (使用 FormData 确保文件上传成功)
function setupIPForm() {
    const ipForm = document.getElementById('ipForm');
    if (!ipForm) return;
    
    ipForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData();
        formData.append('type', document.getElementById('ipTypeInput').value);
        formData.append('name', document.getElementById('ipNameInput').value);
        formData.append('number', document.getElementById('ipNumberInput').value);
        formData.append('authors', document.getElementById('ipAuthorsInput').value);
        formData.append('date', document.getElementById('ipDateInput').value);
        formData.append('status', document.getElementById('ipStatusInput').value);
        
        // 只有专利才传 patentType
        if (currentIPType === 'patent') {
            formData.append('patentType', document.getElementById('patentTypeSelect').value);
        }

        // 文件
        const fileInput = document.getElementById('ipImageInput');
        if (fileInput.files[0]) {
            formData.append('image', fileInput.files[0]);
        }

        try {
            const res = await fetch('/api/ips', {
                method: 'POST',
                body: formData,
                credentials: 'include'
            });
            
        // 先读取响应文本
        const responseText = await res.text();
        console.log('📥 服务器响应状态:', res.status, res.statusText);
        console.log('📥 服务器响应内容:', responseText.substring(0, 200));
        
        let result;
        
        try {
            result = JSON.parse(responseText);
        } catch (e) {
            console.error('❌ 解析JSON失败:', e);
            console.error('❌ 响应内容:', responseText);
            throw new Error(`服务器返回格式错误: ${responseText.substring(0, 200)}`);
        }
            
            if (!res.ok) {
                throw new Error(result.message || `添加失败: ${res.status} ${res.statusText}`);
            }
            
            if (result.success) {
                showMessage('✅ 添加成功！', 'success');
                ipForm.reset();
                document.getElementById('ipFileName').innerText = '';
                loadIPs();
            } else {
                showMessage(`❌ 添加失败: ${result.message || '未知错误'}`, 'error');
            }
        } catch (err) {
            console.error('添加失败:', err);
            showMessage(`❌ ${err.message || '添加失败，请检查服务器是否运行'}`, 'error');
        }
    });
}

// 4. 删除功能
async function deleteIP(id) {
    if(!confirm('确定要删除这条记录吗？')) return;
    
    try {
        const res = await fetch(`/api/ips/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        const result = await res.json();
        if (result.success) {
            showMessage('✅ 删除成功', 'success');
            loadIPs();
        } else {
            showMessage(`❌ 删除失败: ${result.message}`, 'error');
        }
    } catch (err) {
        console.error('删除失败:', err);
        showMessage('❌ 删除失败', 'error');
    }
}

// =================== 知识产权图片放大查看模态框 ===================
function openIPImageModal(imageUrl, imageAlt) {
    // 如果模态框已存在，先移除
    let existingModal = document.getElementById("ipImageModal");
    if (existingModal) {
        existingModal.remove();
    }
    
    // 创建模态框
    const modal = document.createElement("div");
    modal.id = "ipImageModal";
    modal.className = "ip-image-modal";
    modal.innerHTML = `
        <div class="ip-image-modal-backdrop" onclick="closeIPImageModal()"></div>
        <div class="ip-image-modal-content">
            <button class="ip-image-modal-close" onclick="closeIPImageModal()">×</button>
            <img src="${escapeHTML(imageUrl)}" alt="${escapeHTML(imageAlt)}" class="ip-image-modal-img">
            <div class="ip-image-modal-title">${escapeHTML(imageAlt)}</div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // 显示动画
    setTimeout(() => {
        modal.classList.add("active");
    }, 10);
    
    // ESC键关闭
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            closeIPImageModal();
            document.removeEventListener('keydown', handleEsc);
        }
    };
    document.addEventListener('keydown', handleEsc);
}

function closeIPImageModal() {
    const modal = document.getElementById("ipImageModal");
    if (modal) {
        modal.classList.remove("active");
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// 导出IP管理函数到全局
window.switchIPTab = switchIPTab;
window.loadIPs = loadIPs;
window.deleteIP = deleteIP;
window.openIPImageModal = openIPImageModal;
window.closeIPImageModal = closeIPImageModal;

// =================== 留言管理 ===================

let currentMessageFilter = 'all';

// 加载留言列表
async function loadMessages() {
    const container = document.getElementById("messagesList");
    if (!container) return;
    
    container.innerHTML = "<div class='loading-container'><div class='loading-spinner'></div><p>加载留言中...</p></div>";

    try {
        const res = await fetch("/api/messages", {
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error("加载留言失败");
        }
        
        const result = await res.json();
        const messages = result.data || [];
        
        // 更新统计信息
        updateMessageStats(messages);
        
        // 过滤留言
        const filteredMessages = filterMessagesByType(messages, currentMessageFilter);
        
        if (filteredMessages.length === 0) {
            container.innerHTML = `<p style="text-align:center;opacity:0.7;padding:40px;">暂无留言</p>`;
            return;
        }

        container.innerHTML = filteredMessages.map(message => {
            const date = new Date(message.createdAt);
            const dateStr = date.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            const readClass = message.read ? 'read' : 'unread';
            const readIcon = message.read ? '✓' : '●';
            
            return `
<div class="message-card ${readClass}" data-id="${escapeHTML(message.id)}">
    <div class="message-header">
        <div class="message-meta">
            <span class="message-read-icon ${readClass}">${readIcon}</span>
            <span class="message-name">${escapeHTML(message.name)}</span>
            <span class="message-email">${escapeHTML(message.email)}</span>
            <span class="message-date">${escapeHTML(dateStr)}</span>
        </div>
        <div class="message-actions">
            <button class="icon-btn ${message.read ? 'mark-unread' : 'mark-read'}" 
                    onclick="toggleMessageRead('${escapeHTML(message.id)}', ${!message.read})" 
                    title="${message.read ? '标记为未读' : '标记为已读'}">
                ${message.read ? '📬' : '📭'}
            </button>
            <button class="icon-btn delete" onclick="deleteMessage('${escapeHTML(message.id)}')" title="删除">
                🗑️
            </button>
        </div>
    </div>
    <div class="message-content">
        ${escapeHTML(message.message).replace(/\n/g, '<br>')}
    </div>
</div>
            `;
        }).join("");

    } catch (err) {
        console.error('加载留言失败:', err);
        container.innerHTML = `<div style="color:red;text-align:center;padding:20px;">
            <p>❌ 加载留言失败，请刷新页面重试</p>
            <button onclick="loadMessages()" class="retry-btn">重试</button>
        </div>`;
    }
}

// 更新留言统计信息
function updateMessageStats(messages) {
    const total = messages.length;
    const unread = messages.filter(m => !m.read).length;
    const read = messages.filter(m => m.read).length;
    
    const totalEl = document.getElementById('totalMessages');
    const unreadEl = document.getElementById('unreadMessages');
    const readEl = document.getElementById('readMessages');
    
    if (totalEl) totalEl.textContent = total;
    if (unreadEl) unreadEl.textContent = unread;
    if (readEl) readEl.textContent = read;
}

// 过滤留言
function filterMessagesByType(messages, type) {
    if (type === 'all') return messages;
    if (type === 'unread') return messages.filter(m => !m.read);
    if (type === 'read') return messages.filter(m => m.read);
    return messages;
}

// 切换筛选
function filterMessages(type) {
    currentMessageFilter = type;
    
    // 更新按钮状态
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        if (btn.textContent.includes(type === 'all' ? '全部' : type === 'unread' ? '未读' : '已读')) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // 重新加载留言列表（使用已缓存的数据）
    loadMessages();
}

// 切换留言已读/未读状态
async function toggleMessageRead(id, read) {
    try {
        const res = await fetch(`/api/messages/${id}/read`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ read }),
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error("更新失败");
        }
        
        showMessage(`✅ 已${read ? '标记为已读' : '标记为未读'}`, 'success');
        await loadMessages();
    } catch (err) {
        console.error('更新留言状态失败:', err);
        showMessage(`❌ 更新失败：${err.message}`, 'error');
    }
}

// 删除留言
async function deleteMessage(id) {
    if (!confirm("确定删除这条留言吗？此操作不可恢复！")) return;
    
    try {
        const res = await fetch(`/api/messages/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error("删除失败");
        }
        
        showMessage('✅ 留言删除成功！', 'success');
        await loadMessages();
    } catch (err) {
        console.error('删除留言失败:', err);
        showMessage(`❌ 删除失败：${err.message}`, 'error');
    }
}

// 导出留言管理函数到全局
window.filterMessages = filterMessages;
window.toggleMessageRead = toggleMessageRead;
window.deleteMessage = deleteMessage;
window.loadMessages = loadMessages;

// =================== 竞赛倒计时管理 ===================

let editingCountdownId = null;

// 加载倒计时列表
async function loadCountdowns() {
    const container = document.getElementById("countdownList");
    if (!container) return;
    
    container.innerHTML = "<div class='loading-container'><div class='loading-spinner'></div><p>加载倒计时中...</p></div>";

    try {
        const res = await fetch("/api/countdowns", {
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error("加载倒计时失败");
        }
        
        const result = await res.json();
        const countdowns = result.data || [];
        
        if (countdowns.length === 0) {
            container.innerHTML = `<p style="text-align:center;opacity:0.7;padding:40px;">暂无倒计时，请添加。</p>`;
            return;
        }

        container.innerHTML = countdowns.map(countdown => {
            const targetDate = new Date(countdown.targetDate);
            const dateStr = targetDate.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            const now = new Date();
            const isExpired = targetDate < now;
            const statusClass = isExpired ? 'expired' : 'active';
            const statusText = isExpired ? '已过期' : '进行中';
            
            return `
<div class="countdown-admin-item ${statusClass}">
    <div class="countdown-admin-info">
        <h4 class="countdown-admin-title">${escapeHTML(countdown.title)}</h4>
        ${countdown.description ? `<p class="countdown-admin-desc">${escapeHTML(countdown.description)}</p>` : ''}
        <div class="countdown-admin-meta">
            <span class="countdown-admin-date">⏰ ${escapeHTML(dateStr)}</span>
            <span class="countdown-admin-status ${statusClass}">${statusText}</span>
        </div>
    </div>
    <div class="countdown-admin-actions">
        <button class="icon-btn edit" onclick="editCountdown('${escapeHTML(countdown.id)}')" title="编辑">✏️</button>
        <button class="icon-btn delete" onclick="deleteCountdown('${escapeHTML(countdown.id)}')" title="删除">🗑️</button>
    </div>
</div>
            `;
        }).join("");

    } catch (err) {
        console.error('加载倒计时失败:', err);
        container.innerHTML = `<div style="color:red;text-align:center;padding:20px;">
            <p>❌ 加载倒计时失败，请刷新页面重试</p>
            <button onclick="loadCountdowns()" class="retry-btn">重试</button>
        </div>`;
    }
}

// 添加倒计时
async function addCountdown() {
    const title = document.getElementById("countdownTitle").value.trim();
    const targetDate = document.getElementById("countdownTargetDate").value;
    const description = document.getElementById("countdownDescription").value.trim();
    
    if (!title) {
        showMessage('请输入竞赛名称！', 'error');
        return;
    }
    
    if (!targetDate) {
        showMessage('请选择目标日期！', 'error');
        return;
    }
    
    try {
        const res = await fetch("/api/countdowns", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, targetDate, description }),
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || "添加失败");
        }
        
        showMessage('✅ 倒计时添加成功！', 'success');
        document.getElementById("countdownForm").reset();
        await loadCountdowns();
    } catch (err) {
        console.error('添加倒计时失败:', err);
        showMessage(`❌ 添加失败：${err.message}`, 'error');
    }
}

// 编辑倒计时
async function editCountdown(id) {
    try {
        const res = await fetch("/api/countdowns", {
            credentials: 'include'
        });
        
        if (!res.ok) throw new Error("加载失败");
        
        const result = await res.json();
        const countdown = result.data.find(c => c.id === id);
        
        if (!countdown) {
            showMessage('倒计时不存在', 'error');
            return;
        }
        
        editingCountdownId = id;
        
        // 填充表单
        document.getElementById("countdownTitle").value = countdown.title;
        const targetDate = new Date(countdown.targetDate);
        const localDateTime = new Date(targetDate.getTime() - targetDate.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
        document.getElementById("countdownTargetDate").value = localDateTime;
        document.getElementById("countdownDescription").value = countdown.description || '';
        
        // 更新表单标题和按钮
        document.getElementById("countdownFormTitle").textContent = "编辑竞赛倒计时";
        document.getElementById("addCountdownBtn").style.display = "none";
        document.getElementById("updateCountdownBtn").style.display = "inline-block";
        document.getElementById("cancelCountdownEditBtn").style.display = "inline-block";
        
        // 滚动到表单
        document.getElementById("countdownForm").scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        
    } catch (err) {
        console.error('加载倒计时失败:', err);
        showMessage(`❌ 加载失败：${err.message}`, 'error');
    }
}

// 更新倒计时
async function updateCountdownFromForm() {
    if (!editingCountdownId) return;
    
    const title = document.getElementById("countdownTitle").value.trim();
    const targetDate = document.getElementById("countdownTargetDate").value;
    const description = document.getElementById("countdownDescription").value.trim();
    
    if (!title) {
        showMessage('请输入竞赛名称！', 'error');
        return;
    }
    
    if (!targetDate) {
        showMessage('请选择目标日期！', 'error');
        return;
    }
    
    try {
        const res = await fetch(`/api/countdowns/${editingCountdownId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, targetDate, description }),
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || "更新失败");
        }
        
        showMessage('✅ 倒计时更新成功！', 'success');
        cancelCountdownEdit();
        await loadCountdowns();
    } catch (err) {
        console.error('更新倒计时失败:', err);
        showMessage(`❌ 更新失败：${err.message}`, 'error');
    }
}

// 取消编辑
function cancelCountdownEdit() {
    editingCountdownId = null;
    document.getElementById("countdownForm").reset();
    document.getElementById("countdownFormTitle").textContent = "添加竞赛倒计时";
    document.getElementById("addCountdownBtn").style.display = "inline-block";
    document.getElementById("updateCountdownBtn").style.display = "none";
    document.getElementById("cancelCountdownEditBtn").style.display = "none";
}

// 删除倒计时
async function deleteCountdown(id) {
    if (!confirm("确定删除这个倒计时吗？此操作不可恢复！")) return;
    
    try {
        const res = await fetch(`/api/countdowns/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error("删除失败");
        }
        
        showMessage('✅ 倒计时删除成功！', 'success');
        await loadCountdowns();
    } catch (err) {
        console.error('删除倒计时失败:', err);
        showMessage(`❌ 删除失败：${err.message}`, 'error');
    }
}

// 导出倒计时管理函数到全局
window.addCountdown = addCountdown;
window.editCountdown = editCountdown;
window.updateCountdownFromForm = updateCountdownFromForm;
window.cancelCountdownEdit = cancelCountdownEdit;
window.deleteCountdown = deleteCountdown;
window.loadCountdowns = loadCountdowns;
