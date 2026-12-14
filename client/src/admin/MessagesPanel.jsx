import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function MessagesPanel({ notify }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.messages();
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

  const toggleRead = async (id, read) => {
    try {
      await api.toggleMessage(id, !read);
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('确定删除留言？')) return;
    try {
      await api.deleteMessage(id);
      notify('已删除');
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div className="adm-panel">
      {loading ? (
        <p className="adm-muted">加载中…</p>
      ) : list.length === 0 ? (
        <p className="adm-muted">暂无留言</p>
      ) : (
        <div className="adm-list">
          {list.map((m) => (
            <div key={m.id} className={`adm-list-row${m.read ? '' : ' adm-unread'}`}>
              <div>
                <strong>
                  {m.name} · {m.email || m.contact}
                </strong>
                <p>{m.message || m.content}</p>
                <p className="adm-muted">{m.createdAt?.slice(0, 19).replace('T', ' ')}</p>
              </div>
              <div className="adm-row-actions">
                <button type="button" className="adm-btn-secondary-sm" onClick={() => toggleRead(m.id, m.read)}>
                  {m.read ? '标为未读' : '标为已读'}
                </button>
                <button type="button" className="adm-btn-danger-sm" onClick={() => handleDelete(m.id)}>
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
