import { useEffect, useState } from 'react';
import { api } from '../api/client';

const emptyForm = {
  type: 'copyright',
  name: '',
  number: '',
  authors: '',
  date: new Date().toISOString().slice(0, 10),
  status: '已授权',
  patentType: '发明专利',
  image: null,
};

export default function IPEditPanel({ ipId, onBack, notify }) {
  const isNew = !ipId || ipId === 'new';
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    if (isNew) return;
    (async () => {
      setLoading(true);
      try {
        const ip = await api.getIp(ipId);
        setForm({
          type: ip.type || 'copyright',
          name: ip.name || '',
          number: ip.number || '',
          authors: ip.authors || '',
          date: ip.date || '',
          status: ip.status || '已授权',
          patentType: ip.patentType || '发明专利',
          image: null,
        });
        setImagePreview(ip.imageUrl || null);
      } catch (err) {
        notify(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [ipId, isNew]);

  const handleImage = (file) => {
    if (!file) return;
    setForm((f) => ({ ...f, image: file }));
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return notify('名称不能为空');

    const fd = new FormData();
    fd.append('type', form.type);
    fd.append('name', form.name.trim());
    fd.append('number', form.number.trim());
    fd.append('authors', form.authors.trim());
    fd.append('date', form.date);
    fd.append('status', form.status);
    if (form.type === 'patent') fd.append('patentType', form.patentType);
    if (form.image) fd.append('image', form.image);

    setSaving(true);
    try {
      if (isNew) {
        await api.addIp(fd);
        notify('已添加');
      } else {
        await api.updateIp(ipId, fd);
        notify('已保存');
      }
      onBack();
    } catch (err) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="adm-muted">加载中…</p>;

  return (
    <div className="adm-edit">
      <button type="button" className="adm-back-btn" onClick={onBack}>
        ← 返回专利软著列表
      </button>

      <form className="adm-panel adm-stack-form" onSubmit={handleSubmit}>
        <h3>{isNew ? '添加专利/软著' : '编辑专利/软著'}</h3>

        <label>
          类型 *
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            disabled={!isNew}
          >
            <option value="copyright">软件著作权</option>
            <option value="patent">专利</option>
          </select>
        </label>

        <input
          placeholder="名称 *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          placeholder={form.type === 'patent' ? '专利号' : '登记号'}
          value={form.number}
          onChange={(e) => setForm({ ...form, number: e.target.value })}
        />
        <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <textarea
          rows={2}
          placeholder="作者/开发者（逗号分隔）"
          value={form.authors}
          onChange={(e) => setForm({ ...form, authors: e.target.value })}
        />
        <input
          placeholder="状态（如：已授权、实审中）"
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
        />

        {form.type === 'patent' && (
          <select value={form.patentType} onChange={(e) => setForm({ ...form, patentType: e.target.value })}>
            <option value="发明专利">发明专利</option>
            <option value="实用新型">实用新型</option>
            <option value="外观设计">外观设计</option>
          </select>
        )}

        <label className="adm-file-label">
          证书图片
          {imagePreview && <img src={imagePreview} alt="" className="adm-preview-img" />}
          <input type="file" accept="image/*" onChange={(e) => handleImage(e.target.files?.[0])} />
        </label>

        <div className="adm-form-actions">
          <button type="submit" disabled={saving}>
            {saving ? '保存中…' : isNew ? '添加' : '保存'}
          </button>
          <button type="button" className="adm-btn-secondary" onClick={onBack}>
            取消
          </button>
        </div>
      </form>
    </div>
  );
}
