import { useEffect, useState } from 'react';
import { api } from '../api/client';

const LEVELS = ['国际级', '国家级', '省部级'];
const emptyAward = { name: '', year: '', level: '', track: '', teamLeader: '', members: '', image: null };

export default function CompetitionEditPanel({ competitionId, onBack, notify }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState({ title: '', description: '', website: '' });
  const [awards, setAwards] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAward, setEditingAward] = useState(null);
  const [awardForm, setAwardForm] = useState(emptyAward);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getCompetition(competitionId);
      setInfo({
        title: data.title || '',
        description: data.description || '',
        website: data.website || '',
      });
      setAwards(Array.isArray(data.awards) ? data.awards : []);
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [competitionId]);

  const saveInfo = async (e) => {
    e.preventDefault();
    if (!info.title.trim()) return notify('竞赛标题不能为空');
    setSaving(true);
    try {
      await api.updateCompetition(competitionId, info);
      notify('基本信息已保存');
    } catch (err) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openAwardModal = (award = null) => {
    if (award) {
      setEditingAward(award);
      setAwardForm({
        name: award.name || '',
        year: award.year || '',
        level: award.level || '',
        track: award.track || '',
        teamLeader: award.teamLeader || '',
        members: award.members || '',
        image: null,
      });
    } else {
      setEditingAward(null);
      setAwardForm({ ...emptyAward });
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingAward(null);
    setAwardForm({ ...emptyAward });
  };

  const saveAward = async (e) => {
    e.preventDefault();
    if (!awardForm.name.trim() || !awardForm.year || !awardForm.level) {
      return notify('请填写获奖名称、年份和级别');
    }
    const fd = new FormData();
    fd.append('name', awardForm.name.trim());
    fd.append('year', String(awardForm.year));
    fd.append('level', awardForm.level);
    fd.append('track', awardForm.track.trim());
    fd.append('teamLeader', awardForm.teamLeader.trim());
    fd.append('members', awardForm.members.trim());
    if (awardForm.image) fd.append('image', awardForm.image);

    try {
      if (editingAward) {
        await api.updateAward(competitionId, editingAward.id, fd);
        notify('奖项已更新');
      } else {
        await api.addAward(competitionId, fd);
        notify('奖项已添加');
      }
      closeModal();
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  const removeAward = async (awardId) => {
    if (!window.confirm('确定删除该奖项？')) return;
    try {
      await api.deleteAward(competitionId, awardId);
      notify('奖项已删除');
      closeModal();
      await load();
    } catch (err) {
      notify(err.message);
    }
  };

  if (loading) return <p className="adm-muted">加载竞赛数据…</p>;

  return (
    <div className="adm-edit">
      <button type="button" className="adm-back-btn" onClick={onBack}>
        ← 返回竞赛列表
      </button>

      <div className="adm-panel adm-edit-section">
        <h3>竞赛基本信息</h3>
        <form className="adm-stack-form" onSubmit={saveInfo}>
          <label>
            竞赛标题 *
            <input value={info.title} onChange={(e) => setInfo({ ...info, title: e.target.value })} />
          </label>
          <label>
            竞赛描述
            <textarea
              rows={3}
              value={info.description}
              onChange={(e) => setInfo({ ...info, description: e.target.value })}
            />
          </label>
          <label>
            官网链接
            <input
              type="url"
              placeholder="https://..."
              value={info.website}
              onChange={(e) => setInfo({ ...info, website: e.target.value })}
            />
          </label>
          <button type="submit" disabled={saving}>
            {saving ? '保存中…' : '保存基本信息'}
          </button>
        </form>
      </div>

      <div className="adm-panel adm-edit-section">
        <div className="adm-panel-toolbar">
          <h3>奖项管理（{awards.length}）</h3>
          <button type="button" className="adm-btn-primary" onClick={() => openAwardModal()}>
            + 添加奖项
          </button>
        </div>
        {awards.length === 0 ? (
          <p className="adm-muted">暂无奖项</p>
        ) : (
          <div className="adm-list">
            {awards.map((a) => (
              <div key={a.id} className="adm-list-row">
                <div className="adm-news-row">
                  {a.imageUrl && <img src={a.imageUrl} alt="" className="adm-news-thumb" />}
                  <div>
                    <strong>{a.name}</strong>
                    <p className="adm-muted">
                      {a.year} · {a.level}
                      {a.track ? ` · ${a.track}` : ''}
                    </p>
                    {a.teamLeader && <p className="adm-muted">负责人：{a.teamLeader}</p>}
                  </div>
                </div>
                <div className="adm-row-actions">
                  <button type="button" className="adm-btn-secondary-sm" onClick={() => openAwardModal(a)}>
                    编辑
                  </button>
                  <button type="button" className="adm-btn-danger-sm" onClick={() => removeAward(a.id)}>
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="adm-modal-backdrop" onClick={closeModal}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingAward ? '编辑奖项' : '添加奖项'}</h3>
            <form className="adm-stack-form" onSubmit={saveAward}>
              <input
                placeholder="获奖名称 *"
                value={awardForm.name}
                onChange={(e) => setAwardForm({ ...awardForm, name: e.target.value })}
              />
              <input
                type="number"
                placeholder="年份 *"
                min="2000"
                max="2100"
                value={awardForm.year}
                onChange={(e) => setAwardForm({ ...awardForm, year: e.target.value })}
              />
              <select
                value={awardForm.level}
                onChange={(e) => setAwardForm({ ...awardForm, level: e.target.value })}
              >
                <option value="">级别 *</option>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <input
                placeholder="赛道（可选）"
                value={awardForm.track}
                onChange={(e) => setAwardForm({ ...awardForm, track: e.target.value })}
              />
              <input
                placeholder="团队负责人（可选）"
                value={awardForm.teamLeader}
                onChange={(e) => setAwardForm({ ...awardForm, teamLeader: e.target.value })}
              />
              <textarea
                rows={2}
                placeholder="团队成员（可选，逗号分隔）"
                value={awardForm.members}
                onChange={(e) => setAwardForm({ ...awardForm, members: e.target.value })}
              />
              <label className="adm-file-label">
                奖项图片
                {editingAward?.imageUrl && (
                  <img src={editingAward.imageUrl} alt="" className="adm-preview-img" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setAwardForm({ ...awardForm, image: e.target.files?.[0] || null })}
                />
              </label>
              <div className="adm-form-actions">
                <button type="submit">保存</button>
                <button type="button" className="adm-btn-secondary" onClick={closeModal}>
                  取消
                </button>
                {editingAward && (
                  <button
                    type="button"
                    className="adm-btn-danger"
                    onClick={() => removeAward(editingAward.id)}
                  >
                    删除
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
