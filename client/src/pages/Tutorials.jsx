import { useEffect, useRef } from 'react';
import { useLegacyScript, usePageStyles } from '../hooks/usePageStyles';

export default function Tutorials() {
  usePageStyles('/css/tutorials.css');
  useLegacyScript('/js/tutorials.js', () => window.initTutorialsPage?.());
  const contentRef = useRef(null);

  useEffect(() => {
    fetch('/fragments/tutorials-section.html')
      .then((r) => r.text())
      .then((html) => {
        if (contentRef.current && html) {
          contentRef.current.innerHTML = html;
          window.initTutorialsPage?.();
        }
      })
      .catch(() => {
        if (contentRef.current) {
          contentRef.current.innerHTML = '<p style="text-align:center;padding:40px;opacity:0.7;">教程内容加载失败</p>';
        }
      });
  }, []);

  return (
    <div ref={contentRef}>
      <p style={{ textAlign: 'center', padding: '40px', opacity: 0.7 }}>加载教程内容中…</p>
    </div>
  );
}
