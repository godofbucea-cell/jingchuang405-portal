import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SiteLayout from './SiteLayout';

/** 路由切换时清理 legacy 脚本留在 body 上的全屏遮罩，避免页面被盖住 */
function cleanupLegacyOverlays() {
  document
    .querySelectorAll('.member-modal, #awardImageModal, .award-image-modal')
    .forEach((el) => el.remove());
}

export default function PublicLayout() {
  const location = useLocation();

  useEffect(() => {
    cleanupLegacyOverlays();
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <SiteLayout>
      <Outlet />
    </SiteLayout>
  );
}
