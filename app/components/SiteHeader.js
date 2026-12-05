"use client";
import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import { siteNavigation } from "@/lib/site-navigation.mjs";
export default function SiteHeader({ lang: suppliedLang, onLanguage, root = false }) {
 const path=usePathname(); const [saved,setSaved]=useState("zh-CN"); const [open,setOpen]=useState(false); const menu=useRef(null);
 useEffect(()=>{try{setSaved(localStorage.getItem("hztj.lang")||"zh-CN")}catch{}},[]);
 useEffect(()=>setOpen(false),[path]);
 const lang=suppliedLang||saved, en=!lang.startsWith("zh");
 if(root && (path==="/pan"||path==="/ziwei-chart")) return null;
 function choose(value){setSaved(value);try{localStorage.setItem("hztj.lang",value);localStorage.setItem("hz-lang",value==="en"?"en":"zh")}catch{};onLanguage?.(value);}
 const chineseOnly=path.startsWith("/tools")||path.startsWith("/articles")||path.startsWith("/classics");
 return <><header className="hz-header" onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);menu.current?.focus()}}}><div className="hz-inner">
 <a className="hz-brand" href="/" aria-label="壶中天机 · Home"><img src="/brand-logo.png" width="228" height="76" alt="壶中天机 Huzhong Tianji" /></a>
 <nav id="site-navigation" className={`hz-nav${open?" open":""}`} aria-label={en?"Main navigation":"主要导航"}>{siteNavigation.map(([href,zh,label])=><a key={href} href={href} aria-current={href!=="/"&&path.startsWith(href)?"page":undefined}>{en?label:zh}</a>)}</nav>
 <div className="hz-controls"><div className="hz-language" aria-label="Language"><button type="button" aria-pressed={!en} onClick={()=>choose("zh-CN")}>中</button><button type="button" aria-pressed={en} onClick={()=>choose("en")}>EN</button></div><button ref={menu} type="button" className="hz-menu" aria-expanded={open} aria-controls="site-navigation" onClick={()=>setOpen(!open)}>{en?"Menu":"菜单"}</button></div>
 </div></header>{chineseOnly&&<p className="hz-content-language">{en?"This page is available in Chinese.":"中文内容"}</p>}</>;
}
