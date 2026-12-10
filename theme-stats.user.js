// ==UserScript==
// @name         테마통계
// @namespace    theme-stats
// @version      1.2.0
// @description  스케줄 표에서 테마 통계 (팝업 표, 점수, T 체크, 엑셀 저장)
// @match        *://*/*
// @noframes
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @updateURL    https://raw.githubusercontent.com/porch3072-wq/theme-stats/main/theme-stats.user.js
// @downloadURL  https://raw.githubusercontent.com/porch3072-wq/theme-stats/main/theme-stats.user.js
// ==/UserScript==

(function () {
'use strict';

const run = () => {
  const themes = {"가을동화":["가동"],"구름":[],"기로연":[],"달항아리":["달"],"돌상별채":["별채","전통"],"돌상안채":[],"돌쇠":[],"동백이":[],"동백포차":["포차","동백"],"드리밍":[],"러브스토리":["벌룬","피싱","레인보우","코튼","엘리펀트","돌스","포니","피아노"],"레빗가든":["레빗","래빗","래빗가든"],"레이첼":[],"로켓":[],"루브르":[],"뤼미에르 블랑슈":["르미에르","뤼미에르","블랑슈"],"발레":[],"백달항아리":["백달"],"보름달":[],"봄날애":["봄날"],"블랑":[],"블러쉬 가든":["블러쉬"],"비밀의 화원":["화원"],"슈퍼스타":["슈스"],"아이스크림":["아크"],"애비뉴엘":["에비","에뉴"],"왕의 품격":["왕품"],"청오름":[],"캔디팝":[],"코코 앤 테디":["코코","테디"],"코티지":[],"크리미 모닝":["크리미"],"타이니 그린하우스":["타이니"],"토마토 수프":["토마토"],"파티돌상":["파티"],"퓨어플라워":["퓨플"],"피치 코랄 블로썸":["피치"],"핑크블랑":["핑블"],"해를 품은 달":["해품달"],"해피 바쓰":["바스","바쓰"],"행복상회":["행상"],"루즈 드 노엘":["루즈","노엘"],"솜사탕":["솜"],"은하수":["밀키웨이","밀키"]};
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
  const cols = [...rectMap.keys()].filter(h => !h.querySelector("td") && Math.abs(rectMap.get(h).top - hb.top) < 3 && midX(h) >= L && midX(h) <= R).map(h => { const hr = rectMap.get(h); let target = null, best = Infinity; rectMap.forEach((r, c) => { if (c === h || c.tagName !== "TD" || c.querySelector("td")) return; const x = r.left + r.width / 2; if (x >= hr.left && x <= hr.right && r.top >= hr.bottom - 2 && r.top < best) { best = r.top; target = c; } }); return {l: hr.left, r: hr.right, target, cells: [], tag: null}; });
  const colOf = td => { const x = midX(td); return cols.find(k => x >= k.l && x <= k.r); };
  const pairs = [];
  for (const [t, al] of Object.entries(themes)) [t, ...al].forEach(w => { pairs.push([w, t]); if (/\s/.test(w)) pairs.push([ns(w), t]); });
  pairs.sort((x, y) => y[0].length - x[0].length);
  const lookup = Object.fromEntries(pairs.map(([w, t]) => [ns(w), t]));
  const EXTRA = ["클라우드","그린플라워","그플","코코아","코코아시폰","코코아쉬폰","모던블랙","모던","블랙","버리우드","비스크","비클","시셀","씨셀","씨쎌","알몬드","카키","컴실크","핑크","핑크라떼","핑라","몬나니","둘이좋아","둘좋"];
  const allW = [...pairs, ...EXTRA.map(w => [w, null])].sort((x, y) => y[0].length - x[0].length);
  const MEM = ["돌상별채", "파티돌상"];
  const famLookup = Object.fromEntries(EXTRA.map(w => [ns(w), w]));
  const famName = w => w === "몬나니" ? "몬나니" : (w === "둘이좋아" || w === "둘좋") ? `${w}(형제)` : `${w}(가족)`;
  const scan = s => { const found = [], ex = []; for (const [w, t] of allW) { const p = s.split(w); for (let i = 1; i < p.length; i++) (t ? found : ex).push(t || w); s = p.join("■"); } return {found, ex}; };
  const hidden = td => [td, ...td.querySelectorAll("*")].map(el => [...el.attributes].map(at => at.value).join(" ")).join(" ") + " " + td.textContent;
  const res = Object.fromEntries(Object.keys(themes).map(t => [t, 0]));
  
  /* ===== 통계 팝업 (새로 추가) ===== */
  ["theme-stat-pop", "theme-stat-open"].forEach(id => { const o = document.getElementById(id); if (o) o.remove(); });
  const POP_W = 280;
  const pop = document.createElement("div");
  pop.id = "theme-stat-pop";
  pop.style.cssText = `position:fixed;top:70px;left:${Math.max(0, window.innerWidth - POP_W - 20)}px;z-index:99998;width:${POP_W}px;height:65vh;min-width:200px;min-height:150px;overflow:hidden;display:flex;flex-direction:column;background:#fdfcff;border:1px solid #ddd3ee;border-radius:12px;box-shadow:0 4px 16px rgba(120,100,160,.15);font-size:14px;line-height:1.4;color:#4a4458;font-family:'Malgun Gothic','맑은 고딕',sans-serif`;
  const popHead = document.createElement("div");
  popHead.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:#ede7f6;color:#5e4a7a;border-bottom:1px solid #ddd3ee;font-weight:bold;font-size:15px;cursor:move;user-select:none;flex:none";
  const popTitle = document.createElement("span");
  const popClose = document.createElement("button");
  popClose.textContent = "✕";
  popClose.title = "닫기";
  popClose.style.cssText = "border:none;background:transparent;font-size:17px;font-weight:bold;color:#8a7aa6;cursor:pointer;padding:0 2px;line-height:1";
  const popExt = document.createElement("button");
  popExt.textContent = "⧉";
  popExt.title = "창 밖으로 꺼내기 (별도 창)";
  popExt.style.cssText = "border:none;background:transparent;font-size:17px;font-weight:bold;color:#8a7aa6;cursor:pointer;padding:0 2px;line-height:1;margin-left:auto";
  popHead.append(popTitle, popExt, popClose);
  const popHint = document.createElement("div");
  popHint.style.cssText = "flex:none;padding:6px 12px;font-size:12px;color:#8a8496;background:#f8f6fc;border-bottom:1px solid #eeeaf5";
  popHint.textContent = "테마 이름을 누르면 해당 칸이 주황색으로 표시돼요 · 네 모서리를 끌면 크기 조절";
  const popBody = document.createElement("div");
  popBody.style.cssText = "flex:1;overflow-y:auto;padding:2px 0";
  pop.append(popHead, popHint, popBody);
  [["nw", 0, 0], ["ne", 1, 0], ["sw", 0, 1], ["se", 1, 1]].forEach(([nm, rx, ry]) => {
    const h = document.createElement("div");
    h.dataset.themeGrip = "1";
    h.title = "끌어서 크기 조절";
    h.style.cssText = `position:absolute;${ry ? "bottom" : "top"}:0;${rx ? "right" : "left"}:0;width:14px;height:14px;z-index:2;cursor:${nm}-resize;background:${ry ? "linear-gradient(" + (rx ? "135deg" : "225deg") + ",transparent 50%,#cfc3e6 50%)" : "transparent"};border-radius:${nm === "se" ? "0 0 12px 0" : nm === "sw" ? "0 0 0 12px" : "0"}`;
    h.addEventListener("mousedown", e => {
      e.preventDefault(); e.stopPropagation();
      const r = pop.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, MW = 200, MH = 150;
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
    pop.appendChild(h);
  });
  document.body.appendChild(pop);
  const popOpen = document.createElement("button");
  popOpen.id = "theme-stat-open";
  popOpen.textContent = "📊 테마 통계";
  popOpen.style.cssText = "position:fixed;right:20px;bottom:80px;z-index:99999;padding:11px 18px;font-size:15px;border:1px solid #ddd3ee;border-radius:10px;background:#ede7f6;color:#5e4a7a;font-weight:bold;cursor:pointer;box-shadow:0 2px 8px rgba(120,100,160,.15);display:none";
  document.body.appendChild(popOpen);
  // 팝업을 브라우저 밖 별도 창으로 꺼내기 (크롬: 항상 위 PIP 창, 안 되면 일반 팝업창)
  let ext = null, savedCss = "";
  const grips = () => [...pop.children].filter(el => el.dataset && el.dataset.themeGrip);
  const dockIn = () => {
    if (!ext) return;
    const w = ext; ext = null;
    pop.style.cssText = savedCss;
    grips().forEach(g => g.style.display = "");
    document.body.appendChild(pop);
    popExt.textContent = "⧉"; popExt.title = "창 밖으로 꺼내기 (별도 창)";
    try { w.close(); } catch (e) {}
  };
  const dockOut = async () => {
    const W = Math.round(pop.offsetWidth), H = Math.round(pop.offsetHeight);
    let w = null;
    try { if (window.documentPictureInPicture) w = await window.documentPictureInPicture.requestWindow({width: W, height: H}); } catch (e) { w = null; }
    if (!w) w = window.open("", "themeStatPop", `popup=yes,width=${W},height=${H},left=${window.screenX + window.outerWidth - W - 40},top=${window.screenY + 80}`);
    if (!w) { toast("팝업 창이 차단됐어요.\n주소창 오른쪽의 팝업 차단 아이콘에서 '항상 허용'을 눌러 주세요.", false); return; }
    const d = w.document;
    d.title = "테마통계";
    d.body.innerHTML = "";
    d.body.style.cssText = "margin:0;background:#fdfcff";
    savedCss = pop.style.cssText;
    pop.style.cssText = savedCss + ";position:static;left:auto;top:auto;width:100%;height:100vh;border:none;border-radius:0;box-shadow:none;display:flex";
    grips().forEach(g => g.style.display = "none");
    d.body.appendChild(pop);
    ext = w;
    popExt.textContent = "⇲"; popExt.title = "페이지 안으로 되돌리기";
    w.addEventListener("pagehide", dockIn);
    w.addEventListener("beforeunload", dockIn);
  };
  popExt.onclick = e => { e.stopPropagation(); ext ? dockIn() : dockOut(); };
  window.addEventListener("pagehide", () => { if (ext) try { ext.close(); } catch (e) {} });
  popClose.onclick = e => { e.stopPropagation(); dockIn(); pop.style.display = "none"; popOpen.style.display = "block"; };
  popOpen.onclick = e => { e.stopPropagation(); pop.style.display = "flex"; popOpen.style.display = "none"; };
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
    [...blue, ...fixCells].filter((td, i, arr) => arr.indexOf(td) === i && [...(td._found || []), ...(td._themes || [])].includes(selTheme)).forEach(td => {
      td._hlSave = [td.style.getPropertyValue("background"), td.style.getPropertyPriority("background"), td.style.getPropertyValue("outline"), td.style.getPropertyPriority("outline")];
      td.style.setProperty("background", "#ffe3cc", "important");
      td.style.setProperty("outline", "3px solid #f5b68a", "important");
      hlCells.push(td);
    });
    if (scroll && hlCells[0]) hlCells[0].scrollIntoView({block: "center", behavior: "smooth"});
    return hlCells.length;
  };
  let lastRes = {};
  const renderPop = () => {
    const rows = Object.entries(res).sort((x, y) => y[1] - x[1]);
    const total = rows.reduce((s, [, n]) => s + n, 0);
    const max = Math.max(1, ...rows.map(([, n]) => n));
    popTitle.textContent = `📊 테마 통계 · 합계 ${total}`;
    popBody.innerHTML = "";
    rows.forEach(([t, n], idx) => {
      const row = document.createElement("div");
      const changed = lastRes[t] != null && lastRes[t] !== n;
      const sel = t === selTheme;
      const base = sel ? "#ffeedd" : changed ? "#fff9e0" : idx % 2 ? "#f9f7fc" : "#fdfcff";
      const bar = n ? `linear-gradient(90deg,${sel ? "#ffd9b8" : "#ece4f7"} ${Math.round(n / max * 100)}%,transparent 0)` : "none";
      row.style.cssText = `display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;border-bottom:1px solid #f0ecf6;cursor:pointer;background-color:${base};${n ? "" : "color:#bdb8c6;"}${sel ? "font-weight:bold;box-shadow:inset 4px 0 0 #f5b68a;" : ""}`;
      const c1 = document.createElement("span"), c2 = document.createElement("span");
      c1.textContent = t;
      c1.style.cssText = `flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 4px;border-radius:4px;background-image:${bar}`;
      c2.textContent = n;
      c2.style.cssText = `font-weight:bold;font-size:15px;min-width:28px;text-align:right;font-variant-numeric:tabular-nums;${n ? "color:#6d5a8a;" : ""}`;
      row.title = `${t}: ${n}회 (누르면 해당 칸 표시)`;
      row.onclick = e => {
        e.stopPropagation();
        selTheme = selTheme === t ? null : t;
        const cnt = applyHl(true);
        renderPop();
        if (selTheme) toast(cnt ? `🟧 ${t} 들어간 칸 ${cnt}개 표시` : `${t} 들어간 칸이 없어요`, !!cnt);
      };
      row.append(c1, c2); popBody.appendChild(row);
    });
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
  const checkT = (td, n) => { const count = td._tExp && n < td._tExp ? n + Math.min(td._ex || 0, td._tExp - n) : n; if (td._tTag) { td._tTag.remove(); td._tTag = null; } td.style.boxShadow = ""; td._tBad = false; if (!td._tExp) return; if (count !== td._tExp) { td._tBad = true; td.style.setProperty("box-shadow", "inset 0 0 0 2px #fb8c00", "important"); const tag = document.createElement("div"); tag.textContent = `⚠ ${td._tExp}T인데 ${count}개`; tag.style.cssText = "display:inline-block;font-size:13px;font-weight:bold;color:#e65100;background:#fff3e0;border-radius:4px;padding:1px 5px;margin-top:2px"; td.appendChild(tag); td._tTag = tag; } };
  const tReport = () => { const bad = tCells.filter(td => td._tBad); console.log(`⚠ T 개수가 안 맞는 칸: ${bad.length}개`); if (bad.length) console.table(bad.map(td => ({"표시": `${td._tExp}T`, "체크된 개수": td._count, "내용": td._raw}))); };
  const OR = /(^|[^a-z])or([^a-z]|$)/i;
  const OR_LINE = "2.5px dashed #e53935";
  const orCells = [];
  const markOr = td => { td._or = true; td.style.setProperty("outline", OR_LINE, "important"); const tag = document.createElement("div"); tag.textContent = "⚠ OR"; tag.style.cssText = "display:inline-block;font-size:13px;font-weight:bold;color:#e53935;background:#fdecef;border-radius:4px;padding:1px 5px;margin-top:2px"; td.appendChild(tag); orCells.push(td._raw); };
  const hashCells = [];
  const markHash = td => { td._or = true; td.style.setProperty("outline", OR_LINE, "important"); const tag = document.createElement("div"); tag.textContent = "⚠ #"; tag.style.cssText = "display:inline-block;font-size:13px;font-weight:bold;color:#e53935;background:#fdecef;border-radius:4px;padding:1px 5px;margin-top:2px"; td.appendChild(tag); hashCells.push(td._raw); };
  const aLabel = td => { const hl = [...(td._hash || [])]; return (td._found || []).map(t => { if ((td._memAuto || []).includes(t)) return `${t}(기념컷)`; const i = hl.indexOf(t); if (i >= 0) { hl.splice(i, 1); return `${t}(형제)`; } return t; }); };
  const isEmptyCell = v => { const toks = v.split(/[\s,，\/&+·()\[\]♥❤~\-]+/).filter(Boolean).filter(w => !/^[\d.:]+$/.test(w)); if (!toks.length) return true; return toks.length === 2 && toks.every(w => /^[가-힣]{2,4}$/.test(w)); };
  const blue = [], fixCells = [];
  const mkExtra = td => { td._autoCell = true; td._auto = 0; td._found = []; td._themes = []; td._famIn = []; td.style.cursor = "pointer"; fixCells.push(td); };
  let fromHover = 0;
  document.querySelectorAll("td").forEach(td => {
    if (td.querySelector("td") || !inside(td.getBoundingClientRect())) return;
    const col = colOf(td); if (col && td !== col.target) col.cells.push(td);
    const vis = td.innerText.trim(); td._raw = vis.replace(/\s+/g, " ");
    const m = vis.match(TRE); td._tExp = m ? +m[1] : 0;
    td._fam = /계약가족|몬나니/.test(ns(hidden(td)));
    if (td._fam) td.style.setProperty("outline-offset", "-2px", "important");
    if (td._tExp) tCells.push(td);
    const isOr = OR.test(vis); const isHash = vis.includes("#");
    td._hash = vis.split("#").slice(1).map(p => { const rest = ns(p).replace(/^@+/, ""); const hit = pairs.find(([w]) => rest.startsWith(ns(w))); return hit ? hit[1] : null; }).filter(t => t && !MEM.includes(t));
    let r = scan(vis);
    if (!r.found.length) { const h = scan(hidden(td)); if (h.found.length) { r = h; fromHover++; } else if (!r.ex.length) r.ex = h.ex; }
    r.found = r.found.filter((t, i, arr) => !MEM.includes(t) || arr.indexOf(t) === i);
    td._memAuto = /기념컷/.test(ns(vis)) ? MEM.filter(t => r.found.includes(t)) : [];
    td._exList = r.ex; td._ex = r.ex.length;
    if (td._ex) { td._exEl = exTag(r.ex); td.appendChild(td._exEl); }
    const found = (r.found.length || r.ex.length) ? r.found : null;
    if (found) {
      found.forEach(t => res[t]++);
      if (td._fam) { td.style.setProperty("background", "transparent", "important"); td.style.setProperty("outline", "2px solid #4fc3f7", "important"); }
      if (found.length) { td._foundEl = checkTag(aLabel({_found: found, _memAuto: td._memAuto, _hash: td._hash})); td.appendChild(td._foundEl); }
      td._gen = found.length; td._found = found; td._count = found.length + td._memAuto.length; checkT(td, td._count);
      td._autoCell = true; td._auto = found.length; td._themes = []; td._famIn = []; td.style.cursor = "pointer"; fixCells.push(td);
      if (isOr) markOr(td); if (isHash) markHash(td); return;
    }
    if (!vis || isEmptyCell(vis) || /촬영마무리|인원및할일체크|점심이/.test(ns(vis))) { if (!(col && td === col.target)) mkExtra(td); if (isHash) markHash(td); return; }
    if (/주니어|대가족|리마인드/.test(ns(hidden(td)))) { mkExtra(td); checkT(td, 0); if (isOr) markOr(td); if (isHash) markHash(td); return; }
    if (td._fam) { td.style.setProperty("background", "transparent", "important"); td.style.setProperty("outline", "2px solid #4fc3f7", "important"); }
    td.style.cursor = "pointer"; td._themes = []; td._famIn = []; td._count = 0; blue.push(td); checkT(td, 0);
    if (isOr) markOr(td); if (isHash) markHash(td);
  });
  const famPt = w => w === "몬나니" ? 1 : 1.5;
  const genPt = td => { const left = [...(td._hash || [])]; const ml = [...(td._memAuto || []), ...(td._memIn || [])]; return [...(td._found || []), ...(td._themes || [])].reduce((s, t) => { const mi = ml.indexOf(t); if (mi >= 0) { ml.splice(mi, 1); return s + 2; } if (MEM.includes(t)) return s + 1; const i = left.indexOf(t); if (i >= 0) { left.splice(i, 1); return s + 1.5; } return s + 1; }, 0) + 0.5 * (td._hashIn || []).length; };
  const scoreOf = td => td._ovr != null ? td._ovr : genPt(td) + [...(td._exList || []), ...(td._famIn || [])].reduce((t, w) => t + famPt(w), 0);
  const r1 = v => Math.round(v * 10) / 10;
  const updateScores = () => cols.forEach(k => {
    k.cells.forEach(td => { const v = r1(scoreOf(td)); if (!v) { if (td._sTag) { td._sTag.remove(); td._sTag = null; } return; } if (!td._sTag) { td._sTag = document.createElement("div"); td._sTag.style.cssText = "font-size:13px;line-height:1.2;font-weight:bold;color:#0d3c8c;white-space:nowrap;writing-mode:horizontal-tb;margin-top:2px"; td.appendChild(td._sTag); } td._sTag.textContent = td._ovr != null ? `${v}점 ✎` : `${v}점`; });
    if (!k.target) return;
    const s = r1(k.cells.reduce((t, td) => t + scoreOf(td), 0));
    if (!k.tag) { k.tag = document.createElement("div"); k.tag.style.cssText = "display:block;width:fit-content;clear:both;font-size:12px;line-height:1.3;font-weight:bold;color:#6a1b9a;background:#f3e5f5;border:1px solid #ce93d8;border-radius:3px;padding:0 4px;margin-top:1px;white-space:nowrap;writing-mode:horizontal-tb;word-break:keep-all"; k.target.appendChild(k.tag); }
    k.tag.textContent = `합계 ${s}점`;
  });
  updateScores();
  const hLabel = td => { const hl = [...(td._hashIn || [])]; const ml = [...(td._memIn || [])]; return td._themes.map(t => { const mi = ml.indexOf(t); if (mi >= 0) { ml.splice(mi, 1); return `${t}(기념컷)`; } const h = hl.indexOf(t); if (h >= 0) { hl.splice(h, 1); return `${t}(형제)`; } return t; }); };
  const refresh = td => {
    if (td._tag) { td._tag.remove(); td._tag = null; }
    const all = [...hLabel(td).map(t => `✔ ${t}`), ...td._famIn.map(w => `✔ ${famName(w)}`)];
    if (all.length) { const tag = checkTag([]); tag.textContent = all.join("  "); td.appendChild(tag); td._tag = tag; }
    const n = td._themes.length + td._famIn.length + (td._memIn || []).length;
    if (td._autoCell) { td._auto = td._found.length; td._ex = td._exList.length; if (td._foundEl) td._foundEl.textContent = aLabel(td).map(t => `✔ ${t}`).join("  "); if (td._exEl) td._exEl.textContent = td._exList.map(w => `✔ ${famName(w)}`).join("  "); td._count = td._auto + n + (td._memAuto || []).length; checkT(td, td._count); return; }
    const line = l => td._or ? OR_LINE : l;
    if (n) { td.style.setProperty("background", td._fam ? "transparent" : "#e6f4ea", "important"); td.style.setProperty("outline", line(td._fam ? "2px solid #4fc3f7" : "1px solid #9fd3ae"), "important"); td.title = all.join(", "); }
    else { if (td._fam) { td.style.setProperty("background", "transparent", "important"); td.style.setProperty("outline", line("2px solid #4fc3f7"), "important"); } else { td.style.removeProperty("background"); if (td._or) td.style.setProperty("outline", OR_LINE, "important"); else td.style.removeProperty("outline"); } td.title = ""; }
    td._count = n; checkT(td, n);
  };
  const done = x => x._themes.length || x._famIn.length;
  [...blue, ...fixCells].forEach(td => td.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation(); clearHl();
    td._hashIn = td._hashIn || []; td._memIn = td._memIn || [];
    const cur = [...aLabel(td), ...(td._exList || []).map(famName), ...hLabel(td), ...td._famIn.map(famName)];
    const now = cur.length ? `\n지금 이 칸: ${cur.join(", ")}` : "";
    const need = td._tExp ? `\n이 칸은 ${td._tExp}T (이름 ${td._tExp}개 필요)` : "";
    const ans = prompt(`추가할 테마 이름/별칭 (여러 개는 쉼표로)\n가족테마도 입력 가능 (체크만, 통계 제외)\n개인테마 앞에 # 붙이면 +0.5점 (형제)\n별채·파티는 1T·1점, 뒤에 (기념컷) 붙이면 2T·2점\n점수 직접 지정: 5점 / 원래 점수로: -점\n빼려면 -이름, 전부 지우려면 0${need}${td._ovr != null ? `\n지금 점수 직접 지정됨: ${td._ovr}점` : ""}${now}`, "");
    if (ans === null || !ans.trim()) return;
    const msg = []; let bad = [];
    if (ans.trim() === "0") {
      (td._found || []).forEach(t => { res[t]--; msg.push(`↩️ ${t} -1 → 지금 ${res[t]}회`); });
      (td._exList || []).forEach(w => msg.push(`↩️ ${famName(w)} 체크 해제`));
      if (td._found) td._found = []; td._memAuto = []; td._hash = []; td._exList = [];
      td._themes.forEach(t => { res[t]--; msg.push(`↩️ ${t} -1 → 지금 ${res[t]}회`); });
      td._themes = []; td._hashIn = []; td._memIn = [];
      td._famIn.forEach(w => msg.push(`↩️ ${famName(w)} 체크 해제`)); td._famIn = [];
      if (td._ovr != null) { td._ovr = null; msg.push("↩️ 직접 지정한 점수 해제"); }
    } else {
      ans.split(/[,，]/).map(s => s.trim()).filter(Boolean).forEach(s => {
        const sk = ns(s);
        if (/^\d+(\.\d+)?점$/.test(sk)) { td._ovr = parseFloat(sk); msg.push(`✎ 이 칸 점수 ${td._ovr}점으로 지정`); return; }
        if (sk === "-점" || sk === "점") { td._ovr = null; msg.push("↩️ 원래 점수로 계산"); return; }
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
          if (minus) { const i = td._famIn.indexOf(f); const j = (td._exList || []).indexOf(f); if (i < 0 && j < 0) { bad.push(`${s}(이 칸에 없음)`); return; } if (i >= 0) td._famIn.splice(i, 1); else td._exList.splice(j, 1); msg.push(`↩️ ${famName(f)} 체크 해제`); }
          else { td._famIn.push(f); msg.push(`✅ ${famName(f)} 체크 (통계 제외)`); }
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
          res[t]--; msg.push(`↩️ ${t} -1 → 지금 ${res[t]}회`);
        } else {
          td._themes.push(t);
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
  }, true));
  const old = document.getElementById("theme-xlsx-btn"); if (old) old.remove();
  const btn = document.createElement("button"); btn.id = "theme-xlsx-btn"; btn.textContent = "📥 엑셀로 저장";
  btn.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:99999;padding:12px 18px;font-size:15px;font-weight:bold;color:#4b8060;border:1px solid #c5e5cf;border-radius:10px;background:#e6f4ea;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.15)";
  btn.onclick = () => {
    const left = blue.filter(x => !done(x)).length; const tBad = tCells.filter(x => x._tBad).length;
    const warn = [left ? `파란 칸 ${left}개` : "", tBad ? `T 개수 안 맞는 칸 ${tBad}개` : ""].filter(Boolean).join(", ");
    if (warn && !confirm(`아직 ${warn}가 남았어요. 그래도 저장할까요?`)) return;
    const order = Object.keys(themes); const total = order.reduce((s, t) => s + res[t], 0);
    const csv = "﻿테마,횟수\n" + order.map(t => `"${t}",${res[t]}`).join("\n") + `\n"합계",${total}\n`;
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"})); link.download = `테마통계_${new Date().toISOString().slice(0, 10)}.csv`; link.click();
  };
  document.body.appendChild(btn);
  show();
  toast(`✅ 통계 시작! 파란 칸 ${blue.length}개 · T 안 맞는 칸 ${tCells.filter(x => x._tBad).length}개 · or 칸 ${orCells.length}개 · # 칸 ${hashCells.length}개 · 계약가족·몬나니 칸 ${[...document.querySelectorAll("td")].filter(x => x._fam).length}개`, true);
};

// Tampermonkey 메뉴에서 실행
GM_registerMenuCommand("📊 테마통계 실행", run);

// '1-돌1' 제목칸이 있는 페이지에만 시작 버튼 표시
const addStartBtn = () => {
  if (document.getElementById("theme-start-btn")) return true;
  if (!document.body || !/1\s*-\s*돌\s*1/.test(document.body.innerText)) return false;
  const sb = document.createElement("button");
  sb.id = "theme-start-btn";
  sb.textContent = "테마통계";
  sb.title = "누르면 실행 · 끌어서 위치 이동";
  sb.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:99999;padding:12px 20px;font-size:16px;font-weight:bold;border:1px solid #ddd3ee;border-radius:12px;background:#ede7f6;color:#5e4a7a;cursor:grab;box-shadow:0 2px 8px rgba(120,100,160,.18);user-select:none;touch-action:none";
  try { const p = JSON.parse(localStorage.getItem("themeStatBtnPos") || "null"); if (p) { sb.style.left = Math.min(p.x, window.innerWidth - 60) + "px"; sb.style.top = Math.min(p.y, window.innerHeight - 40) + "px"; sb.style.right = "auto"; sb.style.bottom = "auto"; } } catch (e) {}
  sb.addEventListener("pointerdown", e => {
    const r = sb.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, sx = e.clientX, sy = e.clientY;
    let moved = false;
    sb.setPointerCapture(e.pointerId); sb.style.cursor = "grabbing";
    const mv = ev => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      moved = true;
      sb.style.left = Math.max(0, Math.min(window.innerWidth - r.width, ev.clientX - dx)) + "px";
      sb.style.top = Math.max(0, Math.min(window.innerHeight - r.height, ev.clientY - dy)) + "px";
      sb.style.right = "auto"; sb.style.bottom = "auto";
    };
    const up = () => {
      sb.removeEventListener("pointermove", mv); sb.removeEventListener("pointerup", up); sb.style.cursor = "grab";
      if (moved) { const q = sb.getBoundingClientRect(); try { localStorage.setItem("themeStatBtnPos", JSON.stringify({x: q.left, y: q.top})); } catch (e) {} }
      else { sb.remove(); run(); }
    };
    sb.addEventListener("pointermove", mv); sb.addEventListener("pointerup", up);
    e.preventDefault();
  });
  document.body.appendChild(sb);
  return true;
};
let tries = 0;
const timer = setInterval(() => { if (addStartBtn() || ++tries > 20) clearInterval(timer); }, 1500);
addStartBtn();
})();
