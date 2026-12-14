import { useLegacyScript, usePageStyles } from '../hooks/usePageStyles';

export default function Awards() {
  usePageStyles('/css/awards.css');
  useLegacyScript('/js/awards.js', () => window.initAwardsPage?.());

  return (
    <section className="awards-section" style={{ background: 'rgba(0,0,0,0.6)', padding: '80px 0' }}>
      <div className="awards-container">
        <div id="awardsContainer">
          <div className="loading">加载荣誉数据中…</div>
        </div>
      </div>
    </section>
  );
}
