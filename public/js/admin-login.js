// public/js/admin-login.js - 优化版

// 全局变量：防止重复提交的锁
let isSubmitting = false;

// 防抖函数 - 用于防止表单重复提交
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// HTML实体转义函数 - 防止XSS攻击
function escapeHTML(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// 显示错误信息
function showError(message, containerId = "error-msg") {
    const errorContainer = document.getElementById(containerId);
    if (errorContainer) {
        // 安全转义错误消息
        errorContainer.textContent = message;
        errorContainer.classList.add("error-visible");
        
        // 3秒后自动隐藏错误信息
        setTimeout(() => {
            errorContainer.textContent = "";
            errorContainer.classList.remove("error-visible");
        }, 5000);
    }
}

// 设置按钮状态
function setButtonState(buttonId, isDisabled, loadingText = "登录中...", originalText = "登录") {
    const button = document.getElementById(buttonId);
    if (button) {
        button.disabled = isDisabled;
        button.innerHTML = isDisabled ? `⌛ ${loadingText}` : originalText;
        button.classList.toggle("button-disabled", isDisabled);
    }
}

// 主登录函数
async function login() {
    // 防止重复提交
    if (isSubmitting) return;
    isSubmitting = true;
    
    // 获取表单元素和重置错误消息
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    const errorMsg = document.getElementById("error-msg");
    
    // 清空错误消息
    if (errorMsg) {
        errorMsg.textContent = "";
        errorMsg.classList.remove("error-visible");
    }
    
    // 更新按钮状态为加载中
    setButtonState("login-button", true);
    
    try {
        // 客户端基本验证
        if (!username || !password) {
            showError("⚠️ 请输入用户名和密码");
            return;
        }
        
        // 长度验证
        if (username.length < 3 || username.length > 20) {
            showError("⚠️ 用户名长度应在3-20个字符之间");
            return;
        }
        
        if (password.length < 6) {
            showError("⚠️ 密码长度至少为6个字符");
            return;
        }
        
        // 提交登录请求
        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                username: escapeHTML(username), 
                password 
            }),
            credentials: 'include' // 包含session cookie
        });
        
        // 处理响应
        let data;
        try {
            data = await res.json();
        } catch (jsonError) {
            throw new Error("服务器返回格式错误");
        }
        
        // 检查登录是否成功
        if (!res.ok || !data.success) {
            // 安全转义错误消息
            showError(data.message || "❌ 登录失败，请检查用户名或密码");
            return;
        }
        
        // ✅ 登录成功
        console.log("登录成功", data);
        
        // 添加视觉反馈
        const loginForm = document.getElementById("login-form");
        if (loginForm) {
            loginForm.classList.add("login-success");
        }
        
        // 延迟跳转，让用户看到成功反馈
        setTimeout(() => {
            window.location.href = "admin.html";
        }, 1000);
        
    } catch (err) {
        console.error("登录过程错误:", err);
        showError("❌ 服务器连接失败，请稍后重试");
    } finally {
        // 无论成功失败，恢复按钮状态
        setTimeout(() => {
            setButtonState("login-button", false);
            isSubmitting = false;
        }, 500);
    }
}

// 添加键盘事件监听
function setupKeyboardEvents() {
    const passwordInput = document.getElementById("password");
    if (passwordInput) {
        passwordInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                login();
            }
        });
    }
}

// 添加表单焦点状态优化
function setupFormFocus() {
    const inputs = document.querySelectorAll("input");
    inputs.forEach(input => {
        input.addEventListener("focus", () => {
            input.parentElement.classList.add("input-focused");
        });
        input.addEventListener("blur", () => {
            input.parentElement.classList.remove("input-focused");
        });
    });
}

// 清空所有输入框
function clearInputs() {
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    if (usernameInput) {
        usernameInput.value = "";
        usernameInput.setAttribute("autocomplete", "new-password");
        // 强制清空，防止浏览器缓存
        setTimeout(() => {
            usernameInput.value = "";
        }, 0);
    }
    if (passwordInput) {
        passwordInput.value = "";
        passwordInput.setAttribute("autocomplete", "new-password");
        // 强制清空，防止浏览器缓存
        setTimeout(() => {
            passwordInput.value = "";
        }, 0);
    }
}

// 页面加载完成后初始化
function init() {
    // 立即清空输入框
    clearInputs();
    
    // 页面可见时也清空（防止从其他页面返回时保留值）
    document.addEventListener("visibilitychange", function() {
        if (!document.hidden) {
            clearInputs();
        }
    });
    
    // 页面获得焦点时也清空
    window.addEventListener("focus", function() {
        clearInputs();
    });
    
    // 页面加载时再次清空（双重保险）
    window.addEventListener("load", function() {
        clearInputs();
    });
    
    setupKeyboardEvents();
    setupFormFocus();
    
    // 添加CSS样式增强用户体验
    const style = document.createElement('style');
    style.textContent = `
        #error-msg {
            opacity: 0;
            transition: opacity 0.3s ease;
            color: #d32f2f;
            font-size: 14px;
            margin-top: 10px;
            padding: 8px;
            border-radius: 4px;
            background: #ffebee;
        }
        #error-msg.error-visible {
            opacity: 1;
        }
        .button-disabled {
            opacity: 0.7;
            cursor: not-allowed;
        }
        .input-focused {
            border-color: #2196f3;
            box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.2);
        }
        #login-form {
            transition: transform 0.3s ease;
        }
        #login-form.login-success {
            transform: scale(1.05);
        }
    `;
    document.head.appendChild(style);
}

// 页面加载完成后初始化
window.addEventListener("DOMContentLoaded", init);

// 导出防抖版本的登录函数，供按钮点击使用
const debouncedLogin = debounce(login, 500);
window.debouncedLogin = debouncedLogin;
