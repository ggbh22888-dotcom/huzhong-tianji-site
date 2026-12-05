export const siteNavigation = [
  ["/", "首页", "Home"], ["/pan", "壶中排盘", "Charts"],
  ["/ziwei-chart", "紫微命盘", "Zi Wei"], ["/tools", "小工具", "Tools"],
  ["/#services", "八项服务", "Services"], ["/articles", "文章", "Articles"],
  ["/classics", "典籍", "Classics"]
];
export function staticHeader(home = false) {
 const pair=(zh,en)=>`<span class="hz-zh">${zh}</span><span class="hz-en">${en}</span>`;
 return `<header class="hz-header"><div class="hz-inner"><a class="hz-brand" href="/" aria-label="壶中天机 · Home"><img src="/brand-logo.png" width="228" height="76" alt="壶中天机 Huzhong Tianji"></a><nav class="hz-nav" id="nav" aria-label="${home?'主要导航':'Main navigation'}">${siteNavigation.map(([href,zh,en])=>`<a href="${href}"${home&&href==='/'?' aria-current="page"':''}${!home&&href==='/#services'?' aria-current="page"':''}>${pair(zh,en)}</a>`).join('')}</nav><div class="hz-controls"><div class="hz-language" aria-label="Language"><button type="button" ${home?'id="btn-zh" onclick="setLang(&quot;zh&quot;)"':'data-language="zh"'}>中</button><button type="button" ${home?'id="btn-en" onclick="setLang(&quot;en&quot;)"':'data-language="en"'}>EN</button></div><button type="button" class="hz-menu" aria-expanded="false" aria-controls="nav">${pair('菜单','Menu')}</button></div></div></header>`;
}
