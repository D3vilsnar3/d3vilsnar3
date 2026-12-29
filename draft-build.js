#!/usr/bin/env node
/* ============================================================================
   Draft builder — l3xj-style abstract redesign.
   
   Reuses content from src/pages/, applies a new shell with:
   · Partial Pinterest accent backgrounds (not full-bleed)
   · Generative canvas art per project
   · Dark monospace aesthetic inspired by l3xj.com
   
   Run: node draft-build.js
   ========================================================================== */
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "src", "pages");
const OUT = path.join(__dirname, "public");
const NAME = "Govind Pradeep";
const BLOG_URL = "/blog/";

/* ── Projects (from build.js) ──────────────────────────────────────── */
const PROJECTS = [
  { slug:"thali", title:"Thali", status:"run", art:"thali",
    pipeline:"Natural-language meal log → AI coaching → Order through Swiggy & Instamart",
    metric:"Thali 1.0 live on the App Store since Dec 2026 · Android on the same backend" },
  { slug:"marketplace-negotiation-agent", title:"Marketplace Negotiation Agent", status:"run", art:"marketplace",
    pipeline:"Capture listing → Vision model prices it → Negotiates autonomously",
    metric:"runs continuously on a cloud instance, negotiating in parallel" },
  { slug:"sports-capture-quality-control", title:"Sports Capture Quality Control", status:"ok", art:"sportscapture",
    pipeline:"Device upload → Parameter + CNN checks → AI fallback → Annotated video",
    metric:"86% recall on range-mode ball-impact detection · ~16s avg render time" },
  { slug:"launch-monitor-ml-suite", title:"Launch Monitor ML Suite", status:"ok", art:"launchmonitor",
    pipeline:"Collect 1,218 exports → Engineer features → Train 3 models → Ship to iOS",
    metric:"club speed error cut from 20.5 km/h (legacy) to 1.99 km/h" },
  { slug:"tournament-data-agent", title:"Tournament Data Agent", status:"ok", art:"tournamentdata",
    pipeline:"Discover pages → AI extraction → Read flyer images → Merge & dedupe",
    metric:"178 tournaments extracted end to end from unstructured event pages" },
  { slug:"professional-network-automator", title:"Professional Network Automator", status:"ok", art:"networkautomator",
    pipeline:"Browse leads → Human-paced engagement → Email alerting",
    metric:"1,541 items tracked · 98.8% success rate" },
  { slug:"web-scraping-fleet", title:"Web Scraping Fleet", status:"ok", art:"scrapingfleet",
    pipeline:"Browser extension → Local server → Deduplicated dataset",
    metric:"22,000+ profiles and posts collected across 5 platforms" },
  { slug:"pod-engine", title:"Engagement Pod Orchestrator", status:"run", art:"podengine",
    pipeline:"Post detected → AI drafts comment in member's voice → Member's own browser engages",
    metric:"native Mac app with signed, notarized releases · 117+ tests" },
  { slug:"brand-content-pipeline", title:"Brand Content & Web Pipeline", status:"run", art:"brandcontent",
    pipeline:"Site facts → AI writes captions + images → Template-drawn posters → Owner approval",
    metric:"54 studio stills for 18 vehicles · two posts a day" },
  { slug:"deep-listening", title:"Deep Listening", status:"ok", art:"deeplistening", archive:true,
    pipeline:"Surveys & uploads → Multi-modal extraction → Fine-tuned LLM → Vector retrieval",
    metric:"built in Bahasa Indonesia for the Indonesian government · text, image, audio, video" },
  { slug:"cipbot", title:"CipBot", status:"ok", art:"cipbot", archive:true,
    pipeline:"WhatsApp → Structured chat flow → Client database → Admin panel",
    metric:"built on Rasa, live on WhatsApp for a pharma procurement team" },
  { slug:"trajectus-ivr", title:"Trajectus IVR", status:"ok", art:"trajectusivr", archive:true,
    pipeline:"Phone call → Voice IVR → Medical query handling",
    metric:"voice-first, not text — a different failure surface entirely" },
  { slug:"coglide-cori-and-gx", title:"Coglide — Cori & Gx", status:"ok", art:"coglide", archive:true,
    pipeline:"Inbound email → Contact extraction → Extension sync → Marketing database",
    metric:"the earliest version of the scraping work that runs through everything since" },
  { slug:"emotyx", title:"Emotyx", status:"ok", art:"emotyx", archive:true,
    pipeline:"Live CCTV → Backend network → Customer insights",
    metric:"real-time video in production, not batch analysis" },
  { slug:"attendance-management-system", title:"Attendance Management System", status:"ok", art:"attendance", archive:true,
    pipeline:"Student records → Python backend → Image processing",
    metric:"full backend ownership, end to end" },
  { slug:"other-projects", title:"Other Projects", status:"ok", art:"otherprojects", archive:true,
    pipeline:null,
    metric:"the long tail — smaller builds, same instinct" },
  { slug:"moneywer", title:"MoneyWer", status:"wip", art:"moneywer", personal:true,
    pipeline:"Bank & card emails → Template + LLM parsing → Categorised transactions → Dashboards",
    metric:"personal project · 34 bank issuers · paused native iOS, moving to web" },
  { slug:"homelab", title:"Homelab", status:"run", art:"homesystems", personal:true,
    pipeline:"Tailscale network → Wake-on-LAN relay → Remote agents → Synced notes",
    metric:"personal project · always-on home machines" },
  { slug:"ripple", title:"Ripple", status:"run", art:"ripple", personal:true,
    pipeline:"News feeds → Ranked against interests → Top 10 to Discord → Draft + image → Approval",
    metric:"personal project · nothing posts without approval" },
  { slug:"scrivener", title:"Scrivener", status:"run", art:"scrivener", personal:true,
    pipeline:"Short post + notes + homelab results → Long-form draft → Anti-slop pass → Review",
    metric:"personal project · 800–1,000 word essays, on demand" },
  { slug:"scribe", title:"Scribe", status:"run", art:"callminutes", personal:true,
    pipeline:"Recording found → Speech-to-text → Speakers named by voice → Minutes + action items",
    metric:"personal project · English–Malayalam mixed speech · growing beyond one call source" },
  { slug:"herald", title:"Herald", status:"run", art:"herald", personal:true,
    pipeline:"Question or note → Answer from the vault / log in format → PC OS switch",
    metric:"personal project · in daily use, runs on free models" },
];

const STATUS_TAG = { ok:"ok", wip:"wip", run:"run" };

/* ── GIF figures: B&W only (coloured sources converted with hue=s=0) ──
   Each section takes the next GIFs from the pool and the next layout, so no
   two sections show the same GIFs in the same place. */
const FIGS = [
  ["vortex","star-trail spiral"],["corridor","recursive square corridor"],["torus","orbiting wire torus"],
  ["sinkhole","grid falling inward"],["bloom","particle bloom"],["checker","warped checkerboard"],
  ["portal","shards around a void"],["maze","nested square maze"],["wormhole","wireframe wormhole"],
  ["terrain","cube field drift"],["flare","fractal light flare"],["pebbles","drifting pebbles"],
  ["hallway","lit cube hallway"],["drift","particles in orbit"],["mesh","folding wire mesh"],
  ["eclipse","warped grid eclipse"],["cluster","glowing block cluster"],["horizon","wire moon horizon"],
  ["room","breaking cube room"],["field","dot field ellipse"],["scatter","burst from a point"],
  ["circuit","mirrored circuit"],["slices","tunnel of slices"],
].map(([name, cap]) => ({ src:`/img/gifs/${name}.gif`, name, cap }));
const LAYOUTS = [
  { kind:"side", cls:"",  n:2 },
  { kind:"row",  cls:"figs-row",  n:3 },
  { kind:"top",  cls:"figs-top",  n:3 },
  { kind:"side", cls:"l", n:2 },
  { kind:"row",  cls:"figs-wide", n:3 },
  { kind:"top",  cls:"figs-top r", n:2 },
];
let figCursor = 0, layoutCursor = 0, figNo = 0;
function nextFigs(n) {
  const out = [];
  for (let k = 0; k < n; k++) out.push(FIGS[(figCursor++) % FIGS.length]);
  return out;
}
function windowHTML(list) {
  const f = list[0];
  return `<div class="fig-window">
        <div class="fig-win-bar"><i></i><i></i><i></i><span>${f.name}.gif</span></div>
        <div class="fig-win-body"><div class="fig-img"><img src="${f.src}" alt="" loading="lazy" decoding="async"></div></div>
      </div>`;
}
function figsHTML(list, cls, style) {
  return `<div class="figs ${cls}"${style ? ` style="${style}"` : ""}>${list.map(f => `
        <figure class="fig">
          <div class="fig-bar"><span><b>fig.${String(++figNo).padStart(2,"0")}</b> ${f.name}.gif</span><span>loop</span></div>
          <div class="fig-img"><img src="${f.src}" alt="" loading="lazy" decoding="async"></div>
          <figcaption class="fig-cap">${f.cap}</figcaption>
        </figure>`).join("")}
      </div>`;
}

/* ── Blog posts ────────────────────────────────────────────────────── */
function loadPosts() {
  const dir = path.join(__dirname, "src", "posts");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(d => fs.existsSync(path.join(dir, d, "index.md")))
    .map(d => {
      const raw = fs.readFileSync(path.join(dir, d, "index.md"), "utf8");
      const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      const meta = Object.fromEntries(m[1].split("\n").map(l => [l.slice(0,l.indexOf(":")).trim(), l.slice(l.indexOf(":")+1).trim()]));
      const body = m[2].trim();
      return { dir:d, slug:meta.slug||d, ...meta, body, words:body.split(/\s+/).length };
    })
    .sort((a,b) => b.date.localeCompare(a.date));
}
const POSTS = loadPosts();

/* ── Markdown ──────────────────────────────────────────────────────── */
const esc = t => t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function inline(t) {
  const codes = [];
  t = t.replace(/`([^`]+)`/g, (_,c) => { codes.push(esc(c)); return `\u0000${codes.length-1}\u0000`; });
  t = esc(t)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*]+)\*/g, "$1<em>$2</em>");
  return t.replace(/\u0000(\d+)\u0000/g, (_,i) => `<code>${codes[i]}</code>`);
}
function markdown(md) {
  const out = [];
  const blocks = md.replace(/\r/g,"").split(/(```[^\n]*\n[\s\S]*?\n```)/).filter(b => b.trim());
  for (const chunk of blocks) {
    if (chunk.startsWith("```")) { out.push(`<pre><code>${esc(chunk.replace(/^```.*\n/,"").replace(/\n?```$/,""))}</code></pre>`); continue; }
    for (const para of chunk.split(/\n{2,}/)) {
      const t = para.trim();
      if (!t) continue;
      if (/^### /.test(t)) out.push(`<h3>${inline(t.slice(4))}</h3>`);
      else if (/^## /.test(t)) out.push(`<h2>${inline(t.slice(3))}</h2>`);
      else if (/^!\[[^\]]*\]\([^)]+\)$/.test(t)) out.push(`<figure>${inline(t)}</figure>`);
      else if (/^(- .*\n?)+$/.test(t)) out.push(`<ul>${t.split("\n").map(l => `<li>${inline(l.slice(2))}</li>`).join("")}</ul>`);
      else out.push(`<p>${inline(t.replace(/\n/g," "))}</p>`);
    }
  }
  return out.join("\n");
}

/* ── Shell template ────────────────────────────────────────────────── */
const ASSET_V = Date.now().toString(36);
function shell(title, desc, body, opts = {}) {
  figNo = 0; // fig numbers restart on every page (sec() runs before shell())
  const isHome = opts.isHome || false;
  const backHref = opts.backHref || "/";
  const backLabel = opts.backLabel || "back";
  
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
<meta name="theme-color" content="#050505">
<script>(function(){var t=null;try{t=new URLSearchParams(location.search).get('theme')}catch(e){}if(t!=='light'&&t!=='dark'){try{t=localStorage.getItem('d3-theme')}catch(e){}}if(t!=='light'&&t!=='dark')t='dark';document.documentElement.setAttribute('data-theme',t)})();</script>
<link rel="stylesheet" href="/draft-styles.css?v=${ASSET_V}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
</head>
<body>
<div id="loader" aria-hidden="true"><div class="ld-box"><img src="/img/loader.gif?v=${ASSET_V}" alt="" onerror="this.parentNode.classList.add('nogif');this.remove()"><div class="ld-bar"><i id="ldFill"></i></div><div class="ld-row"><span class="ld-txt">loading<i>.</i><i>.</i><i>.</i></span><span id="ldPct">000%</span></div></div></div>
<script>try{if(sessionStorage.getItem('d3-replay'))sessionStorage.removeItem('d3-replay');else if(sessionStorage.getItem('d3-loaded'))document.documentElement.classList.add('ld-skip')}catch(e){}</script>

<nav class="topnav">
  <a href="/" class="logo">Govind Pradeep</a>
  <div class="links">
    ${isHome ? "" : `<a href="/">home</a>`}
    <a href="/systems/">systems</a>
    <a href="/capabilities/">capabilities</a>
    <a href="/experience/">experience</a>
    <a href="/about/">about</a>
    <a href="${BLOG_URL}">blog</a>
    <a href="/contact/" class="cta">contact</a>
  </div>
  <div class="nav-ctrl">
    <button class="theme-toggle" id="themeToggle" aria-label="Toggle light and dark mode"><svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>
    <button class="hamburger" id="navToggle" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
  </div>
</nav>

${isHome ? "" : `<div class="sec short"><div class="wrap"><p class="backlink"><a href="${backHref}"><span class="arrow">←</span> ${backLabel}</a></p></div></div>\n`}
${body}

<footer>
  <span>© 2026 ${NAME}</span>
  <span style="display:flex;gap:16px"><a href="https://www.linkedin.com/in/devilasenare/" target="_blank" rel="noopener">linkedin</a><a href="https://github.com/D3vilsnar3" target="_blank" rel="noopener">github</a><a href="/resume/Govind_Pradeep_Resume.pdf" download>resume</a></span>
</footer>

<script src="/js/gen-art.js?v=${ASSET_V}"></script>
<script src="/js/cursor.js?v=${ASSET_V}"></script>
<script>
document.addEventListener('DOMContentLoaded',()=>{if(!window.GenArt)return;document.querySelectorAll('[data-art]').forEach(el=>{GenArt.mount(el,el.dataset.art,{seed:+(el.dataset.seed||0)})});if(GenArt.background)GenArt.background(document.body)});
(function(){
  var nav=document.querySelector('.topnav'),links=nav.querySelector('.links'),logo=nav.querySelector('.logo'),ctrl=nav.querySelector('.nav-ctrl'),btn=document.getElementById('navToggle');
  function close(){btn.classList.remove('open');links.classList.remove('open');document.body.classList.remove('menu-open');btn.setAttribute('aria-expanded','false')}
  // Collapse ALL links into the hamburger as soon as any one of them would not fit.
  function fit(){
    var wasOpen=links.classList.contains('open');
    nav.classList.add('fitting');nav.classList.remove('collapsed');
    var cs=getComputedStyle(nav),avail=nav.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    var need=logo.scrollWidth+links.scrollWidth+ctrl.scrollWidth+48;
    if(need>avail||nav.scrollWidth>nav.clientWidth){nav.classList.add('collapsed');if(wasOpen)links.classList.add('open')}else close();
    void links.offsetWidth;requestAnimationFrame(function(){nav.classList.remove('fitting')});
  }
  btn.addEventListener('click',function(){var o=!links.classList.contains('open');btn.classList.toggle('open',o);links.classList.toggle('open',o);document.body.classList.toggle('menu-open',o);btn.setAttribute('aria-expanded',String(o))});
  links.addEventListener('click',function(e){if(e.target.closest('a'))close()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  var t,lw=innerWidth;window.addEventListener('resize',function(){if(innerWidth===lw)return;lw=innerWidth;clearTimeout(t);t=setTimeout(fit,60)});
  fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
  // Experience rail: fills as you scroll, dots light up as the line reaches them
  var rails=[].slice.call(document.querySelectorAll('.timeline'));
  if(rails.length){
    var tick=false;
    function rail(){tick=false;var mid=innerHeight*0.55;rails.forEach(function(tl){var r=tl.querySelector('.timeline-rail'),f=r&&r.querySelector('i');if(!f)return;var b=r.getBoundingClientRect(),pr=Math.max(0,Math.min(1,(mid-b.top)/b.height));f.style.transform='scaleY('+pr+')';tl.querySelectorAll('.tl-dot').forEach(function(d){d.classList.toggle('lit',d.getBoundingClientRect().top<mid)})})}
    addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(rail)}},{passive:true});addEventListener('resize',rail);rail();
    if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      document.documentElement.classList.add('reveal-on');
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -8% 0px'});
      document.querySelectorAll('.tl-item').forEach(function(el){io.observe(el)});
    }
  }
  // Theme
  var meta=document.querySelector('meta[name=theme-color]');
  function apply(th){document.documentElement.setAttribute('data-theme',th);if(meta)meta.content=th==='light'?'#f2f1ec':'#050505';window.dispatchEvent(new CustomEvent('themechange',{detail:th}))}
  apply(document.documentElement.getAttribute('data-theme')||'dark');
  document.getElementById('themeToggle').addEventListener('click',function(){var th=document.documentElement.getAttribute('data-theme')==='light'?'dark':'light';try{localStorage.setItem('d3-theme',th)}catch(e){}apply(th)});
})();
</script>
<script>
(function(){var l=document.getElementById('loader'),fired=false;if(!l)return;
var MIN=3000,fill=document.getElementById('ldFill'),pct=document.getElementById('ldPct'),shown=0,loaded=false;
var imgs=[].slice.call(document.images).filter(function(i){if(l.contains(i))return false;if(i.getAttribute('loading')!=='lazy')return true;var r=i.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0});
var fontsOk=false;try{document.fonts.ready.then(function(){fontsOk=true})}catch(e){fontsOk=true}
function real(){var n=imgs.length+2,d=(fontsOk?1:0)+(loaded?1:0);for(var k=0;k<imgs.length;k++)if(imgs[k].complete)d++;return d/n}
function finish(){if(fired)return;fired=true;l.classList.add('done');try{sessionStorage.setItem('d3-loaded','1')}catch(e){}}
var last=performance.now();function tick(){if(fired)return;var t=performance.now(),dt=t-last,r=real(),target=Math.min(r,t/MIN);last=t;
if(t>8000)target=1;shown+=(target-shown)*(1-Math.exp(-dt/140));if(target-shown<.004)shown=target;
if(fill)fill.style.transform='scaleX('+shown.toFixed(4)+')';if(pct)pct.textContent=('00'+Math.round(shown*100)).slice(-3)+'%';
if(shown>=1){setTimeout(finish,250);return}setTimeout(tick,30)}
if(document.documentElement.classList.contains('ld-skip'))finish();else{if(document.readyState==='complete')loaded=true;else addEventListener('load',function(){loaded=true});tick();setTimeout(finish,8500)}
var logo=document.querySelector('.topnav .logo');if(logo)logo.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;e.preventDefault();
try{sessionStorage.setItem('d3-replay','1')}catch(x){}var im=l.querySelector('img');if(im)im.src=im.src;l.style.transition='none';document.documentElement.classList.remove('ld-skip');l.classList.remove('done');void l.offsetWidth;l.style.transition='';
setTimeout(function(){location.href=logo.getAttribute('href')||'/'},80)})})();
</script>
</body>
</html>`;
}

/* ── Section builder with accents ──────────────────────────────────── */
function sec(id, content, cls = "", opts = {}) {
  // every section heading is a link: to its page (home) or to itself (subpages)
  const href = opts.href || `#${id}`;
  content = content.replace(/<h2>([^<]+)<\/h2>/, `<h2><a href="${href}">$1</a></h2>`);
  let inner = content;
  if (opts.figs !== false) {
    let L;
    if (opts.figNames) {
      const list = opts.figNames.map(n => FIGS.find(f => f.name === n));
      L = { kind: opts.kind || "head", cls: "figs-head", n: list.length,
            style: `--fn:${list.length};--fs:${list.length === 3 ? 112 : list.length === 1 ? 150 : 150}px` };
      const figs = (L.kind === "window" || L.kind === "hold" || L.kind === "flank" || L.kind === "rail") ? "" : figsHTML(list, "figs-head", L.style);
      if (L.kind === "hold") {
        const f = list[0];
        inner = `<div class="cap-hold">
        <div class="fig-win-bar"><i></i><i></i><i></i><span>${f.name}.gif</span></div>
        <div class="cap-hold-body"><img class="cap-hold-gif" src="${f.src}" alt="" loading="lazy" decoding="async"><div class="cap-hold-in">${content}</div></div>
      </div>`;
      } else if (L.kind === "rail") {
        inner = `<div class="rail"><div class="rail-main">${content}</div>${figsHTML(list, "rail-figs")}</div>`;
      } else if (L.kind === "flank") {
        inner = `<div class="flank">${figsHTML([list[0]], "flank-fig")}<div class="flank-main">${content}</div>${figsHTML([list[1]], "flank-fig")}</div>`;
      } else if (L.kind === "window") {
        inner = content.replace(/<div class="sec-head">[\s\S]*?<\/div>/, m => `<div class="head-split">${m}${windowHTML(list)}</div>`);
      } else {
        inner = content.replace(/<div class="sec-head">[\s\S]*?<\/div>/, m => `<div class="head-split">${m}${figs}</div>`);
      }
    } else {
      L = opts.layout === "side" ? { kind:"side", cls:"", n:2 }
        : opts.layout === "head" ? { kind:"head", cls:"figs-head", n:2 }
        : LAYOUTS[(layoutCursor++) % LAYOUTS.length];
      const figs = figsHTML(nextFigs(L.n), L.kind === "side" ? "" : L.cls);
      if (L.kind === "head") inner = content.replace(/<div class="sec-head">[\s\S]*?<\/div>/, m => `<div class="head-split">${m}${figs}</div>`);
      else if (L.kind === "side") inner = `<div class="with-side ${L.cls}"><div class="side-main">${content}</div>${figs}</div>`;
      else if (L.kind === "top") inner = `${figs}\n${content}`;
      else inner = `${content}\n      ${figs}`;
    }
  }
  return `<section class="sec${cls ? " " + cls : ""}" id="${id}">
    <div class="grain"></div>
    <div class="wrap">
${inner}
    </div>
  </section>`;
}

const SYSTEMS_LEDE = `<p class="sec-lede"><b>7+ years</b> building automation and AI systems that run in production: four and a half years (2019–2023) as an AI engineer shipping chatbots, voice IVR, multi-modal extraction, CCTV analytics and scrapers for clients, and three years since (2024–now) as a senior automation &amp; AI engineer, owning ML pipelines, computer-vision quality control, on-device models and autonomous agents. Below is what I've built: live work, the projects I run for myself, and the archive.</p>`;

/* ── Writing: each post in its own numbered block ── */
function blogHTML(posts) {
  return `<div class="bl-list">${posts.map((p, i) => {
    const mins = Math.max(1, Math.round(p.words / 220));
    const tags = (p.tags || "").split(",").map(t => t.trim()).filter(Boolean);
    return `
        <a class="bl-card" href="${BLOG_URL}${p.slug}/">
          <div class="bl-bar"><span><b>post.${String(posts.length - i).padStart(2,"0")}</b> ${esc(p.slug)}.md</span><span>${esc(p.date)} · ${mins} min</span></div>
          <div class="bl-body">
            <h3 class="bl-title">${esc(p.title)}</h3>
            <p class="bl-sum">${esc(p.summary)}</p>
            <div class="bl-foot">
              <ul class="bl-tags">${tags.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
              <span class="bl-go">read →</span>
            </div>
          </div>
        </a>`; }).join("")}
      </div>`;
}

/* ── Experience timeline (shared by home + /experience/) ── */
function experienceHTML(compact) {
  let raw = fs.readFileSync(path.join(SRC, "experience.html"), "utf8").trim();
  raw = raw.replace(/<p class="cmd">[\s\S]*?<\/p>\s*/i, "").replace(/<h2 class="page-title">[\s\S]*?<\/h2>\s*/i, "");
  raw = raw.replace(/<h2 class="tl-role">/g, '<h3 class="tl-role">').replace(/(<h3 class="tl-role">[\s\S]*?)<\/h2>/g, "$1</h3>");
  raw = raw.replace(/id="railFill"/, "");
  return `<div class="exp${compact ? " exp-compact" : ""}">${raw}</div>`;
}

/* ── Build home page ───────────────────────────────────────────────── */
function buildHome() {
  const featured = PROJECTS.filter(p => !p.archive);
  const archived = PROJECTS.filter(p => p.archive);
  
  const heroSec = sec("hero", `
      <div class="hero-grid"><div class="hero-l">
      <p class="prompt"><i>$</i> whoami<span class="cur"></span></p>
      <h1>${NAME}</h1>
      <p style="margin-top:16px;font:400 15px/1.6 var(--sans);max-width:48ch">Senior Automation & AI Systems Engineer. I build systems that act on their own — autonomous agents, computer vision pipelines, and production ML.</p>
      <div class="btns">
        <a href="/systems/" class="btn f">view systems</a>
        <a href="/contact/" class="btn">get in touch</a>
        <a href="/resume/Govind_Pradeep_Resume.pdf" class="btn" download>resume ↓</a>
      </div></div>
      <aside class="fidget fidget-panel" aria-label="Interactive ripple toy">
        <div class="fig-bar"><span><b>ripple.sys</b> fidget panel</span><span class="pf-stat">idle</span></div>
        <div class="fidget-screen" data-art="pinfield" data-seed="9">
          <span class="fidget-anno tl">drag = disturb</span>
          <span class="fidget-anno br">click = drop</span>
        </div>
        <div class="pf-ctrl"><button type="button" data-pf="rain">rain</button><button type="button" data-pf="mode">mode: dots</button><button type="button" data-pf="calm">calm</button></div>
      </aside></div>`, "", { figs:false });
  layoutCursor++; figCursor += 2; // keep the gif rotation of later sections unchanged

  const statsSec = sec("stats", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> tail -f systems.log --summary</p>
        <h2>By the numbers</h2>
      </div>
      <div class="stats">
        <div><strong>40+</strong><span>projects shipped</span></div>
        <div><strong>7 yrs</strong><span>AI & automation</span></div>
        <div><strong>120–150</strong><span>APIs & endpoints</span></div>
        <div><strong>2.2M+</strong><span>rows processed</span></div>
        <div><strong>9</strong><span>browser extensions</span></div>
        <div><strong>3</strong><span>on-device ML models</span></div>
      </div>`, "short", { href:"/experience/", figNames:["torus","sinkhole","bloom"] });

  const expSec = sec("experience", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> cat experience.log | head</p>
        <h2>Experience</h2>
        <p class="sec-lede">Seven years across two companies, newest first. <a href="/experience/" class="inline-more">full log →</a></p>
      </div>
      ${experienceHTML(true)}`, "short", { href:"/experience/", figNames:["checker"] });

  const sysCards = featured.map((p, i) => `
        <a href="/systems/${p.slug}/" class="sys-card">
          <span class="card-open">open →</span>
          <div class="art-wrap" data-art="${p.art}" data-seed="${i}"></div>
          <div class="card-body">
            <div class="card-tag">[${STATUS_TAG[p.status]}]</div>
            <div class="card-title">${p.title}</div>
            <div class="card-desc">${p.metric}</div>
          </div>
        </a>`).join("");

  const systemsSec = sec("systems", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> ls -la systems/ | head -n ${featured.length}</p>
        <h2>Systems</h2>
        ${SYSTEMS_LEDE}
      </div>
      <div class="sys-grid">
${sysCards}
      </div>`, "short", { href:"/systems/", figNames:["maze","wormhole"] });

  const capItems = [
    { t:"AI & LLM Integration", d:"AWS Bedrock, Hugging Face, fine-tuned LLaMA, RAG, Rasa, DialogFlow" },
    { t:"Computer Vision & ML", d:"CNN detection, Keras/TensorFlow → ONNX → CoreML, on-device inference" },
    { t:"Browser Automation", d:"Selenium, Playwright, extensions, human-paced scraping at scale" },
    { t:"Cloud & Backend", d:"AWS Lambda, DynamoDB, S3, ECR, Flask, Express, Docker" },
    { t:"Data Engineering", d:"Structured extraction, dedup, 2.2M+ rows, incremental resume" },
    { t:"Team Leadership", d:"Annotator teams, QA pipelines, internal tooling, attribution workflows" },
  ];
  const capsSec = sec("capabilities", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> ls -la capabilities/</p>
        <h2>What I build with</h2>
      </div>
      <div class="caps">
${capItems.map(c => `        <div><h3>${c.t}</h3><p>${c.d}</p></div>`).join("\n")}
      </div>`, "short", { href:"/capabilities/", figNames:["pebbles"], kind:"hold" });

  const blogItems = POSTS.slice(0,3).map(p => `
        <a href="${BLOG_URL}${p.slug}/" class="blog-item">
          <div class="bi-tag">[post]</div>
          <div class="bi-title">${esc(p.title)}</div>
          <div class="bi-summary">${esc(p.summary)}</div>
          <div class="bi-meta">${p.date} · ${Math.max(1,Math.round(p.words/220))} min</div>
        </a>`).join("");

  const blogSec = POSTS.length ? sec("blog", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> cat blog/</p>
        <h2>Writing</h2>
      </div>
      ${blogHTML(POSTS.slice(0,3))}`, "short", { href:BLOG_URL, figNames:["portal"] }) : "";

  const contactSec = sec("contact", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> whois govind</p>
        <h2>Get in touch</h2>
        <p class="sec-lede">Open to new work. Bangalore, India, remote-friendly.</p>
      </div>
      ${contactHTML()}`, "short", { href:"/contact/", figs:false });

  const aboutSec = sec("about", aboutBlock(aboutRaw()), "short", { href:"/about/", figs:false });
  const body = [heroSec, statsSec, systemsSec, expSec, capsSec, aboutSec, blogSec, contactSec].filter(Boolean).join("\n\n");
  return shell(
    `${NAME} — Senior Automation & AI Systems Engineer`,
    "Govind Pradeep — Senior Automation & AI Systems Engineer. Builds systems that act on their own.",
    body,
    { isHome: true }
  );
}

/* ── Build /systems/ page ──────────────────────────────────────────── */
function buildSystemsPage() {
  const groups = [
    { id:"active", label:"Active", items: PROJECTS.filter(p => !p.archive && !p.personal) },
    { id:"personal", label:"Personal", items: PROJECTS.filter(p => p.personal) },
    { id:"archive", label:"Archive", items: PROJECTS.filter(p => p.archive) },
  ];
  
  let content = `
      <div class="sec-head">
        <p class="prompt"><i>$</i> ls -la systems/</p>
        <h2>Systems</h2>
        ${SYSTEMS_LEDE}
        <p style="color:var(--dim);font:400 12px var(--mono);margin-top:10px"># ${PROJECTS.length} systems</p>
      </div>`;

  let seed = 0;
  for (const g of groups) {
    content += `\n      <h3 class="sys-sub" id="${g.id}"><a href="#${g.id}">${g.label} · ${g.items.length}</a></h3>`;
    content += `\n      <div class="sys-full">`;
    for (const p of g.items) {
      content += `
        <a class="sys-entry" href="/systems/${p.slug}/">
          <div class="se-art" data-art="${p.art}" data-seed="${seed++}"></div>
          <div class="se-body">
            <div class="se-tag">[${STATUS_TAG[p.status]}]</div>
            <div class="se-title">${p.title}</div>
            ${p.pipeline ? `<div class="se-pipe">${p.pipeline}</div>` : ""}
            <div class="se-metric"># ${p.metric}</div>
          </div>
          <span class="se-go">open →</span>
        </a>`;
    }
    content += `\n      </div>`;
  }

  const body = sec("systems", content, "short", { figNames:["maze","wormhole"] });
  return shell(`Systems — ${NAME}`, "All systems built by Govind Pradeep.", body, { backHref:"/", backLabel:"home" });
}

/* ── Build individual project page ─────────────────────────────────── */
function buildProjectPage(proj, idx) {
  const writeupFile = path.join(SRC, "systems", `${proj.slug}.html`);
  const writeup = fs.existsSync(writeupFile) ? fs.readFileSync(writeupFile, "utf8").trim() : "<p>Details coming soon.</p>";
  
  const content = `
      <div class="proj-hero">
        <div class="proj-art" data-art="${proj.art}" data-seed="${idx}"></div>
        <div class="proj-meta">
          <div class="pm-tag">[${STATUS_TAG[proj.status]}]${proj.archive ? " · archive" : ""}${proj.personal ? " · personal" : ""}</div>
          <h1 class="pm-title">${proj.title}</h1>
          ${proj.pipeline ? `<div class="pm-pipeline">${proj.pipeline}</div>` : ""}
          <div class="pm-metric"># ${proj.metric}</div>
        </div>
      </div>
      <div class="proj-body">
${writeup}
      </div>`;

  const body = sec(proj.slug, content, "short", { figs:false }); // project pages: in-house gen-art only, no GIFs
  return shell(
    `${proj.title} — ${NAME}`,
    `${proj.title} — ${proj.metric}`,
    body,
    { backHref:"/systems/", backLabel:"all systems" }
  );
}

/* ── Build /capabilities/ page ─────────────────────────────────────── */
function buildCapabilitiesPage() {
  let raw = fs.readFileSync(path.join(SRC, "capabilities.html"), "utf8").trim();
  // Strip duplicate heading and prompt already provided by sec-head
  raw = raw.replace(/<p class="cmd">[\s\S]*?<\/p>\s*/i, "");
  raw = raw.replace(/<h2 class="page-title">[\s\S]*?<\/h2>\s*/i, "");
  const body = sec("capabilities", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> ls -la capabilities/</p>
        <h2>What I build with</h2>
      </div>
      <div class="proj-body">${raw}</div>`, "short", { figNames:["hallway","drift","mesh"], kind:"rail" });
  return shell(`Capabilities — ${NAME}`, "Full capabilities.", body, { backHref:"/", backLabel:"home" });
}

/* ── Build /experience/ page ───────────────────────────────────────── */
function buildExperiencePage() {
  const body = sec("experience", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> cat experience.log</p>
        <h2>Experience</h2>
        <p class="sec-lede">Where I've been building, newest first.</p>
      </div>
      ${experienceHTML(false)}`, "short", { figNames:["checker"] });
  return shell(`Experience — ${NAME}`, "Work experience.", body, { backHref:"/", backLabel:"home" });
}

/* ── Build /about/ page ────────────────────────────────────────────── */
function aboutRaw() {
  return fs.readFileSync(path.join(SRC, "about.html"), "utf8").trim()
    .replace(/<p class="cmd">[\s\S]*?<\/p>\s*/i, "").replace(/<h2 class="page-title">[\s\S]*?<\/h2>\s*/i, "");
}
function aboutBlock(raw) {
  return `
      <div class="sec-head">
        <p class="prompt"><i>$</i> cat about.txt</p>
        <h2>About</h2>
      </div>
      <div class="about-grid">
        <div class="proj-body">${raw}</div>
        <aside class="fidget fidget-about" aria-label="Interactive node toy">
          <div class="fig-bar"><span><b>plexus.sys</b> fidget</span><span>move · click</span></div>
          <div class="fidget-screen" data-art="plexus" data-seed="4">
            <span class="fidget-anno tl">pointer = probe</span>
            <span class="fidget-anno br">click = scatter</span>
          </div>
        </aside>
      </div>`;
}
function buildAboutPage() {
  const raw = aboutRaw();
  const body = sec("about", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> cat about.txt</p>
        <h2>About</h2>
      </div>
      <div class="about-grid">
        <div class="proj-body">${raw}</div>
        <aside class="fidget fidget-about" aria-label="Interactive node toy">
          <div class="fig-bar"><span><b>plexus.sys</b> fidget</span><span>move · click</span></div>
          <div class="fidget-screen" data-art="plexus" data-seed="4">
            <span class="fidget-anno tl">pointer = probe</span>
            <span class="fidget-anno br">click = scatter</span>
          </div>
        </aside>
      </div>`, "short", { figs:false });
  return shell(`About — ${NAME}`, "About Govind Pradeep.", body, { backHref:"/", backLabel:"home" });
}

/* ── Build /blog/ page ─────────────────────────────────────────────── */
function buildBlogPage() {
  const blogItems = POSTS.map(p => `
        <a href="${BLOG_URL}${p.slug}/" class="blog-item">
          <div class="bi-tag">[post]</div>
          <div class="bi-title">${esc(p.title)}</div>
          <div class="bi-summary">${esc(p.summary)}</div>
          <div class="bi-meta">${p.date} · ${Math.max(1,Math.round(p.words/220))} min read</div>
        </a>`).join("");

  const body = sec("blog", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> ls blog/</p>
        <h2>Blog</h2>
      </div>
      ${POSTS.length ? blogHTML(POSTS) : "<p style='color:var(--dim)'>Coming soon.</p>"}`, "short", { figNames:["portal"] });
  return shell(`Blog — ${NAME}`, "Writing on automation, AI engineering.", body, { backHref:"/", backLabel:"home" });
}


/* ── Contact blocks: grouped, numbered cards (shared by home + /contact/) ── */
const CONTACT_GROUPS = [
  { id:"talk", label:"Talk", note:"fastest way to reach me", items:[
    { href:"/book", key:"call", title:"Book a 30-minute call", sub:"Pick a slot. No forms, no back-and-forth.", hero:true },
    { href:"mailto:govindpradeep1998@gmail.com", key:"mail", title:"Send an email", sub:"govindpradeep1998@gmail.com" },
  ]},
  { id:"elsewhere", label:"Elsewhere", note:"work and code in public", items:[
    { href:"https://www.linkedin.com/in/devilasenare/", key:"in", title:"LinkedIn", sub:"linkedin.com/in/devilasenare", ext:true },
    { href:"https://github.com/D3vilsnar3", key:"gh", title:"GitHub", sub:"github.com/D3vilsnar3", ext:true },
  ]},
  { id:"paper", label:"On paper", note:"the one-page version", items:[
    { href:"/resume/Govind_Pradeep_Resume.pdf", key:"pdf", title:"Download résumé", sub:"PDF, one page", dl:true },
  ]},
];
function contactHTML(groups = CONTACT_GROUPS) {
  let n = 0;
  return `<div class="ct-groups">${groups.map(g => `
        <div class="ct-group" id="contact-${g.id}">
          <div class="ct-head"><a href="#contact-${g.id}">${g.label}</a><span>${g.note}</span></div>
          <div class="ct-grid">${g.items.map(it => `
            <a class="ct-card${it.hero ? " ct-hero" : ""}" href="${it.href}"${it.ext ? ' target="_blank" rel="noopener"' : ""}${it.dl ? " download" : ""}>
              <span class="ct-no">${String(++n).padStart(2,"0")}</span>
              <span class="ct-key">${it.hero ? "recommended" : it.key}</span>
              <span class="ct-title">${it.title}</span>
              <span class="ct-sub">${it.sub}</span>
              <span class="ct-go" aria-hidden="true">${it.dl ? "↓" : it.ext ? "↗" : "→"}</span>
            </a>`).join("")}
          </div>
        </div>`).join("")}
      </div>`;
}

/* ── Build /contact/ page ──────────────────────────────────────────── */
function buildContactPage() {
  const body = sec("contact", `
      <div class="sec-head">
        <p class="prompt"><i>$</i> whois govind</p>
        <h2>Get in touch</h2>
        <p class="sec-lede">Open to new work. Bangalore, India, remote-friendly. A call is quickest; email if you'd rather write it down.</p>
      </div>
      ${contactHTML()}`, "short", { figs:false });
  return shell(`Contact — ${NAME}`, "Get in touch with Govind Pradeep.", body, { backHref:"/", backLabel:"home" });
}

/* ── Build blog post pages ─────────────────────────────────────────── */
function buildBlogPost(post) {
  const body = sec(post.slug, `
      <div class="sec-head">
        <p class="prompt"><i>$</i> cat blog/${post.slug}.md</p>
        <p style="color:var(--dim);font:400 12px var(--mono);margin-top:8px">${post.date} · ${Math.max(1,Math.round(post.words/220))} min read · ${post.tags || ""}</p>
        <h1 style="margin-top:16px">${esc(post.title)}</h1>
      </div>
      <div class="post-body">
${markdown(post.body)}
      </div>`, "short", { figs:false });
  return shell(`${post.title} — ${NAME}`, post.summary, body, { backHref:BLOG_URL, backLabel:"all posts" });
}

/* ── GENERATE ──────────────────────────────────────────────────────── */
console.log("Building draft site...\n");
let count = 0;

// Home
fs.writeFileSync(path.join(OUT, "index.html"), buildHome());
console.log("  /                 <- home"); count++;

// Systems listing
fs.mkdirSync(path.join(OUT, "systems"), { recursive: true });
fs.writeFileSync(path.join(OUT, "systems", "index.html"), buildSystemsPage());
console.log("  /systems/         <- all systems"); count++;

// Individual project pages
PROJECTS.forEach((p, i) => {
  const dir = path.join(OUT, "systems", p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), buildProjectPage(p, i));
  console.log(`  /systems/${p.slug}/`); count++;
});

// Capabilities
fs.mkdirSync(path.join(OUT, "capabilities"), { recursive: true });
fs.writeFileSync(path.join(OUT, "capabilities", "index.html"), buildCapabilitiesPage());
console.log("  /capabilities/    <- capabilities"); count++;

// Experience
fs.mkdirSync(path.join(OUT, "experience"), { recursive: true });
fs.writeFileSync(path.join(OUT, "experience", "index.html"), buildExperiencePage());
console.log("  /experience/      <- experience"); count++;

// About
fs.mkdirSync(path.join(OUT, "about"), { recursive: true });
fs.writeFileSync(path.join(OUT, "about", "index.html"), buildAboutPage());
console.log("  /about/           <- about"); count++;


// Blog pages are served from blog.d3vilsnar3.com, where "/" is the blog itself.
// Point Home links ("/" and "/#…") at the main site explicitly.
const MAIN = "https://d3vilsnar3.com";
const mainHome = (html) => html.replace(/href="\/(#[^"]*)?"/g, (m, h) => `href="${MAIN}/${h || ""}"`);
// Blog listing
fs.mkdirSync(path.join(OUT, "blog"), { recursive: true });
fs.writeFileSync(path.join(OUT, "blog", "index.html"), mainHome(buildBlogPage()));
console.log("  /blog/            <- blog listing"); count++;

// Contact
fs.mkdirSync(path.join(OUT, "contact"), { recursive: true });
fs.writeFileSync(path.join(OUT, "contact", "index.html"), buildContactPage());
console.log("  /contact/         <- contact"); count++;

// Blog posts
for (const post of POSTS) {
  const srcDir = path.join(__dirname, "src", "posts", post.dir);
  const outDir = path.join(OUT, "blog", post.slug);
  fs.mkdirSync(outDir, { recursive: true });
  // Copy assets
  for (const f of fs.readdirSync(srcDir).filter(f => f !== "index.md")) {
    fs.copyFileSync(path.join(srcDir, f), path.join(outDir, f));
  }
  fs.writeFileSync(path.join(outDir, "index.html"), mainHome(buildBlogPost(post)));
  console.log(`  /blog/${post.slug}/`); count++;
}

console.log(`\n✓ ${count} pages built.`);
