import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePageStyles } from '../hooks/usePageStyles';

function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${y}年${m}月${d}日 ${h}:${min}`;
}

function formatFileSize(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / k ** i) * 100) / 100} ${sizes[i]}`;
}

export default function NewsDetail() {
  usePageStyles('/css/news-detail.css');
  const { id } = useParams();
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !id) return;

    container.innerHTML = '<div class="loading">加载中...</div>';
    document.title = '新闻详情 - 精创405竞赛工作室';

    fetch(`/api/news/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error(res.status === 404 ? '新闻不存在' : '加载失败');
        return res.json();
      })
      .then((news) => {
        const publishDate = formatDate(news.publishDate || news.createdAt);
        const coverImage = news.coverImageUrl || news.imageUrl;
        let html = '';

        if (coverImage) {
          html += `<div class="news-detail-cover"><img src="${escapeHTML(coverImage)}" alt="${escapeHTML(news.title)}"></div>`;
        }
        html += `<h1 class="news-detail-title">${escapeHTML(news.title)}</h1>`;
        html += `<div class="news-detail-meta"><span class="news-detail-author">精创405工作室</span><span class="news-detail-date">${escapeHTML(publishDate)}</span></div>`;

        if (news.summary) {
          html += `<div class="news-detail-summary">${escapeHTML(news.summary)}</div>`;
        }

        const richContent = news.richContent || news.content || '';
        if (richContent) {
          if (richContent.includes('<') && richContent.includes('>')) {
            html += `<div class="news-detail-body rich-content">${richContent}</div>`;
          } else {
            html += `<div class="news-detail-body">${escapeHTML(richContent)
              .split('\n')
              .map((line) => (line.trim() === '' ? '<p></p>' : `<p>${line}</p>`))
              .join('')}</div>`;
          }
        }

        if (news.attachments?.length) {
          html += '<div class="news-attachments"><h3 class="attachments-title">附件下载</h3><div class="attachments-list">';
          news.attachments.forEach((attachment) => {
            html += `<a href="${escapeHTML(attachment.url)}" class="attachment-link" download="${escapeHTML(attachment.name)}" target="_blank" rel="noreferrer">
              <span class="attachment-name">${escapeHTML(attachment.name)}</span>
              <span class="attachment-size">${formatFileSize(attachment.size || 0)}</span>
            </a>`;
          });
          html += '</div></div>';
        }

        container.innerHTML = html;
        document.title = `${news.title} - 精创405竞赛工作室`;
      })
      .catch((err) => {
        container.innerHTML = `<div class="error">${escapeHTML(err.message)}</div>`;
      });
  }, [id]);

  return (
    <section className="news-detail-section">
      <div className="news-detail-container">
        <div className="back-nav">
          <Link to="/news" className="back-btn">
            ← 返回列表
          </Link>
        </div>
        <div ref={containerRef} id="newsDetail" className="news-detail-content" />
      </div>
    </section>
  );
}
