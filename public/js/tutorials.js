function switchTutorialSection(section) {
    // 隐藏所有内容区域
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(sec => {
        sec.classList.remove('active');
    });
    
    // 显示选中的内容区域
    const targetSection = document.getElementById(section + 'Section');
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // 更新导航链接状态
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.dataset.section === section) {
            link.classList.add('active');
        }
    });
    
    // 平滑滚动到顶部
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', () => {
    switchTutorialSection('downloads');
});

window.switchTutorialSection = switchTutorialSection;
window.initTutorialsPage = () => switchTutorialSection('downloads');




