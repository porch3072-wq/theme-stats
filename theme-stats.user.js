// ==UserScript==
// @name         테마통계
// @namespace    theme-stats
// @version      2.10.0
// @description  스케줄 표에서 테마 통계 (팝업 표, 점수, T 체크, 질문하기)
// @match        *://smmate.com/schedule2n.htm*
// @match        *://*.smmate.com/schedule2n.htm*
// @noframes
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @updateURL    https://raw.githubusercontent.com/porch3072-wq/theme-stats/main/theme-stats.user.js
// @downloadURL  https://raw.githubusercontent.com/porch3072-wq/theme-stats/main/theme-stats.user.js
// ==/UserScript==

(function () {
'use strict';

const run = () => {
  const themes = {"가을동화":["가동"],"구름":[],"기로연":["기로연가족"],"달항아리":["달","그냥달"],"돌상별채":["별채","전통"],"돌상안채":[],"돌쇠":[],"동백이":[],"동백포차":["포차","동백"],"드리밍":[],"러브스토리":["벌룬","피싱","레인보우","코튼","엘리펀트","돌스","포니","피아노"],"레빗가든":["레빗","래빗","래빗가든"],"레이첼":[],"로켓":[],"루브르":[],"마리오":[],"뤼미에르 블랑슈":["르미에르","뤼미에르","블랑슈","뤼미"],"발레":[],"백달항아리":["백달"],"보름달":[],"봄날애":["봄날"],"블랑":[],"블러쉬 가든":["블러쉬"],"비밀의 화원":["화원"],"슈퍼스타":["슈스"],"아이스크림":["아크"],"애비뉴엘":["에비","에뉴","애비","애비뉴앨","애비뉴"],"왕의 품격":["왕품"],"청오름":[],"캔디팝":[],"코코 앤 테디":["코코","테디"],"코티지":[],"크리미 모닝":["크리미"],"타이니 그린하우스":["타이니"],"토마토 수프":["토마토"],"파티돌상":["파티"],"퓨어플라워":["퓨플"],"피치 코랄 블로썸":["피치"],"핑크블랑":["핑블"],"해를 품은 달":["해품달"],"해피 바쓰":["바스","바쓰"],"행복상회":["행상"],"루즈 드 노엘":["루즈","노엘"],"솜사탕":["솜"],"은하수":["밀키웨이","밀키"],"레트로":[]};
  const ns = s => s.replace(/\s/g, "");
  const nodes = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) if (tw.currentNode.textContent.trim()) nodes.push(tw.currentNode);
  const find = re => nodes.find(n => re.test(ns(n.textContent)));
  const a = find(/^1-돌1/), b = find(/^10-빌\+주/);
  if (!a || !b) { alert("'1-돌1' 또는 '10-빌+주' 제목칸을 못 찾았어요."); return; }
  const cellOf = n => n.parentElement.closest("td,th") || n.parentElement;
  const L = cellOf(a).getBoundingClientRect().left, R = cellOf(b).getBoundingClientRect().right, T = cellOf(a).getBoundingClientRect().bottom;
  const inside = r => { const x = r.left + r.width / 2; return x >= L && x <= R && r.top >= T; };
  const rectMap = new Map([...document.querySelectorAll("td,th")].map(c => [c, c.getBoundingClientRect()]));
  const midX = c => { const r = rectMap.get(c) || c.getBoundingClientRect(); return r.left + r.width / 2; };
  const hb = cellOf(a).getBoundingClientRect();
  const cols = [...rectMap.keys()].filter(h => !h.querySelector("td") && Math.abs(rectMap.get(h).top - hb.top) < 3 && midX(h) >= L && midX(h) <= R).map(h => { const hr = rectMap.get(h); let target = null, best = Infinity; rectMap.forEach((r, c) => { if (c === h || c.tagName !== "TD" || c.querySelector("td")) return; const x = r.left + r.width / 2; if (x >= hr.left && x <= hr.right && r.top >= hr.bottom - 2 && r.top < best) { best = r.top; target = c; } }); return {name: ((h.innerText || h.textContent || "").trim().split(/\n/)[0] || "").trim(), l: hr.left, r: hr.right, target, cells: [], tag: null}; });
  const colOf = td => { const x = midX(td); return cols.find(k => x >= k.l && x <= k.r); };
  const pairs = [];
  for (const [t, al] of Object.entries(themes)) [t, ...al].forEach(w => { pairs.push([w, t]); if (/\s/.test(w)) pairs.push([ns(w), t]); });
  pairs.sort((x, y) => y[0].length - x[0].length);
  const lookup = Object.fromEntries(pairs.map(([w, t]) => [ns(w), t]));
  const EXTRA = ["클라우드","그린플라워","그플","코코아","코코아시폰","코코아쉬폰","모던블랙","모던","블랙","버리우드","비스크","비클","시셀","씨셀","씨쎌","시쏄","씨셸","알몬드","카키","컴실크","핑크","핑크라떼","핑라","몬나니","둘이좋아","둘좋"];
  const allW = [...pairs, ...EXTRA.map(w => [w, null])].sort((x, y) => y[0].length - x[0].length);
  const MEM = ["돌상별채", "파티돌상"];
  const famLookup = Object.fromEntries(EXTRA.map(w => [ns(w), w]));
  const famName = w => w === "몬나니" ? "몬나니" : (w === "둘이좋아" || w === "둘좋") ? `${w}(형제)` : `${w}(가족)`;
  // 한 글자 별칭(예: 달, 솜)은 다른 글자와 붙어 있으면 무시 ('달라고', '달력' 등 제외)
  const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const scan = s => { const found = [], ex = []; for (const [w, t] of allW) { if (w.length === 1) { s = s.replace(new RegExp(`(^|[^가-힣])${esc(w)}(?![가-힣])`, "g"), (all, pre) => { (t ? found : ex).push(t || w); return pre + "■"; }); continue; } const p = s.split(w); for (let i = 1; i < p.length; i++) (t ? found : ex).push(t || w); s = p.join("■"); } return {found, ex}; };
  const hidden = td => [td, ...td.querySelectorAll("*")].map(el => [...el.attributes].map(at => at.value).join(" ")).join(" ") + " " + td.textContent;
  const res = Object.fromEntries(Object.keys(themes).map(t => [t, 0]));
  // 가족·형제 테마 중 통계표에도 넣는 것 (둘이좋아 = 둘좋)
  res["둘이좋아"] = 0;
  const STAT_EX = w => (w === "둘이좋아" || w === "둘좋") ? "둘이좋아" : null;
  const exCount = (w, d) => { const k = STAT_EX(w); if (k) res[k] += d; };
  
  /* ===== 통계 팝업 ===== */
  ["theme-stat-pop", "theme-stat-open"].forEach(id => { const o = document.getElementById(id); if (o) o.remove(); });
  const store = {
    get: (k, d) => { try { return typeof GM_getValue === "function" ? GM_getValue(k, d) : JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch (e) { return d; } },
    set: (k, v) => { try { typeof GM_setValue === "function" ? GM_setValue(k, v) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  // 색 테마 7종 (글래스 2종 = 반투명 유리)
  const SKINS = {
    lavender: {name: "라벤더", dot: "#cbb8ee", bg: "#fdfcff", head: "#ede7f6", headTx: "#5e4a7a", border: "#ddd3ee", hint: "#f8f6fc", hintTx: "#8a8496", text: "#4a4458", zebra: "#f9f7fc", line: "#f0ecf6", bar: "#ece4f7", num: "#6d5a8a", muted: "#bdb8c6", grip: "#cfc3e6"},
    dark:     {name: "다크", dot: "#3a3f4b", bg: "#23262e", head: "#2d313b", headTx: "#d6dae3", border: "#3a3f4b", hint: "#262a32", hintTx: "#8b92a1", text: "#d0d4dc", zebra: "#272b33", line: "#30343d", bar: "#3a4152", num: "#9fc1ff", muted: "#5c6270", grip: "#4b5263", sel: "#4a3a2c", chg: "#56502c"},
    pink:     {name: "핑크", dot: "#f7b6cb", bg: "#fffafc", head: "#fde4ec", headTx: "#a0506d", border: "#f6cfdc", hint: "#fff3f7", hintTx: "#b48a99", text: "#5a3f49", zebra: "#fff5f8", line: "#fbe6ed", bar: "#fbdbe6", num: "#c0587d", muted: "#d9bfc8", grip: "#f3b9cc"},
    mint:     {name: "민트", dot: "#a8dcc8", bg: "#fafffd", head: "#e0f4ec", headTx: "#3f7a63", border: "#c9e9dc", hint: "#f2fbf7", hintTx: "#7fa597", text: "#3d5249", zebra: "#f4fbf8", line: "#e3f3ec", bar: "#d4efe4", num: "#3b8a6c", muted: "#b5cfc5", grip: "#a8d8c5"},
    rainbow:  {name: "알록달록", dot: "conic-gradient(#ffb3ba,#ffdfba,#ffffba,#baffc9,#bae1ff,#e0c3fc,#ffb3ba)", bg: "#fffdfb", head: "linear-gradient(90deg,#ffd6dc,#ffe8c9,#fff6c2,#d4f5dd,#d3e9ff,#e8d9fc)", headTx: "#6b5470", border: "#ecdcea", hint: "#fffaf5", hintTx: "#9a8b97", text: "#4f4552", zebra: "#fffaf7", line: "#f3ebef", bar: null, num: "#8a5d9a", muted: "#cbbfc8", grip: "#e0c3fc", rainbow: ["#ffd6dc", "#ffe4c4", "#fff3b8", "#cff2d9", "#cfe6ff", "#e4d4fb"]},
    glassWhite: {name: "화이트 글래스", glass: "light", dot: "radial-gradient(circle at 35% 30%,#ffffff,rgba(235,238,243,.9) 60%,rgba(205,210,220,.9))", bg: "rgba(255,255,255,.42)", extBg: "#f4f5f8", head: "rgba(255,255,255,.38)", headTx: "#3a3d44", border: "rgba(255,255,255,.75)", hint: "rgba(255,255,255,.22)", hintTx: "#6e727b", text: "#2b2d33", zebra: "rgba(255,255,255,.16)", line: "rgba(255,255,255,.5)", bar: "rgba(120,128,142,.2)", num: "#4b5262", muted: "#a2a6af", grip: "rgba(150,156,168,.55)", sel: "rgba(255,190,140,.35)", chg: "rgba(255,230,140,.4)"},
    glassDark:  {name: "다크 글래스", glass: "dark", dot: "radial-gradient(circle at 35% 30%,#6b6f78,rgba(40,42,48,.95) 60%,#16171b)", bg: "rgba(24,25,30,.55)", extBg: "#1c1d22", head: "rgba(255,255,255,.07)", headTx: "#e8e9ee", border: "rgba(255,255,255,.16)", hint: "rgba(255,255,255,.04)", hintTx: "#a3a6ae", text: "#e3e4e8", zebra: "rgba(255,255,255,.035)", line: "rgba(255,255,255,.08)", bar: "rgba(255,255,255,.14)", num: "#f2f3f6", sw: "#8e929c", muted: "#8a8e97", grip: "rgba(255,255,255,.3)", sel: "rgba(255,170,100,.25)", chg: "rgba(255,220,120,.2)"}
  };
  // 글래스 테마: 뒤 화면을 흐리게 비추는 유리 질감
  const glassCss = S => !S.glass ? "" : S.glass === "dark"
    ? "backdrop-filter:blur(20px) saturate(140%);-webkit-backdrop-filter:blur(20px) saturate(140%);border-radius:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset 0 -1px 0 rgba(0,0,0,.3),0 18px 48px rgba(0,0,0,.45);"
    : "backdrop-filter:blur(20px) saturate(160%);-webkit-backdrop-filter:blur(20px) saturate(160%);border-radius:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 1px rgba(255,255,255,.4),0 18px 48px rgba(30,35,50,.2),0 2px 6px rgba(0,0,0,.06);";
  let skinKey = store.get("themeStatSkin", "lavender"); if (!SKINS[skinKey]) skinKey = "lavender";
  let order = store.get("themeStatOrder", null); // 사용자가 끌어서 정한 순서 (없으면 횟수순)
  const POP_W = 290;
  const pop = document.createElement("div");
  pop.id = "theme-stat-pop";
  const popHead = document.createElement("div");
  const popTitle = document.createElement("span");
  const mkHeadBtn = (txt, title) => { const b = document.createElement("button"); b.textContent = txt; b.title = title; return b; };
  const popExt = mkHeadBtn("⧉", "창 밖으로 꺼내기 (별도 창)");
  const popClose = mkHeadBtn("✕", "닫기");
  const popHelpBtn = mkHeadBtn("설명서", "사용법 보기");
  const SCRIPT_VER = "2.10.0";
  const verEl = document.createElement("span");
  try { verEl.textContent = "v" + (typeof GM_info !== "undefined" && GM_info.script && GM_info.script.version ? GM_info.script.version : SCRIPT_VER); } catch (e) { verEl.textContent = "v" + SCRIPT_VER; }
  verEl.title = "테마통계 버전";
  verEl.style.cssText = "font-size:11px;font-weight:normal;opacity:.6;margin-left:-2px;white-space:nowrap";
  popHead.append(popTitle, verEl, popHelpBtn, popExt, popClose);
  const popBar = document.createElement("div"); // 색 테마 + 순서 초기화
  const skinBtns = Object.entries(SKINS).map(([k, sk]) => { const b = document.createElement("button"); b.title = `${sk.name} 테마`; b.onclick = e => { e.stopPropagation(); skinKey = k; store.set("themeStatSkin", k); applySkin(); }; b._k = k; return b; });
  const resetBtn = document.createElement("button");
  resetBtn.textContent = "횟수순";
  resetBtn.title = "끌어서 바꾼 순서를 지우고 횟수 많은 순으로";
  resetBtn.onclick = e => { e.stopPropagation(); order = null; store.set("themeStatOrder", null); renderPop(); toast("순서를 횟수순으로 되돌렸어요", true); };
  const popHint = document.createElement("div");
  popHint.textContent = "이름 클릭: 해당 칸 주황 표시 · ⠿ 끌기: 순서 변경";
  // 점수 표시 온/오프 스위치 ('촬마')
  let scoreOn = store.get("themeStatScoreOn", true) !== false;
  const scoreStyle = () => {
    let st = document.getElementById("theme-score-style");
    if (!st) { st = document.createElement("style"); st.id = "theme-score-style"; (document.head || document.documentElement).appendChild(st); }
    st.textContent = scoreOn ? "" : ".theme-score-tag{display:none !important}";
  };
  scoreStyle();
  const swWrap = document.createElement("label");
  const swText = document.createElement("span"); swText.textContent = "촬마";
  const swTrack = document.createElement("span"), swKnob = document.createElement("span");
  swTrack.appendChild(swKnob); swWrap.append(swText, swTrack);
  swWrap.title = "각 칸 점수와 맨 위 합계 보이기/숨기기";
  swWrap.onclick = e => { e.preventDefault(); e.stopPropagation(); scoreOn = !scoreOn; store.set("themeStatScoreOn", scoreOn); scoreStyle(); applySkin(); toast(scoreOn ? "점수·합계 표시 켬" : "점수·합계 표시 끔", true); };
  popBar.append(...skinBtns, swWrap, resetBtn);
  const popBody = document.createElement("div");
  // 설명서
  // '모두 지우기' 단어 (사람마다 설정, 브라우저에 저장)
  let clearWord = String(store.get("themeStatClearWord", "0") || "0");
  let resetWord = String(store.get("themeStatResetWord", "-점") || "-점");
  const getHelp = () => [
    ["칸 수정 (칸 클릭 → 입력창)", [
      ["테마 입력하기", "칸 클릭 → '가동' 입력"],
      ["여러 개 입력하기", "칸 클릭 → '가동, 레빗' 입력"],
      ["형제 테마 입력하기", "칸 클릭 → '#가동' 입력"],
      ["기념컷 입력하기", "칸 클릭 → '별채(기념컷)' 입력"],
      ["하나만 지우기", "칸 클릭 → '-가동' 입력"],
      ["모두 지우기", "@clear"],
      ["점수 직접 정하기", "칸 클릭 → '5점' 입력"],
      ["점수 되돌리기", "@reset"]]],
    ["통계창", [
      ["테마 칸 찾기", "테마 이름 클릭 → 주황색으로 표시"],
      ["순서 바꾸기", "⠿ 잡고 끌기"],
      ["순서 되돌리기", "'횟수순' 클릭"],
      ["창 밖으로 빼기", "⧉ 클릭 (되돌리기 ⇲)"],
      ["크기 바꾸기", "모서리 잡고 끌기"],
      ["색 바꾸기", "위쪽 ● 클릭"],
      ["점수 숨기기", "'촬마' 스위치 끄기"]]],
    ["경고 표시", [
      ["⚠ 3T인데 2개", "입력한 테마 수가 T 수와 다름"],
      ["⚠ OR / ⚠ #", "직접 확인이 필요한 칸"],
      ["📝 ✔ 테마", "칸에 이름이 없거나 모자라서 메모('촬영내용:' 줄, 없으면 첫 줄)에서 찾은 테마 (마우스 올리면 원문)"]]]
  ];
  const popHelp = document.createElement("div");
  let helpOn = false;
  popHelpBtn.onclick = e => { e.stopPropagation(); helpOn = !helpOn; applySkin(); };
  const renderHelp = S => {
    popHelp.innerHTML = "";
    popHelp.style.cssText = `flex:1;overflow-y:auto;padding:8px 12px 12px;display:${helpOn ? "block" : "none"};font-size:13px;line-height:1.5`;
    const ttl = document.createElement("div");
    ttl.textContent = "📖 사용법";
    ttl.style.cssText = `font-weight:bold;font-size:15px;color:${S.num};margin-bottom:6px`;
    popHelp.appendChild(ttl);
    // 모두 지우기 / 점수 되돌리기 단어는 설명서 줄에서 바로 바꿀 수 있음 (브라우저에 저장)
    const badWord = (v, other) => !v || /[,，#]/.test(v) || ns(v) === ns(other) || /^\d+(\.\d+)?점$/.test(ns(v)) || lookup[ns(v)] || famLookup[ns(v)] || (/^-/.test(v) && (lookup[ns(v.slice(1))] || famLookup[ns(v.slice(1))]));
    const wordInput = which => {
      const wrap = document.createElement("span");
      const inp = document.createElement("input");
      inp.value = which === "clear" ? clearWord : resetWord;
      inp.maxLength = 10;
      inp.title = "원하는 단어로 바꾸고 엔터";
      inp.style.cssText = `width:${Math.max(3, inp.value.length + 2)}em;padding:1px 5px;margin:0 2px;font-size:13px;font-weight:bold;text-align:center;border:1px dashed ${S.num};border-radius:5px;background:${S.bg};color:${S.num}`;
      const commit = () => {
        const v = inp.value.trim(), cur = which === "clear" ? clearWord : resetWord, other = which === "clear" ? resetWord : clearWord;
        if (v === cur) return;
        if (badWord(v, other)) { toast(`'${v}'는 테마 이름이나 다른 입력과 겹쳐서 쓸 수 없어요`, false); inp.value = cur; return; }
        if (which === "clear") { clearWord = v; store.set("themeStatClearWord", v); } else { resetWord = v; store.set("themeStatResetWord", v); }
        toast(`✅ ${which === "clear" ? "모두 지우기" : "점수 되돌리기"} 단어: '${v}'`, true);
        applySkin();
      };
      inp.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); inp.blur(); } if (e.key === "Escape") { inp.value = which === "clear" ? clearWord : resetWord; inp.blur(); } };
      inp.oninput = () => inp.style.width = Math.max(3, inp.value.length + 2) + "em";
      inp.onblur = commit;
      wrap.append(document.createTextNode("칸 클릭 → "), inp, document.createTextNode(" 입력 ✎"));
      return wrap;
    };
    getHelp().forEach(([sec, items]) => {
      const h = document.createElement("div");
      h.textContent = sec;
      h.style.cssText = `font-weight:bold;color:${S.headTx};margin:10px 0 4px;padding:3px 8px;border-radius:6px;background:${S.hint};border:1px solid ${S.line}`;
      popHelp.appendChild(h);
      items.forEach(([k, v]) => {
        const r = document.createElement("div");
        r.style.cssText = `padding:3px 4px 3px 8px;border-bottom:1px dashed ${S.line}`;
        const a = document.createElement("b"); a.textContent = k; a.style.color = S.num;
        if (v === "@clear" || v === "@reset") r.append(a, document.createTextNode(" : "), wordInput(v.slice(1)));
        else r.append(a, document.createTextNode(" : " + v));
        popHelp.appendChild(r);
      });
    });
  };
  pop.append(popHead, popBar, popHint, popBody, popHelp);
  const gripEls = [];
  [["nw", 0, 0], ["ne", 1, 0], ["sw", 0, 1], ["se", 1, 1]].forEach(([nm, rx, ry]) => {
    const h = document.createElement("div");
    h.title = "끌어서 크기 조절";
    h._pos = [nm, rx, ry];
    h.addEventListener("mousedown", e => {
      e.preventDefault(); e.stopPropagation();
      const r = pop.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, MW = 220, MH = 160;
      const mv = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        let L0 = r.left, T0 = r.top, W = r.width, H = r.height;
        if (rx) W = Math.max(MW, r.width + dx); else { W = Math.max(MW, r.width - dx); L0 = r.right - W; }
        if (ry) H = Math.max(MH, r.height + dy); else { H = Math.max(MH, r.height - dy); T0 = r.bottom - H; }
        Object.assign(pop.style, {left: Math.max(0, L0) + "px", top: Math.max(0, T0) + "px", width: W + "px", height: H + "px"});
      };
      const up = () => { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); };
      document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up);
    });
    gripEls.push(h); pop.appendChild(h);
  });
  pop.style.cssText = `position:fixed;top:70px;left:${Math.max(0, window.innerWidth - POP_W - 20)}px;z-index:99998;width:${POP_W}px;height:65vh`;
  document.body.appendChild(pop);
  const popOpen = document.createElement("button");
  popOpen.id = "theme-stat-open";
  popOpen.textContent = "📊";
  popOpen.title = "테마 통계 창 다시 열기";
  popOpen.style.display = "none";
  document.body.appendChild(popOpen);

  let ext = null;
  const applySkin = () => {
    const S = SKINS[skinKey];
    const keep = ["position", "top", "left", "width", "height", "display"].map(p => [p, pop.style.getPropertyValue(p)]);
    pop.style.cssText = `z-index:99998;min-width:220px;min-height:160px;overflow:hidden;flex-direction:column;background:${S.bg};border:1px solid ${S.border};border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.15);font-size:14px;line-height:1.4;color:${S.text};font-family:'Malgun Gothic','맑은 고딕',sans-serif;color-scheme:${S.glass === "dark" ? "dark" : "light"};${glassCss(S)}`;
    keep.forEach(([p, v]) => v && pop.style.setProperty(p, v));
    if (!pop.style.display) pop.style.display = "flex";
    if (ext) Object.assign(pop.style, {border: "none", borderRadius: "0", boxShadow: "none"});
    popHead.style.cssText = `display:flex;align-items:center;gap:8px;padding:10px 12px;background:${S.head};color:${S.headTx};border-bottom:1px solid ${S.border};font-weight:bold;font-size:15px;cursor:${ext ? "default" : "move"};user-select:none;flex:none`;
    popHelpBtn.textContent = helpOn ? "← 통계" : "설명서";
    popHelpBtn.title = helpOn ? "통계로 돌아가기" : "사용법 보기";
    popHelpBtn.style.cssText = `margin-left:auto;font-size:12px;font-weight:bold;padding:2px 8px;border-radius:8px;cursor:pointer;background:${helpOn ? S.bg : "transparent"};color:${S.headTx};border:1px solid ${S.glass ? S.border : S.headTx + "55"};line-height:1.4`;
    [popExt, popClose].forEach((b, i) => b.style.cssText = `border:none;background:transparent;font-size:17px;font-weight:bold;color:${S.headTx};opacity:.75;cursor:pointer;padding:0 2px;line-height:1;`);
    popBar.style.cssText = `flex:none;display:flex;align-items:center;gap:6px;padding:6px 12px;background:${S.hint};border-bottom:1px solid ${S.line}`;
    skinBtns.forEach(b => { const sk = SKINS[b._k]; b.style.cssText = `width:18px;height:18px;padding:0;border-radius:50%;cursor:pointer;background:${sk.dot};border:${b._k === skinKey ? `2px solid ${S.headTx}` : `1px solid ${S.border}`};box-shadow:${b._k === skinKey ? `0 0 0 2px ${S.bg}` : "none"}`; });
    swWrap.style.cssText = `margin-left:auto;display:flex;align-items:center;gap:5px;font-size:12px;font-weight:bold;color:${S.hintTx};cursor:pointer;user-select:none`;
    swTrack.style.cssText = `position:relative;display:inline-block;width:32px;height:18px;border-radius:9px;transition:background .15s;background:${scoreOn ? (S.sw || S.num) : S.muted}`;
    swKnob.style.cssText = `position:absolute;top:2px;left:${scoreOn ? 16 : 2}px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .15s`;
    resetBtn.style.cssText = `margin-left:4px;font-size:12px;padding:2px 8px;border-radius:8px;cursor:pointer;background:transparent;color:${S.hintTx};border:1px solid ${S.border}`;
    popHint.style.cssText = `flex:none;padding:5px 12px;font-size:12px;color:${S.hintTx};background:${S.hint};border-bottom:1px solid ${S.line}`;
    popBody.style.cssText = `flex:1;overflow-y:auto;padding:2px 0;display:${helpOn ? "none" : "block"}`;
    popBar.style.display = helpOn ? "none" : "flex";
    popHint.style.display = helpOn ? "none" : "block";
    renderHelp(S);
    gripEls.forEach(h => { const [nm, rx, ry] = h._pos; h.style.cssText = `position:absolute;${ry ? "bottom" : "top"}:0;${rx ? "right" : "left"}:0;width:14px;height:14px;z-index:2;cursor:${nm}-resize;background:${ry ? `linear-gradient(${rx ? "135deg" : "225deg"},transparent 50%,${S.grip} 50%)` : "transparent"};display:${ext ? "none" : "block"}`; });
    popOpen.style.cssText = `position:fixed;right:20px;bottom:70px;z-index:99999;width:38px;height:38px;padding:0;align-items:center;justify-content:center;font-size:18px;line-height:1;border:1.5px solid ${S.border};border-radius:50%;background:${S.head};color:${S.headTx};cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.15);${S.glass ? "backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);" : ""}display:${popOpen.style.display || "none"}`;
    placeAboveMag(popOpen);
    if (ext) ext.document.body.style.background = S.extBg || S.bg;
    renderPop();
  };

  // 창 밖(별도 창)으로 꺼내기 / 되돌리기
  let savedBox = null;
  const dockIn = () => {
    if (!ext) return;
    const w = ext; ext = null;
    pop.style.position = "fixed";
    Object.assign(pop.style, savedBox || {});
    document.body.appendChild(pop);
    popExt.textContent = "⧉"; popExt.title = "창 밖으로 꺼내기 (별도 창)";
    applySkin();
    try { w.close(); } catch (e) {}
  };
  const dockOut = async (quiet) => {
    if (ext) return true;
    const W = Math.round(pop.offsetWidth) || POP_W, H = Math.round(pop.offsetHeight) || 600;
    let w = null;
    try { if (window.documentPictureInPicture) w = await window.documentPictureInPicture.requestWindow({width: W, height: H}); } catch (e) { w = null; }
    if (!w) { try { w = window.open("", "themeStatPop", `popup=yes,width=${W},height=${H},left=${window.screenX + window.outerWidth - W - 40},top=${window.screenY + 80}`); } catch (e) { w = null; } }
    if (!w) { if (!quiet) toast("별도 창이 차단됐어요.\n주소창 오른쪽의 팝업 차단 아이콘에서 '항상 허용'을 눌러 주세요.", false); return false; }
    const d = w.document;
    d.title = "테마통계";
    d.body.innerHTML = "";
    d.body.style.cssText = "margin:0";
    savedBox = {top: pop.style.top, left: pop.style.left, width: pop.style.width, height: pop.style.height};
    Object.assign(pop.style, {position: "static", left: "auto", top: "auto", width: "100%", height: "100vh", display: "flex"});
    d.body.appendChild(pop);
    ext = w;
    popExt.textContent = "⇲"; popExt.title = "페이지 안으로 되돌리기";
    applySkin();
    // 바깥 창을 닫으면 SM메이트 안으로 돌아오지 않고 그냥 닫힘 (📊 버튼으로 다시 열기)
    const closedOutside = () => { if (!ext) return; dockIn(); pop.style.display = "none"; popOpen.style.display = "flex"; placeAboveMag(popOpen); };
    w.addEventListener("pagehide", closedOutside);
    w.addEventListener("beforeunload", closedOutside);
    return true;
  };
  popExt.onclick = e => { e.stopPropagation(); ext ? dockIn() : dockOut(); };
  window.addEventListener("pagehide", () => { if (ext) try { ext.close(); } catch (e) {} });
  popClose.onclick = e => { e.stopPropagation(); dockIn(); pop.style.display = "none"; popOpen.style.display = "flex"; placeAboveMag(popOpen); };
  popOpen.onclick = e => { e.stopPropagation(); popOpen.style.display = "none"; pop.style.display = "flex"; dockOut(true); };
  popHead.addEventListener("mousedown", e => {
    if (ext || e.target === popClose || e.target === popExt) return;
    const r = pop.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = ev => { pop.style.left = Math.max(0, ev.clientX - dx) + "px"; pop.style.top = Math.max(0, ev.clientY - dy) + "px"; };
    const up = () => { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); };
    document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up); e.preventDefault();
  });

  // 테마 이름 클릭 → 그 테마가 들어간 칸 주황색 표시
  let selTheme = null; const hlCells = [];
  const clearHl = () => {
    hlCells.splice(0).forEach(td => {
      const [bg, bgP, ol, olP] = td._hlSave;
      bg ? td.style.setProperty("background", bg, bgP) : td.style.removeProperty("background");
      ol ? td.style.setProperty("outline", ol, olP) : td.style.removeProperty("outline");
      td._hlSave = null;
    });
  };
  const applyHl = (scroll) => {
    clearHl();
    if (!selTheme) return 0;
    [...blue, ...fixCells].filter((td, i, arr) => arr.indexOf(td) === i && [...(td._found || []), ...(td._themes || []), ...[...(td._exList || []), ...(td._famIn || [])].map(STAT_EX)].includes(selTheme)).forEach(td => {
      td._hlSave = [td.style.getPropertyValue("background"), td.style.getPropertyPriority("background"), td.style.getPropertyValue("outline"), td.style.getPropertyPriority("outline")];
      td.style.setProperty("background", "#ffe3cc", "important");
      td.style.setProperty("outline", "3px solid #f5b68a", "important");
      hlCells.push(td);
    });
    if (scroll && hlCells[0]) hlCells[0].scrollIntoView({block: "center", behavior: "smooth"});
    return hlCells.length;
  };

  // 표시 순서: 저장된 순서 우선, 나머지는 횟수순
  const orderedRows = () => {
    const byCount = Object.entries(res).sort((x, y) => y[1] - x[1]);
    if (!order || !order.length) return byCount;
    const known = order.filter(t => t in res);
    return [...known.map(t => [t, res[t]]), ...byCount.filter(([t]) => !known.includes(t))];
  };
  let lastRes = {}, dragName = null;
  const renderPop = () => {
    const S = SKINS[skinKey];
    const rows = orderedRows();
    const total = rows.reduce((s, [, n]) => s + n, 0);
    const max = Math.max(1, ...rows.map(([, n]) => n));
    popTitle.textContent = `📊 테마 통계 · 합계 ${total}`;
    resetBtn.style.display = order && order.length ? "" : "none";
    const st = popBody.scrollTop;
    popBody.innerHTML = "";
    rows.forEach(([t, n], idx) => {
      const row = document.createElement("div");
      row.draggable = true;
      const changed = lastRes[t] != null && lastRes[t] !== n;
      const sel = t === selTheme;
      const base = sel ? (S.sel || "#ffeedd") : changed ? (S.chg || "#ffeeb0") : idx % 2 ? S.zebra : (S.glass ? "transparent" : S.bg);
      const barC = sel ? "#ffd9b8" : S.rainbow ? S.rainbow[idx % S.rainbow.length] : S.bar;
      const bar = n ? `linear-gradient(90deg,${barC} ${Math.round(n / max * 100)}%,transparent 0)` : "none";
      row.style.cssText = `display:flex;align-items:center;gap:6px;padding:6px 12px 6px 6px;border-bottom:1px solid ${S.line};cursor:pointer;background-color:${base};${n ? "" : `color:${S.muted};`}${sel ? "font-weight:bold;box-shadow:inset 4px 0 0 #f5b68a;" : ""}`;
      const g = document.createElement("span"), c1 = document.createElement("span"), c2 = document.createElement("span");
      g.textContent = "⠿"; g.title = "끌어서 순서 바꾸기";
      g.style.cssText = `cursor:grab;color:${S.muted};font-size:14px;padding:0 2px;user-select:none`;
      c1.textContent = t;
      c1.style.cssText = `flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 4px;border-radius:4px;background-image:${bar}`;
      c2.textContent = n;
      c2.style.cssText = `font-weight:bold;font-size:15px;min-width:28px;text-align:right;font-variant-numeric:tabular-nums;${n ? `color:${S.num};` : ""}`;
      row.title = `${t}: ${n}회 (누르면 해당 칸 표시 · 끌면 순서 변경)`;
      row.onclick = e => {
        e.stopPropagation();
        selTheme = selTheme === t ? null : t;
        const cnt = applyHl(true);
        renderPop();
        if (selTheme) toast(cnt ? `🟧 ${t} 들어간 칸 ${cnt}개 표시` : `${t} 들어간 칸이 없어요`, !!cnt);
      };
      row.addEventListener("dragstart", e => { dragName = t; e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", t); } catch (er) {} row.style.opacity = ".4"; });
      row.addEventListener("dragend", () => { dragName = null; row.style.opacity = ""; [...popBody.children].forEach(r => r.style.borderTop = r.style.borderBottom = ""); renderPop(); });
      row.addEventListener("dragover", e => {
        if (!dragName || dragName === t) return;
        e.preventDefault(); e.dataTransfer.dropEffect = "move";
        const r = row.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
        [...popBody.children].forEach(x => { x.style.borderTop = ""; });
        row.style.borderTop = after ? "" : `2px solid ${S.num}`;
        row.style.borderBottom = after ? `2px solid ${S.num}` : `1px solid ${S.line}`;
        row._after = after;
      });
      row.addEventListener("dragleave", () => { row.style.borderTop = ""; row.style.borderBottom = `1px solid ${S.line}`; });
      row.addEventListener("drop", e => {
        e.preventDefault();
        if (!dragName || dragName === t) return;
        const names = orderedRows().map(([x]) => x).filter(x => x !== dragName);
        const i = names.indexOf(t);
        names.splice(row._after ? i + 1 : i, 0, dragName);
        order = names; store.set("themeStatOrder", names);
        dragName = null;
        renderPop();
      });
      row.append(g, c1, c2); popBody.appendChild(row);
    });
    popBody.scrollTop = st;
    lastRes = {...res};
  };
  /* ===== 팝업 끝 ===== */
  
  const show = () => { console.table(Object.entries(res).map(([테마, 횟수]) => ({테마, 횟수})).sort((x, y) => y.횟수 - x.횟수)); if (selTheme) applyHl(false); renderPop(); };
  const oldT = document.getElementById("theme-toast"); if (oldT) oldT.remove();
  const toastEl = document.createElement("div"); toastEl.id = "theme-toast";
  toastEl.style.cssText = "position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:100000;padding:12px 22px;font-size:16px;font-weight:bold;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.2);display:none;white-space:pre-line;text-align:center";
  document.body.appendChild(toastEl);
  let toastTimer;
  const toast = (msg, good) => { toastEl.textContent = msg; toastEl.style.background = good ? "#e6f4ea" : "#fdecef"; toastEl.style.border = good ? "1px solid #9fd3ae" : "1px solid #f2b8c6"; toastEl.style.display = "block"; clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.style.display = "none", 2500); };
  const exTag = ex => { const tag = document.createElement("div"); tag.textContent = ex.map(w => `✔ ${famName(w)}`).join("  "); tag.style.cssText = "font-size:12.5px;line-height:1.35;font-weight:bold;color:#4b8060;margin-top:2px"; return tag; };
  const checkTag = list => { const tag = document.createElement("div"); tag.textContent = list.map(t => `✔ ${t}`).join("  "); tag.style.cssText = "font-size:12.5px;line-height:1.35;font-weight:bold;color:#4b8060;margin-top:2px"; return tag; };
  const TRE = /(\d+)\s*T(?![a-z])/;
  const tCells = [];
  const checkT = (td, n) => { const count = td._tExp && n < td._tExp ? n + Math.min(td._ex || 0, td._tExp - n) : n; if (td._tTag) { td._tTag.remove(); td._tTag = null; } td.style.boxShadow = ""; td._tBad = false; if (!td._tExp) return; if (count !== td._tExp) { td._tBad = true; const tag = document.createElement("div"); tag.textContent = `⚠ ${td._tExp}T인데 ${count}개`; tag.style.cssText = "display:inline-block;font-size:13px;font-weight:bold;color:#e65100;background:#fff3e0;border-radius:4px;padding:1px 5px;margin-top:2px"; td.appendChild(tag); td._tTag = tag; } };
  const tReport = () => { const bad = tCells.filter(td => td._tBad); console.log(`⚠ T 개수가 안 맞는 칸: ${bad.length}개`); if (bad.length) console.table(bad.map(td => ({"표시": `${td._tExp}T`, "체크된 개수": td._count, "내용": td._raw}))); };
  const OR = /(^|[^a-z])or([^a-z]|$)/i;
  const OR_LINE = "2.5px dashed #e53935";
  const orCells = [];
  const markOr = td => { td._or = true; td.style.setProperty("outline", OR_LINE, "important"); const tag = document.createElement("div"); tag.textContent = "⚠ OR"; tag.style.cssText = "display:inline-block;font-size:13px;font-weight:bold;color:#e53935;background:#fdecef;border-radius:4px;padding:1px 5px;margin-top:2px"; td.appendChild(tag); orCells.push(td._raw); };
  const hashCells = [];
  const markHash = td => { const tag = document.createElement("div"); tag.textContent = "⚠ #"; tag.style.cssText = "display:inline-block;font-size:13px;font-weight:bold;color:#e53935;background:#fdecef;border-radius:4px;padding:1px 5px;margin-top:2px"; td.appendChild(tag); hashCells.push(td._raw); };
  const aLabel = td => { const hl = [...(td._hash || [])]; return (td._found || []).map(t => { if ((td._memAuto || []).includes(t)) return `${t}(기념컷)`; const i = hl.indexOf(t); if (i >= 0) { hl.splice(i, 1); return `${t}(형제)`; } return t; }); };
  const isEmptyCell = v => { const toks = v.split(/[\s,，\/&+·()\[\]♥❤~\-]+/).filter(Boolean).filter(w => !/^[\d.:]+$/.test(w)); if (!toks.length) return true; return toks.length === 2 && toks.every(w => /^[가-힣]{2,4}$/.test(w)); };
  const blue = [], fixCells = [];
  const mkExtra = td => { td._autoCell = true; td._auto = 0; td._found = []; td._themes = []; td._famIn = []; td.style.cursor = "pointer"; fixCells.push(td); };
  let fromHover = 0, fromMemo = 0; const headCells = [];
  const waitRows = [...document.querySelectorAll("td,th")].filter(c => !c.querySelector("td") && ns(c.textContent) === "촬영대기자").map(c => c.parentElement).filter(Boolean);
  // 메모는 바깥 칸(td.cc)의 onmouseover에 들어 있고, 글자는 그 안쪽 표의 가운데 칸에 있음 → 글자가 가장 긴 안쪽 칸 하나에만 적용
  const memoLine = td => {
    const host = td.closest("td[onmouseover]");
    if (!host) return "";
    if (host !== td) {
      const main = [...host.querySelectorAll("td")].filter(x => !x.querySelector("td")).reduce((a, x) => (x.innerText || "").trim().length > (a ? (a.innerText || "").trim().length : -1) ? x : a, null);
      if (main !== td) return "";
    }
    const om = host.getAttribute("onmouseover") || "";
    const m = om.match(/촬영내용\s*[:：]\s*([^<'\n]*)/);
    if (m && m[1].trim()) return m[1].trim();
    // '촬영내용:'이 없으면 메모 첫 줄을 사용 (예: '토마토(재촬)')
    const q = om.match(/'([\s\S]*)'\s*\)\s*;?\s*$/);
    const first = q ? q[1].split(/<br\s*\/?>|\n/i).map(x => x.trim()).find(Boolean) : "";
    return first || "";
  };
  document.querySelectorAll("td").forEach(td => {
    if (td.querySelector("td") || !inside(td.getBoundingClientRect())) return;
    if (waitRows.some(r => r.contains(td))) return; // 맨 아래 '촬영 대기자' 줄은 체크·점수·통계 제외
    const col = colOf(td); if (col && td !== col.target) col.cells.push(td);
    const vis = td.innerText.trim(); td._raw = vis.replace(/\s+/g, " "); td._lines = vis.split(/\n/).map(x => x.trim()).filter(Boolean); td._hid = ns(hidden(td)); headCells.push(td);
    const m = vis.match(TRE); td._tExp = m ? +m[1] : 0;
    td._fam = /계약가족|몬나니/.test(ns(hidden(td)));
    if (td._fam) td.style.setProperty("outline-offset", "-2px", "important");
    if (td._tExp) tCells.push(td);
    const isOr = OR.test(vis); const isHash = vis.includes("#");
    td._hash = vis.split("#").slice(1).map(p => { const rest = ns(p).replace(/^@+/, ""); const hit = pairs.find(([w]) => rest.startsWith(ns(w))); return hit ? hit[1] : null; }).filter(t => t && !MEM.includes(t));
    let r = scan(vis);
    if (!r.found.length) {
      // 칸에 테마 이름이 없으면 → 메모(마우스 올리면 뜨는 내용)의 '촬영내용:' 줄에서 먼저 찾기
      const memo = memoLine(td), mr = memo ? scan(memo) : null;
      if (mr && mr.found.length) { r = {found: mr.found, ex: r.ex.length ? r.ex : mr.ex}; td._fromMemo = memo; fromMemo++; }
      else { const h = scan(hidden(td)); if (h.found.length) { r = h; fromHover++; } else if (!r.ex.length) r.ex = h.ex; }
    } else if (td._tExp && r.found.length < td._tExp) {
      // 칸에 적힌 테마가 T 수보다 적으면 → 메모의 '촬영내용:'에서 빠진 테마를 채움
      const memo = memoLine(td), mr = memo ? scan(memo) : null;
      const add = mr ? mr.found.filter(t => !r.found.includes(t)).slice(0, td._tExp - r.found.length) : [];
      if (add.length) { r.found.push(...add); td._fromMemo = memo; fromMemo++; }
    }
    // 자동 체크는 같은 테마 1번만 (형제 #표시된 만큼만 추가 허용). 직접 입력은 제한 없음
    { const allow = {}, seen = {}; (td._hash || []).forEach(t => allow[t] = (allow[t] || 0) + 1);
      r.found = r.found.filter(t => { seen[t] = (seen[t] || 0) + 1; return seen[t] <= 1 + (MEM.includes(t) ? 0 : (allow[t] || 0)); });
      r.ex = r.ex.filter((w, i, arr) => arr.indexOf(w) === i); }
    // '기로연가족'은 1.5점 (기본 1점 + 0.5)
    td._bonus = r.found.includes("기로연") && /기로연가족/.test(ns(vis) + ns(td._fromMemo || "")) ? 0.5 : 0;
    td._memAuto = /기념컷/.test(ns(vis)) ? MEM.filter(t => r.found.includes(t)) : [];
    td._exList = r.ex; td._ex = r.ex.length; r.ex.forEach(w => exCount(w, 1));
    if (td._ex) { td._exEl = exTag(r.ex); td.appendChild(td._exEl); }
    const found = (r.found.length || r.ex.length) ? r.found : null;
    if (found) {
      found.forEach(t => res[t]++);
      if (td._fam) { td.style.setProperty("background", "transparent", "important"); }
      if (found.length) { td._foundEl = checkTag(aLabel({_found: found, _memAuto: td._memAuto, _hash: td._hash})); if (td._fromMemo) { td._foundEl.textContent = "📝 " + td._foundEl.textContent; td._foundEl.title = `메모에서 찾음: 촬영내용:${td._fromMemo}`; } td.appendChild(td._foundEl); }
      td._gen = found.length; td._found = found; td._count = found.length + td._memAuto.length; checkT(td, td._count);
      td._autoCell = true; td._auto = found.length; td._themes = []; td._famIn = []; td.style.cursor = "pointer"; fixCells.push(td);
      if (isOr) markOr(td); if (isHash) markHash(td); return;
    }
    if (!vis || isEmptyCell(vis) || /촬영마무리|인원및할일체크|점심이/.test(ns(vis))) { if (!(col && td === col.target)) mkExtra(td); if (isHash) markHash(td); return; }
    if (/주니어|대가족|리마인드/.test(ns(hidden(td)))) { mkExtra(td); checkT(td, 0); if (isOr) markOr(td); if (isHash) markHash(td); return; }
    if (td._fam) { td.style.setProperty("background", "transparent", "important"); }
    td.style.cursor = "pointer"; td._themes = []; td._famIn = []; td._count = 0; blue.push(td); checkT(td, 0);
    if (isOr) markOr(td); if (isHash) markHash(td);
  });
  // 각 칸 헤드라인 (돌-2T, 계약가족(30) 등): 키워드 줄 우선, 없으면 3번째 줄
  const HEAD_RE = /^(두돌|돌)\s*-?\s*\d*\s*T|계약가족|대가족|리마인드|주니어|200일|몬나니/;
  headCells.forEach(td => {
    if (td._headEl) td._headEl.remove();
    if (cols.some(k => k.target === td)) return;
    const lines = td._lines || [];
    const txt = lines.find(l => HEAD_RE.test(ns(l))) || lines[2];
    if (!txt) return;
    const k = ns(txt) + " " + td._hid;
    const t0 = ns(txt);
    const color = /대가족|리마인드/.test(k) ? "#e04848"     // 빨강
      : /주니어성장\(?가족\)?/.test(k) ? "#2e8b4f"         // 초록
      : /주니어/.test(k) ? "#6b4226"                       // 진갈색
      : /200일|몬나니/.test(t0) ? "#a98bd6"                // 연보라
      : /계약가족/.test(k) ? "#2b9fd8"                     // 하늘색
      : /돌/.test(t0) ? "#5b2a91"                          // 진보라
      : "inherit";
    const h = document.createElement("div");
    h.textContent = txt;
    h.style.cssText = `font-weight:bold;color:${color};border-bottom:1px solid currentColor;margin-bottom:2px;padding-bottom:1px;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`;
    td.insertBefore(h, td.firstChild); td._headEl = h;
  });
  const famPt = w => w === "몬나니" ? 1 : 1.5;
  const genPt = td => { const left = [...(td._hash || [])]; const ml = [...(td._memAuto || []), ...(td._memIn || [])]; return [...(td._found || []), ...(td._themes || [])].reduce((s, t) => { const mi = ml.indexOf(t); if (mi >= 0) { ml.splice(mi, 1); return s + 2; } if (MEM.includes(t)) return s + 1; const i = left.indexOf(t); if (i >= 0) { left.splice(i, 1); return s + 1.5; } return s + 1; }, 0) + 0.5 * (td._hashIn || []).length + (td._bonus || 0) + (td._bonusIn || 0); };
  const scoreOf = td => td._ovr != null ? td._ovr : genPt(td) + [...(td._exList || []), ...(td._famIn || [])].reduce((t, w) => t + famPt(w), 0);
  const r1 = v => Math.round(v * 10) / 10;
  const updateScores = () => cols.forEach(k => {
    k.cells.forEach(td => { const v = r1(scoreOf(td)); if (!v) { if (td._sTag) { td._sTag.remove(); td._sTag = null; } return; } if (!td._sTag) { td._sTag = document.createElement("div"); td._sTag.className = "theme-score-tag"; td._sTag.style.cssText = "font-size:13px;line-height:1.2;font-weight:bold;color:#0d3c8c;white-space:nowrap;writing-mode:horizontal-tb;margin-top:2px"; td.appendChild(td._sTag); } td._sTag.textContent = td._ovr != null ? `${v}점 ✎` : `${v}점`; });
    if (!k.target) return;
    const s = r1(k.cells.reduce((t, td) => t + scoreOf(td), 0));
    if (!k.tag) { k.tag = document.createElement("div"); k.tag.className = "theme-score-tag"; k.tag.style.cssText = "display:block;width:fit-content;clear:both;font-size:12px;line-height:1.3;font-weight:bold;color:#6a1b9a;background:#f3e5f5;border:1px solid #ce93d8;border-radius:3px;padding:0 4px;margin-top:1px;white-space:nowrap;writing-mode:horizontal-tb;word-break:keep-all"; k.target.appendChild(k.tag); }
    k.tag.textContent = `합계 ${s}점`;
  });
  updateScores();
  const hLabel = td => { const hl = [...(td._hashIn || [])]; const ml = [...(td._memIn || [])]; return td._themes.map(t => { const mi = ml.indexOf(t); if (mi >= 0) { ml.splice(mi, 1); return `${t}(기념컷)`; } const h = hl.indexOf(t); if (h >= 0) { hl.splice(h, 1); return `${t}(형제)`; } return t; }); };
  const refresh = td => {
    if (td._tag) { td._tag.remove(); td._tag = null; }
    const all = [...hLabel(td).map(t => `✔ ${t}`), ...td._famIn.map(w => `✔ ${famName(w)}`)];
    if (all.length) { const tag = checkTag([]); tag.textContent = all.join("  "); td.appendChild(tag); td._tag = tag; }
    const n = td._themes.length + td._famIn.length + (td._memIn || []).length;
    if (td._autoCell) { td._auto = td._found.length; td._ex = td._exList.length; if (td._foundEl) td._foundEl.textContent = (td._fromMemo && td._found.length ? "📝 " : "") + aLabel(td).map(t => `✔ ${t}`).join("  "); if (td._exEl) td._exEl.textContent = td._exList.map(w => `✔ ${famName(w)}`).join("  "); td._count = td._auto + n + (td._memAuto || []).length; checkT(td, td._count); return; }
    const line = l => td._or ? OR_LINE : l;
    if (n) { if (td._fam) td.style.setProperty("background", "transparent", "important"); else td.style.removeProperty("background"); if (td._or) td.style.setProperty("outline", OR_LINE, "important"); else td.style.removeProperty("outline"); td.title = all.join(", "); }
    else { if (td._fam) { td.style.setProperty("background", "transparent", "important"); if (td._or) td.style.setProperty("outline", OR_LINE, "important"); else td.style.removeProperty("outline"); } else { td.style.removeProperty("background"); if (td._or) td.style.setProperty("outline", OR_LINE, "important"); else td.style.removeProperty("outline"); } td.title = ""; }
    td._count = n; checkT(td, n);
  };
  const done = x => x._themes.length || x._famIn.length;
  // 클릭 영역: 칸이 바깥 틀(td[onclick]) 안의 작은 표로 되어 있으면 바깥 틀 전체를 클릭 영역으로 사용
  //  (←/→ 화살표 칸이나 여백을 눌러도 SM메이트 상세창 대신 테마 입력창이 뜸)
  const textLen = x => (x.innerText || "").trim().length;
  const clickHost = td => {
    const h = td.parentElement && td.parentElement.closest("td[onclick]");
    if (!h) return td;
    const main = [...h.querySelectorAll("td")].filter(x => !x.querySelector("td")).reduce((a, x) => !a || textLen(x) > textLen(a) ? x : a, null);
    return main === td ? h : null;
  };
  const HOVER_SH = "inset 0 0 0 2px #b9a3e3";
  [...new Set([...blue, ...fixCells])].forEach(td => {
    const host = clickHost(td);
    if (!host) { // 화살표 칸 등: 따로 클릭 안 받음 (바깥 틀이 대신 받음)
      td.style.cursor = "";
      const bi = blue.indexOf(td); if (bi >= 0) blue.splice(bi, 1);
      const fi = fixCells.indexOf(td); if (fi >= 0) fixCells.splice(fi, 1);
      return;
    }
    host.style.cursor = "pointer";
    host.title = host.title || "클릭: 테마 입력";
    host.addEventListener("mouseenter", () => { if (host._go) host._go.style.display = "block"; host._shSave = host.style.getPropertyValue("box-shadow"); host.style.setProperty("box-shadow", HOVER_SH, "important"); });
    host.addEventListener("mouseleave", () => { if (host._go) host._go.style.display = "none"; host._shSave ? host.style.setProperty("box-shadow", host._shSave) : host.style.removeProperty("box-shadow"); host._shSave = null; });
    // 상세 페이지 이동은 칸 왼쪽 위 작은 ↗ 버튼으로
    if (/\bsv\s*\(/.test(host.getAttribute("onclick") || "") && !host.querySelector(":scope > .theme-go-btn")) { // 예약 칸에만 (빈 시간 칸 제외)
      const go = document.createElement("button");
      go.className = "theme-go-btn";
      go.textContent = "↗";
      go.title = "상세 페이지 열기";
      go.style.cssText = "position:absolute;top:1px;left:1px;z-index:5;width:18px;height:18px;padding:0;margin:0;font-size:11px;line-height:1;border:1px solid #cfc3e6;border-radius:4px;background:#f6f1ff;color:#6d5a8a;cursor:pointer;opacity:.85;display:none";
      go.addEventListener("click", ev => {
        ev.preventDefault(); ev.stopPropagation();
        host._pass = true; try { host.click(); } finally { host._pass = false; } // SM메이트 원래 동작(상세 페이지) 실행
      });
      if (getComputedStyle(host).position === "static") host.style.position = "relative";
      host.insertBefore(go, host.firstChild); host._go = go;
    }
    host.addEventListener("click", e => {
    if (host._pass) return; // ↗ 버튼으로 연 경우: SM메이트 원래 동작
    if (e.target.closest && e.target.closest(".theme-go-btn")) return;
    e.preventDefault(); e.stopPropagation(); clearHl();
    td._hashIn = td._hashIn || []; td._memIn = td._memIn || [];
    const cur = [...aLabel(td), ...(td._exList || []).map(famName), ...hLabel(td), ...td._famIn.map(famName)];
    const now = cur.length ? `\n지금 이 칸: ${cur.join(", ")}` : "";
    const need = td._tExp ? `\n이 칸은 ${td._tExp}T (이름 ${td._tExp}개 필요)` : "";
    const ans = prompt(`테마 입력 (사용법은 통계창 '설명서')${need}${td._ovr != null ? `\n지금 점수 직접 지정됨: ${td._ovr}점` : ""}${now}`, "");
    if (ans === null || !ans.trim()) return;
    const msg = []; let bad = [];
    if (ns(ans) === ns(clearWord)) {
      (td._found || []).forEach(t => { res[t]--; msg.push(`↩️ ${t} -1 → 지금 ${res[t]}회`); });
      (td._exList || []).forEach(w => { exCount(w, -1); msg.push(`↩️ ${famName(w)} 체크 해제`); });
      if (td._found) td._found = []; td._memAuto = []; td._hash = []; td._exList = [];
      td._themes.forEach(t => { res[t]--; msg.push(`↩️ ${t} -1 → 지금 ${res[t]}회`); });
      td._themes = []; td._hashIn = []; td._memIn = []; td._bonus = 0; td._bonusIn = 0;
      td._famIn.forEach(w => { exCount(w, -1); msg.push(`↩️ ${famName(w)} 체크 해제`); }); td._famIn = [];
      if (td._ovr != null) { td._ovr = null; msg.push("↩️ 직접 지정한 점수 해제"); }
    } else {
      ans.split(/[,，]/).map(s => s.trim()).filter(Boolean).forEach(s => {
        const sk = ns(s);
        if (sk === ns(resetWord)) { td._ovr = null; msg.push("↩️ 원래 점수로 계산"); return; }
        if (/^\d+(\.\d+)?점$/.test(sk)) { td._ovr = parseFloat(sk); msg.push(`✎ 이 칸 점수 ${td._ovr}점으로 지정`); return; }
        const minus = s.startsWith("-");
        let body = (minus ? s.slice(1) : s).trim();
        const hm = body.match(/^@?\s*#\s*@?/); const hash = !!hm; if (hash) body = body.slice(hm[0].length);
        let key = ns(body);
        const mk = key.replace(/[()（）]/g, "");
        const isMem = /기념컷$/.test(mk) && mk.length > 3; if (isMem) key = mk.slice(0, -3);
        const t = lookup[key];
        const mem = isMem && (t === "돌상별채" || t === "파티돌상");
        if (!t) {
          const f = famLookup[key]; if (!f) { bad.push(s); return; }
          if (minus) { const i = td._famIn.indexOf(f); const j = (td._exList || []).indexOf(f); if (i < 0 && j < 0) { bad.push(`${s}(이 칸에 없음)`); return; } if (i >= 0) td._famIn.splice(i, 1); else td._exList.splice(j, 1); exCount(f, -1); msg.push(`↩️ ${famName(f)} 체크 해제`); }
          else { td._famIn.push(f); exCount(f, 1); msg.push(STAT_EX(f) ? `✅ ${famName(f)} +1 → 지금 ${res[STAT_EX(f)]}회` : `✅ ${famName(f)} 체크 (통계 제외)`); }
          return;
        }
        if (minus) {
          const i = td._themes.indexOf(t); const j = (td._found || []).indexOf(t);
          if (i < 0 && j < 0) { bad.push(`${s}(이 칸에 없음)`); return; }
          if (i >= 0) {
            td._themes.splice(i, 1);
            const h = td._hashIn.indexOf(t); const nonHash = td._themes.filter(x => x === t).length + 1 - td._hashIn.filter(x => x === t).length; if (h >= 0 && (hash || nonHash <= 0)) td._hashIn.splice(h, 1);
            const q = td._memIn.indexOf(t); const nonMem = td._themes.filter(x => x === t).length + 1 - td._memIn.filter(x => x === t).length; if (q >= 0 && (mem || nonMem <= 0)) td._memIn.splice(q, 1);
          } else { td._found.splice(j, 1); if (!td._found.includes(t)) td._memAuto = (td._memAuto || []).filter(x => x !== t); }
          if (key === "기로연가족") { if (td._bonusIn) td._bonusIn -= 0.5; else td._bonus = 0; }
          res[t]--; msg.push(`↩️ ${t} -1 → 지금 ${res[t]}회`);
        } else {
          td._themes.push(t);
          if (key === "기로연가족") td._bonusIn = (td._bonusIn || 0) + 0.5;
          if (mem) td._memIn.push(t); else if (hash && !MEM.includes(t)) td._hashIn.push(t);
          res[t]++; msg.push(`✅ ${t}${mem ? "(기념컷)" : hash && !MEM.includes(t) ? "(형제)" : ""} +1 → 지금 ${res[t]}회`);
        }
      });
    }
    refresh(td); updateScores();
    if (bad.length) msg.push(`❌ 반영 안 됨: ${bad.join(", ")}`);
    if (td._tBad) msg.push(`⚠ ${td._tExp}T인데 지금 ${td._count}개`);
    toast(msg.join("\n"), !bad.length && !td._tBad);
    console.clear(); console.log(msg.join(" / ")); show();
    console.log(`남은 파란 칸: ${blue.filter(x => !done(x)).length}개`); tReport();
  }, true);
  });
  ["theme-xlsx-btn"].forEach(id => { const o = document.getElementById(id); if (o) o.remove(); });
  /* ===== 💬 질문하기 (규칙 기반, 외부 AI 없음) ===== */
  const chatBtn = document.createElement("button");
  chatBtn.textContent = "💬";
  chatBtn.title = "질문하기";
  chatBtn.style.cssText = "border:none;background:transparent;font-size:16px;cursor:pointer;padding:0 2px;line-height:1";
  popHead.insertBefore(chatBtn, popHelpBtn);
  const CHAT_W = 270;
  const chat = document.createElement("div");
  const chatHead = document.createElement("div");
  chatHead.style.cssText = "flex:none;display:flex;align-items:center;gap:6px;padding:6px 10px;font-weight:bold;font-size:13px;border-bottom:1px solid rgba(127,100,180,.25)";
  const chatTitle = document.createElement("span"); chatTitle.textContent = "💬 질문하기"; chatTitle.style.marginRight = "auto";
  const chatSideBtn = document.createElement("button"); chatSideBtn.title = "대화창 왼쪽/오른쪽 바꾸기";
  const chatX = document.createElement("button"); chatX.textContent = "✕"; chatX.title = "대화창 닫기";
  [chatSideBtn, chatX].forEach(b => b.style.cssText = "border:1px solid rgba(127,100,180,.35);background:transparent;color:inherit;border-radius:6px;font-size:12px;padding:1px 6px;cursor:pointer");
  chatHead.append(chatTitle, chatSideBtn, chatX);
  const chatLog = document.createElement("div");
  chatLog.style.cssText = "flex:1;overflow-y:auto;padding:8px 10px;font-size:13px;line-height:1.5";
  const chatRow = document.createElement("div");
  chatRow.style.cssText = "flex:none;display:flex;gap:6px;padding:6px 8px;border-top:1px solid rgba(127,100,180,.2)";
  const chatIn = document.createElement("input");
  chatIn.placeholder = "예: 벌룬 몇 개? / 테마 지우려면?";
  chatIn.style.cssText = "flex:1;min-width:0;padding:5px 8px;font-size:13px;border:1px solid rgba(127,100,180,.4);border-radius:8px;background:#fff;color:#333";
  const chatSend = document.createElement("button");
  chatSend.textContent = "보내기";
  chatSend.style.cssText = "flex:none;padding:4px 10px;font-size:12px;font-weight:bold;border:1px solid rgba(127,100,180,.4);border-radius:8px;background:rgba(127,100,180,.15);color:inherit;cursor:pointer";
  chatRow.append(chatIn, chatSend);
  chat.append(chatHead, chatLog, chatRow);
  // 통계(왼쪽 기둥) + 대화창(옆) 가로 배치
  const mainRow = document.createElement("div");
  mainRow.style.cssText = "flex:1;display:flex;min-height:0";
  const mainCol = document.createElement("div");
  mainCol.style.cssText = "flex:1;min-width:0;display:flex;flex-direction:column";
  mainCol.append(popBar, popHint, popBody, popHelp);
  mainRow.append(mainCol, chat);
  popHead.after(mainRow);
  let chatOn = false, chatSide = store.get("themeStatChatSide", "right") === "left" ? "left" : "right";
  const styleChat = () => {
    chat.style.cssText = `flex:none;width:${CHAT_W}px;display:${chatOn ? "flex" : "none"};flex-direction:column;background:rgba(127,100,180,.05);${chatSide === "left" ? "border-right" : "border-left"}:2px solid rgba(127,100,180,.35)`;
    mainRow.style.flexDirection = chatSide === "left" ? "row-reverse" : "row";
    chatSideBtn.textContent = chatSide === "left" ? "오른쪽으로 ▶" : "◀ 왼쪽으로";
  };
  const growPop = d => { // 대화창 폭만큼 통계창을 넓히거나 줄임
    if (ext) { try { ext.resizeBy(d, 0); } catch (e) {} return; }
    const r = pop.getBoundingClientRect();
    pop.style.width = Math.max(220, r.width + d) + "px";
    if (chatSide === "left") pop.style.left = Math.max(0, r.left - d) + "px";
  };
  const setChat = on => { if (on === chatOn) return; chatOn = on; growPop(on ? CHAT_W : -CHAT_W); styleChat(); if (on) { if (!chatLog.children.length) bubble("안녕하세요! 테마통계에 대해 물어보세요.\n테마 개수, 점수, 경고 칸, 사용법을 답하고, '다크로 바꿔줘'처럼 시키면 직접 해 드려요.", false, EXAMPLES); setTimeout(() => chatIn.focus(), 0); } };
  chatX.onclick = e => { e.stopPropagation(); setChat(false); };
  chatSideBtn.onclick = e => {
    e.stopPropagation();
    chatSide = chatSide === "left" ? "right" : "left"; store.set("themeStatChatSide", chatSide);
    if (!ext) { const r = pop.getBoundingClientRect(); pop.style.left = Math.max(0, r.left + (chatSide === "left" ? -CHAT_W : CHAT_W)) + "px"; }
    styleChat();
  };
  const bubble = (text, me, chips) => {
    const b = document.createElement("div");
    b.style.cssText = `max-width:88%;margin:4px 0;padding:6px 9px;border-radius:10px;white-space:pre-line;word-break:keep-all;${me ? "margin-left:auto;background:rgba(0,0,0,.07);text-align:right" : "background:rgba(127,100,180,.13)"}`;
    b.textContent = text;
    if (chips && chips.length) {
      const cw = document.createElement("div"); cw.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;margin-top:5px";
      chips.forEach(c => { const x = document.createElement("button"); x.textContent = c; x.style.cssText = "font-size:11.5px;padding:2px 7px;border-radius:10px;border:1px solid rgba(127,100,180,.4);background:#fff;color:#5e4a7a;cursor:pointer"; x.onclick = e => { e.stopPropagation(); ask(c); }; cw.appendChild(x); });
      b.appendChild(cw);
    }
    chatLog.appendChild(b); chatLog.scrollTop = chatLog.scrollHeight;
  };
  const EXAMPLES = ["벌룬 몇 개?", "화면에 표시해줘", "가장 많은 테마", "총점 알려줘", "T 안 맞는 칸", "색 바꾸려면?", "다크로 바꿔줘"];
  chatBtn.onclick = e => { e.stopPropagation(); setChat(!chatOn); };
  styleChat();
  chatIn.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); ask(chatIn.value); } });
  ["keyup", "keypress", "mousedown", "click"].forEach(t => chatIn.addEventListener(t, e => e.stopPropagation()));
  chatSend.onclick = e => { e.stopPropagation(); ask(chatIn.value); };

  // 도우미 함수
  const uniq = a => [...new Set(a)];
  const allCells = () => uniq([...blue, ...fixCells]);
  const colOfCell = td => cols.find(k => k.cells.includes(td));
  const colName = k => k ? (k.name || "") : "";
  const desc = td => {
    const raw = td._raw || "";
    const time = (raw.match(/\b\d{1,2}:\d{2}\b/) || [""])[0];
    const nm = (raw.match(/[가-힣.·]{2,12}\((?:여|남|쌍)[^)]*\)/) || [""])[0];
    const k = colOfCell(td);
    return [colName(k), time, nm].filter(Boolean).join(" ") || raw.slice(0, 20);
  };
  const listCells = (cells, max = 8) => cells.slice(0, max).map(td => "· " + desc(td)).join("\n") + (cells.length > max ? `\n… 외 ${cells.length - max}칸` : "");
  const cellsWith = t => allCells().filter(td => [...(td._found || []), ...(td._themes || [])].includes(t) || [...(td._exList || []), ...(td._famIn || [])].some(w => w === t || STAT_EX(w) === t));
  const totalScore = () => r1(cols.reduce((s, k) => s + k.cells.reduce((t, td) => t + scoreOf(td), 0), 0));
  const has = (q, re) => re.test(q);

  // 화면에서 '실제로 누른 것처럼' 깜빡여 보여주기
  const flash = (els, ms = 2600) => {
    els = (els || []).filter(Boolean).slice(0, 12);
    els.forEach(el => {
      if (el._flashing) return; el._flashing = true;
      const o = el.style.getPropertyValue("outline"), op = el.style.getPropertyPriority("outline"), oo = el.style.getPropertyValue("outline-offset");
      let on = true;
      const tick = () => { el.style.setProperty("outline", on ? "3px solid #ff9f43" : "3px solid rgba(255,159,67,.25)", "important"); el.style.setProperty("outline-offset", "1px"); on = !on; };
      tick(); const iv = setInterval(tick, 350);
      setTimeout(() => { clearInterval(iv); o ? el.style.setProperty("outline", o, op) : el.style.removeProperty("outline"); oo ? el.style.setProperty("outline-offset", oo) : el.style.removeProperty("outline-offset"); el._flashing = false; }, ms);
    });
    if (els[0] && els[0].scrollIntoView && els[0].ownerDocument === document && !pop.contains(els[0])) els[0].scrollIntoView({block: "center", behavior: "smooth"});
    return els.length;
  };
  const firstHost = () => { const td = blue.find(x => !done(x)) || allCells()[0]; return td ? (td.parentElement && td.parentElement.closest("td[onclick]")) || td : null; };
  const rowsEl = () => [...popBody.children];
  // 사용법 답변 (세 번째 값: 화면에서 깜빡여 보여줄 곳)
  const HOWTO = [
    [/입력|넣|추가|등록|체크하/, () => "테마 입력하기: 칸 클릭 → 테마 이름이나 줄임말 입력 (예: 가동)\n여러 개는 쉼표로: 가동, 레빗", () => [firstHost()]],
    [/모두\s*지|전부\s*지|초기화|다\s*지|싹/, () => `모두 지우기: 칸 클릭 → '${clearWord}' 입력\n(이 단어는 설명서에서 바꿀 수 있어요)`, () => [firstHost()]],
    [/지우|삭제|빼|취소/, () => `하나만 지우기: 칸 클릭 → '-가동'처럼 앞에 - 붙여 입력\n모두 지우기: 칸 클릭 → '${clearWord}' 입력`, () => [firstHost()]],
    [/형제|#|샵/, () => "형제 테마: 칸 클릭 → '#가동'처럼 앞에 # 붙여 입력 (+0.5점)", () => [firstHost()]],
    [/기념컷|별채|파티/, () => "기념컷: 칸 클릭 → '별채(기념컷)' 입력 (2T·2점)\n그냥 별채·파티는 1T·1점이에요.", () => [firstHost()]],
    [/점수.*(바꾸|지정|직접|수정|되돌|원래)|(바꾸|지정|직접|수정|되돌).*점수/, () => `점수 직접 정하기: 칸 클릭 → '5점' 입력\n점수 되돌리기: 칸 클릭 → '${resetWord}' 입력`],
    [/촬마|숨기|숨김|안\s*보이게|끄/, () => "점수·합계 숨기기: 통계창 위쪽 '촬마' 스위치를 끄면 돼요.", () => [swWrap]],
    [/순서|정렬|드래그|횟수순/, () => "순서 바꾸기: 통계창에서 ⠿ 잡고 끌기\n원래대로: '횟수순' 버튼 클릭 (바꾼 순서는 저장돼요)", () => [...rowsEl().slice(0, 3).map(r => r.firstChild), resetBtn.style.display === "none" ? null : resetBtn]],
    [/색|다크|핑크|민트|라벤더|알록|글래스|유리|컬러|테마\s*바꾸/, () => "색 바꾸기: 통계창 위쪽 ● 동그라미 7개 중 하나를 누르세요.", () => skinBtns],
    [/크기|늘리|줄이/, () => "크기 바꾸기: 통계창 네 모서리 중 하나를 잡고 끌면 돼요.", () => gripEls],
    [/밖|꺼내|별도\s*창|창\s*빼|⧉/, () => "창 밖으로 빼기: 제목줄 ⧉ 클릭 (되돌리기는 ⇲)\n크롬이 막으면 주소창 팝업 차단 아이콘에서 '항상 허용'.", () => [popExt]],
    [/자물쇠|잠금|버튼.*(옮|이동|위치)|(옮|이동).*버튼/, () => "📊 버튼 옮기기: 버튼에 마우스 올리면 🔒가 보여요 → 🔒 눌러 풀고(🔓) 끌어서 옮긴 뒤 다시 잠그면 저장돼요.\n🔒 오른쪽 클릭하면 원래 자리로."],
    [/상세|↗|페이지\s*이동|원래\s*화면/, () => "상세 페이지 보기: 칸 왼쪽 위 작은 ↗ 버튼을 누르세요.", () => [...document.querySelectorAll(".theme-go-btn")].slice(0, 6)],
    [/주황|찾|어디|어느\s*칸|표시/, () => "테마 들어간 칸 찾기: 통계창에서 테마 이름을 누르면 주황색으로 표시돼요.\n여기서 '벌룬 어디?'처럼 물어봐도 돼요.", () => rowsEl().slice(0, 1)],
    [/경고|⚠|T\s*인데|안\s*맞/, () => "⚠ 3T인데 2개: 칸의 T 수와 체크된 테마 수가 달라요. 칸을 눌러 테마를 더 넣거나 빼세요.\n⚠ OR / ⚠ #: 직접 확인이 필요한 칸이에요.", () => tCells.filter(td => td._tBad).map(td => td._tTag)],
    [/메모|📝/, () => "📝 표시: 칸에 테마 이름이 없거나 모자라서 메모('촬영내용:' 줄, 없으면 첫 줄)에서 찾은 테마예요. 마우스를 올리면 원문이 보여요.", () => allCells().filter(td => td._fromMemo).map(td => td._foundEl)],
    [/단어|커스텀/, () => "모두 지우기·점수 되돌리기 단어는 통계창 '설명서'에서 해당 줄의 입력칸을 고치고 엔터 치면 바뀌어요.", () => [popHelpBtn]],
    [/업데이트|설치|깃허브|github/i, () => "업데이트: https://raw.githubusercontent.com/porch3072-wq/theme-stats/main/theme-stats.user.js 를 열고 '업데이트'를 누르세요."],
    [/설명서|도움말/, () => "통계창 제목줄의 '설명서' 버튼을 누르면 전체 사용법이 나와요.", () => [popHelpBtn]]
  ];
  const howto = q => {
    const hits = HOWTO.filter(([re]) => re.test(q)).slice(0, 2);
    if (!hits.length) return null;
    let shown = 0; hits.forEach(h => { if (h[2]) try { shown += flash(h[2]()); } catch (e) {} });
    return hits.map(([, f]) => f()).join("\n\n") + (shown ? "\n\n👉 화면에서 깜빡이는 곳이에요." : "");
  };
  let lastThemes = [];
  const showTheme = t => { selTheme = t; const n = applyHl(true); renderPop(); const row = rowsEl().find(r => r.children[1] && r.children[1].textContent === t); flash([row]); return n; };
  const SKIN_WORD = [[/(다크|어두운|검은|블랙)\s*(글래스|유리)/, "glassDark"], [/글래스|유리/, "glassWhite"], [/다크|어둡|검정|블랙/, "dark"], [/핑크|분홍/, "pink"], [/민트|초록|녹색/, "mint"], [/라벤더|보라|기본/, "lavender"], [/알록|무지개|컬러풀|화려/, "rainbow"]];
  // '~해줘'처럼 시키면 직접 실행
  const command = q => {
    if (!/해\s*줘|해줘|줘|바꿔|켜|꺼|열어|닫아|보여|표시|해\s*봐|하자|ㄱㄱ|실행/.test(q)) return null;
    const sk = SKIN_WORD.find(([re]) => re.test(q));
    if (sk && /색|테마|모드|바꿔|로/.test(q)) { const b = skinBtns.find(x => x._k === sk[1]); if (b) { b.click(); flash([b]); return `${SKINS[sk[1]].name} 색으로 바꿨어요. 🎨`; } }
    if (/촬마|점수|합계/.test(q) && /켜|꺼|끄|숨|보이게|보여/.test(q)) {
      const want = !/꺼|끄|숨|안\s*보/.test(q);
      if (scoreOn !== want) swWrap.click();
      flash([swWrap]); return want ? "촬마를 켰어요. 칸 점수와 합계가 보여요." : "촬마를 껐어요. 칸 점수와 합계를 숨겼어요.";
    }
    if (/횟수순|순서.*(초기|되돌|원래|리셋)/.test(q)) { if (order && order.length) resetBtn.click(); flash(rowsEl().slice(0, 3)); return "순서를 횟수 많은 순으로 되돌렸어요."; }
    if (/설명서/.test(q) && /열|보여/.test(q)) { if (!helpOn) popHelpBtn.click(); flash([popHelpBtn]); return "설명서를 열었어요. '← 통계'를 누르면 돌아가요."; }
    if (/(창|통계).*(밖|꺼내|빼)|(밖으로|꺼내)/.test(q)) { if (!ext) { dockOut(); return "통계창을 밖으로 꺼냈어요. (크롬이 막으면 팝업 허용이 필요해요)"; } return "이미 밖에 떠 있어요."; }
    if (/(안으로|넣어|되돌려|페이지\s*안)/.test(q) && ext) { dockIn(); return "통계창을 페이지 안으로 넣었어요."; }
    if (/표시\s*(꺼|지워|없애|해제)|주황\s*(꺼|지워|없애)/.test(q)) { selTheme = null; clearHl(); renderPop(); return "주황 표시를 지웠어요."; }
    if (/표시|보여|찾아|주황|어디/.test(q) && (lastThemes.length || scan(q).found.length)) {
      const tq = scan(q).found; const t = (tq.length ? tq : lastThemes).find(x => x in res);
      if (t) { const n = showTheme(t); return n ? `${t} 들어간 칸 ${n}개를 주황색으로 표시했어요. 🟧` : `${t} 들어간 칸이 없어요.`; }
    }
    return null;
  };

  const answer = raw => {
    const q = raw.trim(), qn = ns(q);
    if (!q) return null;
    if (/^(안녕|하이|hi|hello|ㅎㅇ)/i.test(qn)) return ["안녕하세요! 무엇이든 물어보세요.", EXAMPLES];
    if (/고마|감사|땡큐|ㄱㅅ/.test(qn)) return ["천만에요! 😊"];
    if (/뭐\s*할\s*수|뭘\s*할\s*수|할\s*수\s*있|기능\s*(목록|뭐)/.test(q)) return ["이런 걸 답할 수 있어요.\n· 테마 개수와 칸 위치 (예: 벌룬 몇 개? 벌룬 어디?)\n· 순위 (가장 많은 테마, 0개인 테마)\n· 점수 (총점, 1-돌1 점수)\n· 확인할 칸 (T 안 맞는 칸, 안 채운 칸, 메모 칸)\n· 사용법 (테마 지우려면? 버튼 옮기려면?)", EXAMPLES];
    if (/버전|version/i.test(q)) return [`지금 버전은 ${verEl.textContent}예요.`];

    // 0) 시키는 말이면 직접 실행
    if (!scan(q).found.length || /표시|보여|어디|찾/.test(q)) { const c = command(q); if (c) return [c]; }
    // 1) 사용법 질문
    const isHow = /어떻게|방법|하려면|하는\s*법|하는법|사용법|하나요|해야|할래|하고\s*싶|싶어/.test(q);
    if (isHow) { const h = howto(q); if (h) return [h]; }

    // 2) 테마 개수 / 위치
    const sc = scan(q);
    const ths = uniq([...sc.found, ...sc.ex.map(w => STAT_EX(w) || w)]);
    if (ths.length) {
      const where = /어디|어느|위치|칸|보여|표시|찾/.test(q);
      const lines = ths.map(t => {
        const cells = cellsWith(t);
        const inStat = t in res;
        const alias = pairs.filter(([w, x]) => x === t && w !== t && qn.includes(ns(w))).map(([w]) => w)[0];
        const head = alias ? `'${alias}'은(는) ${t}로 집계돼요.\n` : "";
        const cnt = inStat ? `${t}: ${res[t]}회 (${cells.length}칸)` : `${famName(t)}: ${cells.length}칸 (가족테마라 통계 제외)`;
        return head + cnt + (where && cells.length ? "\n" + listCells(cells) : "");
      });
      lastThemes = ths;
      // 물어본 테마는 바로 화면에 주황색으로 표시
      const st = ths.find(t => t in res);
      if (st) { const n = showTheme(st); if (n) lines.push(`🟧 ${st} 들어간 칸을 주황색으로 표시했어요.`); }
      return [lines.join("\n\n")];
    }

    // 3) 점수
    if (/점수|총점|몇\s*점|점\s*몇|스코어/.test(q)) {
      const k = cols.find(c => c.name && qn.includes(ns(c.name)));
      if (k) return [`${k.name} 합계: ${r1(k.cells.reduce((t, td) => t + scoreOf(td), 0))}점`];
      const per = cols.filter(c => c.target).map(c => `· ${c.name}: ${r1(c.cells.reduce((t, td) => t + scoreOf(td), 0))}점`);
      return [`전체 총점: ${totalScore()}점\n` + per.join("\n")];
    }
    // 4) T 경고
    if (/경고|⚠|T\s*안|티\s*안|안\s*맞|틀린|틀렸|부족|모자/i.test(q)) {
      const bad = tCells.filter(td => td._tBad);
      if (!bad.length) return ["T 개수가 안 맞는 칸이 없어요. 👍"];
      return [`T 개수가 안 맞는 칸: ${bad.length}개\n` + bad.slice(0, 10).map(td => `· ${desc(td)} (${td._tExp}T인데 ${td._count}개)`).join("\n") + (bad.length > 10 ? `\n… 외 ${bad.length - 10}칸` : "")];
    }
    // 5) 안 채운 칸
    if (/파란|미체크|안\s*채|남은|빈\s*칸|체크\s*안|안\s*된|아직/.test(q)) {
      const left = blue.filter(x => !done(x));
      if (!left.length) return ["테마를 아직 안 넣은 칸이 없어요. 👍"];
      return [`테마가 아직 안 들어간 칸: ${left.length}개\n` + listCells(left, 10)];
    }
    // 6) 메모
    if (/메모|📝/.test(q)) {
      const m = allCells().filter(td => td._fromMemo);
      return [m.length ? `메모에서 테마를 찾은 칸: ${m.length}개\n` + m.slice(0, 10).map(td => `· ${desc(td)} → ${td._fromMemo}`).join("\n") : "메모에서 찾은 칸이 없어요."];
    }
    // 7) 순위
    const rank = Object.entries(res).sort((x, y) => y[1] - x[1]);
    if (/0\s*개|0회|없는|안\s*나온|한\s*번도/.test(q)) { const z = rank.filter(([, n]) => !n).map(([t]) => t); return [z.length ? `0회인 테마 ${z.length}개:\n${z.join(", ")}` : "모든 테마가 1회 이상 나왔어요."]; }
    if (/적은|꼴찌|최소/.test(q)) { const nz = rank.filter(([, n]) => n).reverse().slice(0, 5); return [nz.length ? "가장 적은 테마(0회 제외):\n" + nz.map(([t, n], i) => `${i + 1}. ${t} ${n}회`).join("\n") : "아직 집계된 테마가 없어요."]; }
    if (/많|순위|top|1등|인기|랭킹|베스트/i.test(q)) { const top = rank.filter(([, n]) => n).slice(0, 5); return [top.length ? "가장 많은 테마:\n" + top.map(([t, n], i) => `${i + 1}. ${t} ${n}회`).join("\n") : "아직 집계된 테마가 없어요."]; }
    // 8) 전체 합계
    if (/전체|합계|총|모두|다\s*합|몇\s*개|몇\s*회|통계/.test(q)) {
      const total = rank.reduce((s, [, n]) => s + n, 0), used = rank.filter(([, n]) => n).length;
      return [`전체 테마 체크: ${total}회 (테마 ${used}종류)\n총점: ${totalScore()}점`];
    }
    // 9) 가족
    if (/가족|몬나니|계약/.test(q)) { const f = allCells().filter(td => td._fam); return [`계약가족·몬나니 칸: ${f.length}개` + (f.length ? "\n" + listCells(f) : "")]; }
    // 10) 사용법 키워드만 있는 경우
    const h = howto(q); if (h) return [h];
    return ["음, 잘 모르겠어요. 😅 이런 식으로 물어봐 주세요.", EXAMPLES];
  };
  const ask = text => {
    const q = (text || "").trim(); if (!q) return;
    chatIn.value = "";
    bubble(q, true);
    let a; try { a = answer(q); } catch (err) { a = ["앗, 답을 만들다가 오류가 났어요: " + err.message]; }
    if (a) bubble(a[0], false, a[1]);
  };
  applySkin();
  show();
  dockOut(true);
  toast(`✅ 통계 시작! 메모에서 찾은 칸 ${fromMemo}개 · 파란 칸 ${blue.length}개 · T 안 맞는 칸 ${tCells.filter(x => x._tBad).length}개 · or 칸 ${orCells.length}개 · # 칸 ${hashCells.length}개 · 계약가족·몬나니 칸 ${[...document.querySelectorAll("td")].filter(x => x._fam).length}개`, true);
};

// Tampermonkey 메뉴에서 실행
GM_registerMenuCommand("📊 테마통계 실행", run);

// 페이지 오른쪽 아래 돋보기 버튼 바로 위(한 칸 위)에 고정. 못 찾으면 오른쪽 아래 고정값
let magEl = null;
function findMag() {
  if (magEl && magEl.isConnected) { const r = magEl.getBoundingClientRect(); if (r.width) return r; }
  const W = window.innerWidth, H = window.innerHeight;
  let best = null;
  for (const el of document.body.querySelectorAll("*")) {
    if (el.id === "theme-start-btn" || el.id === "theme-stat-open" || el.closest("#theme-stat-pop,#theme-toast")) continue;
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 20 || r.width > 80 || r.height < 20 || r.height > 80) continue;
    if (r.right < W * 0.8 || r.bottom < H * 0.75) continue;
    if (!best || r.bottom > best.r.bottom) best = {el, r};
  }
  magEl = best ? best.el : null;
  return best && best.r;
}
const gmGet = (k, d) => { try { return GM_getValue(k, d); } catch (e) { return d; } };
const gmSet = (k, v) => { try { GM_setValue(k, v); } catch (e) {} };
function placeAboveMag(el) {
  if (!el) return;
  const saved = gmGet("themeStatBtnPos2", null); // 자물쇠로 옮겨 저장한 위치 (오른쪽·아래 기준)
  if (saved && !(el._unlocked)) {
    el.style.right = Math.max(0, Math.min(window.innerWidth - 40, saved.right)) + "px";
    el.style.bottom = Math.max(0, Math.min(window.innerHeight - 40, saved.bottom)) + "px";
    el.style.left = "auto"; el.style.top = "auto";
    return;
  }
  if (el._unlocked) return;
  const r = findMag();
  const size = 38, gap = 6;
  if (r) {
    el.style.right = Math.round(window.innerWidth - r.right + (r.width - size) / 2) + "px";
    el.style.bottom = Math.round(window.innerHeight - r.top + gap) + "px";
  } else { el.style.right = "20px"; el.style.bottom = "70px"; }
  el.style.left = "auto"; el.style.top = "auto";
}
// 확대/축소·창 크기 바뀌면 위치 다시 맞추기
window.addEventListener("resize", () => ["theme-start-btn", "theme-stat-open"].forEach(id => placeAboveMag(document.getElementById(id))));

// '1-돌1' 제목칸이 있는 페이지에만 시작 버튼 표시
const addStartBtn = () => {
  if (document.getElementById("theme-start-btn")) return true;
  if (!/schedule2n/i.test(location.pathname)) return true; // 일스케줄 화면에서만 버튼 표시
  if (!document.body || !/1\s*-\s*돌\s*1/.test(document.body.innerText)) return false;
  // 📊 실행 버튼 + 자물쇠 (잠금: 위치 고정 / 풀림: 끌어서 이동)
  const wrap = document.createElement("div");
  wrap.id = "theme-start-btn";
  wrap.style.cssText = "position:fixed;right:20px;bottom:70px;z-index:99999;width:38px;height:38px";
  const sb = document.createElement("button");
  sb.textContent = "📊";
  sb.title = "테마통계 실행";
  sb.style.cssText = "width:38px;height:38px;padding:0;display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;border:1.5px solid #d6c8f0;border-radius:50%;background:linear-gradient(145deg,#f6f1ff,#e6dcfa);color:#6d5a8a;cursor:pointer;box-shadow:0 2px 6px rgba(120,100,160,.2);user-select:none;touch-action:none";
  sb.onmouseenter = () => sb.style.boxShadow = "0 3px 10px rgba(120,100,160,.35)";
  sb.onmouseleave = () => sb.style.boxShadow = "0 2px 6px rgba(120,100,160,.2)";
  const lock = document.createElement("button");
  const setLockUi = () => {
    lock.textContent = wrap._unlocked ? "🔓" : "🔒";
    lock.title = wrap._unlocked ? "다시 잠그면 지금 위치로 고정·저장" : "자물쇠를 풀면 버튼을 끌어서 옮길 수 있어요";
    lock.style.cssText = `position:absolute;top:-6px;left:-8px;width:18px;height:18px;padding:0;font-size:10px;line-height:1;border-radius:50%;border:1px solid #d6c8f0;background:${wrap._unlocked ? "#fff3c4" : "#fff"};cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.15);display:${wrap._unlocked || wrap._hover ? "flex" : "none"};align-items:center;justify-content:center`;
    sb.style.cursor = wrap._unlocked ? "grab" : "pointer";
    sb.style.outline = wrap._unlocked ? "2px dashed #b9a3e3" : "none";
  };
  lock.onclick = e => {
    e.stopPropagation();
    if (wrap._unlocked) {
      const r = wrap.getBoundingClientRect();
      gmSet("themeStatBtnPos2", {right: Math.round(window.innerWidth - r.right), bottom: Math.round(window.innerHeight - r.bottom)});
      wrap._unlocked = false;
    } else wrap._unlocked = true;
    setLockUi(); placeAboveMag(wrap);
  };
  lock.oncontextmenu = e => { // 오른쪽 클릭: 기본 위치(돋보기 위)로 되돌리기
    e.preventDefault(); gmSet("themeStatBtnPos2", null); wrap._unlocked = false; setLockUi(); placeAboveMag(wrap);
  };
  sb.addEventListener("pointerdown", e => {
    const r = wrap.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
    let moved = false;
    if (wrap._unlocked) { try { sb.setPointerCapture(e.pointerId); } catch (er) {} }
    const mv = ev => {
      if (!wrap._unlocked) return;
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      moved = true; sb.style.cursor = "grabbing";
      const nl = Math.max(0, Math.min(window.innerWidth - r.width, r.left + ev.clientX - sx));
      const nt = Math.max(0, Math.min(window.innerHeight - r.height, r.top + ev.clientY - sy));
      wrap.style.right = Math.round(window.innerWidth - nl - r.width) + "px";
      wrap.style.bottom = Math.round(window.innerHeight - nt - r.height) + "px";
      wrap.style.left = "auto"; wrap.style.top = "auto";
    };
    const up = () => {
      sb.removeEventListener("pointermove", mv); sb.removeEventListener("pointerup", up);
      if (wrap._unlocked) sb.style.cursor = "grab";
      if (!moved) { wrap.remove(); run(); }
    };
    sb.addEventListener("pointermove", mv); sb.addEventListener("pointerup", up);
    e.preventDefault();
  });
  // 자물쇠는 평소 숨김, 마우스 올리면 표시 (풀려 있을 땐 계속 표시)
  wrap.addEventListener("mouseenter", () => { wrap._hover = true; setLockUi(); });
  wrap.addEventListener("mouseleave", () => { wrap._hover = false; setLockUi(); });
  wrap.append(sb, lock);
  setLockUi();
  document.body.appendChild(wrap);
  placeAboveMag(wrap);
  return true;
};
let tries = 0;
const timer = setInterval(() => { if (addStartBtn() || ++tries > 20) clearInterval(timer); }, 1500);
addStartBtn();
})();
