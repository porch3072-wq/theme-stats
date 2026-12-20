// ==UserScript==
// @name         테마통계
// @namespace    theme-stats
// @version      2.22.0
// @description  스케줄 표에서 테마 통계 (팝업 표, 점수, T 체크, 업데이트 알림)
// @match        *://smmate.com/schedule2n.htm*
// @match        *://*.smmate.com/schedule2n.htm*
// @noframes
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/porch3072-wq/theme-stats/main/theme-stats.user.js
// @downloadURL  https://raw.githubusercontent.com/porch3072-wq/theme-stats/main/theme-stats.user.js
// ==/UserScript==

(function () {
'use strict';

const run = () => {
  const themes = {"가을동화":["가동"],"구름":[],"기로연":["기로연가족"],"달항아리":["달","그냥달"],"돌상별채":["별채","전통"],"돌상안채":[],"돌쇠":[],"동백이":[],"동백포차":["포차","동백"],"드리밍":[],"러브스토리":["벌룬","피싱","레인보우","코튼","엘리펀트","돌스","포니","피아노"],"레빗가든":["레빗","래빗","래빗가든"],"레이첼":[],"로켓":[],"루브르":[],"마리오":[],"뤼미에르 블랑슈":["르미에르","뤼미에르","블랑슈","뤼미"],"발레":[],"백달항아리":["백달"],"보름달":[],"봄날애":["봄날"],"블랑":[],"블러쉬 가든":["블러쉬"],"비밀의 화원":["화원"],"슈퍼스타":["슈스"],"아이스크림":["아크"],"애비뉴엘":["에비","에뉴","애비","애비뉴앨","애비뉴"],"왕의 품격":["왕품"],"청오름":[],"캔디팝":[],"코코 앤 테디":["코코","테디"],"코티지":[],"크리미 모닝":["크리미"],"타이니 그린하우스":["타이니"],"토마토 수프":["토마토"],"파티돌상":["파티"],"퓨어플라워":["퓨플"],"피치 코랄 블로썸":["피치"],"핑크블랑":["핑블"],"해를 품은 달":["해품달","해품"],"해피 바쓰":["바스","바쓰"],"행복상회":["행상"],"루즈 드 노엘":["루즈","노엘"],"솜사탕":["솜"],"은하수":["밀키웨이","밀키"],"레트로":[],"새싹유치원":["새싹"]};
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
  // 주니어 테마: '주니어' 칸에서만 자동 체크 (1테마 1점, 주니어 아기자기만 0.5점)
  const JR = {"주니어 아기자기":["아기자기"],"메이플":[],"트윙클":[],"아쿠아":[],"위시":[],"주방":[],"캔버스":[],"플로리스트":[],"가든":[],"다락방":[],"그린":[],"라일락":[],"블루":[],"오렌지":[],"롤리폴리":[],"호리존":[],"블랙":[],"쁘띠엘":[]};
  const JR_PT = {"주니어 아기자기": 0.5};
  const jPairs = [];
  for (const [t, al] of Object.entries(JR)) [t, ...al].forEach(w => { jPairs.push([w, t]); if (/\s/.test(w)) jPairs.push([ns(w), t]); });
  const jLookup = Object.fromEntries(jPairs.map(([w, t]) => [ns(w), t]));
  const EXTRA = ["클라우드","그린플라워","그플","코코아","코코아시폰","코코아쉬폰","모던블랙","모던","블랙","버리우드","비스크","비클","시셀","씨셀","씨쎌","시쏄","씨셸","알몬드","카키","컴실크","핑크","핑크라떼","핑라","몬나니","둘이좋아","둘좋"];
  const baseW = [...pairs, ...EXTRA.map(w => [w, null])];
  // 주니어 테마도 모든 칸에서 일반 테마처럼 찾음. 겹치는 단어(블랙)는 주니어 칸이면 주니어, 아니면 가족
  const allW = [...baseW, ...jPairs.filter(([w]) => !lookup[ns(w)] && !EXTRA.some(x => ns(x) === ns(w)))].sort((x, y) => y[0].length - x[0].length);
  const allWJ = [...jPairs, ...baseW.filter(([w]) => !jLookup[ns(w)])].sort((x, y) => y[0].length - x[0].length);
  const MEM = ["돌상별채", "파티돌상"];
  const famLookup = Object.fromEntries(EXTRA.map(w => [ns(w), w]));
  // 가족·형제 테마 통계표 이름 (비슷한 말은 하나로 묶음)
  const FAM = {"클라우드":[],"그린플라워":["그플"],"코코아":["코코아시폰","코코아쉬폰"],"모던블랙":["모던","블랙"],"버리우드":[],"비스크":["비클"],"시셀":["씨셀","씨쎌","시쏄","씨셸"],"알몬드":[],"카키":[],"컴실크":[],"핑크라떼":["핑크","핑라"],"몬나니":[],"둘이좋아":["둘좋"]};
  const famCanon = Object.fromEntries(Object.entries(FAM).flatMap(([t, al]) => [t, ...al].map(w => [w, t])));
  const famName = w => w === "몬나니" ? "몬나니" : (w === "둘이좋아" || w === "둘좋") ? `${w}(형제)` : `${w}(가족)`;
  // 한 글자 별칭(예: 달, 솜)은 다른 글자와 붙어 있으면 무시 ('달라고', '달력' 등 제외)
  const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const scan = (s, jr) => { const found = [], ex = []; for (const [w, t] of (jr ? allWJ : allW)) { if (w.length === 1) { s = s.replace(new RegExp(`(^|[^가-힣])${esc(w)}(?![가-힣])`, "g"), (all, pre) => { (t ? found : ex).push(t || w); return pre + "■"; }); continue; } const p = s.split(w); for (let i = 1; i < p.length; i++) (t ? found : ex).push(t || w); s = p.join("■"); } return {found, ex}; };
  const hidden = td => [td, ...td.querySelectorAll("*")].map(el => [...el.attributes].map(at => at.value).join(" ")).join(" ") + " " + td.textContent;
  const res = Object.fromEntries(Object.keys(themes).map(t => [t, 0]));
  // 통계표 그룹: 일반 → 가족 → 주니어
  Object.keys(FAM).forEach(t => res[t] = 0);
  Object.keys(JR).forEach(t => res[t] = 0);
  const GEN_FAM = ["몬나니", "둘이좋아"]; // 통계표에서는 일반 테마 쪽에 표시
  const GROUPS = [["일반 테마", [...Object.keys(themes), ...GEN_FAM]], ["가족 테마", Object.keys(FAM).filter(t => !GEN_FAM.includes(t))], ["주니어 테마", Object.keys(JR)]];
  const STAT_EX = w => famCanon[w] || null;
  const exCount = (w, d) => { const k = STAT_EX(w); if (k) res[k] += d; };
  
  /* ===== 통계 팝업 ===== */
  ["theme-stat-pop", "theme-stat-open"].forEach(id => { const o = document.getElementById(id); if (o) o.remove(); });
  const store = {
    get: (k, d) => { try { return typeof GM_getValue === "function" ? GM_getValue(k, d) : JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch (e) { return d; } },
    set: (k, v) => { try { typeof GM_setValue === "function" ? GM_setValue(k, v) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  // 색 테마 4종 (맥 3종 = macOS 창 느낌)
  const MAC_FONT = "-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic','맑은 고딕',sans-serif";
  const SKINS = {
    macLight:  {name: "맥 라이트", mac: "light", dot: "linear-gradient(135deg,#ffffff,#d9e6ff)", bg: "rgba(246,246,248,.86)", extBg: "#f6f6f8", head: "transparent", headTx: "#1d1d1f", border: "rgba(0,0,0,.1)", hint: "transparent", hintTx: "#86868b", text: "#1d1d1f", zebra: "#ffffff", group: "#ffffff", line: "rgba(0,0,0,.07)", bar: "#0a84ff", track: "rgba(0,0,0,.06)", num: "#1d1d1f", sw: "#0a84ff", muted: "#b0b0b5", grip: "rgba(0,0,0,.2)", sel: "#0a84ff", selTx: "#ffffff", chg: "rgba(255,214,10,.28)", shadow: "0 0 0 .5px rgba(0,0,0,.22),inset 0 0 0 .5px rgba(255,255,255,.6),0 22px 70px rgba(0,0,0,.3),0 6px 16px rgba(0,0,0,.12)"},
    macDark:   {name: "맥 다크", mac: "dark", dot: "radial-gradient(circle at 35% 30%,#5a5a60,#28282c 60%,#111)", bg: "rgba(40,40,44,.86)", extBg: "#28282c", head: "transparent", headTx: "#f5f5f7", border: "rgba(255,255,255,.1)", hint: "transparent", hintTx: "#98989d", text: "#f5f5f7", zebra: "rgba(255,255,255,.05)", group: "rgba(255,255,255,.05)", line: "rgba(255,255,255,.07)", bar: "linear-gradient(90deg,#5e5ce6,#bf5af2)", track: "rgba(255,255,255,.1)", num: "#f5f5f7", sw: "#0a84ff", muted: "#6e6e73", grip: "rgba(255,255,255,.25)", sel: "rgba(10,132,255,.85)", selTx: "#ffffff", chg: "rgba(255,214,10,.18)", shadow: "0 0 0 .5px rgba(0,0,0,.8),inset 0 0 0 .5px rgba(255,255,255,.18),0 22px 70px rgba(0,0,0,.55)"},
    macWidget: {name: "맥 위젯", mac: "widget", dot: "conic-gradient(#ff9f0a,#ff375f,#5e5ce6,#30d158,#0a84ff,#ff9f0a)", bg: "rgba(236,236,240,.72)", extBg: "#ececf0", head: "transparent", headTx: "#1d1d1f", border: "rgba(0,0,0,.08)", hint: "transparent", hintTx: "#6e6e73", text: "#1d1d1f", zebra: "transparent", group: "rgba(255,255,255,.6)", line: "transparent", bar: "#ff9f0a", track: "rgba(0,0,0,.07)", num: "#1d1d1f", sw: "#0a84ff", muted: "#a1a1a6", grip: "rgba(0,0,0,.2)", sel: "rgba(0,0,0,.08)", chg: "rgba(255,214,10,.25)", icons: ["#ff9f0a", "#ff375f", "#5e5ce6", "#30d158", "#0a84ff", "#bf5af2", "#64d2ff"], shadow: "0 0 0 .5px rgba(0,0,0,.15),inset 0 0 0 .5px rgba(255,255,255,.5),0 18px 50px rgba(0,0,0,.25)"},
    // 오로라(알록달록): 맥 창 구조 + 파스텔 그라데이션 유리
    rainbow:  {name: "알록달록", mac: "aurora", ring: "#b07ad9", dot: "conic-gradient(#ffb3ba,#ffdfba,#ffffba,#baffc9,#bae1ff,#e0c3fc,#ffb3ba)", bg: "linear-gradient(160deg,rgba(255,228,236,.72),rgba(255,243,214,.6) 30%,rgba(214,245,228,.6) 60%,rgba(214,232,255,.65) 80%,rgba(234,222,255,.72))", extBg: "#fdf3f7", head: "transparent", headTx: "#4f4552", border: "rgba(0,0,0,.1)", hint: "transparent", hintTx: "#9a8b97", text: "#4f4552", zebra: "transparent", group: "rgba(255,255,255,.62)", tabOff: "rgba(255,255,255,.3)", line: "rgba(0,0,0,.05)", bar: "linear-gradient(90deg,#ffb3c1,#d6bdfa)", track: "rgba(0,0,0,.06)", num: "#6b5470", sw: "linear-gradient(90deg,#ff9fb2,#b79cf2)", muted: "#b9aab9", grip: "rgba(107,84,112,.3)", sel: "rgba(183,156,242,.3)", chg: "rgba(255,214,10,.22)", rainbow: ["#ffb3c1", "#ffd1a8", "#ffe98f", "#a8e6bd", "#a9d4ff", "#d6bdfa"], shadow: "0 0 0 .5px rgba(0,0,0,.15),inset 0 0 0 1px rgba(255,255,255,.7),0 22px 60px rgba(120,90,140,.28)"}
  };
  // 맥 테마: 뒤 화면을 흐리게 비추는 macOS 창 질감
  const macCss = S => !S.mac ? "" : `backdrop-filter:blur(40px) saturate(180%);-webkit-backdrop-filter:blur(40px) saturate(180%);border:none;border-radius:${S.mac === "widget" ? 16 : 12}px;box-shadow:${S.shadow};font-family:${MAC_FONT};`;
  const MAC_LIGHTS = {close: "#ff5f57", min: "#febc2e", ext: "#28c840"};
  let grpTab = +store.get("themeStatGroup", 0) || 0; if (!GROUPS[grpTab]) grpTab = 0;
  let skinKey = store.get("themeStatSkin", "macLight"); if (!SKINS[skinKey]) skinKey = "macLight";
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
  const popMin = mkHeadBtn("", "최소화 (📊 버튼으로)");
  const SCRIPT_VER = "2.22.0";
  const verEl = document.createElement("span");
  try { verEl.textContent = "v" + (typeof GM_info !== "undefined" && GM_info.script && GM_info.script.version ? GM_info.script.version : SCRIPT_VER); } catch (e) { verEl.textContent = "v" + SCRIPT_VER; }
  verEl.title = "테마통계 버전";
  verEl.style.cssText = "font-size:11px;font-weight:normal;opacity:.6;margin-left:-2px;white-space:nowrap";
  // 새 버전 확인: GitHub에 더 새 버전이 있으면 '업데이트 필요' 버튼, 아니면 '최신 버전'
  const UPD_URL = "https://raw.githubusercontent.com/porch3072-wq/theme-stats/main/theme-stats.user.js";
  const updEl = document.createElement("button");
  updEl.style.display = "none";
  const verNum = v => String(v).split(".").map(x => parseInt(x, 10) || 0);
  const newer = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  const getText = url => new Promise((ok, no) => {
    if (typeof GM_xmlhttpRequest === "function") GM_xmlhttpRequest({method: "GET", url, headers: {"Cache-Control": "no-cache"}, onload: r => r.status === 200 ? ok(r.responseText) : no(r.status), onerror: no, ontimeout: no, timeout: 10000});
    else fetch(url, {cache: "no-store"}).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(ok, no);
  });
  const checkUpdate = () => getText(UPD_URL + "?t=" + Date.now()).then(txt => {
    const m = /@version\s+([\d.]+)/.exec(txt); if (!m) return;
    const cur = verEl.textContent.replace(/^v/, ""), latest = m[1];
    const need = newer(latest, cur);
    // 제목 아래 한 줄: 새 버전이 있으면 주황색 '업데이트 필요' 버튼, 없으면 '최신 버전'
    updEl.textContent = need ? `⬆ 업데이트 필요 (새 버전 v${latest}) · 누르기` : `✓ 최신 버전 (v${cur})`;
    updEl.title = need ? "누르면 업데이트 화면이 열려요 → '업데이트' 누르고 이 페이지 새로고침" : "GitHub에 올라간 버전과 같아요";
    updEl.disabled = !need;
    updEl.style.cssText = `flex:none;display:block;width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;border:none;${need ? "padding:5px 10px;font-size:12px;font-weight:bold;cursor:pointer;background:#ff8a3d;color:#fff;border-bottom:1px solid #f07020" : "padding:2px 10px;font-size:11px;cursor:default;background:transparent;color:inherit;opacity:.55"}`;
  }).catch(() => { updEl.style.display = "none"; });
  updEl.onclick = e => { e.stopPropagation(); if (updEl.disabled) return; window.open(UPD_URL, "_blank"); toast("업데이트 화면에서 '업데이트'를 누른 뒤 이 페이지를 새로고침하세요", true); };
  popHead.append(popClose, popMin, popExt, popTitle, verEl, popHelpBtn);
  const popBar = document.createElement("div"); // 색 테마 + 순서 초기화
  const skinBtns = Object.entries(SKINS).map(([k, sk]) => { const b = document.createElement("button"); b.title = `${sk.name} 테마`; b.onclick = e => { e.stopPropagation(); skinKey = k; store.set("themeStatSkin", k); applySkin(); }; b._k = k; return b; });
  const resetBtn = document.createElement("button");
  resetBtn.textContent = "횟수순";
  resetBtn.title = "끌어서 바꾼 순서를 지우고 횟수 많은 순으로";
  resetBtn.onclick = e => { e.stopPropagation(); order = null; store.set("themeStatOrder", null); renderPop(); toast("순서를 횟수순으로 되돌렸어요", true); };
  const popHint = document.createElement("div");
  // 테마 검색: 이름을 입력하면 통계표에서 그 테마를 누른 것과 같음
  const popSearch = document.createElement("input");
  popSearch.type = "search"; popSearch.placeholder = "🔍 테마 검색";
  const popTabs = document.createElement("div"); // 일반/가족/주니어 책갈피 탭 (아래 목록과 이어짐)
  popHint.textContent = "이름 클릭: 해당 칸 주황 표시 · ⠿ 끌기: 순서 변경";
  // 점수 표시 온/오프 스위치 ('촬마')
  let scoreOn = store.get("themeStatScoreOn2", false) === true; // '촬마' 스위치: 마지막 설정 기억 (처음엔 꺼짐)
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
  swWrap.onclick = e => { e.preventDefault(); e.stopPropagation(); scoreOn = !scoreOn; store.set("themeStatScoreOn2", scoreOn); scoreStyle(); applySkin(); toast(scoreOn ? "점수·합계 표시 켬" : "점수·합계 표시 끔", true); };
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
      ["주니어 테마", "일반 테마처럼 체크 · 1점 (아기자기 0.5점)"],
      ["기로연", "돌상(…기념컷) 2점 · 돌상(단독,돌잡이) 1점 · 단독 1점 · 가족·형제 1.5점 (괄호 밖)"],
      ["쌍둥이 각각 테마", "(쌍) 칸에서 '각 해품달' → 2번 체크"],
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
      ["테마 찾기", "검색칸에 이름 입력 (바로 표시)"],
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
    const badWord = (v, other) => !v || /[,，#]/.test(v) || ns(v) === ns(other) || /^\d+(\.\d+)?점$/.test(ns(v)) || lookup[ns(v)] || famLookup[ns(v)] || jLookup[ns(v)] || (/^-/.test(v) && (lookup[ns(v.slice(1))] || famLookup[ns(v.slice(1))] || jLookup[ns(v.slice(1))]));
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
  pop.append(popHead, updEl, popBar, popHint, popSearch, popTabs, popBody, popHelp);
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
    pop.style.cssText = `z-index:99998;min-width:220px;min-height:160px;overflow:hidden;flex-direction:column;background:${S.bg};border:1px solid ${S.border};border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.15);font-size:14px;line-height:1.4;color:${S.text};font-family:'Malgun Gothic','맑은 고딕',sans-serif;color-scheme:${S.mac === "dark" ? "dark" : "light"};${macCss(S)}`;
    keep.forEach(([p, v]) => v && pop.style.setProperty(p, v));
    if (!pop.style.display) pop.style.display = "flex";
    if (ext) Object.assign(pop.style, {border: "none", borderRadius: "0", boxShadow: "none"});
    popHead.style.cssText = `display:flex;align-items:center;gap:8px;padding:${S.mac ? "12px 12px 10px" : "10px 12px"};background:${S.head};color:${S.headTx};border-bottom:1px solid ${S.mac === "widget" ? "transparent" : S.border};font-weight:${S.mac ? 600 : "bold"};font-size:${S.mac ? 14 : 15}px;cursor:${ext ? "default" : "move"};user-select:none;flex:none`;
    popHelpBtn.textContent = helpOn ? "← 통계" : "설명서";
    popHelpBtn.title = helpOn ? "통계로 돌아가기" : "사용법 보기";
    popHelpBtn.style.cssText = `margin-left:auto;flex:none;white-space:nowrap;font-size:12px;font-weight:bold;padding:2px 8px;border-radius:8px;cursor:pointer;background:${helpOn ? S.bg : "transparent"};color:${S.headTx};border:1px solid ${S.mac ? S.border : S.headTx + "55"};line-height:1.4`;
    // 맥 테마: ✕ ⧉ 대신 빨강(닫기)·노랑(최소화)·초록(창 밖으로) 신호등 버튼
    [[popClose, "close"], [popMin, "min"], [popExt, "ext"]].forEach(([b, k]) => {
      if (S.mac) { b.textContent = ""; b.style.cssText = `flex:none;width:12px;height:12px;padding:0;border:none;border-radius:50%;cursor:pointer;background:${MAC_LIGHTS[k]};box-shadow:inset 0 0 0 .5px rgba(0,0,0,.2)`; }
      else { b.textContent = k === "close" ? "✕" : k === "ext" ? (ext ? "⇲" : "⧉") : ""; b.style.cssText = `order:9;border:none;background:transparent;font-size:17px;font-weight:bold;color:${S.headTx};opacity:.75;cursor:pointer;padding:0 2px;line-height:1;display:${k === "min" ? "none" : "inline"}`; }
    });
    popTitle.style.cssText = S.mac ? "margin-left:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" : "";
    popBar.style.cssText = `flex:none;display:flex;align-items:center;gap:6px;padding:${S.mac ? "8px 12px" : "6px 12px"};background:${S.mac === "widget" ? S.group : S.hint};border-bottom:1px solid ${S.line};${S.mac === "widget" ? "margin:0 8px 8px;border-radius:12px;" : ""}`;
    skinBtns.forEach(b => { const sk = SKINS[b._k]; b.style.cssText = `width:18px;height:18px;padding:0;border-radius:50%;cursor:pointer;background:${sk.dot};border:${b._k === skinKey ? `2px solid ${S.ring || (S.mac ? "#0a84ff" : S.headTx)}` : `1px solid ${S.border}`};box-shadow:${b._k === skinKey ? `0 0 0 2px ${S.mac ? "transparent" : S.bg}` : "none"}`; });
    swWrap.style.cssText = `margin-left:auto;display:flex;align-items:center;gap:5px;font-size:12px;font-weight:bold;color:${S.hintTx};cursor:pointer;user-select:none`;
    swTrack.style.cssText = `position:relative;display:inline-block;width:32px;height:18px;border-radius:9px;transition:background .15s;background:${scoreOn ? (S.sw || S.num) : S.muted}`;
    swKnob.style.cssText = `position:absolute;top:2px;left:${scoreOn ? 16 : 2}px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .15s`;
    resetBtn.style.cssText = `margin-left:4px;font-size:12px;padding:2px 8px;border-radius:8px;cursor:pointer;background:transparent;color:${S.hintTx};border:1px solid ${S.border}`;
    popHint.style.cssText = `flex:none;padding:5px 12px;font-size:12px;color:${S.hintTx};background:${S.hint};border-bottom:1px solid ${S.mac ? "transparent" : S.line}`;
    popBody.style.cssText = `flex:1;overflow-y:auto;padding:${S.mac ? "2px 0" : "2px 0"};display:${helpOn ? "none" : "block"};${S.mac ? `margin:0 8px 8px;border-radius:${S.mac === "widget" ? 12 : 10}px;background:${S.group};box-shadow:0 0 0 .5px ${S.border};` : ""}`;
    popBar.style.display = helpOn ? "none" : "flex";
    popHint.style.display = helpOn ? "none" : "block";
    popTabs.style.display = helpOn ? "none" : "flex";
    popSearch.style.cssText = `flex:none;display:${helpOn ? "none" : "block"};margin:${S.mac ? "0 8px 6px" : "4px 8px"};padding:5px 9px;font:inherit;font-size:12.5px;border-radius:8px;outline:none;border:1px solid ${S.border};background:${S.group || S.bg};color:${S.text}`;
    renderHelp(S);
    gripEls.forEach(h => { const [nm, rx, ry] = h._pos; h.style.cssText = `position:absolute;${ry ? "bottom" : "top"}:0;${rx ? "right" : "left"}:0;width:14px;height:14px;z-index:2;cursor:${nm}-resize;background:${ry ? `linear-gradient(${rx ? "135deg" : "225deg"},transparent 50%,${S.grip} 50%)` : "transparent"};display:${ext ? "none" : "block"}`; });
    popOpen.style.cssText = `position:fixed;right:20px;bottom:70px;z-index:99999;width:38px;height:38px;padding:0;align-items:center;justify-content:center;font-size:18px;line-height:1;border:1.5px solid ${S.border};border-radius:50%;background:${S.head};color:${S.headTx};cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.15);${S.mac ? "backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);" : ""}display:${popOpen.style.display || "none"}`;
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
  popMin.onclick = e => { e.stopPropagation(); popClose.onclick(e); };
  popClose.onclick = e => { e.stopPropagation(); dockIn(); pop.style.display = "none"; popOpen.style.display = "flex"; placeAboveMag(popOpen); };
  popOpen.onclick = e => { e.stopPropagation(); popOpen.style.display = "none"; pop.style.display = "flex"; dockOut(true); };
  popHead.addEventListener("mousedown", e => {
    if (ext || e.target === popClose || e.target === popExt || e.target === popMin) return;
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
    // 그룹(일반 → 가족 → 주니어)마다 따로 정렬
    return [GROUPS[grpTab]].flatMap(([, names]) => {
      const byCount = names.map(t => [t, res[t]]).sort((x, y) => y[1] - x[1]);
      if (!order || !order.length) return byCount;
      const known = order.filter(t => names.includes(t));
      return [...known.map(t => [t, res[t]]), ...byCount.filter(([t]) => !known.includes(t))];
    });
  };
  let lastRes = {}, dragName = null;
  const renderPop = () => {
    const S = SKINS[skinKey];
    const rows = orderedRows();
    const total = Object.values(res).reduce((s, n) => s + n, 0);
    const max = Math.max(1, ...rows.map(([, n]) => n));
    popTitle.textContent = S.mac ? `테마 통계 · 합계 ${total}` : `📊 테마 통계 · 합계 ${total}`;
    verEl.style.display = S.mac ? "none" : "";
    resetBtn.style.display = order && order.length ? "" : "none";
    const st = popBody.scrollTop;
    popBody.innerHTML = "";
    // 책갈피 탭: 고른 탭은 아래 목록 카드와 같은 색으로 이어짐
    const cardBg = S.group || S.bg;
    popTabs.innerHTML = "";
    popTabs.style.cssText = `flex:none;display:${helpOn ? "none" : "flex"};align-items:flex-end;gap:2px;margin:${S.mac ? "0 8px" : "0"};padding-top:2px`;
    GROUPS.forEach(([gn, names], gi) => {
      const tb = document.createElement("button");
      const on = gi === grpTab, sum = names.reduce((a, t) => a + (res[t] || 0), 0);
      tb.textContent = `${gn} ${sum}`;
      tb.style.cssText = `flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center;font:inherit;font-size:12px;font-weight:${on ? "bold" : "normal"};padding:${on ? "8px 4px 5px" : "6px 4px 5px"};border:none;border-radius:9px 9px 0 0;cursor:pointer;background:${on ? cardBg : (S.tabOff || "rgba(127,127,127,.1)")};color:${on ? S.num : S.hintTx};box-shadow:${on ? `0 -.5px 0 ${S.border},-.5px 0 0 ${S.border},.5px 0 0 ${S.border}` : `inset 0 0 0 .5px ${S.line === "transparent" ? S.border : S.line}`}`;
      tb.onclick = e => { e.stopPropagation(); grpTab = gi; store.set("themeStatGroup", gi); popBody.scrollTop = 0; renderPop(); };
      popTabs.appendChild(tb);
    });
    popBody.style.borderTopLeftRadius = popBody.style.borderTopRightRadius = "0";
    rows.forEach(([t, n], idx) => {
      const row = document.createElement("div");
      row.draggable = true;
      const changed = lastRes[t] != null && lastRes[t] !== n;
      const sel = t === selTheme;
      const base = sel ? (S.sel || "#ffeedd") : changed ? (S.chg || "#ffeeb0") : S.mac ? "transparent" : idx % 2 ? S.zebra : S.bg;
      const barC = sel ? "#ffd9b8" : S.rainbow ? S.rainbow[idx % S.rainbow.length] : S.bar;
      const bar = n && !S.mac ? `linear-gradient(90deg,${barC} ${Math.round(n / max * 100)}%,transparent 0)` : "none";
      row.style.cssText = S.mac
        ? `display:flex;align-items:center;gap:8px;padding:0 10px 0 6px;height:31px;border-bottom:1px solid ${sel ? "transparent" : S.line};cursor:pointer;background:${base};${sel && S.selTx ? `color:${S.selTx};` : ""}${n ? "" : "opacity:.45;"}${S.mac === "widget" ? "border-radius:8px;margin:0 4px;" : ""}`
        : `display:flex;align-items:center;gap:6px;padding:6px 12px 6px 6px;border-bottom:1px solid ${S.line};cursor:pointer;background-color:${base};${n ? "" : `color:${S.muted};`}${sel ? "font-weight:bold;box-shadow:inset 4px 0 0 #f5b68a;" : ""}`;
      const g = document.createElement("span"), c1 = document.createElement("span"), c2 = document.createElement("span");
      g.textContent = "⠿"; g.title = "끌어서 순서 바꾸기";
      g.style.cssText = `cursor:grab;color:${sel && S.selTx ? S.selTx : S.muted};${sel && S.selTx ? "opacity:.7;" : ""}font-size:14px;padding:0 2px;user-select:none`;
      c1.textContent = t;
      c1.style.cssText = `flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 4px;border-radius:4px;background-image:${bar}`;
      c2.textContent = n;
      c2.style.cssText = `font-weight:${S.mac ? 600 : "bold"};font-size:${S.mac ? 14 : 15}px;min-width:${S.mac ? 22 : 28}px;text-align:right;font-variant-numeric:tabular-nums;${n && !(sel && S.selTx) ? `color:${S.num};` : ""}`;
      // 맥 테마: 이름 오른쪽에 가는 막대, 위젯은 테마마다 색 아이콘
      const extras = [];
      if (S.mac === "widget") { const ic = document.createElement("span"); ic.textContent = t[0]; ic.style.cssText = `flex:none;width:20px;height:20px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;background:${S.icons[idx % S.icons.length]}`; extras.push(ic); }
      const mb = document.createElement("span");
      if (S.mac) { mb.style.cssText = `flex:none;width:64px;height:5px;border-radius:3px;overflow:hidden;background:${sel && S.selTx ? "rgba(255,255,255,.3)" : S.track}`; const fill = document.createElement("b"); fill.style.cssText = `display:block;height:100%;border-radius:3px;width:${Math.round(n / max * 100)}%;background:${sel && S.selTx ? "#fff" : S.rainbow ? `linear-gradient(90deg,${S.rainbow[idx % S.rainbow.length]},${S.rainbow[(idx + 1) % S.rainbow.length]})` : S.bar}`; mb.appendChild(fill); }
      row._t = t;
      row.title = `${t}: ${n}회 (누르면 해당 칸 표시 · 끌면 순서 변경)`;
      row.onclick = e => {
        e.stopPropagation();
        selTheme = selTheme === t ? null : t;
        const cnt = applyHl(true);
        renderPop();
        if (selTheme) toast(cnt ? `🟧 ${t} 들어간 칸 ${cnt}개 표시` : `${t} 들어간 칸이 없어요`, !!cnt);
      };
      row.addEventListener("dragstart", e => { dragName = t; e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", t); } catch (er) {} row.style.opacity = ".4"; });
      row.addEventListener("dragend", () => { dragName = null; row.style.opacity = ""; [...popBody.children].forEach(r => { if (r.draggable) r.style.borderTop = r.style.borderBottom = ""; }); renderPop(); });
      row.addEventListener("dragover", e => {
        if (!dragName || dragName === t) return;
        e.preventDefault(); e.dataTransfer.dropEffect = "move";
        const r = row.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
        [...popBody.children].forEach(x => { if (x.draggable) x.style.borderTop = ""; });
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
      S.mac ? row.append(g, ...extras, c1, mb, c2) : row.append(g, c1, c2); popBody.appendChild(row);
    });
    popBody.scrollTop = st;
    lastRes = {...res};
  };
  /* ===== 팝업 끝 ===== */
  
  const findTheme = q => {
    q = ns(q || ""); if (!q) return null;
    const ex = lookup[q] || jLookup[q] || famCanon[famLookup[q]] || (res[q] != null ? q : null);
    if (ex) return ex;
    const names = GROUPS.flatMap(([, n]) => n);
    return names.find(t => ns(t).startsWith(q)) || names.find(t => ns(t).includes(q)) || (Object.entries(lookup).find(([w]) => w.startsWith(q)) || [])[1] || null;
  };
  const doSearch = (quiet) => {
    const t = findTheme(popSearch.value);
    if (!t) { if (!quiet && popSearch.value.trim()) toast(`'${popSearch.value.trim()}' 테마를 못 찾았어요`, false); else if (quiet && selTheme) { selTheme = null; clearHl(); renderPop(); } return; }
    if (quiet && t === selTheme) return;
    selTheme = t;
    const gi = GROUPS.findIndex(([, n]) => n.includes(t)); if (gi >= 0 && gi !== grpTab) { grpTab = gi; store.set("themeStatGroup", gi); }
    const cnt = applyHl(true); renderPop();
    const row = [...popBody.children].find(r => r._t === t); if (row) row.scrollIntoView({block: "center"});
    if (!quiet) toast(cnt ? `🟧 ${t} 들어간 칸 ${cnt}개 표시` : `${t} 들어간 칸이 없어요`, !!cnt);
  };
  // 글자를 쓰는 대로 바로 검색 (엔터는 결과 알림까지)
  popSearch.addEventListener("input", () => { if (!popSearch.value.trim()) { selTheme = null; clearHl(); renderPop(); return; } doSearch(true); });
  popSearch.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") doSearch(false); if (e.key === "Escape") { popSearch.value = ""; selTheme = null; clearHl(); renderPop(); } });
  popSearch.addEventListener("search", () => { if (!popSearch.value) { selTheme = null; clearHl(); renderPop(); } });
  popSearch.addEventListener("mousedown", e => e.stopPropagation());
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
  const markOr = td => { td._or = true; const tag = document.createElement("div"); td._orEl = tag; tag.textContent = "⚠ OR"; tag.style.cssText = "display:inline-block;font-size:13px;font-weight:bold;color:#e53935;background:#fdecef;border-radius:4px;padding:1px 5px;margin-top:2px"; td.appendChild(tag); orCells.push(td._raw); };
  const hashCells = [];
  const markHash = td => { const tag = document.createElement("div"); tag.textContent = "⚠ #"; tag.style.cssText = "display:inline-block;font-size:13px;font-weight:bold;color:#e53935;background:#fdecef;border-radius:4px;padding:1px 5px;margin-top:2px"; td.appendChild(tag); td._hashEl = tag; hashCells.push(td._raw); };
  // 녹색 체크에 (형제)가 있으면 ⚠ # 경고 숨김
  const updHash = td => { if (td._hashEl) td._hashEl.style.display = (td._hashOn = !/\(형제\)/.test([td._foundEl, td._tag, td._exEl].map(e => e ? e.textContent : "").join(" "))) ? "inline-block" : "none"; };
  // 쌍둥이 '각각' 테마: 2번 센 테마를 '각각해품달'처럼 한 번만 표시
  const eachFold = (ts, labels, each) => { const left = [...(each || [])], skip = {}, out = []; ts.forEach((t, i) => { if (skip[t] > 0) { skip[t]--; return; } const k = left.indexOf(t); if (k >= 0) { left.splice(k, 1); skip[t] = (skip[t] || 0) + 1; out.push(`각각${labels[i]}`); } else out.push(labels[i]); }); return out; };
  // 각각/둘다/각자/각 (+ 주니어는 '각 각', '각자:위시'처럼 띄어쓰기·콜론도 허용)
  const EACH_RE = /(^|[^가-힣])(각\s*각|둘\s*다|각\s*자|각)(\s*[:：]?\s*)/g;
  const themeKeys = () => themeKeys.v || (themeKeys.v = [...Object.keys(lookup), ...Object.keys(jLookup)].sort((x, y) => y.length - x.length));
  const findEach = src => { const out = []; let m; EACH_RE.lastIndex = 0; while ((m = EACH_RE.exec(src))) { const rest = ns(src.slice(m.index + m[0].length)); const k = themeKeys().find(w => rest.startsWith(w)); if (k) { const t = lookup[k] || jLookup[k]; const loose = /\s/.test(m[2]) || /[:：]/.test(m[3]); if (!loose || JR[t]) out.push([t, ns(m[2])]); } } return out; };
  const giroMap = (ts, labels, gl) => { if (!gl) return labels; let k = 0; return labels.map((lb, i) => ts[i] !== "기로연" ? lb : k < gl.length ? gl[k++] : lb); };
  const aLabel = td => eachFold(td._found || [], giroMap(td._found || [], aLabelBase(td), td._giroLab), td._each).filter(x => x !== null);
  const aLabelBase = td => { const hl = [...(td._hash || [])]; return (td._found || []).map(t => { if ((td._memAuto || []).includes(t)) return `${t}(기념컷)`; const i = hl.indexOf(t); if (i >= 0) { hl.splice(i, 1); return `${t}(형제)`; } return t; }); };
  const isEmptyCell = v => { const toks = v.split(/[\s,，\/&+·()\[\]♥❤~\-]+/).filter(Boolean).filter(w => !/^[\d.:]+$/.test(w)); if (!toks.length) return true; return toks.length === 2 && toks.every(w => /^[가-힣]{2,4}$/.test(w)); };
  const blue = [], fixCells = [];
  const mkExtra = td => { td._autoCell = true; td._auto = 0; td._found = []; td._themes = []; td._famIn = []; td.style.cursor = "pointer"; fixCells.push(td); };
  let fromHover = 0, fromMemo = 0; const headCells = [];
  const waitRows = [...document.querySelectorAll("td,th")].filter(c => !c.querySelector("td") && ns(c.textContent) === "촬영대기자").map(c => c.parentElement).filter(Boolean);
  // 메모는 바깥 칸(td.cc)의 onmouseover에 들어 있고, 글자는 그 안쪽 표의 가운데 칸에 있음 → 글자가 가장 긴 안쪽 칸 하나에만 적용
  // 메모 전체 줄 (주니어 테마는 메모 맨 아래쪽에 적힌 경우가 많음)
  const memoLines = td => {
    const host = td.closest("td[onmouseover]");
    if (!host) return [];
    if (host !== td) {
      const main = [...host.querySelectorAll("td")].filter(x => !x.querySelector("td")).reduce((a, x) => (x.innerText || "").trim().length > (a ? (a.innerText || "").trim().length : -1) ? x : a, null);
      if (main !== td) return [];
    }
    const q = (host.getAttribute("onmouseover") || "").match(/'([\s\S]*)'\s*\)\s*;?\s*$/);
    return q ? q[1].split(/<br\s*\/?>|\n/i).map(x => x.replace(/<[^>]*>/g, "").trim()).filter(Boolean) : [];
  };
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
  const HEAD_RE = /^(두돌|돌)\s*-?\s*\d*\s*T|계약가족|대가족|리마인드|주니어|200일|몬나니/;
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
    td._hash = vis.split("#").slice(1).map(p => { const rest = ns(p).replace(/^@+/, ""); const hit = pairs.find(([w]) => rest.startsWith(ns(w))); return hit ? hit[1] : null; }).filter(t => t && !MEM.includes(t) && t !== "기로연"); // 기로연(형제)는 없음
    td._jr = /주니어/.test(td._hid);
    let r = scan(vis, td._jr);
    if (!r.found.length) {
      // 칸에 테마 이름이 없으면 → 메모(마우스 올리면 뜨는 내용)의 '촬영내용:' 줄에서 먼저 찾기
      const memo = memoLine(td), mr = memo ? scan(memo, td._jr) : null;
      if (mr && mr.found.length) { r = {found: mr.found, ex: r.ex.length ? r.ex : mr.ex}; td._fromMemo = memo; fromMemo++; }
      else { const h = scan(hidden(td), td._jr); if (h.found.length) { r = h; fromHover++; } else if (!r.ex.length) r.ex = h.ex; }
    } else if (td._tExp && r.found.length < td._tExp) {
      // 칸에 적힌 테마가 T 수보다 적으면 → 메모의 '촬영내용:'에서 빠진 테마를 채움
      const memo = memoLine(td), mr = memo ? scan(memo, td._jr) : null;
      const add = mr ? mr.found.filter(t => !r.found.includes(t)).slice(0, td._tExp - r.found.length) : [];
      if (add.length) { r.found.push(...add); td._fromMemo = memo; fromMemo++; }
    }
    // 주니어 칸: 메모 맨 아래쪽 줄부터 위로 올라가며 주니어 테마를 찾아 채움 (T 수만큼, T 없으면 찾은 줄 하나)
    if (td._jr && (!td._tExp || r.found.length < td._tExp)) {
      const lines = memoLines(td);
      for (let i = lines.length - 1; i >= 0; i--) {
        const add = scan(lines[i], true).found.filter(t => JR[t] && !r.found.includes(t));
        if (!add.length) continue;
        const take = td._tExp ? add.slice(0, td._tExp - r.found.length) : add;
        r.found.push(...take); td._fromMemo = lines[i]; fromMemo++;
        if (!td._tExp || r.found.length >= td._tExp) break;
      }
    }
    // 자동 체크는 같은 테마 1번만 (형제 #표시된 만큼만 추가 허용). 직접 입력은 제한 없음
    // 쌍둥이 '(쌍)' 칸: 테마 앞에 각각/둘다/각자/각 → 그 테마 2번 체크
    td._twin = /\(쌍\)/.test(td._hid);
    //  주니어 테마는 (쌍) 없어도 각각/각자/둘다 + 테마면 2번 체크
    td._each = findEach(vis + "\n" + (td._fromMemo || "")).filter(([t, w]) => td._twin || (JR[t] && w !== "각")).map(([t]) => t).filter((t, i, a) => r.found.includes(t) && a.indexOf(t) === i);
    { const allow = {}, seen = {}; (td._hash || []).forEach(t => allow[t] = (allow[t] || 0) + 1); td._each.forEach(t => allow[t] = (allow[t] || 0) + 1);
      r.found = r.found.filter(t => { seen[t] = (seen[t] || 0) + 1; return seen[t] <= 1 + (MEM.includes(t) ? 0 : (allow[t] || 0)); });
      r.ex = r.ex.filter((w, i, arr) => arr.indexOf(w) === i);
      td._each.forEach(t => { const c = r.found.filter(x => x === t).length; if (c < 2) r.found.splice(r.found.indexOf(t) + 1, 0, t); }); }
    // '기로연가족'은 1.5점 (기본 1점 + 0.5)
    // 기로연 규칙 (괄호 밖 기준)
    //  기로연돌상(…) → 2테마 2점 '기로연돌상3개' / 단독 → 1테마 1점 '기로연단독' / 가족 → 1테마 1.5점 '기로연가족'
    td._bonus = 0; td._giroLab = null;
    // 맨 위 헤드라인(연두색)에 '기로연'이 있는 칸 = 기로연 칸 → 기로연 조건 적용 ('기로연' 없이 '돌상(…)'만 있어도 인정)
    const hl0 = td._lines.find(l => HEAD_RE.test(ns(l))) || td._lines.find(l => /^기로연/.test(ns(l))) || td._lines[2] || "";
    td._giroCell = /기로연/.test(ns(hl0));
    if (r.found.includes("기로연") || td._giroCell) {
      // 기로연은 메모에서: ★/◆ 뒤에 테마가 적힌 줄을 우선, 없으면 메모 위에서 5줄 (줄바꿈은 이어 붙임)
      const ml = memoLines(td);
      const star = ml.map(l => { const i = l.search(/[★◆]/); return i >= 0 ? l.slice(i + 1) : null; }).find(x => x && scan(x, td._jr).found.length);
      const src = vis + "\n" + (star != null ? star : ml.slice(0, 5).join("")) + "\n" + (td._fromMemo || "");
      const out = src.replace(/[(（][^)）]*[)）]/g, " ").replace(/계약가족|대가족|주니어성장/g, " ");
      const lab = [];
      // 돌상 괄호: (돌상,돌잡이,기념컷) (단독,돌잡이,가족기념컷) (돌상+돌잡이+가족기념컷) (돌상,돌잡이,소가족) 등 섞여도 인정
      const GIRO_IN = /^(돌상|단독|돌잡이|기념컷|가족기념컷|소가족|가족)$/;
      //  괄호 안에 기념컷/가족기념컷/소가족이 없으면 (단독,돌잡이) → '기로연돌상2개' 1테마 1점
      const dol = [...src.matchAll(td._giroCell ? /(돌상)?\s*[(（]([^)）]*)[)）]/g : /기로연\s*(돌상)?\s*[(（]([^)）]*)[)）]/g)].map(m => [m[1], m[2].split(/[,，+\/·&\s]+/).filter(Boolean)]).find(([d, tk]) => (d || tk.length >= 2) && tk.length && tk.every(w => GIRO_IN.test(w)));
      if (dol) { if (dol[1].some(w => /기념컷|가족/.test(w))) lab.push("기로연돌상3개", null); else lab.push("기로연돌상2개"); }
      else if (/기로연\s*돌상/.test(src)) lab.push("기로연돌상3개", null);
      if (/단독/.test(out)) lab.push("기로연단독");
      if (/가족/.test(out)) { lab.push("기로연가족"); td._bonus += 0.5; }
      if (/기로연형제/.test(ns(src))) { lab.push("기로연형제"); td._bonus += 0.5; } // 기로연형제 1테마 1.5점
      if (!lab.length) lab.push("기로연");
      const at = r.found.includes("기로연") ? r.found.indexOf("기로연") : r.found.length;
      r.found = r.found.filter(t => t !== "기로연");
      r.found.splice(at, 0, ...lab.map(() => "기로연"));
      td._giroLab = lab;
    }
    td._memAuto = /기념컷/.test(ns(vis)) ? MEM.filter(t => r.found.includes(t)) : [];
    td._exList = r.ex; td._ex = r.ex.length; r.ex.forEach(w => exCount(w, 1));
    if (td._ex) { td._exEl = exTag(r.ex); td.appendChild(td._exEl); }
    const found = (r.found.length || r.ex.length) ? r.found : null;
    if (found) {
      found.forEach(t => res[t]++);
      if (td._fam) { td.style.setProperty("background", "transparent", "important"); }
      if (found.length) { td._foundEl = checkTag(aLabel({_found: found, _memAuto: td._memAuto, _hash: td._hash, _each: td._each, _giroLab: td._giroLab})); if (td._fromMemo) { td._foundEl.textContent = "📝 " + td._foundEl.textContent; td._foundEl.title = `메모에서 찾음: 촬영내용:${td._fromMemo}`; } td.appendChild(td._foundEl); }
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
  headCells.forEach(td => {
    if (td._headEl) td._headEl.remove();
    if (cols.some(k => k.target === td)) return;
    const lines = td._lines || [];
    const txt = lines.find(l => HEAD_RE.test(ns(l))) || lines.find(l => /^기로연/.test(ns(l))) || lines[2];
    if (!txt) return;
    const k = ns(txt) + " " + td._hid;
    const t0 = ns(txt);
    const color = /대가족|리마인드/.test(k) ? "#e04848"     // 빨강
      : /주니어성장\(?가족\)?/.test(k) ? "#2e8b4f"         // 초록
      : /주니어/.test(k) ? "#6b4226"                       // 진갈색
      : /기로연/.test(t0) ? "#7cc242"                       // 연두색
      : /200일|몬나니/.test(t0) ? "#a98bd6"                // 연보라
      : /계약가족/.test(k) ? "#2b9fd8"                     // 하늘색
      : /돌/.test(t0) ? "#5b2a91"                          // 진보라
      : "inherit";
    const h = document.createElement("div");
    h.textContent = txt;
    td._headColor = color === "inherit" ? "#6b7a88" : color;
    h.style.cssText = `font-weight:bold;color:${color};border-bottom:1px solid currentColor;margin-bottom:2px;padding-bottom:1px;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`;
    td.insertBefore(h, td.firstChild); td._headEl = h;
  });
  const famPt = w => w === "몬나니" ? 1 : 1.5;
  const genPt = td => { const left = [...(td._hash || [])]; const ml = [...(td._memAuto || []), ...(td._memIn || [])]; return [...(td._found || []), ...(td._themes || [])].reduce((s, t) => { const mi = ml.indexOf(t); if (mi >= 0) { ml.splice(mi, 1); return s + 2; } if (MEM.includes(t)) return s + 1; if (JR_PT[t] != null) return s + JR_PT[t]; const i = left.indexOf(t); if (i >= 0) { left.splice(i, 1); return s + 1.5; } return s + 1; }, 0) + 0.5 * (td._hashIn || []).length + (td._bonus || 0) + (td._bonusIn || 0); };
  const scoreOf = td => td._ovr != null ? td._ovr : genPt(td) + [...(td._exList || []), ...(td._famIn || [])].reduce((t, w) => t + famPt(w), 0);
  const r1 = v => Math.round(v * 10) / 10;
  // 결과 카드: 칸 아래 흰 카드에 테마 수·점수·테마 목록·경고를 모아서 표시 (원래 글씨들은 숨김)
  const layoutCard = td => {
    const srcEls = [td._foundEl, td._exEl, td._tag];
    const memo = !!(td._foundEl && /📝/.test(td._foundEl.textContent));
    const items = srcEls.flatMap(e => e ? e.textContent.split("✔").map(x => x.replace("📝", "").trim()).filter(Boolean) : []);
    const warns = [];
    if (td._tTag) warns.push(td._tTag.textContent.replace("⚠", "").trim());
    if (td._orEl) warns.push("OR");
    if (td._hashEl && td._hashOn) warns.push("# 확인");
    [...srcEls, td._tTag, td._orEl, td._hashEl, td._sTag].forEach(e => { if (e) e.style.setProperty("display", "none", "important"); });
    const v = r1(scoreOf(td));
    if (td._card) { td._card.remove(); td._card = null; }
    if (td._badge) { td._badge.remove(); td._badge = null; }
    if (warns.length) {
      const b = document.createElement("span");
      b.textContent = `⚠ ${warns.length}`; b.title = warns.join(" / ");
      b.style.cssText = "position:absolute;top:2px;right:3px;z-index:4;font-size:10.5px;line-height:1.4;font-weight:700;color:#fff;background:#e8833a;border-radius:8px;padding:0 5px;pointer-events:none;writing-mode:horizontal-tb";
      if (getComputedStyle(td).position === "static") td.style.position = "relative";
      td.appendChild(b); td._badge = b;
    }
    if (!items.length && !warns.length && !v) return;
    const c = document.createElement("div");
    c.style.cssText = "margin-top:4px;background:rgba(255,255,255,.88);border:1px solid #dde5ee;border-left:3px solid #5aa874;border-radius:5px;padding:2px 5px 3px;text-align:left;writing-mode:horizontal-tb;font-weight:normal;line-height:1.35";
    const hd = document.createElement("div");
    hd.style.cssText = "display:flex;justify-content:space-between;gap:4px;font-size:10.5px;color:#7a8796;margin-bottom:1px";
    const l = document.createElement("span"); l.textContent = `${memo ? "📝 " : ""}테마 ${td._count || items.length}`; if (memo) l.title = `메모에서 찾음: ${td._fromMemo || ""}`;
    const r = document.createElement("b"); r.className = "theme-score-tag"; r.textContent = v ? `${v}점${td._ovr != null ? " ✎" : ""}` : ""; r.style.color = "#2b4c7e";
    hd.append(l, r); c.appendChild(hd);
    items.forEach(x => { const d = document.createElement("div"); d.textContent = `• ${x}`; d.style.cssText = "font-size:11.5px;color:#245c39;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"; d.title = x; c.appendChild(d); });
    if (warns.length) { const w = document.createElement("div"); w.textContent = warns.join(" / "); w.style.cssText = "font-size:10.5px;color:#c0532b;margin-top:1px"; c.appendChild(w); }
    td.appendChild(c); td._card = c;
  };
  // 태그형(A안): 헤드라인은 색 배지, 점수는 오른쪽 위 배지, 테마는 연두색 칩, 경고는 빨간 칩
  const chip = (txt, fg, bg, bd, bold) => { const c = document.createElement("span"); c.textContent = txt; c.title = txt; c.style.cssText = `display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:1.45;font-weight:${bold ? 600 : "normal"};color:${fg};background:${bg};border:1px solid ${bd};border-radius:9px;padding:0 6px`; return c; };
  const layoutTag = td => {
    const srcEls = [td._foundEl, td._exEl, td._tag];
    const memo = !!(td._foundEl && /📝/.test(td._foundEl.textContent));
    const items = srcEls.flatMap(e => e ? e.textContent.split("✔").map(x => x.replace("📝", "").trim()).filter(Boolean) : []);
    const warns = [];
    if (td._tTag) warns.push(td._tTag.textContent.trim());
    if (td._orEl) warns.push("⚠ OR");
    if (td._hashEl && td._hashOn) warns.push("⚠ #");
    [...srcEls, td._tTag, td._orEl, td._hashEl, td._sTag].forEach(e => { if (e) e.style.setProperty("display", "none", "important"); });
    const v = r1(scoreOf(td));
    if (td._card) { td._card.remove(); td._card = null; }
    const sc = v ? chip(`${v}점${td._ovr != null ? " ✎" : ""}`, "#1f4e8c", "#fff", "#b9cbe6", true) : null;
    if (sc) { sc.className = "theme-score-tag"; sc.style.flex = "none"; }
    const h = td._headEl;
    if (h) {
      const t = h._txt || (h._txt = h.textContent);
      h.textContent = "";
      h.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:4px;margin:0 0 3px;pointer-events:none;white-space:nowrap;writing-mode:horizontal-tb";
      const bd = document.createElement("span"); bd.textContent = t;
      bd.style.cssText = `min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:11.5px;font-weight:700;line-height:1.5;color:#fff;background:${td._headColor || "#6b7a88"};border-radius:4px;padding:0 6px`;
      h.appendChild(bd); if (sc) h.appendChild(sc);
    }
    if (!items.length && !warns.length && !(sc && !h)) return;
    const c = document.createElement("div");
    c.style.cssText = "margin-top:4px;text-align:left;writing-mode:horizontal-tb;font-weight:normal";
    const row = (list) => { const r = document.createElement("div"); r.style.cssText = "display:flex;flex-wrap:wrap;gap:3px;margin-top:3px"; list.forEach(x => r.appendChild(x)); return r; };
    const ch = items.map(x => chip(x, "#22603a", "#e3f4e8", "#bfe2c9"));
    if (memo && ch[0]) { ch[0].textContent = "📝 " + ch[0].textContent; ch[0].title = `메모에서 찾음: ${td._fromMemo || ""}`; }
    if (sc && !h) ch.unshift(sc);
    if (ch.length) c.appendChild(row(ch));
    if (warns.length) c.appendChild(row(warns.map(w => chip(w, "#b3261e", "#fdecea", "#f6c9c4", true))));
    td.appendChild(c); td._card = c;
  };
  const CELL_LOOK = "tag"; // "tag" = A안 태그형, "card" = C안 결과 카드
  const updateScores = () => { updateScores0(); headCells.forEach(CELL_LOOK === "tag" ? layoutTag : layoutCard); };
  const updateScores0 = () => cols.forEach(k => {
    k.cells.forEach(td => { const v = r1(scoreOf(td)); if (!v) { if (td._sTag) { td._sTag.remove(); td._sTag = null; } return; } if (!td._sTag) { td._sTag = document.createElement("div"); td._sTag.className = "theme-score-tag"; td._sTag.style.cssText = "font-size:13px;line-height:1.2;font-weight:bold;color:#0d3c8c;white-space:nowrap;writing-mode:horizontal-tb;margin-top:2px"; td.appendChild(td._sTag); } td._sTag.textContent = td._ovr != null ? `${v}점 ✎` : `${v}점`; });
    if (!k.target) return;
    const s = r1(k.cells.reduce((t, td) => t + scoreOf(td), 0));
    if (!k.tag) { k.tag = document.createElement("div"); k.tag.className = "theme-score-tag"; k.tag.style.cssText = "display:block;width:fit-content;clear:both;font-size:12px;line-height:1.3;font-weight:bold;color:#6a1b9a;background:#f3e5f5;border:1px solid #ce93d8;border-radius:3px;padding:0 4px;margin-top:1px;white-space:nowrap;writing-mode:horizontal-tb;word-break:keep-all"; k.target.appendChild(k.tag); }
    k.tag.textContent = `합계 ${s}점`;
  });
  headCells.forEach(updHash);
  updateScores();
  const hLabel = td => eachFold(td._themes, hLabelBase(td), td._eachIn);
  const hLabelBase = td => { const hl = [...(td._hashIn || [])]; const ml = [...(td._memIn || [])]; return td._themes.map(t => { const mi = ml.indexOf(t); if (mi >= 0) { ml.splice(mi, 1); return `${t}(기념컷)`; } const h = hl.indexOf(t); if (h >= 0) { hl.splice(h, 1); return `${t}(형제)`; } return t; }); };
  const refresh = td => { refresh0(td); updHash(td); };
  const refresh0 = td => {
    if (td._tag) { td._tag.remove(); td._tag = null; }
    const all = [...hLabel(td).map(t => `✔ ${t}`), ...td._famIn.map(w => `✔ ${famName(w)}`)];
    if (all.length) { const tag = checkTag([]); tag.textContent = all.join("  "); td.appendChild(tag); td._tag = tag; }
    const n = td._themes.length + td._famIn.length + (td._memIn || []).length;
    if (td._autoCell) { td._auto = td._found.length; td._ex = td._exList.length; if (td._foundEl) td._foundEl.textContent = (td._fromMemo && td._found.length ? "📝 " : "") + aLabel(td).map(t => `✔ ${t}`).join("  "); if (td._exEl) td._exEl.textContent = td._exList.map(w => `✔ ${famName(w)}`).join("  "); td._count = td._auto + n + (td._memAuto || []).length; checkT(td, td._count); return; }
    const line = l => td._or ? OR_LINE : l;
    if (n) { if (td._fam) td.style.setProperty("background", "transparent", "important"); else td.style.removeProperty("background"); td.style.removeProperty("outline"); td.title = all.join(", "); }
    else { if (td._fam) { td.style.setProperty("background", "transparent", "important"); td.style.removeProperty("outline"); } else { td.style.removeProperty("background"); td.style.removeProperty("outline"); } td.title = ""; }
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
      td._themes = []; td._hashIn = []; td._memIn = []; td._each = []; td._eachIn = []; td._giroLab = null; td._bonus = 0; td._bonusIn = 0;
      td._famIn.forEach(w => { exCount(w, -1); msg.push(`↩️ ${famName(w)} 체크 해제`); }); td._famIn = [];
      if (td._ovr != null) { td._ovr = null; msg.push("↩️ 직접 지정한 점수 해제"); }
    } else {
      // '각 해품달' 처럼 입력하면 해품달 2번 + '각각' 표시
      td._eachIn = td._eachIn || [];
      ans.split(/[,，]/).map(s => s.trim()).filter(Boolean).flatMap(s => {
        const m = s.match(/^(-?\s*(?:@?\s*#\s*@?)?)\s*(각각|둘다|각자|각)\s*(.+)$/);
        if (!m || lookup[ns(s.replace(/^-/, ""))] || jLookup[ns(s.replace(/^-/, ""))]) return [s];
        const t = lookup[ns(m[3])] || jLookup[ns(m[3])]; if (!t) return [s];
        if (m[1].trim().startsWith("-")) { const k = td._eachIn.indexOf(t); if (k >= 0) td._eachIn.splice(k, 1); else { const j = (td._each || []).indexOf(t); if (j >= 0) td._each.splice(j, 1); } }
        else td._eachIn.push(t);
        return [m[1] + m[3], m[1] + m[3]];
      }).forEach(s => {
        const sk = ns(s);
        if (sk === ns(resetWord)) { td._ovr = null; msg.push("↩️ 원래 점수로 계산"); return; }
        if (/^\d+(\.\d+)?점$/.test(sk)) { td._ovr = parseFloat(sk); msg.push(`✎ 이 칸 점수 ${td._ovr}점으로 지정`); return; }
        const minus = s.startsWith("-");
        let body = (minus ? s.slice(1) : s).trim();
        const hm = body.match(/^@?\s*#\s*@?/); const hash = !!hm; if (hash) body = body.slice(hm[0].length);
        let key = ns(body);
        const mk = key.replace(/[()（）]/g, "");
        const isMem = /기념컷$/.test(mk) && mk.length > 3; if (isMem) key = mk.slice(0, -3);
        const t = td._jr ? (jLookup[key] || lookup[key]) : (lookup[key] || (famLookup[key] ? null : jLookup[key]));
        const mem = isMem && (t === "돌상별채" || t === "파티돌상");
        if (!t) {
          const f = famLookup[key]; if (!f) { bad.push(s); return; }
          if (minus) { const i = td._famIn.indexOf(f); const j = (td._exList || []).indexOf(f); if (i < 0 && j < 0) { bad.push(`${s}(이 칸에 없음)`); return; } if (i >= 0) td._famIn.splice(i, 1); else td._exList.splice(j, 1); exCount(f, -1); msg.push(`↩️ ${famName(f)} 체크 해제`); }
          else { td._famIn.push(f); exCount(f, 1); msg.push(`✅ ${famName(f)} +1 → 지금 ${res[STAT_EX(f)]}회`); }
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
          if (mem) td._memIn.push(t); else if (hash && !MEM.includes(t) && t !== "기로연") td._hashIn.push(t);
          res[t]++; msg.push(`✅ ${t}${mem ? "(기념컷)" : hash && !MEM.includes(t) && t !== "기로연" ? "(형제)" : ""} +1 → 지금 ${res[t]}회`);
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
  applySkin();
  show();
  checkUpdate(); clearInterval(window.__themeStatUpdTimer); window.__themeStatUpdTimer = setInterval(checkUpdate, 30 * 60 * 1000);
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
