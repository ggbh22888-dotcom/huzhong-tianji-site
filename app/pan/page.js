"use client";
import { useEffect, useRef, useState } from "react";
import "./workspace.css";
import PersonForm, { emptyPerson, personPayload } from "@/app/components/PersonForm";
import { ChartSet, Tarot, Gua, Reading, Transits, Hexagram } from "@/app/components/Charts";
import CoinCast from "@/app/components/CoinCast";
import JiaoBei from "@/app/components/JiaoBei";
import SiteHeader from "@/app/components/SiteHeader";
import TopBar from "@/app/components/TopBar";
import { LangProvider, useLang } from "@/app/components/Lang";
import { readReadingStream } from "@/lib/reading-stream.mjs";

const MODES = [
  ["single", "壺中一命"], ["multi", "壺中合盤"], ["predict", "壺中度歲"], ["jiaobei", "壺中擲筊"], ["yijing", "壺中問卦"], ["tarot", "壺中翻牌"],
  ["horoscope", "壺中觀星"], ["naming", "壺中賜名"], ["fengshui", "壺中安居"], ["pet", "壺中小伴"], ["dream", "壺中入夢"],
];
const SYSTEMS = ["八字", "紫微", "七政四余", "西洋星盘", "吠陀", "玛雅", "人类图", "灵数"];
const SYS_EN = { 八字: "BaZi", 紫微: "Zi Wei", 七政四余: "Qi Zheng", 西洋星盘: "Western", 吠陀: "Vedic", 玛雅: "Maya", 人类图: "Human Design", 灵数: "Numerology" };
import { HISTORY_KEY, PERSON_KEY as LAST_KEY, SAVE_KEY, loadHistory, saveReading, clearReadings } from "@/lib/reading-history.mjs";

export default function Home() { return <LangProvider><Pan /></LangProvider>; }

function Pan() {
  const { t, lang, setLang } = useLang();
  const [mode, setMode] = useState("single");
  const [granted, setGranted] = useState(false); // 擲筊得圣杯
  useEffect(() => { try { const m = new URLSearchParams(window.location.search).get("mode"); if (m && MODES.some(([k]) => k === m)) setMode(m); } catch {} }, []);
  const [systems, setSystems] = useState(["八字", "紫微"]);
  // per-mode state
  const [p1, setP1] = useState(emptyPerson());
  const [p2, setP2] = useState(emptyPerson({ gender: "男" }));
  const [p3, setP3] = useState(null);
  const [relationType, setRelationType] = useState("伴侣");
  const [question, setQuestion] = useState("");
  const [targetYear, setTargetYear] = useState(new Date().getFullYear());
  const [spread, setSpread] = useState("three");
  const [surname, setSurname] = useState("");
  const [text, setText] = useState(""); // expectation / home / dream
  const [species, setSpecies] = useState("猫");
  const [withOwner, setWithOwner] = useState(false);
  const [period, setPeriod] = useState("week");
  const [sunSign, setSunSign] = useState("白羊");
  const [knowBirth, setKnowBirth] = useState(true);
  const [castValues, setCastValues] = useState(null);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // { charts, reading }
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [hasLast, setHasLast] = useState(false);
  const fillLast = () => { try { const v = JSON.parse(localStorage.getItem(LAST_KEY)); if (v) setP1(v); } catch {} };

  const [saveEnabled, setSaveEnabled] = useState(false);
  const [clearConfirm, setClearConfirm] = useState(false);
  const [storageMessage, setStorageMessage] = useState("");
  const saveRef = useRef(false);
  const storageEpoch = useRef(0);
  useEffect(() => {
    const sync = () => { try {
      setHistory(loadHistory(localStorage)); setHasLast(!!localStorage.getItem(LAST_KEY));
      saveRef.current = localStorage.getItem(SAVE_KEY) === "true";
      setSaveEnabled(saveRef.current); storageEpoch.current++;
    } catch { setStorageMessage("storage_failed"); } };
    sync();
    const onStorage = (e) => { if (!e.key || [HISTORY_KEY, LAST_KEY, SAVE_KEY].includes(e.key)) sync(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  function toggleSaving(enabled) {
    storageEpoch.current++; saveRef.current = false;
    try { localStorage.setItem(SAVE_KEY, String(enabled)); saveRef.current = enabled; setSaveEnabled(enabled); setStorageMessage(""); }
    catch { setSaveEnabled(false); setStorageMessage("storage_failed"); }
  }
  function clearSaved() {
    storageEpoch.current++; saveRef.current = false; setSaveEnabled(false);
    try { clearReadings(localStorage); setHistory([]); setHasLast(false); setStorageMessage("storage_cleared"); }
    catch { setStorageMessage("storage_failed"); }
    setClearConfirm(false);
  }

  const toggleSystem = (s) => setSystems((cur) => cur.includes(s) ? (cur.length > 1 ? cur.filter((x) => x !== s) : cur) : [...cur, s]);

  function buildBody() {
    switch (mode) {
      case "single":   return { mode, person: personPayload(p1), systems, question };
      case "multi":    return { mode, persons: [p1, p2, p3].filter(Boolean).map(personPayload), systems, relationType };
      case "predict":  return { mode, person: personPayload(p1), systems, targetYear, focus: question };
      case "tarot":    return { mode, question, spread };
      case "yijing":   return { mode, question, values: castValues };
      case "naming":   return { mode, person: personPayload(p1), surname, expectation: text };
      case "fengshui": return { mode, person: personPayload(p1), home: text };
      case "pet":      return { mode, pet: personPayload(p1), species, owner: withOwner ? personPayload(p2) : null };
      case "horoscope": return { mode, period, focus: question, person: knowBirth ? personPayload(p1) : null, sunSign };
      case "dream":    return { mode, dream: text, person: withOwner ? personPayload(p1) : null };
    }
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError(""); setResult(null);
    const saveAtStart = saveRef.current;
    const requestEpoch = storageEpoch.current;
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 120000);
    try {
      const res = await fetch("/api/reading", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...buildBody(), lang }), signal: abort.signal });
      if (!res.ok) throw new Error((await res.json()).error || res.statusText);
      const { charts, reading } = await readReadingStream(res.body, setResult);
      if (saveAtStart && saveRef.current && requestEpoch === storageEpoch.current) {
        try {
          const hasPerson = !["tarot", "yijing", "jiaobei"].includes(mode) && !(mode === "horoscope" && !knowBirth) && !(mode === "dream" && !withOwner);
          if (saveReading(localStorage, { at: Date.now(), mode, charts, reading }, hasPerson ? p1 : null)) {
            setHistory(loadHistory(localStorage)); setHasLast(!!localStorage.getItem(LAST_KEY));
          }
        } catch { setStorageMessage("storage_failed"); }
      }
    } catch (err) {
      setError(err.name === "AbortError" ? "解读等待时间较长，本次未能完成，请稍后重新开启。" : /[\u4e00-\u9fff]/.test(err.message) ? err.message : "解读服务连接中断，本次未能完成。排盘结果仍可查看，请稍后重试。");
    }
    finally { clearTimeout(timeout); setLoading(false); }
  }

  const zh = lang.startsWith("zh");
  const copy = (cn, en) => zh ? cn : en;
  const modeTitle = t("m_" + mode);
  const formRef = useRef(null);
  const resultRef = useRef(null);
  function selectMode(next) {
    if (loading) return;
    setMode(next); setResult(null); setError(""); setCastValues(null); setGranted(false);
  }
  const showSystems = ["single", "multi", "predict"].includes(mode);

  return (
    <>
      <SiteHeader lang={lang} onLanguage={setLang} />
    <main className="pan-page workspace">
      <div className="workspace-heading">
        <div><p className="workspace-eyebrow">HUZHONG TIANJI · {copy("个人探索", "PERSONAL EXPLORATION")}</p>
          <h1>{copy("我的排盘工作台", "Your reading workspace")}</h1>
          <p className="workspace-lead">{copy("从一个问题出发，慢慢读懂自己。", "Start with a question. Make room to understand yourself.")}</p></div>
        <TopBar onNew={() => { if (loading) return; setResult(null); setError(""); setCastValues(null); setGranted(false); setQuestion(""); formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />
      </div>
      <div className="workspace-grid">
        <aside className="workspace-sidebar" aria-label={copy("探索方式", "Reading methods")}>
          <p className="workspace-label">{copy("选择探索方式", "CHOOSE A READING")}</p>
          <nav className="modes" aria-label={copy("排盘方式", "Reading type")}>
            {MODES.map(([k, l], i) => <button key={k} type="button" disabled={loading} className={mode === k ? "on" : ""} aria-pressed={mode === k} title={t("m_" + k)} onClick={() => selectMode(k)}><span className="mode-number" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span><span><b>{zh ? l : t("m_" + k)}</b>{zh && <small>{t("m_" + k)}</small>}</span><span className="mode-arrow" aria-hidden="true">↗</span></button>)}
          </nav>
          <div className="workspace-sidebar-note"><span aria-hidden="true">一</span><p>{copy("一份参考，留一份自主。", "A reference for reflection. The choices remain yours.")}</p><a href="/articles">{copy("阅读入门文章 ↗", "Explore the journal ↗")}</a></div>
        </aside>
        <div className="workspace-main">
          <div className="workspace-context"><div><span className="workspace-label">{copy("当前探索", "CURRENT READING")}</span><h2>{modeTitle}</h2></div><span className="workspace-state" role="status">{loading ? copy("正在解读…", "Reading in progress…") : result ? copy("可查看结果", "Result available") : copy("准备开始", "Ready to begin")}</span></div>
          <nav className="workspace-steps" aria-label={copy("本次阅读", "This reading")}>
            <a href="#reading-setup"><span>01</span>{copy("资料与问题", "Details & question")}</a>
            <a href="#reading-output"><span>02</span>{copy("命盘与解读", "Chart & reading")}</a>
            <a href="#reading-records"><span>03</span>{copy("本机记录", "Local records")}</a>
          </nav>
          <div className="workspace-compose">
      <form ref={formRef} id="reading-setup" onSubmit={submit} className="card workspace-form" aria-label={copy("填写本次资料", "Reading details")}>
        <div className="workspace-section-heading"><span className="workspace-label">01 / {copy("准备资料", "PREPARE")}</span><h3>{copy("这一次，想了解什么？", "What would you like to explore?")}</h3></div>
        {showSystems && (
          <div className="systems">
            <span className="muted">{t("systems")}</span>
            {SYSTEMS.map((s) => <label key={s} className={`sys-pick ${systems.includes(s) ? "on" : ""}`}><input type="checkbox" checked={systems.includes(s)} onChange={() => toggleSystem(s)} />{s}{!lang.startsWith("zh") && <span className="sys-en">{SYS_EN[s]}</span>}</label>)}
          </div>
        )}

        {hasLast && !["tarot", "yijing", "jiaobei"].includes(mode) && <button type="button" className="ghost" onClick={fillLast}>{t("fill_last")}</button>}

        {mode === "single" && <>
          <PersonForm value={p1} onChange={setP1} />
          <label className="full">{t("q_opt")}<input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t("q_opt_ph")} /></label>
        </>}

        {mode === "multi" && <>
          <label className="full">{t("relation")}
            <select value={relationType} onChange={(e) => setRelationType(e.target.value)}>{[["伴侣","rel_partner"], ["夫妻","rel_spouse"], ["合伙人","rel_biz"], ["亲子","rel_parent"], ["朋友","rel_friend"], ["上司下属","rel_boss"]].map(([r, k]) => <option key={r} value={r}>{t(k)}</option>)}</select>
          </label>
          <PersonForm value={p1} onChange={setP1} label={t("p1")} />
          <PersonForm value={p2} onChange={setP2} label={t("p2")} />
          {p3 ? <PersonForm value={p3} onChange={setP3} label={t("p3")} /> : <button type="button" className="ghost" onClick={() => setP3(emptyPerson())}>{t("add_third")}</button>}
        </>}

        {mode === "predict" && <>
          <PersonForm value={p1} onChange={setP1} />
          <div className="row">
            <label>{t("year")} <select value={targetYear} onChange={(e) => setTargetYear(+e.target.value)}>{[0, 1, 2, 3].map((d) => { const y = new Date().getFullYear() + d; return <option key={y}>{y}</option>; })}</select></label>
            <label>{t("focus")} <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t("focus_ph")} /></label>
          </div>
        </>}

        {mode === "yijing" && <>
          <label className="full">{t("yq")}<textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={2} placeholder={t("yq_ph")} /></label>
          <CoinCast onDone={setCastValues} disabled={loading} />
        </>}

        {mode === "jiaobei" && <>
          <label className="full">{t("jbq")}<input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t("jbq_ph")} maxLength={60} /></label>
          <div className="chips jb-chips">{["jbq1", "jbq2", "jbq3", "jbq4"].map((k) => <button key={k} type="button" className="chip" onClick={() => setQuestion(t(k))}>{t(k)}</button>)}</div>
          <JiaoBei question={question} disabled={loading} onGranted={() => {}} />
        </>}

        {mode === "tarot" && <>
          <label className="full">{t("tq")}<textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} placeholder={t("tq_ph")} required /></label>
          <label className="full">{t("spread")}
            <select value={spread} onChange={(e) => setSpread(e.target.value)}><option value="single">{t("sp_single")}</option><option value="three">{t("sp_three")}</option><option value="decision">{t("sp_decision")}</option><option value="celtic">{t("sp_celtic")}</option></select>
          </label>
        </>}

        {mode === "naming" && <>
          <div className="row"><label>{t("surname")} <input value={surname} onChange={(e) => setSurname(e.target.value)} required placeholder={t("surname_ph")} /></label></div>
          <PersonForm value={p1} onChange={setP1} label={t("birth")} />
          <label className="full">{t("expect")}<textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder={t("expect_ph")} /></label>
        </>}

        {mode === "fengshui" && <>
          <PersonForm value={p1} onChange={setP1} label={t("resident")} compact />
          <label className="full">{t("home")}<textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} required placeholder={t("home_ph")} /></label>
        </>}

        {mode === "pet" && <>
          <div className="row"><label>{t("species")} <select value={species} onChange={(e) => setSpecies(e.target.value)}>{[["猫","sp_cat"], ["狗","sp_dog"], ["兔","sp_rabbit"], ["鸟","sp_bird"], ["仓鼠","sp_hamster"], ["乌龟","sp_turtle"], ["鱼","sp_fish"], ["其他","sp_other"]].map(([s, k]) => <option key={s} value={s}>{t(k)}</option>)}</select></label></div>
          <PersonForm value={p1} onChange={setP1} label={t("pet_birth")} compact />
          <label className="check"><input type="checkbox" checked={withOwner} onChange={(e) => setWithOwner(e.target.checked)} /> {t("with_owner")}</label>
          {withOwner && <PersonForm value={p2} onChange={setP2} label={t("owner")} compact />}
        </>}

        {mode === "horoscope" && <>
          <div className="row">
            <label>{t("period")} <select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="today">{t("pd_today")}</option><option value="week">{t("pd_week")}</option><option value="month">{t("pd_month")}</option><option value="year">{t("pd_year")}</option></select></label>
            <label>{t("focus")} <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t("focus_ph2")} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={knowBirth} onChange={(e) => setKnowBirth(e.target.checked)} /> {t("know_birth")}</label>
          {knowBirth ? <PersonForm value={p1} onChange={setP1} /> : (
            <div className="row"><label>{t("sun_sign")} <select value={sunSign} onChange={(e) => setSunSign(e.target.value)}>{["白羊","金牛","双子","巨蟹","狮子","处女","天秤","天蝎","射手","摩羯","水瓶","双鱼"].map((s, i) => <option key={s} value={s}>{t("z" + (i + 1))}</option>)}</select></label></div>
          )}
        </>}

        {mode === "dream" && <>
          <label className="full">{t("dream")}<textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} required placeholder={t("dream_ph")} /></label>
          <label className="check"><input type="checkbox" checked={withOwner} onChange={(e) => setWithOwner(e.target.checked)} /> {t("with_bazi")}</label>
          {withOwner && <PersonForm value={p1} onChange={setP1} compact />}
        </>}

        {mode !== "jiaobei" && <div className="reading-privacy">
          <p>{t("reading_data_notice")}</p>
          <label className="check"><input type="checkbox" checked={saveEnabled} onChange={(e) => toggleSaving(e.target.checked)} />{t("save_readings")}</label>
          <p className="small muted">{t("save_readings_note")}</p>
        </div>}
        {mode !== "jiaobei" && <button disabled={loading || (mode === "yijing" && !castValues)}>{loading ? t("loading") : mode === "yijing" ? t("interpret") : t("open")}</button>}
        {error && <p role="alert" className="error">{error}</p>}
      </form>

      <aside className="workspace-guide" aria-label={copy("填写提示", "Reading guidance")}>
        <div className="workspace-seal" aria-hidden="true">壶中<br />有天地</div>
        <p className="workspace-label">{copy("开始之前", "BEFORE YOU BEGIN")}</p>
        <h3>{copy("给自己一点时间。", "Take a little time.")}</h3>
        <p>{["tarot", "yijing", "jiaobei", "dream"].includes(mode) ? copy("围绕一件具体的事，写下你真正想了解的问题。", "Focus on one situation and the question that matters to you.") : copy("核对出生日期、时间与地点。不确定时辰时，请如实选择「时辰不详」。", "Check the birth date, time and place. Select unknown time when you are not sure.")}</p>
        {showSystems && <div className="workspace-selection"><span>{copy("已选体系", "Selected systems")}</span><strong>{systems.length}<small> / {SYSTEMS.length}</small></strong><p>{systems.map(x => zh ? x : SYS_EN[x]).join(" · ")}</p></div>}
        <div className="workspace-guide-note"><h4>{copy("资料由你决定是否保留", "You choose what to keep")}</h4><p>{copy("本机记录默认关闭。开启后，只在当前浏览器保存；解读所需资料的发送说明见表单。", "Local saving is off by default. If enabled, records stay in this browser. See the form for what is sent to generate a reading.")}</p></div>
      </aside>
      </div>
      <section id="reading-output" ref={resultRef} className="workspace-output" aria-label={copy("命盘与解读", "Chart and reading")} aria-busy={loading}>
        <div className="workspace-output-heading"><div><p className="workspace-label">02 / {copy("阅读结果", "YOUR READING")}</p><h2>{copy("命盘与解读", "Chart & reading")}</h2></div>{result && <button type="button" className="ghost" onClick={() => formRef.current?.scrollIntoView({behavior:"smooth"})}>{copy("返回资料 ↑", "Back to details ↑")}</button>}</div>
        {result ? <Result mode={mode} data={result} loading={loading} error={error} /> : <div className="workspace-empty"><span aria-hidden="true">{loading ? "◌" : "✧"}</span><div><h3>{loading ? copy("正在整理这次阅读", "Preparing your reading") : error ? copy("本次阅读未完成", "This reading did not complete") : mode === "jiaobei" ? copy("掷筊结果会在上方显示", "Your moon-block result appears above") : copy("你的阅读，将在这里展开。", "Your reading will unfold here.")}</h3><p>{loading ? copy("请稍候，结果返回后会在这里显示。", "Please wait. Your results will appear here as they arrive.") : error ? copy("请查看上方提示，核对资料后重试。", "Review the message above and try again.") : copy("先在上方完成资料与问题，再开启本次探索。", "Complete the details above to begin your exploration.")}</p></div></div>}
      </section>
      <section id="reading-records" className="local-records workspace-records" aria-label={t("local_records")}>
        <div className="workspace-output-heading"><div><p className="workspace-label">03 / {copy("留存与回顾", "KEEP & REVISIT")}</p><h2>{t("local_records")}</h2></div><span className="workspace-record-count">{history.length} {copy("份记录", "saved readings")}</span></div>
        {!history.length && <p className="muted">{copy("这里还没有保存的阅读。你可以在提交前选择是否保留本机记录。", "No saved readings yet. Choose whether to save locally before submitting.")}</p>}
        {(history.length > 0 || hasLast) && (clearConfirm ? <div>
          <p>{t("clear_confirm")}</p>
          <button type="button" className="ghost" onClick={clearSaved}>{t("clear_yes")}</button>
          <button type="button" className="ghost" onClick={() => setClearConfirm(false)}>{t("clear_cancel")}</button>
        </div> : <button type="button" className="ghost" onClick={() => setClearConfirm(true)}>{t("clear_records")}</button>)}
        {storageMessage && <p role="status">{t(storageMessage)}</p>}
      </section>
      {history.length > 0 && !result && (
        <section className="card">
          <h3>{t("history")}</h3>
          <ul className="hist">{history.map((h) => <li key={h.at}><button type="button" className="ghost" onClick={() => setResult({ charts: h.charts, reading: h.reading })}>{new Date(h.at).toLocaleString("zh-SG")} · {MODES.find((m) => m[0] === h.mode)?.[1]}</button></li>)}</ul>
        </section>
      )}

      </div></div>
      <footer>{t("footer")}</footer>
    </main></>
  );
}

function Result({ data, loading, error }) {
  const c = data.charts;
  return (
    <section className="card">
      {c.charts && <ChartSet charts={c.charts} />}
      {c.persons && c.persons.map((p, i) => <ChartSet key={i} charts={p.charts} title={p.label || `第${i + 1}位`} />)}
      {c.petCharts && <ChartSet charts={c.petCharts} title={`${c.petName || "宠物"}（${c.species}）`} />}
      {c.ownerCharts && <ChartSet charts={c.ownerCharts} title="主人" />}
      {c.draw && <Tarot draw={c.draw} />}
      {c.cast && <Hexagram cast={c.cast} date={c.castDate} question={c.question} />}
      {c.gua && <Gua gua={c.gua} />}
      {c.scopeNotice && <p className="time-notice">{c.scopeNotice}</p>}
      {c.transitsNow && <Transits t={c.transitsNow} events={c.events} sunSign={c.sunSign} />}
      {c.liuNian && <p className="muted">流年 {c.liuNian.year} {c.liuNian.ganZhi}（{c.liuNian.shengXiao}）</p>}
      <h3>半壶解读{loading && <span className="cursor">▍</span>}</h3>
      {data.reading?.trim() && <Reading text={data.reading} />}
      {loading && <p role="status" className="muted">{data.reading?.trim() ? "解读仍在生成，请稍候…" : "排盘已完成，正在生成解读，请稍候…"}</p>}
      {!loading && (error || !data.reading?.trim()) && <p role="alert" className="error">{error || "这份记录没有保存解读文字，请重新开启。"}</p>}
    </section>
  );
}
