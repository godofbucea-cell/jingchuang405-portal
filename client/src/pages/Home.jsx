import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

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
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}年${m}月${d}日`;
}

function calculateCountdown(targetDate) {
  const diff = new Date(targetDate).getTime() - Date.now();
  if (diff <= 0) return { expired: true };
  return {
    expired: false,
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

function formatCountdown(countdown) {
  if (countdown.expired) return '<div class="countdown-expired">竞赛已开始或已结束</div>';
  return `
    <div class="countdown-timer">
      ${['days', 'hours', 'minutes', 'seconds']
        .map((unit, i) => {
          const labels = ['天', '时', '分', '秒'];
          return `<div class="countdown-unit" data-unit="${unit}">
            <div class="countdown-number-container"><div class="countdown-number">${String(countdown[unit]).padStart(2, '0')}</div></div>
            <div class="countdown-label">${labels[i]}</div>
          </div>`;
        })
        .join('')}
    </div>`;
}

export default function Home() {
  const statsRef = useRef(null);
  const newsRef = useRef(null);
  const countdownRef = useRef(null);
  const intervalsRef = useRef([]);

  useEffect(() => {
    const statDefs = [
      { key: 'members', label: '团队成员', suffix: '人' },
      { key: 'competitions', label: '竞赛项目', suffix: '项' },
      { key: 'awards', label: '荣誉奖项', suffix: '项' },
      { key: 'news', label: '新闻动态', suffix: '篇' },
    ];

    fetch('/api/stats')
      .then((r) => r.json())
      .then((result) => {
        const data = result.data || {};
        if (statsRef.current) {
          statsRef.current.innerHTML = statDefs
            .map(
              ({ key, label, suffix }) => `
            <div class="stat-card">
              <div class="stat-num">${Number(data[key] || 0)}</div>
              <div class="stat-label">${label}${suffix ? `<span class="stat-suffix">${suffix}</span>` : ''}</div>
            </div>`
            )
            .join('');
        }
      })
      .catch(() => {});

    fetch('/api/news')
      .then((r) => r.json())
      .then((news) => {
        if (!newsRef.current) return;
        const list = Array.isArray(news) ? news.slice(0, 5) : [];
        if (list.length === 0) {
          newsRef.current.innerHTML = '<p style="text-align:center;opacity:0.7;">暂无新闻动态</p>';
          return;
        }
        newsRef.current.innerHTML = list
          .map((item) => {
            const displayDate = formatDateDisplay(item.publishDate || item.createdAt);
            const coverImage = item.coverImageUrl || item.imageUrl;
            const excerpt =
              item.summary ||
              (item.content
                ? item.content.substring(0, 50).replace(/\n/g, ' ').replace(/<[^>]*>/g, '')
                : '');
            return `<a href="/news/${escapeHTML(item.id)}" class="home-news-item">
              ${
                coverImage
                  ? `<div class="home-news-thumb"><img src="${escapeHTML(coverImage)}" alt="${escapeHTML(item.title)}"><div class="home-news-thumb-overlay"></div></div>`
                  : `<div class="home-news-thumb placeholder"></div>`
              }
              <div class="home-news-info">
                <h3 class="home-news-title">${escapeHTML(item.title)}</h3>
                ${excerpt ? `<p class="home-news-excerpt">${escapeHTML(excerpt)}${excerpt.length >= 50 ? '...' : ''}</p>` : ''}
                <div class="home-news-meta"><span class="home-news-date">${escapeHTML(displayDate)}</span></div>
              </div>
              <div class="home-news-arrow">→</div>
            </a>`;
          })
          .join('');
      })
      .catch(() => {});

    fetch('/api/countdowns')
      .then((r) => r.json())
      .then((result) => {
        const countdowns = result.data || [];
        const container = countdownRef.current;
        if (!container) return;

        intervalsRef.current.forEach(clearInterval);
        intervalsRef.current = [];

        if (!countdowns.length) {
          container.innerHTML = '<p style="text-align:center;opacity:0.7;padding:40px;">暂无竞赛倒计时</p>';
          return;
        }

        container.innerHTML = countdowns
          .map(
            (c) => `
          <div class="countdown-card" data-id="${escapeHTML(c.id)}">
            <h3 class="countdown-title">${escapeHTML(c.title)}</h3>
            ${c.description ? `<p class="countdown-description">${escapeHTML(c.description)}</p>` : ''}
            <div class="countdown-timer-wrapper" data-target="${escapeHTML(c.targetDate)}">${formatCountdown(calculateCountdown(c.targetDate))}</div>
          </div>`
          )
          .join('');

        countdowns.forEach((c) => {
          const wrapper = container.querySelector(`[data-target="${c.targetDate}"]`);
          if (!wrapper) return;
          let last = calculateCountdown(c.targetDate);
          const id = setInterval(() => {
            const data = calculateCountdown(c.targetDate);
            if (data.expired) {
              wrapper.innerHTML = formatCountdown(data);
              clearInterval(id);
              return;
            }
            ['days', 'hours', 'minutes', 'seconds'].forEach((unit, index) => {
              if (last[unit] !== data[unit]) {
                const el = wrapper.querySelectorAll('.countdown-number')[index];
                if (el) el.textContent = String(data[unit]).padStart(2, '0');
              }
            });
            last = data;
          }, 1000);
          intervalsRef.current.push(id);
        });
      })
      .catch(() => {});

    return () => intervalsRef.current.forEach(clearInterval);
  }, []);

  return (
    <>
      <section className="hero" style={{ backgroundImage: "url('/img/home.jpg')" }}>
        <div className="hero-content">
          <h1>
            欢迎来到 <span>精创405竞赛工作室</span>
          </h1>
          <p className="hero-subtitle">北京建筑大学工程实践创新中心 · 专注机器人、算法与工程实践竞赛</p>
          <div className="hero-actions">
            <Link to="/awards" className="hero-btn primary">
              查看荣誉墙
            </Link>
            <Link to="/members" className="hero-btn ghost">
              团队成员
            </Link>
          </div>
        </div>
      </section>

      <section className="stats-section" aria-label="工作室数据概览">
        <div className="section-inner">
          <div ref={statsRef} className="stats-grid">
            <div className="stat-card skeleton">
              <div className="stat-num">—</div>
              <div className="stat-label">加载中</div>
            </div>
          </div>
        </div>
      </section>

      <section className="countdown-section">
        <div className="countdown-container section-inner">
          <h2>竞赛倒计时</h2>
          <p>重要赛事节点提醒，助力团队备赛排期</p>
          <div ref={countdownRef} className="countdown-list" />
        </div>
      </section>

      <section className="home-news-section">
        <div className="home-news-container section-inner">
          <h2>最新动态</h2>
          <p>科研成果、比赛战况与团队活动</p>
          <div ref={newsRef} className="home-news-list" />
          <div className="view-more-wrap">
            <Link to="/news" className="view-more-btn">
              查看更多新闻 →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
