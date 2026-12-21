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
    if (!dateString) return '未知日期';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}年${month}月${day}日`;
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

// 加载首页最新新闻（只显示前3条，微信公众号风格）
async function loadHomeNews() {
    const container = document.getElementById('homeNewsContainer');
    if (!container) return;
    
    try {
        const res = await fetch('/api/news');
        if (!res.ok) throw new Error('加载新闻数据失败');
        
        const news = await res.json();
        
        if (!Array.isArray(news) || news.length === 0) {
            container.innerHTML = '<p style="text-align:center;opacity:0.7;">暂无新闻动态</p>';
            return;
        }
        
        // 只显示前5条
        const latestNews = news.slice(0, 5);
        
        let html = '';
        latestNews.forEach(item => {
            const displayDate = formatDateDisplay(item.publishDate || item.createdAt);
            const coverImage = item.coverImageUrl || item.imageUrl;
            const excerpt = item.summary || (item.content ? item.content.substring(0, 50).replace(/\n/g, ' ').replace(/<[^>]*>/g, '') : '');
            
            html += `
                <a href="news-detail.html?id=${escapeHTML(item.id)}" class="home-news-item">
                    ${coverImage ? `
                        <div class="home-news-thumb">
                            <img src="${escapeHTML(coverImage)}" alt="${escapeHTML(item.title)}">
                            <div class="home-news-thumb-overlay"></div>
                        </div>
                    ` : `
                        <div class="home-news-thumb placeholder"></div>
                    `}
                    <div class="home-news-info">
                        <h3 class="home-news-title">${escapeHTML(item.title)}</h3>
                        ${excerpt ? `<p class="home-news-excerpt">${escapeHTML(excerpt)}${excerpt.length >= 50 ? '...' : ''}</p>` : ''}
                        <div class="home-news-meta">
                            <span class="home-news-date">${escapeHTML(displayDate)}</span>
                        </div>
                    </div>
                    <div class="home-news-arrow">→</div>
                </a>
            `;
        });
        
        container.innerHTML = html;
    } catch (err) {
        console.error('加载新闻失败:', err);
        container.innerHTML = '<p style="text-align:center;opacity:0.7;">加载失败</p>';
    }
}

// 计算倒计时
function calculateCountdown(targetDate) {
    const now = new Date().getTime();
    const target = new Date(targetDate).getTime();
    const difference = target - now;
    
    if (difference <= 0) {
        return { expired: true };
    }
    
    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((difference % (1000 * 60)) / 1000);
    
    return {
        expired: false,
        days,
        hours,
        minutes,
        seconds
    };
}

// 格式化倒计时显示
function formatCountdown(countdown, unitId = '') {
    if (countdown.expired) {
        return '<div class="countdown-expired">竞赛已开始或已结束</div>';
    }
    
    return `
        <div class="countdown-timer">
            <div class="countdown-unit" data-unit="days">
                <div class="countdown-number-container">
                    <div class="countdown-number">${String(countdown.days).padStart(2, '0')}</div>
                </div>
                <div class="countdown-label">天</div>
            </div>
            <div class="countdown-unit" data-unit="hours">
                <div class="countdown-number-container">
                    <div class="countdown-number">${String(countdown.hours).padStart(2, '0')}</div>
                </div>
                <div class="countdown-label">时</div>
            </div>
            <div class="countdown-unit" data-unit="minutes">
                <div class="countdown-number-container">
                    <div class="countdown-number">${String(countdown.minutes).padStart(2, '0')}</div>
                </div>
                <div class="countdown-label">分</div>
            </div>
            <div class="countdown-unit" data-unit="seconds">
                <div class="countdown-number-container">
                    <div class="countdown-number">${String(countdown.seconds).padStart(2, '0')}</div>
                </div>
                <div class="countdown-label">秒</div>
            </div>
        </div>
    `;
}

// 更新倒计时数字
function updateCountdownNumber(unitElement, newValue, unitType) {
    const numberElement = unitElement.querySelector('.countdown-number');
    if (!numberElement) return;
    
    const oldValue = numberElement.textContent.trim();
    if (oldValue === newValue) return; // 值没变化，不需要更新
    
    // 直接更新数字
    numberElement.textContent = newValue;
}

// 加载并显示倒计时
let countdownIntervals = [];

async function loadCountdowns() {
    const container = document.getElementById('countdownContainer');
    if (!container) return;
    
    try {
        const res = await fetch('/api/countdowns');
        if (!res.ok) throw new Error('加载倒计时数据失败');
        
        const result = await res.json();
        const countdowns = result.data || [];
        
        if (!Array.isArray(countdowns) || countdowns.length === 0) {
            container.innerHTML = '<p style="text-align:center;opacity:0.7;padding:40px;">暂无竞赛倒计时</p>';
            return;
        }
        
        // 清除之前的定时器
        countdownIntervals.forEach(interval => clearInterval(interval));
        countdownIntervals = [];
        
        let html = '';
        countdowns.forEach(countdown => {
            const countdownData = calculateCountdown(countdown.targetDate);
            const timerHtml = formatCountdown(countdownData);
            
            html += `
                <div class="countdown-card" data-id="${escapeHTML(countdown.id)}">
                    <h3 class="countdown-title">${escapeHTML(countdown.title)}</h3>
                    ${countdown.description ? `<p class="countdown-description">${escapeHTML(countdown.description)}</p>` : ''}
                    <div class="countdown-timer-wrapper" data-target="${escapeHTML(countdown.targetDate)}">
                        ${timerHtml}
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
        
        // 为每个倒计时设置定时更新（带翻页动画）
        countdowns.forEach(countdown => {
            const timerWrapper = container.querySelector(`[data-target="${countdown.targetDate}"]`);
            if (timerWrapper) {
                let lastCountdown = calculateCountdown(countdown.targetDate);
                
                // 首次渲染
                timerWrapper.innerHTML = formatCountdown(lastCountdown);
                
                const interval = setInterval(() => {
                    const countdownData = calculateCountdown(countdown.targetDate);
                    
                    if (countdownData.expired) {
                        timerWrapper.innerHTML = formatCountdown(countdownData);
                        clearInterval(interval);
                        return;
                    }
                    
                    // 检查每个单位的值是否变化，如果有变化则触发翻页动画
                    const units = timerWrapper.querySelectorAll('.countdown-unit');
                    if (units.length === 4) {
                        // 更新每个单位
                        ['days', 'hours', 'minutes', 'seconds'].forEach((unit, index) => {
                            const unitElement = units[index];
                            if (unitElement && lastCountdown[unit] !== countdownData[unit]) {
                                const newValue = String(countdownData[unit]).padStart(2, '0');
                                updateCountdownNumber(unitElement, newValue, unit);
                            }
                        });
                    } else {
                        // 如果结构不对，重新渲染
                        timerWrapper.innerHTML = formatCountdown(countdownData);
                    }
                    
                    lastCountdown = countdownData;
                }, 1000);
                countdownIntervals.push(interval);
            }
        });
        
    } catch (err) {
        console.error('加载倒计时失败:', err);
        container.innerHTML = '<p style="text-align:center;opacity:0.7;padding:40px;">加载失败</p>';
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadPublicStats();
    loadHomeNews();
    loadCountdowns();
});

// 加载公开统计数据看板
async function loadPublicStats() {
    const container = document.getElementById('statsContainer');
    if (!container) return;

    const statDefs = [
        { key: 'members', label: '团队成员', suffix: '人' },
        { key: 'competitions', label: '竞赛项目', suffix: '项' },
        { key: 'awards', label: '荣誉奖项', suffix: '项' },
        { key: 'news', label: '新闻动态', suffix: '篇' }
    ];

    try {
        const res = await fetch('/api/stats');
        if (!res.ok) throw new Error('stats fetch failed');
        const result = await res.json();
        const data = result.data || {};

        container.innerHTML = statDefs.map(({ key, label, suffix }) => `
            <div class="stat-card">
                <div class="stat-num">${Number(data[key] || 0)}</div>
                <div class="stat-label">${label}${suffix ? `<span class="stat-suffix">${suffix}</span>` : ''}</div>
            </div>
        `).join('');
    } catch (err) {
        console.error('加载统计数据失败:', err);
        container.innerHTML = statDefs.map(({ label }) => `
            <div class="stat-card stat-fallback">
                <div class="stat-num">—</div>
                <div class="stat-label">${label}</div>
            </div>
        `).join('');
    }
}
