import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function CompetitionsPanel({ notify, onEdit }) {
  const [list, setList] = useState([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.competitions();
      setList(Array.isArray(data) ? data : []);
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return notify('请输入竞赛名称');
    try {
      await api.addCompetition(title.trim());
      setTitle('');
      notify('竞赛已添加');
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('确定删除该竞赛？')) return;
    try {
      await api.deleteCompetition(id);
      notify('已删除');
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div className="adm-panel">
      <div className="adm-panel-toolbar">
        <p className="adm-muted">管理竞赛项目，奖项详情请在编辑页维护</p>
      </div>
      <form className="adm-inline-form" onSubmit={handleAdd}>
        <input placeholder="竞赛名称" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit">添加竞赛</button>
      </form>

      {loading ? (
        <p className="adm-muted">加载中…</p>
      ) : list.length === 0 ? (
        <p className="adm-muted">暂无竞赛</p>
      ) : (
        <div className="adm-list">
          {list.map((c) => (
            <div key={c.id} className="adm-list-row">
              <div>
                <strong>{c.title}</strong>
                <p className="adm-muted">奖项 {c.awards?.length || 0} 项</p>
              </div>
              <div className="adm-row-actions">
                <button type="button" className="adm-btn-secondary-sm" onClick={() => onEdit(c.id)}>
                  编辑奖项
                </button>
                <button type="button" className="adm-btn-danger-sm" onClick={() => handleDelete(c.id)}>
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
