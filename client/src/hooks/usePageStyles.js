import { useEffect, useRef } from 'react';

/** 按页加载 CSS，加载后保留（不在卸载时移除，避免白屏） */
export function usePageStyles(...stylesheets) {
  const loadedRef = useRef(new Set());

  useEffect(() => {
    stylesheets.forEach((href) => {
      if (loadedRef.current.has(href)) return;
      if (document.querySelector(`link[data-page-style="${href}"]`)) {
        loadedRef.current.add(href);
        return;
      }
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.dataset.pageStyle = href;
      document.head.appendChild(link);
      loadedRef.current.add(href);
    });
  }, [stylesheets.join('|')]);
}

/** 加载 public/js 脚本并初始化（init 函数用 ref 避免重复执行） */
export function useLegacyScript(src, initFn) {
  const initRef = useRef(initFn);
  initRef.current = initFn;

  useEffect(() => {
    let cancelled = false;

    const runInit = () => {
      if (cancelled || typeof initRef.current !== 'function') return;
      // 等 DOM 挂载完成后再初始化 legacy 脚本
      requestAnimationFrame(() => {
        if (!cancelled) initRef.current();
      });
    };

    const existing = document.querySelector(`script[data-legacy="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        runInit();
      } else {
        existing.addEventListener('load', runInit, { once: true });
      }
      return () => {
        cancelled = true;
        document
          .querySelectorAll('.member-modal, #awardImageModal, .award-image-modal')
          .forEach((el) => el.remove());
      };
    }

    const script = document.createElement('script');
    script.src = src;
    script.dataset.legacy = src;
    script.onload = () => {
      script.dataset.loaded = 'true';
      runInit();
    };
    script.onerror = () => {
      console.error(`legacy 脚本加载失败: ${src}`);
    };
    document.body.appendChild(script);

    return () => {
      cancelled = true;
      document
        .querySelectorAll('.member-modal, #awardImageModal, .award-image-modal')
        .forEach((el) => el.remove());
    };
  }, [src]);
}
