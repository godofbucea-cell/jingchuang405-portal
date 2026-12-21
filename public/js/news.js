// =================== 新闻与动态页面（微信公众号风格） ===================

// HTML实体转义
function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// 格式化日期（微信公众号风格）
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// 格式化日期（显示用）
function formatDateDisplay(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}年${month}月${day}日`;
}

// 加载新闻列表
async function loadNews() {
    const container = document.getElementById('newsList');
    if (!container) return;
    
    container.innerHTML = '<div class="loading">加载中...</div>';
    
    try {
        const res = await fetch('/api/news');
        if (!res.ok) throw new Error('加载新闻数据失败');
        
        const news = await res.json();
        
        if (!Array.isArray(news) || news.length === 0) {
            container.innerHTML = '<div class="no-data">暂无新闻动态</div>';
            return;
        }
        
        let html = '';
        news.forEach(item => {
            const publishDate = formatDate(item.publishDate || item.createdAt);
            const displayDate = formatDateDisplay(item.publishDate || item.createdAt);
            // 优先使用摘要，否则使用内容前50个字符
            const coverImage = item.coverImageUrl || item.imageUrl;
            const excerpt = item.summary || (item.content ? item.content.substring(0, 50).replace(/\n/g, ' ') : '');
            
            html += `
                <a href="news-detail.html?id=${escapeHTML(item.id)}" class="news-list-item">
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
                        </div>
                    </div>
                </a>
            `;
        });
        
        container.innerHTML = html;
    } catch (err) {
        console.error('加载新闻失败:', err);
        container.innerHTML = '<div class="error">加载失败，请刷新页面重试</div>';
    }
}

// 页面加载时执行
document.addEventListener('DOMContentLoaded', function() {
    loadNews();
});

