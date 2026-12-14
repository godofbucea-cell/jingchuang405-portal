import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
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

function formatDateDisplay(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return `${date.getFullYear()}年${String(date.getMonth() + 1).padStart(2, '0')}月${String(date.getDate()).padStart(2, '0')}日`;
}

export default function News() {
  usePageStyles('/css/news.css');
  const listRef = useRef(null);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    container.innerHTML = '<div class="loading">加载中...</div>';

    fetch('/api/news')
      .then((r) => r.json())
      .then((news) => {
        if (!Array.isArray(news) || news.length === 0) {
          container.innerHTML = '<div class="no-data">暂无新闻动态</div>';
          return;
        }
        container.innerHTML = news
          .map((item) => {
            const displayDate = formatDateDisplay(item.publishDate || item.createdAt);
            const coverImage = item.coverImageUrl || item.imageUrl;
            const excerpt =
              item.summary ||
              (item.content
                ? item.content.substring(0, 50).replace(/\n/g, ' ').replace(/<[^>]*>/g, '')
                : '');
            return `<a href="/news/${escapeHTML(item.id)}" class="news-list-item">
              ${
                coverImage
                  ? `<div class="news-item-thumb"><img src="${escapeHTML(coverImage)}" alt="${escapeHTML(item.title)}"></div>`
                  : `<div class="news-item-thumb placeholder">无图</div>`
              }
              <div class="news-item-info">
                <h3 class="news-item-title">${escapeHTML(item.title)}</h3>
                ${excerpt ? `<p class="news-item-excerpt">${escapeHTML(excerpt)}${excerpt.length >= 50 ? '...' : ''}</p>` : ''}
                <div class="news-item-meta"><span class="news-item-date">${escapeHTML(displayDate)}</span></div>
              </div>
            </a>`;
          })
          .join('');
      })
      .catch(() => {
        container.innerHTML = '<div class="error">加载失败，请刷新页面重试</div>';
      });
  }, []);

  return (
    <section className="news-list-section">
      <div className="news-list-container">
        <div className="news-list-header">
          <h1>新闻与动态</h1>
        </div>
        <div ref={listRef} id="newsList" className="news-list" />
      </div>
    </section>
  );
}
