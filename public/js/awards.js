// =================== 赛事与荣誉页面 ===================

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

// 排序奖项
function sortAwards(awards) {
    return awards.sort((a, b) => {
        // 一级排序：年份（降序）
        const yearA = parseInt(a.year) || 0;
        const yearB = parseInt(b.year) || 0;
        if (yearA !== yearB) return yearB - yearA;
        
        // 二级排序：赛道（如果有）
        const trackA = (a.track || '').toLowerCase();
        const trackB = (b.track || '').toLowerCase();
        if (trackA !== trackB) return trackA.localeCompare(trackB);
        
        // 三级排序：级别（国际级 > 国家级 > 省部级）
        const levelOrder = { '国际级': 3, '国家级': 2, '国家级奖项': 2, '省部级': 1 };
        const levelA = levelOrder[a.level] || 0;
        const levelB = levelOrder[b.level] || 0;
        return levelB - levelA;
    });
}

// 按年份和赛道分组
function groupAwardsByYearAndTrack(awards) {
    const grouped = {};
    awards.forEach(award => {
        const year = award.year || '未知年份';
        const track = award.track || '未分类';
        
        if (!grouped[year]) {
            grouped[year] = {};
        }
        if (!grouped[year][track]) {
            grouped[year][track] = [];
        }
        grouped[year][track].push(award);
    });
    return grouped;
}

// 获取级别样式类
function getLevelClass(level) {
    if (level === '国际级') return 'international';
    if (level === '国家级' || level === '国家级奖项') return 'national';
    return 'provincial';
}

// 加载所有竞赛（包含奖项数据）
async function loadCompetitions() {
    try {
        const res = await fetch('/api/competitions');
        if (!res.ok) {
            console.error('API响应失败:', res.status, res.statusText);
            throw new Error('加载竞赛数据失败');
        }
        const data = await res.json();
        console.log('加载的竞赛数据:', data);
        return Array.isArray(data) ? data : [];
    } catch (err) {
        console.error('加载竞赛失败:', err);
        return [];
    }
}

// 渲染奖项卡片
function renderAwardCard(award) {
    const levelClass = getLevelClass(award.level);
    const imageId = `award-image-${award.id || Math.random().toString(36).substr(2, 9)}`;
    
    return `
        <div class="award-card-item ${!award.imageUrl ? 'award-card-no-image' : ''}">
            ${award.imageUrl ? `
                <div class="award-image-container" onclick="openAwardImageModal('${escapeHTML(award.imageUrl)}', '${escapeHTML(award.name || '奖项图片')}')">
                    <img src="${escapeHTML(award.imageUrl)}" alt="${escapeHTML(award.name || '奖项图片')}" class="award-image" id="${imageId}">
                    <div class="image-zoom-hint">点击放大查看</div>
                </div>
            ` : `
                <div class="award-image-placeholder">
                    <div class="placeholder-icon">🏆</div>
                    <div class="placeholder-text">荣誉证书</div>
                    <div class="placeholder-decoration"></div>
                </div>
            `}
            <div class="award-content">
                <div class="award-header">
                    <h3 class="award-name">
                        ${escapeHTML(award.name || '未命名奖项')}
                        <span class="award-level-badge level-${levelClass}">${escapeHTML(award.level || '未注明级别')}</span>
                    </h3>
                </div>
                ${award.teamLeader ? 
                    `<div class="award-team-leader">
                        <span class="award-label">团队负责人：</span>
                        <span class="award-value">${escapeHTML(award.teamLeader)}</span>
                    </div>` : ''
                }
                ${award.members ? 
                    `<div class="award-members">
                        <span class="award-label">团队成员：</span>
                        <span class="award-value">${escapeHTML(award.members)}</span>
                    </div>` : ''
                }
            </div>
        </div>
    `;
}

// 渲染竞赛及其奖项
function renderCompetition(competition, awards) {
    if (!awards || awards.length === 0) {
        return '';
    }
    
    // 排序和分组
    const sortedAwards = sortAwards(awards);
    const grouped = groupAwardsByYearAndTrack(sortedAwards);
    
    let html = `
        <div class="competition-group">
            <!-- 标题和描述已在详情页面头部显示，这里不再重复 -->
    `;
    
    // 按年份分组显示
    const years = Object.keys(grouped).sort((a, b) => {
        const yearA = parseInt(a) || 0;
        const yearB = parseInt(b) || 0;
        return yearB - yearA; // 降序
    });
    
    years.forEach(year => {
        html += `<div class="year-group">
            <h3 class="year-title">
                <span class="year-icon">📅</span>
                <span class="year-text">${escapeHTML(year)}</span>
            </h3>
            <div class="awards-row">`;
        
        const tracks = Object.keys(grouped[year]).sort();
        
        tracks.forEach(track => {
            if (track !== '未分类') {
                html += `<div class="track-group">
                    <h4 class="track-title">
                        <span class="track-text">${escapeHTML(track)}</span>
                    </h4>
                    <div class="awards-row">`;
            }
            
            grouped[year][track].forEach(award => {
                // 调试：输出奖项数据
                console.log('渲染奖项:', {
                    id: award.id,
                    name: award.name,
                });
                html += renderAwardCard(award);
            });
            
            if (track !== '未分类') {
                html += `</div></div>`;
            }
        });
        
        html += `</div></div>`;
    });
    
    html += `</div>`;
    return html;
}

// 统计奖项级别
function countAwardsByLevel(awards) {
    const counts = {
        international: 0,
        national: 0,
        provincial: 0
    };
    
    (awards || []).forEach(award => {
        const level = award.level || '';
        if (level === '国际级') {
            counts.international++;
        } else if (level === '国家级' || level === '国家级奖项') {
            counts.national++;
        } else if (level === '省部级') {
            counts.provincial++;
        }
    });
    
    return counts;
}

// 渲染竞赛列表卡片
function renderCompetitionCard(competition) {
    const awards = competition.awards || [];
    const awardCount = awards.length;
    const counts = countAwardsByLevel(awards);
    const badgeText = awardCount > 0 ? `${awardCount} 个奖项` : '暂无奖项';
    const badgeClass = awardCount > 0 ? 'award-count-badge' : 'award-count-badge no-awards';
    
    return `
        <div class="competition-card" data-competition-id="${escapeHTML(competition.id)}">
            <div class="competition-card-header">
                <h3 class="competition-card-title">${escapeHTML(competition.title || '未命名竞赛')}</h3>
                <span class="${badgeClass}">${badgeText}</span>
            </div>
            ${competition.website ? `
                <div class="competition-website-link">
                    <a href="${escapeHTML(competition.website)}" target="_blank" rel="noopener noreferrer" class="website-link">
                        访问竞赛官网
                    </a>
                </div>
            ` : ''}
            ${competition.description ? `<p class="competition-card-description">${escapeHTML(competition.description)}</p>` : ''}
            
            ${awardCount > 0 ? `
                <div class="award-stats">
                    ${counts.international > 0 ? `
                        <div class="stat-item stat-international">
                            <span class="stat-icon">🌍</span>
                            <span class="stat-label">国际级</span>
                            <span class="stat-value">${counts.international}</span>
                        </div>
                    ` : ''}
                    ${counts.national > 0 ? `
                        <div class="stat-item stat-national">
                            <span class="stat-icon">🏅</span>
                            <span class="stat-label">国家级</span>
                            <span class="stat-value">${counts.national}</span>
                        </div>
                    ` : ''}
                    ${counts.provincial > 0 ? `
                        <div class="stat-item stat-provincial">
                            <span class="stat-icon">⭐</span>
                            <span class="stat-label">省部级</span>
                            <span class="stat-value">${counts.provincial}</span>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
            
            <button class="view-details-btn" onclick="viewCompetitionDetails('${escapeHTML(competition.id)}')">
                查看详情 →
            </button>
        </div>
    `;
}

// 统计所有竞赛的奖项汇总（包含软著和专利）
function calculateGlobalStats(competitions, ips = []) {
    const stats = {
        international: 0,
        national: 0,
        provincial: 0,
        copyrights: 0,
        patents: 0,
        total: 0
    };
    
    // 统计竞赛奖项
    competitions.forEach(competition => {
        const awards = competition.awards || [];
        awards.forEach(award => {
            const level = award.level || '';
            if (level === '国际级') {
                stats.international++;
            } else if (level === '国家级' || level === '国家级奖项') {
                stats.national++;
            } else if (level === '省部级') {
                stats.provincial++;
            }
            stats.total++;
        });
    });
    
    // 统计软著和专利
    ips.forEach(ip => {
        if (ip.type === 'copyright') {
            stats.copyrights++;
            stats.total++;
        } else if (ip.type === 'patent') {
            stats.patents++;
            stats.total++;
        }
    });
    
    return stats;
}

// 渲染全局统计面板
function renderGlobalStatsPanel(stats) {
    return `
        <div class="global-stats-panel">
            <div class="global-stats-header">
                <h2 class="global-stats-title">荣誉总览</h2>
                <div class="global-stats-subtitle">所有竞赛奖项、软著和专利汇总</div>
            </div>
            <div class="global-stats-content">
                <div class="global-stat-card global-stat-total">
                    <div class="global-stat-icon">✨</div>
                    <div class="global-stat-info">
                        <div class="global-stat-label">总计</div>
                        <div class="global-stat-value" data-target="${stats.total}">0</div>
                        <div class="global-stat-unit">项荣誉</div>
                    </div>
                    <div class="global-stat-particles"></div>
                </div>
                <div class="global-stat-card global-stat-international">
                    <div class="global-stat-icon">🌍</div>
                    <div class="global-stat-info">
                        <div class="global-stat-label">国际级</div>
                        <div class="global-stat-value" data-target="${stats.international}">0</div>
                        <div class="global-stat-unit">项</div>
                    </div>
                    <div class="global-stat-glow"></div>
                </div>
                <div class="global-stat-card global-stat-national">
                    <div class="global-stat-icon">🏅</div>
                    <div class="global-stat-info">
                        <div class="global-stat-label">国家级</div>
                        <div class="global-stat-value" data-target="${stats.national}">0</div>
                        <div class="global-stat-unit">项</div>
                    </div>
                    <div class="global-stat-glow"></div>
                </div>
                <div class="global-stat-card global-stat-provincial">
                    <div class="global-stat-icon">⭐</div>
                    <div class="global-stat-info">
                        <div class="global-stat-label">省部级</div>
                        <div class="global-stat-value" data-target="${stats.provincial}">0</div>
                        <div class="global-stat-unit">项</div>
                    </div>
                    <div class="global-stat-glow"></div>
                </div>
                <div class="global-stat-card global-stat-copyright">
                    <div class="global-stat-icon">📜</div>
                    <div class="global-stat-info">
                        <div class="global-stat-label">软件著作权</div>
                        <div class="global-stat-value" data-target="${stats.copyrights}">0</div>
                        <div class="global-stat-unit">项</div>
                    </div>
                    <div class="global-stat-glow"></div>
                </div>
                <div class="global-stat-card global-stat-patent">
                    <div class="global-stat-icon">🛡️</div>
                    <div class="global-stat-info">
                        <div class="global-stat-label">专利</div>
                        <div class="global-stat-value" data-target="${stats.patents}">0</div>
                        <div class="global-stat-unit">项</div>
                    </div>
                    <div class="global-stat-glow"></div>
                </div>
            </div>
        </div>
    `;
}

// 数字滚动动画（加快版本）
function animateNumber(element, target, duration = 800) {
    const start = 0;
    const increment = target / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current);
    }, 16);
}

// 加载知识产权（软著和专利）
async function loadIntellectualProperties() {
    try {
        const res = await fetch('/api/ips');
        if (!res.ok) {
            console.error('加载知识产权失败:', res.status, res.statusText);
            return [];
        }
        const data = await res.json();
        return Array.isArray(data.data) ? data.data : [];
    } catch (err) {
        console.error('加载知识产权失败:', err);
        return [];
    }
}

// 渲染知识产权卡片
function renderIPCard(ip) {
    const isPatent = ip.type === 'patent';
    const icon = isPatent ? '🛡️' : '📜';
    const typeLabel = isPatent ? '专利' : '软件著作权';
    const statusClass = (ip.status && (ip.status.includes('授权') || ip.status.includes('登记'))) ? 'status-ok' : 'status-wait';
    
    return `
        <div class="ip-card-item ${!ip.imageUrl ? 'ip-card-no-image' : ''}">
            ${ip.imageUrl ? `
                <div class="ip-image-container" onclick="openAwardImageModal('${escapeHTML(ip.imageUrl)}', '${escapeHTML(ip.name || '证书图片')}')">
                    <img src="${escapeHTML(ip.imageUrl)}" alt="${escapeHTML(ip.name || '证书图片')}" class="ip-image">
                    <div class="image-zoom-hint">点击放大查看</div>
                </div>
            ` : `
                <div class="ip-image-placeholder">
                    <div class="placeholder-icon">${icon}</div>
                    <div class="placeholder-text">${typeLabel}</div>
                    <div class="placeholder-decoration"></div>
                </div>
            `}
            <div class="ip-content">
                <div class="ip-header">
                    <span class="ip-type-badge">${escapeHTML(typeLabel)}</span>
                </div>
                <h3 class="ip-name">${escapeHTML(ip.name || '未命名')}</h3>
                <div class="ip-meta">
                    ${ip.number ? `<div class="ip-number">编号: ${escapeHTML(ip.number)}</div>` : ''}
                    ${isPatent && ip.patentType ? `<div class="ip-patent-type">类型: ${escapeHTML(ip.patentType)}</div>` : ''}
                    ${ip.authors ? `<div class="ip-authors">作者: ${escapeHTML(ip.authors)}</div>` : ''}
                    ${ip.date ? `<div class="ip-date">日期: ${escapeHTML(ip.date)}</div>` : ''}
                    <div class="ip-status ${statusClass}">${escapeHTML(ip.status || '已受理')}</div>
                </div>
            </div>
        </div>
    `;
}

// 渲染知识产权展示区域
function renderIPSection(ips) {
    if (!ips || ips.length === 0) {
        return '';
    }
    
    const copyrights = ips.filter(ip => ip.type === 'copyright');
    const patents = ips.filter(ip => ip.type === 'patent');
    
    let html = `
        <div class="ip-section" style="margin-top: 80px;">
            <h2 style="font-size: 32px; color: #00c6ff; text-align: center; margin-bottom: 40px; text-shadow: 0 0 12px rgba(0, 198, 255, 0.6);">
                知识产权
            </h2>
    `;
    
    // 软件著作权
    if (copyrights.length > 0) {
        html += `
            <div class="ip-category">
                <div class="ip-category-header">
                    <h3 class="ip-category-title">
                        <span class="ip-category-text">软件著作权 (${copyrights.length}项)</span>
                    </h3>
                    <div class="ip-website-link">
                        <a href="https://register.ccopyright.com.cn/query.html" target="_blank" rel="noopener noreferrer" class="ip-website-link-btn">
                            访问软著官网
                        </a>
                    </div>
                </div>
                <div class="ip-cards-grid">
        `;
        copyrights.forEach(ip => {
            html += renderIPCard(ip);
        });
        html += `</div></div>`;
    }
    
    // 专利
    if (patents.length > 0) {
        html += `
            <div class="ip-category" style="margin-top: 50px;">
                <div class="ip-category-header">
                    <h3 class="ip-category-title">
                        <span class="ip-category-text">专利 (${patents.length}项)</span>
                    </h3>
                    <div class="ip-website-link">
                        <a href="https://pss-system.cponline.cnipa.gov.cn/" target="_blank" rel="noopener noreferrer" class="ip-website-link-btn">
                            访问专利官网
                        </a>
                    </div>
                </div>
                <div class="ip-cards-grid">
        `;
        patents.forEach(ip => {
            html += renderIPCard(ip);
        });
        html += `</div></div>`;
    }
    
    html += `</div>`;
    return html;
}

// 显示竞赛列表
async function showCompetitionList(competitions) {
    const container = document.getElementById('awardsContainer');
    if (!container) return;
    
    if (!competitions || competitions.length === 0) {
        container.innerHTML = '<div class="no-data">暂无竞赛数据</div>';
        return;
    }
    
    // 加载知识产权
    const ips = await loadIntellectualProperties();
    const globalStats = calculateGlobalStats(competitions, ips);
    
    // 构建HTML
    let html = '';
    
    // 如果有奖项或知识产权，显示全局统计面板（放在最上面）
    if (globalStats.total > 0) {
        html += renderGlobalStatsPanel(globalStats);
    }
    
    // 显示标题和描述
    html += `
        <div id="awardsHeader" style="margin-top: 50px; margin-bottom: 40px;">
            <h2 style="font-size: 36px; color: #00c6ff; text-align: center; margin-bottom: 20px; text-shadow: 0 0 12px rgba(0, 198, 255, 0.6);">赛事与荣誉</h2>
            <p style="text-align: center; color: #a0aec0; font-size: 18px; margin-bottom: 0;">精创405工作室在各类竞赛中屡获佳绩，以下为部分荣誉展示：</p>
        </div>
    `;
    
    // 显示竞赛列表
    html += '<div class="competitions-grid">';
    competitions.forEach(competition => {
        html += renderCompetitionCard(competition);
    });
    html += '</div>';
    
    // 显示知识产权（软著和专利）
    html += renderIPSection(ips);
    
    container.innerHTML = html;
    
    // 启动数字滚动动画
    if (globalStats.total > 0) {
        setTimeout(() => {
            const valueElements = container.querySelectorAll('.global-stat-value');
            valueElements.forEach(el => {
                const target = parseInt(el.getAttribute('data-target')) || 0;
                animateNumber(el, target, 800); // 从2000ms改为800ms，加快速度
            });
        }, 300);
    }
}

// 查看竞赛详情
function viewCompetitionDetails(competitionId) {
    const container = document.getElementById('awardsContainer');
    if (!container) return;
    
    // 显示加载状态
    container.innerHTML = '<div class="loading">加载中...</div>';
    
    // 获取竞赛数据
    loadCompetitions().then(competitions => {
        const competition = competitions.find(c => c.id === competitionId);
        if (!competition) {
            container.innerHTML = '<div class="error">未找到该竞赛</div>';
            return;
        }
        
        const awards = competition.awards || [];
        
        // 统计奖项级别
        const counts = countAwardsByLevel(awards);
        const totalCount = awards.length;
        
        // 渲染详情页面
        let html = `
            <div class="competition-detail-header">
                <button class="back-btn" onclick="showCompetitionListAgain()">← 返回竞赛列表</button>
                <h2 class="competition-detail-title">${escapeHTML(competition.title || '未命名竞赛')}</h2>
                ${competition.website ? `
                    <div class="competition-website-link">
                        <a href="${escapeHTML(competition.website)}" target="_blank" rel="noopener noreferrer" class="website-link">
                            访问竞赛官网
                        </a>
                    </div>
                ` : ''}
                ${competition.description ? `<p class="competition-detail-description">${escapeHTML(competition.description)}</p>` : ''}
            </div>
        `;
        
        // 如果有奖项，显示统计信息
        if (awards.length > 0) {
            html += `
                <div class="competition-stats-panel">
                    <div class="stats-header">
                        <h3 class="stats-title">奖项统计</h3>
                        <div class="stats-total">总计 <span class="total-number">${totalCount}</span> 项</div>
                    </div>
                    <div class="stats-grid">
                        ${counts.international > 0 ? `
                            <div class="stat-card stat-card-international">
                                <div class="stat-card-icon">🌍</div>
                                <div class="stat-card-content">
                                    <div class="stat-card-label">国际级</div>
                                    <div class="stat-card-value">${counts.international}</div>
                                    <div class="stat-card-unit">项</div>
                                </div>
                                <div class="stat-card-glow"></div>
                            </div>
                        ` : ''}
                        ${counts.national > 0 ? `
                            <div class="stat-card stat-card-national">
                                <div class="stat-card-icon">🏅</div>
                                <div class="stat-card-content">
                                    <div class="stat-card-label">国家级</div>
                                    <div class="stat-card-value">${counts.national}</div>
                                    <div class="stat-card-unit">项</div>
                                </div>
                                <div class="stat-card-glow"></div>
                            </div>
                        ` : ''}
                        ${counts.provincial > 0 ? `
                            <div class="stat-card stat-card-provincial">
                                <div class="stat-card-icon">⭐</div>
                                <div class="stat-card-content">
                                    <div class="stat-card-label">省部级</div>
                                    <div class="stat-card-value">${counts.provincial}</div>
                                    <div class="stat-card-unit">项</div>
                                </div>
                                <div class="stat-card-glow"></div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
            
            html += renderCompetition(competition, awards);
        } else {
            html += `
                <div class="competition-group">
                    <div class="no-awards-message">
                        <p>该竞赛暂无奖项记录</p>
                        <p class="hint">管理员可以在后台添加奖项信息</p>
                    </div>
                </div>
            `;
        }
        
        container.innerHTML = html;
    }).catch(err => {
        console.error('加载竞赛详情失败:', err);
        container.innerHTML = '<div class="error">加载失败，请刷新页面重试</div>';
    });
}

// 保存竞赛列表数据（用于返回时使用）
let allCompetitions = [];

// 加载并显示所有竞赛和奖项
async function loadAllAwards() {
    const container = document.getElementById('awardsContainer');
    if (!container) {
        console.error('未找到容器元素 #awardsContainer');
        return;
    }
    
    container.innerHTML = '<div class="loading">加载中...</div>';
    
    try {
        console.log('开始加载竞赛数据...');
        const competitions = await loadCompetitions();
        console.log('获取到的竞赛列表:', competitions);
        
        if (!Array.isArray(competitions)) {
            throw new Error('竞赛数据格式错误，期望数组但得到: ' + typeof competitions);
        }
        
        // 保存竞赛列表
        allCompetitions = competitions;
        
        // 显示竞赛列表（包含软著和专利）
        console.log('开始显示竞赛列表...');
        await showCompetitionList(competitions);
        console.log('竞赛列表显示完成');
    } catch (err) {
        console.error('加载数据失败:', err);
        console.error('错误堆栈:', err.stack);
        container.innerHTML = `<div class="error">加载失败，请刷新页面重试<br><small style="color: #888;">${escapeHTML(err.message || '未知错误')}</small></div>`;
    }
}

// 重新显示竞赛列表（供返回按钮使用）
function showCompetitionListAgain() {
    showCompetitionList(allCompetitions);
}

// =================== 图片放大查看模态框 ===================
function openAwardImageModal(imageUrl, imageAlt) {
    // 如果模态框已存在，先移除
    let existingModal = document.getElementById("awardImageModal");
    if (existingModal) {
        existingModal.remove();
    }
    
    // 创建模态框
    const modal = document.createElement("div");
    modal.id = "awardImageModal";
    modal.className = "award-image-modal";
    modal.innerHTML = `
        <div class="award-image-modal-backdrop" onclick="closeAwardImageModal()"></div>
        <div class="award-image-modal-content">
            <button class="award-image-modal-close" onclick="closeAwardImageModal()">×</button>
            <img src="${escapeHTML(imageUrl)}" alt="${escapeHTML(imageAlt)}" class="award-image-modal-img">
            <div class="award-image-modal-title">${escapeHTML(imageAlt)}</div>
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
            closeAwardImageModal();
            document.removeEventListener('keydown', handleEsc);
        }
    };
    document.addEventListener('keydown', handleEsc);
}

function closeAwardImageModal() {
    const modal = document.getElementById("awardImageModal");
    if (modal) {
        modal.classList.remove("active");
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// 页面加载时执行
document.addEventListener('DOMContentLoaded', function() {
    loadAllAwards();
});

// 导出到全局，供HTML调用
window.viewCompetitionDetails = viewCompetitionDetails;
window.showCompetitionListAgain = showCompetitionListAgain;
window.openAwardImageModal = openAwardImageModal;
window.closeAwardImageModal = closeAwardImageModal;
window.initAwardsPage = loadAllAwards;

