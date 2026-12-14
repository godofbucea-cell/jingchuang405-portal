import { Link, useLocation } from 'react-router-dom';

const NAV = [
  { path: '/', label: '首页' },
  { path: '/about', label: '关于我们' },
  { path: '/members', label: '团队成员' },
  { path: '/projects', label: '项目与机器人' },
  { path: '/awards', label: '赛事与荣誉' },
  { path: '/tutorials', label: '教程与资源' },
  { path: '/news', label: '新闻与动态' },
  { path: '/contact', label: '联系我们' },
];

export default function SiteLayout({ children, adminPath = '/admin/login' }) {
  const location = useLocation();
  const current = location.pathname.startsWith('/news/') ? '/news' : location.pathname;

  return (
    <div className="page-wrapper">
      <header className="navbar">
        <div className="logo">工程实践创新中心 · 精创405工作室</div>
        <nav className="nav-menu">
          <ul>
            {NAV.map((item) => (
              <li key={item.path}>
                <Link to={item.path} className={current === item.path ? 'active' : ''}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link to={adminPath} className="admin-btn">
          管理员登录
        </Link>
      </header>

      {children}

      <footer>
        <p>工程实践创新中心精创405竞赛工作室 | 计231 甘立发 制</p>
      </footer>
    </div>
  );
}
