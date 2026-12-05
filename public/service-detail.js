(() => {
  'use strict';
  const controls = document.querySelectorAll('[data-language]');
  function setLanguage(lang) {
    lang = lang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
    controls.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === lang)));
    document.title = document.querySelector(`article[data-locale="${lang}"] h1`).textContent + (lang === 'zh' ? ' · 服务详情 | 壶中天机' : ' · Service details | Huzhong Tianji');
    document.querySelectorAll('.other-services a').forEach(a => {
      const target = new URL(a.href); target.searchParams.set('lang', lang); a.href = target.href;
    });
    try { localStorage.setItem('hz-lang', lang); localStorage.setItem('hztj.lang', lang === 'zh' ? 'zh-CN' : 'en'); } catch {}
  }
  let saved;
  try { const shared = localStorage.getItem('hztj.lang'); saved = shared ? (shared.startsWith('zh') ? 'zh' : 'en') : localStorage.getItem('hz-lang'); } catch {}
  setLanguage(new URLSearchParams(location.search).get('lang') || saved || 'zh');
  controls.forEach(button => button.addEventListener('click', () => {
    setLanguage(button.dataset.language);
    const target = new URL(location.href); target.searchParams.set('lang', button.dataset.language);
    history.replaceState(null, '', target);
  }));
  const enlarge = document.getElementById('enlarge');
  enlarge.hidden = false;
  enlarge.addEventListener('click', () => {
    const large = document.documentElement.classList.toggle('large-type');
    enlarge.setAttribute('aria-pressed', String(large));
    enlarge.querySelector('[data-locale="zh"]').textContent = large ? '恢复字号 −' : '放大文字 ＋';
    enlarge.querySelector('[data-locale="en"]').textContent = large ? 'Normal text −' : 'Larger text ＋';
  });
})();
