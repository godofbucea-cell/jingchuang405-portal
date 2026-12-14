import { useLegacyScript, usePageStyles } from '../hooks/usePageStyles';

export default function Members() {
  usePageStyles('/css/members.css');
  useLegacyScript('/js/members.js', () => window.initMembersPage?.());

  return (
    <>
      <section className="member-header">
        <h1>团队成员</h1>
        <p>创新 · 实践 · 协作 · 共赢</p>
      </section>
      <main className="member-container">
        <p className="loading" style={{ textAlign: 'center', padding: '40px' }}>
          加载成员数据中…
        </p>
      </main>
    </>
  );
}
