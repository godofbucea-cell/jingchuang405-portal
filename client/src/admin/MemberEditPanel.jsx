import { useEffect, useState } from 'react';
import { api } from '../api/client';

const LEVELS = ['', '国际级', '国家级', '省部级'];

function normalizeAwards(raw) {
  return (raw || []).map((a) => {
    if (typeof a === 'string') return { text: a, role: '', level: '' };
    return { text: a.text || '', role: a.role || '', level: a.level || '' };
  });
}

export default function MemberEditPanel({ memberId, onBack, notify }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState('/img/default-avatar.png');
  const [avatarFile, setAvatarFile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    class: '',
    role: '',
    category: '',
    generation: '',
    resume: '',
  });
  const [awards, setAwards] = useState([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const m = await api.getMember(memberId);
        setForm({
          name: m.name || '',
          class: m.class || '',
          role: m.role || '',
          category: m.category || '',
          generation: m.generation != null ? String(m.generation) : '',
          resume: m.resume || '',
        });
        setAwards(normalizeAwards(m.awards));
        setAvatarPreview(m.avatar || '/img/default-avatar.png');
      } catch (err) {
        notify(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [memberId]);

  const handleAvatar = (file) => {
    if (!file) return;
    setAvatarFile(file);
    setRemoveAvatar(false);
    const reader = new FileReader();
    reader.onload = (e) => setAvatarPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const clearAvatar = () => {
    setAvatarFile(null);
    setRemoveAvatar(true);
    setAvatarPreview('/img/default-avatar.png');
  };

  const updateAward = (index, field, value) => {
    setAwards((prev) => prev.map((a, i) => (i === index ? { ...a, [field]: value } : a)));
  };

  const addAward = () => setAwards((prev) => [...prev, { text: '', role: '', level: '' }]);
  const removeAward = (index) => setAwards((prev) => prev.filter((_, i) => i !== index));

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('class', form.class.trim());
    fd.append('role', form.role.trim());
    fd.append('category', form.category.trim());
    fd.append('generation', form.generation.trim());
    fd.append('resume', form.resume.trim());
    fd.append('awards', JSON.stringify(awards));
    if (removeAvatar) fd.append('avatar', 'remove');
    else if (avatarFile) fd.append('avatar', avatarFile);

    setSaving(true);
    try {
      await api.updateMember(memberId, fd);
      notify('成员信息已保存');
      setRemoveAvatar(false);
      setAvatarFile(null);
    } catch (err) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="adm-muted">加载成员信息…</p>;

  return (
    <div className="adm-edit">
      <button type="button" className="adm-back-btn" onClick={onBack}>
        ← 返回成员列表
      </button>

      <form className="adm-panel adm-member-edit" onSubmit={handleSave}>
        <div className="adm-member-edit-grid">
          <div className="adm-member-edit-left">
            <div className="adm-avatar-upload">
              <img src={avatarPreview} alt="头像" className="adm-avatar-lg" />
              <input type="file" accept="image/*" onChange={(e) => handleAvatar(e.target.files?.[0])} />
              <button type="button" className="adm-btn-danger-sm" onClick={clearAvatar}>
                移除头像
              </button>
            </div>
            <label>
              姓名
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label>
              班级
              <input value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })} />
            </label>
            <label>
              职位
              <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
            </label>
            <label>
              分区
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </label>
            <label>
              负责人代数
              <input
                value={form.generation}
                onChange={(e) => setForm({ ...form, generation: e.target.value })}
              />
            </label>
          </div>

          <div className="adm-member-edit-right">
            <label>
              个人简介
              <textarea
                rows={6}
                value={form.resume}
                onChange={(e) => setForm({ ...form, resume: e.target.value })}
                placeholder="学习方向、研究兴趣、主要职责等"
              />
            </label>

            <div className="adm-award-fields">
              <div className="adm-panel-toolbar">
                <strong>获奖经历</strong>
                <button type="button" className="adm-btn-secondary-sm" onClick={addAward}>
                  + 添加荣誉
                </button>
              </div>
              {awards.map((a, i) => (
                <div key={i} className="adm-award-row">
                  <input
                    placeholder="获奖信息"
                    value={a.text}
                    onChange={(e) => updateAward(i, 'text', e.target.value)}
                  />
                  <input
                    placeholder="身份（队长/队员）"
                    value={a.role}
                    onChange={(e) => updateAward(i, 'role', e.target.value)}
                  />
                  <select value={a.level} onChange={(e) => updateAward(i, 'level', e.target.value)}>
                    {LEVELS.map((l) => (
                      <option key={l || 'empty'} value={l}>
                        {l || '级别（可选）'}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="adm-btn-danger-sm" onClick={() => removeAward(i)}>
                    删
                  </button>
                </div>
              ))}
            </div>

            <button type="submit" className="adm-btn-primary" disabled={saving}>
              {saving ? '保存中…' : '保存修改'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
