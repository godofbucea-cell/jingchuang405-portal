// =================== 工具函数 ===================

// 获取URL中的竞赛ID
function getCompetitionId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('id');
}

// HTML转义函数
function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// 验证URL格式
function isValidUrl(string) {
    if (!string || !string.trim()) {
        return false;
    }
    try {
        const url = new URL(string.trim());
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
        return false;
    }
}

// 显示消息提示
function showMessage(message, type = 'info', containerId = 'message-container') {
    let container = document.getElementById(containerId);
    if (!container) {
        container = document.createElement('div');
        container.id = containerId;
        container.className = 'message-container';
        document.body.appendChild(container);
    }
    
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
            if (messageEl.parentNode) {
            messageEl.remove();
            }
        }, 300);
    }, 3000);
}

// 设置加载状态
function setLoadingState(elementId, isLoading, loadingText = '加载中...') {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    if (isLoading) {
        element.disabled = true;
        element.dataset.originalText = element.textContent;
        element.innerHTML = `<span class="loading-spinner-small"></span> ${loadingText}`;
    } else {
        element.disabled = false;
        element.innerHTML = element.dataset.originalText || '';
    }
}

// =================== 模式状态管理 ===================
let currentMode = null; // 'edit' | 'delete' | null
let selectedAwardIds = new Set();

// =================== 切换编辑模式 ===================
function toggleEditMode() {
    if (currentMode === 'edit') {
        cancelMode();
    } else {
        currentMode = 'edit';
        selectedAwardIds.clear();
        updateModeUI();
        loadAwards();
    }
}

// =================== 切换删除模式 ===================
function toggleDeleteMode() {
    if (currentMode === 'delete') {
        cancelMode();
    } else {
        currentMode = 'delete';
        selectedAwardIds.clear();
        updateModeUI();
        loadAwards();
    }
}

// =================== 取消模式 ===================
function cancelMode() {
    currentMode = null;
    selectedAwardIds.clear();
    updateModeUI();
    loadAwards();
}

// =================== 更新模式UI ===================
function updateModeUI() {
    const editBtn = document.getElementById('editModeBtn');
    const deleteBtn = document.getElementById('deleteModeBtn');
    const cancelBtn = document.getElementById('cancelModeBtn');
    const selectedCount = document.getElementById('selectedCount');
    const confirmEditBtn = document.getElementById('confirmEditBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    
    if (!editBtn || !deleteBtn || !cancelBtn) return;
    
    if (currentMode === 'edit') {
        editBtn.classList.add('active');
        deleteBtn.classList.remove('active');
        if (cancelBtn) cancelBtn.style.display = 'inline-block';
        if (selectedCount) selectedCount.textContent = selectedAwardIds.size > 0 ? `已选择 ${selectedAwardIds.size} 项` : '';
        if (confirmEditBtn) confirmEditBtn.style.display = selectedAwardIds.size > 0 ? 'inline-block' : 'none';
        if (confirmEditBtn) confirmEditBtn.textContent = `✅ 编辑选中项 (${selectedAwardIds.size})`;
        if (confirmDeleteBtn) confirmDeleteBtn.style.display = 'none';
    } else if (currentMode === 'delete') {
        editBtn.classList.remove('active');
        deleteBtn.classList.add('active');
        if (cancelBtn) cancelBtn.style.display = 'inline-block';
        if (selectedCount) selectedCount.textContent = selectedAwardIds.size > 0 ? `已选择 ${selectedAwardIds.size} 项` : '';
        if (confirmDeleteBtn) confirmDeleteBtn.style.display = selectedAwardIds.size > 0 ? 'inline-block' : 'none';
        if (confirmDeleteBtn) confirmDeleteBtn.textContent = `✅ 删除选中项 (${selectedAwardIds.size})`;
        if (confirmEditBtn) confirmEditBtn.style.display = 'none';
    } else {
        editBtn.classList.remove('active');
        deleteBtn.classList.remove('active');
        if (cancelBtn) cancelBtn.style.display = 'none';
        if (selectedCount) selectedCount.textContent = '';
        if (confirmEditBtn) confirmEditBtn.style.display = 'none';
        if (confirmDeleteBtn) confirmDeleteBtn.style.display = 'none';
    }
}

// =================== 切换奖项选择 ===================
function toggleAwardSelection(awardId) {
    if (selectedAwardIds.has(awardId)) {
        selectedAwardIds.delete(awardId);
    } else {
        selectedAwardIds.add(awardId);
    }
    updateModeUI();
}

// =================== 加载竞赛基本信息 ===================
async function loadCompetitionInfo() {
    const competitionId = getCompetitionId();
    if (!competitionId) {
        showMessage('❌ 未找到竞赛ID，请从管理页面进入', 'error');
        return;
    }
    
    try {
        const res = await fetch(`/api/competitions/${competitionId}`, {
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error('加载竞赛信息失败');
        }
        
        const data = await res.json();
        // 处理不同的返回格式：可能是 { competition } 或直接是 competition 对象
        const competition = data.competition || data;
        
        console.log('加载竞赛信息，原始数据:', data);
        console.log('解析后的竞赛对象:', competition);
        console.log('website字段值:', competition.website);
        
        const titleInput = document.getElementById('competitionTitle');
        const descInput = document.getElementById('competitionDescription');
        const websiteInput = document.getElementById('competitionWebsite');
        
        if (titleInput) titleInput.value = competition.title || '';
        if (descInput) descInput.value = competition.description || '';
        if (websiteInput) {
            websiteInput.value = competition.website || '';
            console.log('表单website输入框已设置为:', websiteInput.value);
        }
        
    } catch (err) {
        console.error('加载竞赛信息失败:', err);
        showMessage(`❌ 加载竞赛信息失败：${err.message}`, 'error');
    }
}

// =================== 保存竞赛基本信息 ===================
async function saveCompetitionInfo() {
    const competitionId = getCompetitionId();
    if (!competitionId) {
        showMessage('❌ 未找到竞赛ID', 'error');
        return;
    }
    
    const titleInput = document.getElementById('competitionTitle');
    const descInput = document.getElementById('competitionDescription');
    const websiteInput = document.getElementById('competitionWebsite');
    
    if (!titleInput || !descInput || !websiteInput) {
        showMessage('❌ 页面元素未找到', 'error');
        return;
    }
    
    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const website = websiteInput.value.trim();
    
    if (!title) {
        showMessage('❌ 请输入竞赛标题', 'error');
        return;
    }
    
    // 验证URL格式（如果提供了）
    if (website && !isValidUrl(website)) {
        showMessage('❌ 请输入有效的网址（需要包含 http:// 或 https://）', 'error');
        return;
    }
    
    setLoadingState('saveBasicInfoBtn', true, '保存中...');
    
    try {
        const requestBody = { title, description, website };
        console.log('准备保存竞赛信息，请求体:', requestBody);
        console.log('website字段值:', website, '类型:', typeof website);
        
        const res = await fetch(`/api/competitions/${competitionId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            console.error('保存失败，错误信息:', errorData);
            throw new Error(errorData.message || '保存失败');
        }
        
        const result = await res.json();
        console.log('保存成功，返回的数据:', result);
        console.log('返回的competition对象:', result.competition);
        console.log('返回的competition.website:', result.competition?.website);
        
        // 重新加载竞赛信息以更新表单
        await loadCompetitionInfo();
        
        showMessage('✅ 竞赛信息保存成功！', 'success');
    } catch (err) {
        console.error('保存竞赛信息失败:', err);
        showMessage(`❌ 保存失败：${err.message}`, 'error');
    } finally {
        setLoadingState('saveBasicInfoBtn', false, '💾 保存基本信息');
    }
}

// =================== 排序奖项 ===================
function sortAwards(awards) {
    return awards.sort((a, b) => {
        // 一级排序：年份（降序）
        const yearA = parseInt(a.year) || 0;
        const yearB = parseInt(b.year) || 0;
        if (yearA !== yearB) return yearB - yearA;
        
        // 二级排序：赛道（如果有）
        const trackA = (a.track && a.track.trim()) ? a.track.trim() : '';
        const trackB = (b.track && b.track.trim()) ? b.track.trim() : '';
        if (trackA !== trackB) {
            if (!trackA) return 1;
            if (!trackB) return -1;
            return trackA.localeCompare(trackB);
        }
        
        // 三级排序：级别（国际级 > 国家级 > 省部级）
        const levelOrder = { '国际级': 3, '国家级': 2, '省部级': 1 };
        const levelA = levelOrder[a.level] || 0;
        const levelB = levelOrder[b.level] || 0;
        return levelB - levelA;
    });
}

// =================== 按年份和赛道分组 ===================
function groupAwardsByYearAndTrack(awards) {
    const grouped = {};
    
    awards.forEach(award => {
        const year = award.year || '未知年份';
        const track = (award.track && award.track.trim()) ? award.track.trim() : '未分类';
        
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

// =================== 加载奖项列表 ===================
async function loadAwards() {
    const competitionId = getCompetitionId();
    if (!competitionId) {
        showMessage('❌ 未找到竞赛ID', 'error');
        return;
    }
    
    const awardsList = document.getElementById('awardsList');
    if (!awardsList) {
        console.error('未找到 awardsList 元素');
        showMessage('❌ 页面元素未找到，请刷新页面', 'error');
        return;
    }
    
    awardsList.innerHTML = "<div class='loading-container'><div class='loading-spinner'></div><p>加载奖项数据中...</p></div>";
    
    try {
        const res = await fetch(`/api/competitions/${competitionId}/awards`, {
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error(`加载奖项数据失败: ${res.status} ${res.statusText}`);
        }
        
        let awards = await res.json();
        
        console.log('加载的奖项数据:', awards);
        
        if (!Array.isArray(awards)) {
            console.error('奖项数据不是数组:', awards);
            awardsList.innerHTML = `<p class="error-message">❌ 数据格式错误，请刷新页面重试</p>`;
            return;
        }
        
        if (awards.length === 0) {
            awardsList.innerHTML = `<p class="no-data">暂无奖项，请添加。</p>`;
            return;
        }
        
        // 排序
        awards = sortAwards(awards);
        
        // 分组
        const grouped = groupAwardsByYearAndTrack(awards);
        
        // 渲染
        let html = '';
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
                    const isSelected = selectedAwardIds.has(award.id);
                    const levelClass = award.level === '国际级' ? 'international' : 
                                     (award.level === '国家级' || award.level === '国家级奖项') ? 'national' : 'provincial';
                    
                    html += `
                    <div class="award-card ${isSelected ? 'selected' : ''} ${!award.imageUrl ? 'award-card-no-image' : ''}" data-id="${escapeHTML(award.id)}">
                        ${currentMode ? `
                            <div class="award-checkbox">
                                <input type="checkbox" data-award-id="${escapeHTML(award.id)}" 
                                       ${isSelected ? 'checked' : ''} 
                                       onchange="toggleAwardSelection('${escapeHTML(award.id)}')">
                            </div>
                        ` : ''}
                        ${award.imageUrl ? 
                            `<div class="award-image-container" onclick="openAwardImageModal('${escapeHTML(award.imageUrl)}', '${escapeHTML(award.name || '奖项图片')}')">
                                <img src="${escapeHTML(award.imageUrl)}" alt="${escapeHTML(award.name || '奖项图片')}" class="award-image">
                                <div class="image-zoom-hint">🔍 点击放大查看</div>
                            </div>` : 
                            `<div class="award-image-placeholder">
                                <div class="placeholder-icon">🏆</div>
                                <div class="placeholder-text">荣誉证书</div>
                                <div class="placeholder-decoration"></div>
                            </div>`
                        }
                <div class="award-header">
                            <h3 class="award-title">
                                ${escapeHTML(award.name || '未命名奖项')}
                                <span class="award-level-badge level-${levelClass}">${escapeHTML(award.level || '未注明级别')}</span>
                            </h3>
                </div>
                <div class="award-content">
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
                    </div>`;
                });
                
                if (track !== '未分类') {
                    html += `</div></div>`;
                }
            });
            
            html += `</div></div>`;
        });
        
        awardsList.innerHTML = html;
        
    } catch (err) {
        console.error('加载奖项失败:', err);
        console.error('错误详情:', err.message, err.stack);
        if (awardsList) {
            awardsList.innerHTML = `<p class="error-message">❌ 加载奖项失败：${escapeHTML(err.message)}，请刷新页面重试</p>`;
        }
    }
}

// =================== 编辑选中的奖项 ===================
async function editSelectedAwards() {
    if (selectedAwardIds.size === 0) {
        showMessage('请先选择要编辑的奖项', 'error');
        return;
    }
    
    if (selectedAwardIds.size > 1) {
        showMessage('一次只能编辑一个奖项，请只选择一个', 'error');
        return;
    }
    
    const awardId = Array.from(selectedAwardIds)[0];
    cancelMode();
    await editAwardInCompetitionEdit(awardId);
}

// =================== 删除选中的奖项 ===================
async function deleteSelectedAwards() {
    if (selectedAwardIds.size === 0) {
        showMessage('请先选择要删除的奖项', 'error');
        return;
    }
    
    if (!confirm(`确定要删除选中的 ${selectedAwardIds.size} 个奖项吗？此操作不可恢复。`)) {
        return;
    }
    
    const competitionId = getCompetitionId();
    
    try {
        let successCount = 0;
        let failCount = 0;
        
        for (const awardId of selectedAwardIds) {
            try {
                const res = await fetch(`/api/competitions/${competitionId}/awards/${awardId}`, {
                    method: 'DELETE',
                    credentials: 'include'
                });
                
                if (res.ok) {
                    successCount++;
                } else {
                    failCount++;
                }
            } catch (err) {
                console.error(`删除奖项 ${awardId} 失败:`, err);
                failCount++;
            }
        }
        
        if (failCount === 0) {
            showMessage(`✅ 成功删除 ${successCount} 个奖项`, 'success');
        } else {
            showMessage(`⚠️ 成功删除 ${successCount} 个，失败 ${failCount} 个`, 'error');
        }
        
        cancelMode();
        loadAwards();
    } catch (err) {
        console.error('批量删除失败:', err);
        showMessage(`❌ 删除失败：${err.message}`, 'error');
    }
}

// =================== 编辑奖项（从卡片点击） ===================
async function editAwardInCompetitionEdit(awardId) {
    await openAwardModal(awardId);
}

// =================== 删除奖项（从卡片点击） ===================
async function deleteAwardInCompetitionEdit(awardId) {
    if (!confirm('确定要删除这个奖项吗？此操作不可恢复。')) {
        return;
    }
    
    const competitionId = getCompetitionId();
    if (!competitionId) {
        showMessage('❌ 未找到竞赛ID', 'error');
        return;
    }
    
    try {
        const res = await fetch(`/api/competitions/${competitionId}/awards/${awardId}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || '删除失败');
        }
        
        showMessage('✅ 奖项删除成功！', 'success');
        loadAwards();
    } catch (err) {
        console.error('删除奖项失败:', err);
        showMessage(`❌ 删除失败：${err.message}`, 'error');
    }
}

// =================== 打开奖项编辑模态框 ===================
async function openAwardModal(awardId = null) {
    // 重置表单
    const nameInput = document.getElementById('awardName');
    const yearInput = document.getElementById('awardYear');
    const trackInput = document.getElementById('awardTrack');
    const levelInput = document.getElementById('awardLevel');
    const teamLeaderInput = document.getElementById('awardTeamLeader');
    const membersInput = document.getElementById('awardMembers');
    const imageInput = document.getElementById('awardImage');
    const imagePreview = document.getElementById('imagePreview');
    
    if (nameInput) nameInput.value = '';
    if (yearInput) yearInput.value = '';
    if (trackInput) trackInput.value = '';
    if (levelInput) levelInput.value = '';
    if (teamLeaderInput) teamLeaderInput.value = '';
    if (membersInput) membersInput.value = '';
    if (imageInput) imageInput.value = '';
    if (imagePreview) imagePreview.innerHTML = '';
    
    const modal = document.getElementById('awardModal');
    const modalTitle = document.getElementById('modalTitle');
    const currentAwardId = document.getElementById('currentAwardId');
    const deleteAwardBtn = document.getElementById('deleteAwardBtn');
    
    if (awardId) {
        if (modalTitle) modalTitle.textContent = '编辑奖项';
        if (currentAwardId) currentAwardId.value = awardId;
        if (deleteAwardBtn) deleteAwardBtn.style.display = 'block';
        
        // 加载奖项数据并填充表单
        await loadAwardDataForEdit(awardId);
    } else {
        if (modalTitle) modalTitle.textContent = '添加奖项';
        if (currentAwardId) currentAwardId.value = '';
        if (deleteAwardBtn) deleteAwardBtn.style.display = 'none';
    }
    
    if (modal) modal.style.display = 'flex';
}

// =================== 加载奖项数据用于编辑 ===================
async function loadAwardDataForEdit(awardId) {
    const competitionId = getCompetitionId();
    if (!competitionId) return;
    
    try {
        const res = await fetch(`/api/competitions/${competitionId}/awards/${awardId}`, {
            credentials: 'include'
        });
        if (!res.ok) {
            throw new Error(`Failed to fetch award data: ${res.statusText}`);
        }
        const award = await res.json();
        
        const nameInput = document.getElementById('awardName');
        const yearInput = document.getElementById('awardYear');
        const trackInput = document.getElementById('awardTrack');
        const levelInput = document.getElementById('awardLevel');
        const teamLeaderInput = document.getElementById('awardTeamLeader');
        const membersInput = document.getElementById('awardMembers');
        const imagePreview = document.getElementById('imagePreview');
        
        if (nameInput) nameInput.value = award.name || '';
        if (yearInput) yearInput.value = award.year || '';
        if (trackInput) trackInput.value = award.track || '';
        if (levelInput) levelInput.value = award.level || '';
        if (teamLeaderInput) teamLeaderInput.value = award.teamLeader || '';
        if (membersInput) membersInput.value = award.members || '';
        
        if (imagePreview) {
        if (award.imageUrl) {
                imagePreview.innerHTML = `<img src="${escapeHTML(award.imageUrl)}" alt="奖项图片" style="max-width: 100%; height: auto; display: block; margin-top: 10px;">`;
            } else {
                imagePreview.innerHTML = '';
            }
        }
    } catch (error) {
        console.error('加载奖项数据失败:', error);
        showMessage(`❌ 加载奖项数据失败：${error.message}`, 'error');
        closeAwardModal();
    }
}

// =================== 关闭奖项编辑模态框 ===================
function closeAwardModal() {
    const modal = document.getElementById('awardModal');
    if (modal) modal.style.display = 'none';
}

// =================== 添加奖项 ===================
function addAward() {
    openAwardModal();
}

// =================== 保存奖项 ===================
async function saveAward() {
    const competitionId = getCompetitionId();
    if (!competitionId) {
        showMessage('❌ 未找到竞赛ID', 'error');
        return;
    }
    
    const awardId = document.getElementById('currentAwardId').value;
    const nameInput = document.getElementById('awardName');
    const yearInput = document.getElementById('awardYear');
    const trackInput = document.getElementById('awardTrack');
    const levelInput = document.getElementById('awardLevel');
    const teamLeaderInput = document.getElementById('awardTeamLeader');
    const membersInput = document.getElementById('awardMembers');
    const fileInput = document.getElementById('awardImage');
    
    if (!nameInput || !yearInput || !levelInput) {
        showMessage('❌ 页面元素未找到', 'error');
        return;
    }
    
    const name = nameInput.value.trim();
    const year = yearInput.value.trim();
    const track = trackInput ? trackInput.value.trim() : '';
    const level = levelInput.value;
    const teamLeader = teamLeaderInput ? teamLeaderInput.value.trim() : '';
    const members = membersInput ? membersInput.value.trim() : '';
    
    // 验证必填字段
    if (!name || !year || !level) {
        showMessage('❌ 请填写获奖名称、年份和级别', 'error');
        return;
    }
    
    setLoadingState('saveAwardBtn', true, '保存中...');
    
    try {
        // 创建 FormData，确保所有字段都明确添加，即使为空
        const formData = new FormData();
        
        // 必填字段
        formData.append('name', name || '');
        formData.append('year', year || '');
        formData.append('level', level || '');
        
        // 可选字段
        formData.append('track', track || '');
        formData.append('teamLeader', teamLeader || '');
        formData.append('members', members || '');
        
        // 图片文件（可选）
        if (fileInput && fileInput.files && fileInput.files[0]) {
            formData.append('image', fileInput.files[0]);
        }
        
        const url = awardId ? `/api/competitions/${competitionId}/awards/${awardId}` : `/api/competitions/${competitionId}/awards`;
        const method = awardId ? 'PUT' : 'POST';
        
        const res = await fetch(url, {
            method: method,
            body: formData,
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || `保存奖项失败: ${res.statusText}`);
        }
        
        showMessage('✅ 奖项保存成功！', 'success');
        closeAwardModal();
        loadAwards();
    } catch (error) {
        console.error('保存奖项失败:', error);
        showMessage(`❌ 保存奖项失败: ${error.message}`, 'error');
    } finally {
        setLoadingState('saveAwardBtn', false, '保存');
    }
}

// =================== 删除奖项（从模态框） ===================
async function deleteAward() {
    const competitionId = getCompetitionId();
    if (!competitionId) {
        showMessage('❌ 未找到竞赛ID', 'error');
        return;
    }
    
    const awardId = document.getElementById('currentAwardId').value;
    if (!awardId) {
        showMessage('❌ 未找到奖项ID', 'error');
        return;
    }
    
    if (!confirm('确定要删除这个奖项吗？此操作不可恢复。')) {
        return;
    }
    
    try {
        const res = await fetch(`/api/competitions/${competitionId}/awards/${awardId}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.message || '删除失败');
        }
        
        showMessage('✅ 奖项删除成功！', 'success');
        closeAwardModal();
        loadAwards();
    } catch (err) {
        console.error('删除奖项失败:', err);
        showMessage(`❌ 删除失败：${err.message}`, 'error');
    }
}

// =================== 设置图片预览 ===================
function setupImagePreview() {
    const imageInput = document.getElementById('awardImage');
    const imagePreview = document.getElementById('imagePreview');
    
    if (!imageInput || !imagePreview) return;
    
    imageInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                imagePreview.innerHTML = `<img src="${e.target.result}" alt="预览图片" style="max-width: 100%; height: auto; display: block; margin-top: 10px;">`;
            };
            reader.readAsDataURL(file);
        } else {
            imagePreview.innerHTML = '';
        }
    });
}

// =================== 返回管理页面 ===================
function backToAdmin() {
    window.location.href = 'admin.html';
}

// =================== 退出登录 ===================
function logout() {
    if (confirm('确定要退出登录吗？')) {
        localStorage.removeItem('adminLoggedIn');
        window.location.href = 'admin-login.html';
    }
}

// =================== 初始化页面 ===================
function init() {
    console.log('开始初始化 competition-edit 页面...');
    
    const competitionId = getCompetitionId();
    if (!competitionId) {
        showMessage('❌ 未找到竞赛ID，请从管理页面进入', 'error');
        console.error('未找到竞赛ID');
        return;
    }
    
    console.log('竞赛ID:', competitionId);
    
    // 加载数据
    loadCompetitionInfo();
    loadAwards();
    
    // 设置图片预览
    setupImagePreview();
    
    // 绑定事件 - 添加安全检查
    const saveBasicInfoBtn = document.getElementById('saveBasicInfoBtn');
    const addAwardBtn = document.getElementById('addAwardBtn');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const saveAwardBtn = document.getElementById('saveAwardBtn');
    const deleteAwardBtn = document.getElementById('deleteAwardBtn');
    const backToAdminBtn = document.getElementById('backToAdminBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (saveBasicInfoBtn) {
        saveBasicInfoBtn.addEventListener('click', saveCompetitionInfo);
    } else {
        console.error('未找到 saveBasicInfoBtn');
    }
    
    if (addAwardBtn) {
        addAwardBtn.addEventListener('click', addAward);
    } else {
        console.error('未找到 addAwardBtn');
    }
    
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeAwardModal);
    } else {
        console.error('未找到 closeModalBtn');
    }
    
    if (saveAwardBtn) {
        saveAwardBtn.addEventListener('click', saveAward);
    } else {
        console.error('未找到 saveAwardBtn');
    }
    
    if (deleteAwardBtn) {
        deleteAwardBtn.addEventListener('click', deleteAward);
    } else {
        console.error('未找到 deleteAwardBtn');
    }
    
    if (backToAdminBtn) {
        backToAdminBtn.addEventListener('click', backToAdmin);
    } else {
        console.error('未找到 backToAdminBtn');
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    } else {
        console.error('未找到 logoutBtn');
        }
    
    // ESC键关闭模态框
    window.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
            closeAwardModal();
        }
    });
    
    console.log('初始化完成');
}

// =================== 页面加载完成后初始化 ===================
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    // DOM已经加载完成
    init();
}

// =================== 图片放大查看功能 ===================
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

// =================== 导出函数到全局，供HTML直接调用 ===================
window.editAwardInCompetitionEdit = editAwardInCompetitionEdit;
window.deleteAwardInCompetitionEdit = deleteAwardInCompetitionEdit;
window.toggleEditMode = toggleEditMode;
window.toggleDeleteMode = toggleDeleteMode;
window.cancelMode = cancelMode;
window.toggleAwardSelection = toggleAwardSelection;
window.editSelectedAwards = editSelectedAwards;
window.deleteSelectedAwards = deleteSelectedAwards;
window.openAwardImageModal = openAwardImageModal;
window.closeAwardImageModal = closeAwardImageModal;
