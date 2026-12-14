import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';

const CATEGORIES = [
  { id: '指导老师', color: '#8b9cb8' },
  { id: '学生负责人', color: '#c4a35a' },
  { id: '核心成员', color: '#00c6ff' },
];

const emptyForm = {
  name: '',
  role: '',
  category: '核心成员',
  class: '',
  generation: '',
  avatar: null,
};

function getInitials(name) {
  if (!name) return '?';
  return name.trim().slice(0, 1).toUpperCase();
}

function Avatar({ src, name, size = 'md' }) {
  const [err, setErr] = useState(false);
  const showImg = src && !err;
  return (
    <div className={`adm-mem-avatar adm-mem-avatar--${size}`} aria-hidden>
      {showImg ? (
        <img src={src} alt={name} onError={() => setErr(true)} />
      ) : (
        <span className="adm-mem-avatar-fallback">{getInitials(name)}</span>
      )}
    </div>
  );
}

function MemberCard({ member, onEdit, onDelete }) {
  const catMeta = CATEGORIES.find((c) => c.id === member.category);
  return (
    <article className="adm-mem-card">
      <div className="adm-mem-card-top">
        <Avatar src={member.avatar} name={member.name} size="lg" />
        <div className="adm-mem-card-meta">
          <h4 className="adm-mem-name">{member.name}</h4>
          <p className="adm-mem-role">{member.role}</p>
          <div className="adm-mem-tags">
            <span className="adm-mem-tag" style={{ '--tag-color': catMeta?.color }}>
              {member.category}
            </span>
            {member.class && <span className="adm-mem-tag adm-mem-tag--muted">{member.class}</span>}
            {member.generation ? (
              <span className="adm-mem-tag adm-mem-tag--muted">第 {member.generation} 届</span>
            ) : null}
          </div>
        </div>
      </div>
      {member.resume && <p className="adm-mem-bio">{member.resume.slice(0, 72)}{member.resume.length > 72 ? '…' : ''}</p>}
      <div className="adm-mem-card-actions">
        <button type="button" className="adm-mem-btn adm-mem-btn--primary" onClick={() => onEdit(member.id)}>
          编辑资料
        </button>
        <button type="button" className="adm-mem-btn adm-mem-btn--ghost" onClick={() => onDelete(member.id)}>
          删除
        </button>
      </div>
    </article>
  );
}

export default function MembersPanel({ notify, onEdit }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('全部');
  const [form, setForm] = useState(emptyForm);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const fileRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.members();
      setMembers(Array.isArray(data) ? data : []);
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const total = members.length;
    const byCat = CATEGORIES.reduce((acc, c) => {
      acc[c.id] = members.filter((m) => m.category === c.id).length;
      return acc;
    }, {});
    return { total, byCat };
  }, [members]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      const matchCat = activeCat === '全部' || m.category === activeCat;
      const matchQ =
        !q ||
        [m.name, m.role, m.class, m.category].some((f) => String(f || '').toLowerCase().includes(q));
      return matchCat && matchQ;
    });
  }, [members, query, activeCat]);

  const grouped = CATEGORIES.map((c) => ({
    ...c,
    list: filtered.filter((m) => m.category === c.id),
  })).filter((g) => activeCat === '全部' || g.id === activeCat);

  const handleAvatarPick = (file) => {
    if (!file) return;
    setForm((f) => ({ ...f, avatar: file }));
    const reader = new FileReader();
    reader.onload = (e) => setAvatarPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setForm(emptyForm);
    setAvatarPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.role.trim()) {
      notify('姓名和职务不能为空');
      return;
    }
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('role', form.role.trim());
    fd.append('category', form.category);
    if (form.class) fd.append('class', form.class.trim());
    if (form.category === '学生负责人') fd.append('generation', form.generation);
    if (form.avatar) fd.append('avatar', form.avatar);

    setSubmitting(true);
    try {
      await api.addMember(fd);
      notify('成员添加成功');
      resetForm();
      setShowForm(false);
      await load();
    } catch (err) {
      notify(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('确定删除该成员？')) return;
    try {
      await api.deleteMember(id);
      notify('已删除');
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div className="adm-mem">
      {/* 统计概览 */}
      <div className="adm-mem-stats">
        <div className="adm-mem-stat adm-mem-stat--main">
          <span className="adm-mem-stat-num">{stats.total}</span>
          <span className="adm-mem-stat-label">团队成员</span>
        </div>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`adm-mem-stat${activeCat === c.id ? ' adm-mem-stat--active' : ''}`}
            onClick={() => setActiveCat(activeCat === c.id ? '全部' : c.id)}
            style={{ '--stat-color': c.color }}
          >
            <span className="adm-mem-stat-num">{stats.byCat[c.id] || 0}</span>
            <span className="adm-mem-stat-label">{c.id}</span>
          </button>
        ))}
      </div>

      {/* 工具栏 */}
      <div className="adm-mem-toolbar">
        <div className="adm-mem-search">
          <input
            type="search"
            placeholder="搜索姓名、职务、班级…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="button" className="adm-btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? '收起表单' : '添加成员'}
        </button>
      </div>

      {/* 添加成员表单 */}
      {showForm && (
        <div className="adm-mem-form-panel">
          <h3>添加新成员</h3>
          <form className="adm-mem-form" onSubmit={handleSubmit}>
            <div className="adm-mem-form-avatar">
              <Avatar src={avatarPreview} name={form.name || '新'} size="xl" />
              <label className="adm-mem-upload-btn">
                上传头像
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleAvatarPick(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="adm-mem-form-fields">
              <div className="adm-mem-field-row">
                <label>
                  姓名 *
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="请输入姓名"
                  />
                </label>
                <label>
                  职务 *
                  <input
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="如：算法组负责人"
                  />
                </label>
              </div>
              <div className="adm-mem-field-row">
                <label>
                  分区
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  班级
                  <input
                    value={form.class}
                    onChange={(e) => setForm({ ...form, class: e.target.value })}
                    placeholder="如：计231"
                  />
                </label>
              </div>
              {form.category === '学生负责人' && (
                <label>
                  代数
                  <input
                    value={form.generation}
                    onChange={(e) => setForm({ ...form, generation: e.target.value })}
                    placeholder="如：3"
                  />
                </label>
              )}
            </div>
            <div className="adm-mem-form-actions">
              <button type="submit" className="adm-btn-primary" disabled={submitting}>
                {submitting ? '提交中…' : '确认添加'}
              </button>
              <button
                type="button"
                className="adm-btn-secondary"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
              >
                取消
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 成员列表 */}
      {loading ? (
        <div className="adm-mem-grid adm-mem-grid--loading">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="adm-mem-card adm-mem-card--skeleton" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="adm-mem-empty">
          <p>{query ? '没有匹配的成员' : '暂无成员'}</p>
        </div>
      ) : (
        grouped.map(
          (group) =>
            group.list.length > 0 && (
              <section key={group.id} className="adm-mem-section">
                {activeCat === '全部' && (
                  <header className="adm-mem-section-head" style={{ borderLeftColor: group.color }}>
                    <h3>{group.id}</h3>
                    <span className="adm-mem-count">{group.list.length} 人</span>
                  </header>
                )}
                <div className="adm-mem-grid">
                  {group.list.map((m) => (
                    <MemberCard key={m.id} member={m} onEdit={onEdit} onDelete={handleDelete} />
                  ))}
                </div>
              </section>
            )
        )
      )}
    </div>
  );
}
