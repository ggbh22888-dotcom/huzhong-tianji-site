import { TOOLS } from "@/lib/tool-list";

export const metadata = {
  title: "壺中小工具 · 壺中天機",
  description: "免费紫微斗数排盘、八字五行查询、农历换算、手机车牌号码吉凶与姻缘工具。"
};

export default function ToolsIndex() {
  return (
    <main>
      <header>
        <h1>壶中小工具</h1>
        <p className="tagline">壺中小工具 · 免费 · 即时</p>

      </header>
      <section className="tool-grid">
        {TOOLS.map(([key, name, description, href]) => (
          <a key={key} className="card tool-card" href={href || `/tools/${key}`}>
            <b>{name}</b>
            <span>{description}</span>
          </a>
        ))}
      </section>
      <footer>本站内容仅供传统文化参考与自我认识之用。</footer>
    </main>
  );
}
