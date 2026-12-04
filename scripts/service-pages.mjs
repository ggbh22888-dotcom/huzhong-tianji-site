// Build detail pages from the existing homepage catalogue; no second price/content source.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const home = await readFile('public/home.html', 'utf8');
const literal = home.match(/var SERVICES = (\[[\s\S]*?\n\]);/);
assert.ok(literal, 'Original service catalogue missing');
const services = runInNewContext(`(${literal[1]})`, Object.create(null), {timeout:1000});
const slugs = ['vessel-key','life-book','personal-compass','personal-guide','live-reading','numero-decoding','numero-unlock','twelve-month-journey'];
assert.equal(services.length, slugs.length);
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pair = (zh,en) => `<span data-locale="zh">${zh}</span><span data-locale="en">${en}</span>`;
const url = i => `/services/${slugs[i]}.html`;
await mkdir('public/services', {recursive:true});
for (const [i,s] of services.entries()) {
  const inquiry = 'https://wa.me/6580148899?text=' + encodeURIComponent('你好，我想咨询：'+s.zh.n);
  const panels = ['zh','en'].map(lang => {
    const L = s[lang];
    return `<article class="service-sheet${s.hot?' featured':''}" data-locale="${lang}" lang="${lang==='zh'?'zh-Hans':'en'}">
      <div class="sheet-top"><span class="edition">${'壹贰叁肆伍陆柒捌'[i]}</span><span class="format">${esc(s.b)}</span></div>
      <p class="brand-line">HUZHONG TIANJI · ${String(i+1).padStart(2,'0')} / 08</p>
      <h1>${esc(L.n)}</h1><p class="english-title">${esc(L.en)}</p>
      <p class="description">${esc(L.d)}</p><p class="price"><small>SGD</small> ${s.price}</p>
      <h2>${lang==='zh'?'服务内容':'What is included'}</h2>
      <ul>${L.f.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>
      <div class="sheet-signature">${lang==='zh'?'壶中有天地 · 盘里见人生':'A world within the vessel'}</div>
    </article>`;
  }).join('\n');
  const page = `<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.zh.n)} · 服务详情 | 壶中天机</title><meta name="description" content="${esc(s.zh.d)}">
<link rel="canonical" href="https://huzhongtianji.netlify.app${url(i)}"><link rel="icon" href="/huzhong-icon-20261016.png">
<link rel="stylesheet" href="/service-detail.css"><script src="/service-detail.js" defer></script></head>
<body><a class="skip" href="#service-content">${pair('跳至服务内容','Skip to service content')}</a>
<header class="page-header"><a href="/#services" class="brand"><img src="/brand-logo.png" width="264" height="88" alt="壶中天机 Huzhong Tianji"></a><nav aria-label="Language"><button type="button" data-language="zh" aria-pressed="true">中</button><button type="button" data-language="en" aria-pressed="false">EN</button></nav></header>
<main id="service-content"><div class="reading-tools"><a href="/#services">← ${pair('返回八项服务','All eight services')}</a><button type="button" id="enlarge" aria-pressed="false" hidden>${pair('放大文字 ＋','Larger text ＋')}</button></div>
${panels}
<div class="actions"><a class="order" href="${esc(s.link)}" target="_blank" rel="noopener">${pair('立即订购 ↗','Order now ↗')}</a><a class="inquiry" href="${esc(inquiry)}" target="_blank" rel="noopener">${pair('购买前先问 →','Ask before ordering →')}</a></div>
<p class="disclaimer">${pair('本系列依传统命理学理推演，供人生参考，不构成医疗、投资或法律建议。命由天定，运由己造——最终的每一步，仍由您亲手落子。','All readings follow classical principles and are offered as life references — not medical, investment or legal advice. Fate is given; fortune is made — every step remains yours.')}</p>
<nav class="other-services" aria-label="${esc('其他服务 / Other services')}">${i>0?`<a href="${url(i-1)}">← ${pair(esc(services[i-1].zh.n),esc(services[i-1].en.n))}</a>`:'<span></span>'}${i<7?`<a href="${url(i+1)}">${pair(esc(services[i+1].zh.n),esc(services[i+1].en.n))} →</a>`:'<span></span>'}</nav>
</main><footer>© 2026 壶中天机 HUZHONG TIANJI</footer></body></html>\n`;
  await writeFile(`public/services/${slugs[i]}.html`, page);
}
console.log('Eight bilingual service detail pages generated from the original catalogue.');
