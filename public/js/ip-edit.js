// =================== 工具函数 ===================

// HTML实体转义
function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// 显示消息提示
function showMessage(message, type = 'info') {
    const container = document.getElementById('message-container');
    if (!container) return;
    
    const messageEl = document.createElement('div');
    messageEl.className = `message message-${type}`;
    messageEl.textContent = message;
    
    container.appendChild(messageEl);
    
    setTimeout(() => {
        messageEl.classList.add('visible');
    }, 10);
    
    setTimeout(() => {
        messageEl.classList.remove('visible');
        setTimeout(() => {
            if (container.contains(messageEl)) {
                container.removeChild(messageEl);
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

// 获取URL参数
function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    return {
        type: params.get('type'), // 'copyright' 或 'patent'
        id: params.get('id')
    };
}

// =================== 获取IP ID ===================
function getIPId() {
    const params = getUrlParams();
    return params.id;
}

// =================== 获取IP类型 ===================
function getIPType() {
    const params = getUrlParams();
    return params.type; // 'copyright' 或 'patent'
}

// =================== 加载IP信息 ===================
async function loadIPInfo() {
    const ipId = getIPId();
    const ipType = getIPType();
    
    if (!ipId || !ipType) {
        showMessage('❌ 缺少必要参数', 'error');
        return;
    }
    
    setLoadingState('loadingIndicator', true);
    
    try {
        const apiUrl = ipType === 'copyright' 
            ? `/api/software-copyrights/${ipId}`
            : `/api/patents/${ipId}`;
        
        const res = await fetch(apiUrl, {
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error('加载信息失败');
        }
        
        const data = await res.json();
        
        if (ipType === 'copyright') {
            // 填充软著表单
            document.getElementById('copyrightName').value = data.name || '';
            document.getElementById('copyrightRegistrationNumber').value = data.registrationNumber || '';
            document.getElementById('copyrightRegistrationDate').value = data.registrationDate || '';
            document.getElementById('copyrightDevelopers').value = data.developers || '';
            document.getElementById('copyrightDescription').value = data.description || '';
        } else {
            // 填充专利表单
            document.getElementById('patentName').value = data.name || '';
            document.getElementById('patentNumber').value = data.patentNumber || '';
            document.getElementById('patentType').value = data.type || '发明专利';
            document.getElementById('patentApplicationDate').value = data.applicationDate || '';
            document.getElementById('patentInventors').value = data.inventors || '';
            document.getElementById('patentDescription').value = data.description || '';
        }
    } catch (error) {
        console.error('加载信息失败:', error);
        showMessage('❌ 加载信息失败', 'error');
    } finally {
        setLoadingState('loadingIndicator', false);
    }
}

// =================== 保存IP信息 ===================
async function saveIPInfo() {
    const ipId = getIPId();
    const ipType = getIPType();
    
    if (!ipId || !ipType) {
        showMessage('❌ 缺少必要参数', 'error');
        return;
    }
    
    setLoadingState('saveBasicInfoBtn', true, '保存中...');
    
    try {
        let data = {};
        
        if (ipType === 'copyright') {
            const name = document.getElementById('copyrightName').value.trim();
            if (!name) {
                showMessage('❌ 软著名称不能为空', 'error');
                setLoadingState('saveBasicInfoBtn', false);
                return;
            }
            
            data = {
                name,
                registrationNumber: document.getElementById('copyrightRegistrationNumber').value.trim(),
                registrationDate: document.getElementById('copyrightRegistrationDate').value,
                developers: document.getElementById('copyrightDevelopers').value.trim(),
                description: document.getElementById('copyrightDescription').value.trim()
            };
        } else {
            const name = document.getElementById('patentName').value.trim();
            if (!name) {
                showMessage('❌ 专利名称不能为空', 'error');
                setLoadingState('saveBasicInfoBtn', false);
                return;
            }
            
            data = {
                name,
                patentNumber: document.getElementById('patentNumber').value.trim(),
                type: document.getElementById('patentType').value,
                applicationDate: document.getElementById('patentApplicationDate').value,
                inventors: document.getElementById('patentInventors').value.trim(),
                description: document.getElementById('patentDescription').value.trim()
            };
        }
        
        const apiUrl = ipType === 'copyright'
            ? `/api/software-copyrights/${ipId}`
            : `/api/patents/${ipId}`;
        
        const res = await fetch(apiUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(data)
        });
        
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || '保存失败');
        }
        
        showMessage('✅ 保存成功', 'success');
    } catch (error) {
        console.error('保存失败:', error);
        showMessage(`❌ ${error.message}`, 'error');
    } finally {
        setLoadingState('saveBasicInfoBtn', false);
    }
}

// =================== 返回管理页 ===================
function backToAdmin() {
    window.location.href = 'admin.html';
}

// =================== 退出登录 ===================
async function logout() {
    try {
        const res = await fetch('/api/logout', {
            method: 'POST',
            credentials: 'include'
        });
        window.location.href = 'admin-login.html';
    } catch (error) {
        console.error('退出登录失败:', error);
        window.location.href = 'admin-login.html';
    }
}

// =================== 初始化 ===================
function init() {
    const ipType = getIPType();
    const ipId = getIPId();
    
    if (!ipType || !ipId) {
        showMessage('❌ 缺少必要参数', 'error');
        setTimeout(() => {
            backToAdmin();
        }, 2000);
        return;
    }
    
    // 根据类型显示对应的表单和标题
    if (ipType === 'copyright') {
        document.getElementById('pageTitle').textContent = '📜 编辑软件著作权';
        document.getElementById('infoSectionTitle').textContent = '软著基本信息';
        document.getElementById('copyrightForm').style.display = 'block';
        document.getElementById('patentForm').style.display = 'none';
    } else {
        document.getElementById('pageTitle').textContent = '🔬 编辑专利';
        document.getElementById('infoSectionTitle').textContent = '专利基本信息';
        document.getElementById('copyrightForm').style.display = 'none';
        document.getElementById('patentForm').style.display = 'block';
    }
    
    // 绑定事件
    document.getElementById('saveBasicInfoBtn').addEventListener('click', saveIPInfo);
    document.getElementById('backToAdminBtn').addEventListener('click', backToAdmin);
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // 加载数据
    loadIPInfo();
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}






