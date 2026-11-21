// 배치 점검: 여덟 화면 × (스파이크 + 여덟 정원)의 모든 일감 × 장면(처음, 틀린 답, 1차, 2차, 통과, 끝)에서 스크롤, 넘침, 잘림, 글자, 단추, 겹침을 잰다
import { open, ROOT } from "./pw.mjs";
import { load } from "./load.mjs";
import { run } from "./suite.mjs";
import { writeFileSync } from "node:fs";

const VIEWPORTS = [[320, 545], [320, 568], [360, 600], [360, 640], [390, 664], [390, 844], [430, 932], [800, 600]];
const DAYS = ["#sp", "#d0", "#d1", "#d2", "#d3", "#d4", "#d5", "#d6", "#d7"];
const texts = run(load()).texts, cards = [], reads = [];
for (const [t, where] of texts) (where.endsWith("카드") ? cards : reads).push(t);

function sweep(cardsIn, readsIn) {
  const res = { scenes: 0, issues: [], minFont: 99, minBtn: 99, minMain: 99, minSlot: 99, minCell: 99, minPotGap: 99, minFit: 1, rows: null, parts: {}, cardOver: [], readOver: [], contrast: {} };
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const v = m[1].split(/[ ,/]+/).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = (el) => { if (el.namespaceURI === "http://www.w3.org/2000/svg") { const svg = el.closest("svg"); if (el.classList.contains("q")) return rgb(getComputedStyle(svg.querySelector(".ask")).fill); if (el.classList.contains("gl")) return rgb(getComputedStyle(document.getElementById("bed")).backgroundColor); el = svg.parentElement; } for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0.99) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const q = (s) => [...document.querySelectorAll(s)], R = (id) => document.getElementById(id).getBoundingClientRect();
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest("[hidden]"); };
  const measure = (label) => {
    res.scenes++;
    const de = document.documentElement, bad = (m) => { if (res.issues.length < 80) res.issues.push(label + ": " + m); };
    if (de.scrollWidth > innerWidth || de.scrollHeight > innerHeight) bad(`스크롤 ${de.scrollWidth}x${de.scrollHeight}`);
    const rows = ["hud", "card", "stage", "readout", "ctl"].map(R);
    if (rows[4].bottom > innerHeight + 0.5) bad("조작부가 화면 밖");
    rows.forEach((r, i) => { if (r.left < -0.5 || r.right > innerWidth + 0.5) bad("줄이 화면 밖 " + i); });
    const hs = rows.map((r) => Math.round(r.height * 10) / 10);
    if (res.rows && [0, 1, 3, 4].some((i) => hs[i] !== res.rows[i])) bad("줄의 높이가 달라짐 " + hs.join("/"));
    res.rows = hs;
    const st = rows[2], sw = R("staffWin"), bd = R("bed");
    for (const [id, r] of [["staffWin", sw], ["bed", bd]]) if (r.top < st.top - 0.5 || r.bottom > st.bottom + 0.5) bad(`${id}가 무대 밖 ${Math.round(r.top - st.top)} ${Math.round(st.bottom - r.bottom)}`);
    const parts = { staff: [Math.round(sw.width * 10) / 10, Math.round(sw.height * 10) / 10], bed: [Math.round(bd.width * 10) / 10, Math.round(bd.height * 10) / 10], above: Math.round((sw.top - st.top) * 10) / 10, below: Math.round((st.bottom - bd.bottom) * 10) / 10, gap: Math.round((bd.top - sw.bottom) * 10) / 10 };
    if (res.parts.staff && (parts.staff[1] !== res.parts.staff[1] || parts.bed[1] !== res.parts.bed[1] || parts.above !== res.parts.above)) bad(`무대 안의 창이 움직임 ${JSON.stringify(parts)}`);
    res.parts = parts;
    const ct = R("cardText"), cd = R("card"); if (ct.top < cd.top - 0.5 || ct.bottom > cd.bottom + 0.5) bad("카드 글이 넘침 " + Math.round(ct.height));
    const rt = R("readText"), rd = R("readout"); if (rt.height > rd.height + 0.5) bad("판독 줄이 넘침 " + Math.round(rt.height));
    const hud = rows[0]; for (const el of q("#hud > *").filter(vis)) { const r = el.getBoundingClientRect(); if (r.left < hud.left - 0.5 || r.right > hud.right + 0.5) bad("HUD가 넘침 " + el.id); }
    for (const el of q("#app *")) {                                               // 글자 크기
      if (!vis(el)) continue;
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      const fg = rgb(el.namespaceURI === "http://www.w3.org/2000/svg" ? getComputedStyle(el).fill : getComputedStyle(el).color), bg = bgOf(el);
      if (fg && bg) { const a = lum(fg), b = lum(bg), cr = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), key = `${fg.r},${fg.g},${fg.b}/${bg.r},${bg.g},${bg.b}`; if (!(key in res.contrast) ) res.contrast[key] = [Math.round(cr * 100) / 100, (el.id || el.className.baseVal || el.className || el.tagName).toString().slice(0, 24)]; if (cr < 4.5) bad(`대비 ${cr.toFixed(2)} ${el.id || el.className}`); }
      if (fs < res.minFont) res.minFont = fs;
      if (fs < 12) bad("작은 글자 " + fs + " " + (el.id || el.className.baseVal || el.className));
    }
    for (const el of q("#app button")) {                                          // 단추
      if (!vis(el) || el.classList.contains("pot") || el.classList.contains("cell")) continue;
      const r = el.getBoundingClientRect(), m = Math.min(r.width, r.height);
      if (el.classList.contains("main")) { res.minMain = Math.min(res.minMain, r.height); if (r.height < 52) bad("주 단추 " + r.height); }
      else { res.minBtn = Math.min(res.minBtn, m); if (m < 43.5) bad(`작은 단추 ${el.id} ${Math.round(r.width)}x${Math.round(r.height)}`); }
      if (el.scrollWidth > el.clientWidth + 1) bad("단추 글이 넘침 " + el.id);
    }
    const svg = document.getElementById("staff"), sr = svg.getBoundingClientRect(), tight = Number(svg.dataset.tight);   // 악보 창
    if (tight < 90) { res.minSlot = Math.min(res.minSlot, tight); if (tight < 1.75) bad("음표 간격 " + tight); }
    res.minFit = Math.min(res.minFit, Number(svg.dataset.fit)); if (Number(svg.dataset.fit) < 0.8) bad("악보 줄을 너무 줄였다 " + svg.dataset.fit);
    for (const el of q("#rowLabs b").filter(vis)) { const b = el.getBoundingClientRect(); if (b.top < st.top - 0.5 || b.right > sr.right + 0.5) bad("악보의 꼬리표가 무대 밖 " + Math.round(b.top - st.top)); }
    for (const g of q("#staff .nt, #staff .sign, #staff .clef, #staff .ask, #staff .q")) { const b = g.getBoundingClientRect(); if (b.left < sr.left - 0.5 || b.right > sr.right + 0.5 || b.top < sr.top - 0.5 || b.bottom > sr.bottom + 0.5) bad(`악보의 그림이 창 밖(${g.getAttribute("class")}) ${Math.round(b.left - sr.left)},${Math.round(b.top - sr.top)},${Math.round(sr.right - b.right)},${Math.round(sr.bottom - b.bottom)}`); }
    for (const g of q("#staff .row")) {
      const ns = [...g.querySelectorAll(".nt")].map((n) => { const hd = n.querySelector(".hd").getBoundingClientRect(), ac = n.querySelector(".acc"); return { hd, ac: ac ? ac.getBoundingClientRect() : null }; });
      for (let i = 1; i < ns.length; i++) { const left = ns[i].ac ? ns[i].ac.left : ns[i].hd.left; if (left < ns[i - 1].hd.right - 0.5) { const a = ns[i].ac || ns[i].hd, b = ns[i - 1].hd; if (!(a.bottom < b.top || a.top > b.bottom)) bad("음표가 겹침 " + i); } }
    }
    const lb = q("#pots .pot").filter(vis).map((p) => ({ r: p.querySelector(".lbl").getBoundingClientRect(), pos: Number(p.dataset.pos) })).sort((a, b) => a.r.left - b.r.left);   // 꽃밭
    lb.forEach((x, i) => {
      if (x.r.left < bd.left - 0.5 || x.r.right > bd.right + 0.5 || x.r.top < bd.top - 0.5) bad("화분 이름이 꽃밭 밖 " + x.pos);
      if (!i) return;
      const p = lb[i - 1], apart = x.r.bottom <= p.r.top + 0.5 || x.r.top >= p.r.bottom - 0.5;
      if (!apart) { res.minPotGap = Math.min(res.minPotGap, x.r.left - p.r.right); if (x.r.left < p.r.right - 0.5) bad(`화분 이름이 겹침 ${p.pos}/${x.pos} ${Math.round((p.r.right - x.r.left) * 10) / 10}`); }
    });
    res.minCell = Math.min(res.minCell, q("#cells .cell")[0].getBoundingClientRect().width);
  };
  const firstWrong = (st) => {                                                    // 그 단계에서 낼 수 있는 틀린 답 하나
    if (st.kind === "choice") return { opt: st.opts.findIndex((_, i) => !st.ok({ opt: i })) };
    if (st.kind === "pick") return { sel: [0, 1, 2, 3, 4, 5, 6].find((x) => !st.ok({ sel: x })) };
    if (st.kind === "plot") return { cell: [...Array(13).keys()].find((x) => !st.ok({ cell: x })) };
    if (st.kind === "staff") { const f = st.fix().step; return { step: f + 1 <= st.hi ? f + 1 : f - 1 }; }
    const base = st.init().alt;
    for (const L of [0, 1, 2, 3, 4, 5, 6]) { if (st.lock.includes(L)) continue; for (const v of [1, -1, 0]) { if (v === base[L]) continue; const pos = st.bed0 === undefined ? 6 : 60 + NAT[L] + v - st.bed0; if (pos < 0 || pos > 12) continue; const alt = base.slice(); alt[L] = v; if (!st.ok({ alt, sel: L })) return { alt, sel: L }; } }
    return null;
  };
  for (let i = 0; i < App.day.jobs.length; i++) {
    openJob(i);
    const job = App.job, id = job.id;
    measure(id + " 처음");
    for (let si = 0; si < job.steps.length; si++) {
      const st = job.steps[si];
      if (st.kind === "staff") for (const v of [st.lo, st.hi]) { flow({ input: { step: v } }); measure(`${id}/${si} 끝 자리 ${v}`); }
      if (st.kind === "plot") for (const v of [0, 12]) { flow({ input: { cell: v } }); measure(`${id}/${si} 끝 칸 ${v}`); }
      if (st.kind === "pots") for (const v of [1, -1]) { const alt = st.init().alt.map((a, L) => { if (st.lock.includes(L)) return a; const pos = st.bed0 === undefined ? 6 : 60 + NAT[L] + v - st.bed0; return pos < 0 || pos > 12 ? a : v; }); flow({ input: { alt, sel: 3 } }); measure(`${id}/${si} 모두 ${v > 0 ? "올림" : "내림"}`); }
      const w = firstWrong(st);
      if (w) { flow({ input: w }); measure(`${id}/${si} 틀린 답`); flow(F.confirm(job, App.S)); measure(`${id}/${si} 1차`); flow(F.confirm(job, App.S)); measure(`${id}/${si} 2차`); }
      else flow({ input: st.fix() });
      flow(F.confirm(job, App.S)); measure(`${id}/${si} 통과`);
    }
    if (App.S.phase !== "done") res.issues.push(id + ": 끝나지 않음");
  }
  // 문구 전수: 카드와 판독 줄에 하나씩 넣어 줄 수를 잰다
  const card = document.getElementById("card"), ct = document.getElementById("cardText"), ro = document.getElementById("readout"), rt = document.getElementById("readText");
  for (const t of cardsIn) { setRich(ct, t); const a = ct.getBoundingClientRect(), b = card.getBoundingClientRect(); if (a.top < b.top - 0.5 || a.bottom > b.bottom + 0.5) res.cardOver.push(t); }
  ro.className = "readout bad";
  for (const t of readsIn) { setRich(rt, t); if (rt.getBoundingClientRect().height > ro.getBoundingClientRect().height + 0.5) res.readOver.push(t); }
  return res;
}

const report = [], t0 = Date.now(), only = process.argv[2];
let total = 0, issues = 0;
for (const [w, h] of VIEWPORTS) {
  const acc = { vp: `${w}×${h}`, contrast: {}, scenes: 0, issues: [], minFont: 99, minBtn: 99, minMain: 99, minSlot: 99, minCell: 99, minPotGap: 99, minFit: 1, cardOver: new Set(), readOver: new Set(), errors: 0, requests: 0 };
  for (const day of DAYS) {
    if (only && only !== day) continue;
    const { browser, page, errors, requests } = await open(w, h, day);
    const r = await page.evaluate(`(${sweep.toString()})(${JSON.stringify(cards)}, ${JSON.stringify(reads)})`);
    acc.scenes += r.scenes; acc.issues.push(...r.issues.map((x) => day + " " + x)); acc.errors += errors.length; acc.requests += requests.length;
    for (const k of ["minFont", "minBtn", "minMain", "minSlot", "minCell", "minPotGap", "minFit"]) acc[k] = Math.min(acc[k], r[k]);
    r.cardOver.forEach((t) => acc.cardOver.add(t)); r.readOver.forEach((t) => acc.readOver.add(t)); Object.assign(acc.contrast, r.contrast);
    acc.rows = r.rows; acc.parts = r.parts; acc.size = await page.evaluate(() => App.size); acc.sp = await page.evaluate(() => App.sp);
    if (errors.length) acc.issues.push(day + " 콘솔 오류: " + errors[0]);
    await browser.close();
  }
  acc.cardOver = [...acc.cardOver]; acc.readOver = [...acc.readOver];
  total += acc.scenes; issues += acc.issues.length + acc.cardOver.length + acc.readOver.length;
  report.push(acc);
  console.log(`${acc.vp} ${acc.size} sp${acc.sp} · 장면 ${acc.scenes} · 문제 ${acc.issues.length} · 줄 ${acc.rows.join("/")} · 악보 ${acc.parts.staff.join("×")} 꽃밭 ${acc.parts.bed.join("×")} 위 ${acc.parts.above} 사이 ${acc.parts.gap} 아래 ${acc.parts.below} · 글자 ${acc.minFont} 단추 ${acc.minBtn} 주 ${acc.minMain} 간격 ${acc.minSlot} 칸 ${acc.minCell.toFixed(1)} 이름 틈 ${acc.minPotGap.toFixed(1)} 줄 맞춤 ${acc.minFit} · 카드 넘침 ${acc.cardOver.length} 판독 넘침 ${acc.readOver.length} · 오류 ${acc.errors} 요청 ${acc.requests}`);
  acc.minContrast = Math.min(...Object.values(acc.contrast).map((x) => x[0]));
  console.log(`   글자 대비: ${Object.keys(acc.contrast).length}쌍, 가장 낮은 값 ${acc.minContrast}`);
  for (const x of acc.issues.slice(0, 8)) console.log("   - " + x);
  for (const x of acc.cardOver.slice(0, 6)) console.log("   카드> " + x);
  for (const x of acc.readOver.slice(0, 6)) console.log("   판독> " + x);
}
writeFileSync(ROOT + "report-layout.json", JSON.stringify({ total, issues, cards: cards.length, reads: reads.length, report }, null, 1));
console.log(`\n장면 ${total} · 문제 ${issues} · 카드 ${cards.length}가지 · 판독 줄 문구 ${reads.length}가지 · ${((Date.now() - t0) / 1000).toFixed(1)}초`);
