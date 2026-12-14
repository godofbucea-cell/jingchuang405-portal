import { useEffect, useState } from 'react';
import { api } from '../api/client';

const emptyForm = { title: '', targetDate: '', description: '' };

export default function CountdownsPanel({ notify }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.countdowns();
      setList(res.data || []);
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.targetDate) return notify('标题和时间必填');
    try {
      if (editId) {
        await api.updateCountdown(editId, form);
        notify('已更新');
      } else {
        await api.addCountdown(form);
        notify('已添加');
      }
      setForm(emptyForm);
      setEditId(null);
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  const startEdit = (item) => {
    setEditId(item.id);
    setForm({
      title: item.title || '',
      targetDate: item.targetDate || '',
      description: item.description || '',
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('确定删除？')) return;
    try {
      await api.deleteCountdown(id);
      notify('已删除');
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div className="adm-panel">
      <form className="adm-stack-form" onSubmit={handleSubmit}>
        <input placeholder="竞赛名称" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input
          type="datetime-local"
          value={form.targetDate}
          onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
        />
        <input
          placeholder="描述（可选）"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <div className="adm-form-actions">
          <button type="submit">{editId ? '保存修改' : '添加倒计时'}</button>
          {editId && (
            <button
              type="button"
              className="adm-btn-secondary"
              onClick={() => {
                setEditId(null);
                setForm(emptyForm);
              }}
            >
              取消编辑
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p className="adm-muted">加载中…</p>
      ) : (
        <div className="adm-list">
          {list.map((c) => (
            <div key={c.id} className="adm-list-row">
              <div>
                <strong>{c.title}</strong>
                <p className="adm-muted">{c.targetDate}</p>
                {c.description && <p className="adm-muted">{c.description}</p>}
              </div>
              <div className="adm-row-actions">
                <button type="button" className="adm-btn-secondary-sm" onClick={() => startEdit(c)}>
                  编辑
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
