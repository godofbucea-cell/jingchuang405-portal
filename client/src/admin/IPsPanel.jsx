import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function IPsPanel({ notify, onEdit, onAdd }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.ips();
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

  const handleDelete = async (id) => {
    if (!window.confirm('确定删除？')) return;
    try {
      await api.deleteIp(id);
      notify('已删除');
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div className="adm-panel">
      <div className="adm-panel-toolbar">
        <p className="adm-muted">管理专利与软件著作权</p>
        <button type="button" className="adm-btn-primary" onClick={onAdd}>
          + 添加记录
        </button>
      </div>
      {loading ? (
        <p className="adm-muted">加载中…</p>
      ) : list.length === 0 ? (
        <p className="adm-muted">暂无记录</p>
      ) : (
        <div className="adm-list">
          {list.map((ip) => (
            <div key={ip.id} className="adm-list-row">
              <div>
                <strong>{ip.title || ip.name}</strong>
                <p className="adm-muted">{ip.type || ip.category}</p>
              </div>
              <div className="adm-row-actions">
                <button type="button" className="adm-btn-secondary-sm" onClick={() => onEdit(ip.id)}>
                  编辑
                </button>
                <button type="button" className="adm-btn-danger-sm" onClick={() => handleDelete(ip.id)}>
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
