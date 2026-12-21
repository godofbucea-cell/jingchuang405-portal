// =================== 新闻详情页面（微信公众号风格） ===================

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

// 格式化日期
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}年${month}月${day}日 ${hours}:${minutes}`;
}

// 加载新闻详情
async function loadNewsDetail() {
    const container = document.getElementById('newsDetail');
    if (!container) return;
    
    // 从URL获取新闻ID
    const urlParams = new URLSearchParams(window.location.search);
    const newsId = urlParams.get('id');
    
    if (!newsId) {
        container.innerHTML = '<div class="error">新闻ID不存在</div>';
        return;
    }
    
    container.innerHTML = '<div class="loading">加载中...</div>';
    
    try {
        const res = await fetch(`/api/news/${newsId}`);
        if (!res.ok) {
            if (res.status === 404) {
                throw new Error('新闻不存在');
            }
            throw new Error('加载新闻详情失败');
        }
        
        const news = await res.json();
        
        console.log('📰 加载的新闻数据:', {
            id: news.id,
            title: news.title,
            hasAttachments: !!news.attachments,
            attachmentsCount: news.attachments ? news.attachments.length : 0,
            attachments: news.attachments
        });
        
        const publishDate = formatDate(news.publishDate || news.createdAt);
        const coverImage = news.coverImageUrl || news.imageUrl;
        
        let html = '';
        
        // 封面图（如果有）
        if (coverImage) {
            html += `
                <div class="news-detail-cover">
                    <img src="${escapeHTML(coverImage)}" alt="${escapeHTML(news.title)}">
                </div>
            `;
        }
        
        // 标题
        html += `
            <h1 class="news-detail-title">${escapeHTML(news.title)}</h1>
        `;
        
        // 元信息
        html += `
            <div class="news-detail-meta">
                <span class="news-detail-author">精创405工作室</span>
                <span class="news-detail-date">${escapeHTML(publishDate)}</span>
            </div>
        `;
        
        // 摘要（如果有）
        if (news.summary) {
            html += `
                <div class="news-detail-summary">
                    ${escapeHTML(news.summary)}
                </div>
            `;
        }
        
        // 正文内容（优先使用富文本内容）
        const richContent = news.richContent || news.content || '';
        if (richContent) {
            // 如果是富文本HTML，直接使用；否则按纯文本处理
            if (richContent.includes('<') && richContent.includes('>')) {
                // 富文本HTML内容
                html += `
                    <div class="news-detail-body rich-content">
                        ${richContent}
                    </div>
                `;
            } else {
                // 纯文本内容，转换为段落
                const formattedContent = escapeHTML(richContent).split('\n').map(line => {
                    if (line.trim() === '') {
                        return '<p></p>';
                    }
                    return `<p>${line}</p>`;
                }).join('');
                html += `
                    <div class="news-detail-body">
                        ${formattedContent}
                    </div>
                `;
            }
        }
        
        // 附件列表（如果有）
        if (news.attachments && Array.isArray(news.attachments) && news.attachments.length > 0) {
            console.log('新闻附件:', news.attachments);
            html += `
                <div class="news-attachments">
                    <h3 class="attachments-title">📎 附件下载</h3>
                    <div class="attachments-list">
            `;
            news.attachments.forEach(attachment => {
                const sizeText = formatFileSize(attachment.size || 0);
                html += `
                    <a href="${escapeHTML(attachment.url)}" class="attachment-link" download="${escapeHTML(attachment.name)}" target="_blank">
                        <span class="attachment-icon">📎</span>
                        <span class="attachment-name">${escapeHTML(attachment.name)}</span>
                        <span class="attachment-size">${sizeText}</span>
                    </a>
                `;
            });
            html += `
                    </div>
                </div>
            `;
        }
        
        container.innerHTML = html;
        
        // 更新页面标题
        document.title = `${escapeHTML(news.title)} - 精创405竞赛工作室`;
    } catch (err) {
        console.error('加载新闻详情失败:', err);
        container.innerHTML = `<div class="error">${escapeHTML(err.message)}</div>`;
    }
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// 页面加载时执行
document.addEventListener('DOMContentLoaded', function() {
    loadNewsDetail();
});

