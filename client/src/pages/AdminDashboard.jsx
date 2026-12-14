import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import MembersPanel from '../admin/MembersPanel';
import CompetitionsPanel from '../admin/CompetitionsPanel';
import CountdownsPanel from '../admin/CountdownsPanel';
import MessagesPanel from '../admin/MessagesPanel';
import IPsPanel from '../admin/IPsPanel';
import NewsPanel from '../admin/NewsPanel';
import CompetitionEditPanel from '../admin/CompetitionEditPanel';
import MemberEditPanel from '../admin/MemberEditPanel';
import IPEditPanel from '../admin/IPEditPanel';

const SECTIONS = [
  { id: 'members', label: '团队成员' },
  { id: 'competitions', label: '竞赛奖项' },
  { id: 'news', label: '新闻动态' },
  { id: 'countdowns', label: '竞赛倒计时' },
  { id: 'messages', label: '留言管理' },
  { id: 'ips', label: '专利软著' },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState('members');
  const [editor, setEditor] = useState(null);
  const [toast, setToast] = useState('');
  const [backingUp, setBackingUp] = useState(false);

  const notify = useCallback((msg) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3000);
  }, []);

  const openEditor = (type, id) => setEditor({ type, id });
  const closeEditor = () => setEditor(null);

  const switchSection = (id) => {
    setSection(id);
    setEditor(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const res = await api.backupDatabase();
      if (!res.ok) throw new Error('备份失败');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `database-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('数据已导出到本地');
    } catch (err) {
      notify(err.message);
    } finally {
      setBackingUp(false);
    }
  };

  const current = SECTIONS.find((s) => s.id === section) || SECTIONS[0];

  const editorTitle = editor
    ? {
        competition: '编辑竞赛',
        member: '编辑成员',
        ip: editor.id === 'new' ? '添加专利/软著' : '编辑专利/软著',
      }[editor.type]
    : null;

  const renderMain = () => {
    if (editor?.type === 'competition') {
      return (
        <CompetitionEditPanel competitionId={editor.id} onBack={closeEditor} notify={notify} />
      );
    }
    if (editor?.type === 'member') {
      return <MemberEditPanel memberId={editor.id} onBack={closeEditor} notify={notify} />;
    }
    if (editor?.type === 'ip') {
      return <IPEditPanel ipId={editor.id} onBack={closeEditor} notify={notify} />;
    }

    switch (section) {
      case 'members':
        return <MembersPanel notify={notify} onEdit={(id) => openEditor('member', id)} />;
      case 'competitions':
        return (
          <CompetitionsPanel notify={notify} onEdit={(id) => openEditor('competition', id)} />
        );
      case 'news':
        return <NewsPanel notify={notify} />;
      case 'countdowns':
        return <CountdownsPanel notify={notify} />;
      case 'messages':
        return <MessagesPanel notify={notify} />;
      case 'ips':
        return (
          <IPsPanel
            notify={notify}
            onEdit={(id) => openEditor('ip', id)}
            onAdd={() => openEditor('ip', 'new')}
          />
        );
      default:
        return <MembersPanel notify={notify} onEdit={(id) => openEditor('member', id)} />;
    }
  };

  return (
    <div className="adm-app">
      <header className="adm-header">
        <div className="adm-header-logo">工程实践创新中心 · 精创405工作室</div>
        <nav className="adm-header-nav">
          <ul>
            <li>
              <Link to="/">返回首页</Link>
            </li>
            <li>
              <span className="adm-active">管理员控制台</span>
            </li>
          </ul>
        </nav>
        <button type="button" className="adm-btn-logout" onClick={handleLogout}>
          退出登录
        </button>
      </header>

      <div className="adm-layout">
        <aside className="adm-sidebar">
          <h2 className="adm-sidebar-title">控制台</h2>
          <nav className="adm-sidebar-nav" aria-label="管理菜单">
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`adm-sidebar-link${section === item.id && !editor ? ' adm-active' : ''}`}
                onClick={() => switchSection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="adm-sidebar-footer">
            <button
              type="button"
              className="adm-btn-secondary adm-btn-block"
              onClick={handleBackup}
              disabled={backingUp}
            >
              {backingUp ? '导出中…' : '导出数据备份'}
            </button>
            {user?.username && <p className="adm-sidebar-user">当前用户：{user.username}</p>}
          </div>
        </aside>

        <main className="adm-main">
          <div className="adm-main-head">
            <h1 className="adm-main-title">{editorTitle || current.label}</h1>
          </div>
          {renderMain()}
        </main>
      </div>

      {toast && <div className="adm-toast">{toast}</div>}
    </div>
  );
}
