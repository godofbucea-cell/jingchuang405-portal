import { useEffect, useState } from 'react';
import { api } from '../api/client';

const emptyForm = {
  title: '',
  summary: '',
  content: '',
  publishDate: new Date().toISOString().slice(0, 10),
  image: null,
};

export default function NewsPanel({ notify }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.news();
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

  const resetForm = () => {
    setForm({ ...emptyForm, publishDate: new Date().toISOString().slice(0, 10) });
    setEditId(null);
    setShowForm(false);
  };

  const startCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const startEdit = async (id) => {
    try {
      const item = await api.getNews(id);
      setEditId(id);
      setForm({
        title: item.title || '',
        summary: item.summary || '',
        content: (item.content || item.richContent || '').replace(/<[^>]*>/g, ''),
        publishDate: item.publishDate || new Date().toISOString().slice(0, 10),
        image: null,
      });
      setShowForm(true);
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      notify('标题和正文不能为空');
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('summary', form.summary.trim());
    fd.append('content', form.content.trim());
    fd.append('publishDate', form.publishDate);
    if (form.image) fd.append('image', form.image);

    setSaving(true);
    try {
      if (editId) {
        await api.updateNews(editId, fd);
        notify('新闻已更新');
      } else {
        await api.addNews(fd);
        notify('新闻已发布');
      }
      resetForm();
      await load();
    } catch (err) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('确定删除这条新闻？')) return;
    try {
      await api.deleteNews(id);
      notify('已删除');
      if (editId === id) resetForm();
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div className="adm-panel">
      <div className="adm-panel-toolbar">
        <p className="adm-muted">发布工作室动态，支持封面图上传</p>
        <button type="button" className="adm-btn-primary" onClick={startCreate}>
          + 发布新闻
        </button>
      </div>

      {showForm && (
        <form className="adm-form-block" onSubmit={handleSubmit}>
          <h3>{editId ? '编辑新闻' : '新建新闻'}</h3>
          <input
            placeholder="标题 *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <input
            placeholder="摘要（可选，留空自动生成）"
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
          />
          <input
            type="date"
            value={form.publishDate}
            onChange={(e) => setForm({ ...form, publishDate: e.target.value })}
          />
          <textarea
            rows={8}
            placeholder="正文内容 *"
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
          />
          <label className="adm-file-label">
            封面图（可选）
            <input type="file" accept="image/*" onChange={(e) => setForm({ ...form, image: e.target.files?.[0] || null })} />
          </label>
          <div className="adm-form-actions">
            <button type="submit" disabled={saving}>
              {saving ? '保存中…' : editId ? '保存修改' : '发布'}
            </button>
            <button type="button" className="adm-btn-secondary" onClick={resetForm}>
              取消
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="adm-muted">加载中…</p>
      ) : list.length === 0 ? (
        <p className="adm-muted">暂无新闻，点击「发布新闻」添加</p>
      ) : (
        <div className="adm-list">
          {list.map((item) => (
            <div key={item.id} className="adm-list-row">
              <div className="adm-news-row">
                {(item.coverImageUrl || item.imageUrl) && (
                  <img src={item.coverImageUrl || item.imageUrl} alt="" className="adm-news-thumb" />
                )}
                <div>
                  <strong>{item.title}</strong>
                  <p className="adm-muted">{item.publishDate || item.createdAt?.slice(0, 10)}</p>
                  {item.summary && <p className="adm-news-summary">{item.summary}</p>}
                </div>
              </div>
              <div className="adm-row-actions">
                <a href={`/news/${item.id}`} target="_blank" rel="noreferrer" className="adm-btn-link">
                  预览
                </a>
                <button type="button" className="adm-btn-secondary-sm" onClick={() => startEdit(item.id)}>
                  编辑
                </button>
                <button type="button" className="adm-btn-danger-sm" onClick={() => handleDelete(item.id)}>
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
