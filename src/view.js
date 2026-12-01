// ═══ 4 VIEW ═══ 그리기. 틀은 HTML에 한 번만 있고 여기서는 내용만 갈아 끼운다
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// 기호와 음자리표는 글꼴에 맡기지 않고 그린다. 좌표의 단위는 오선 한 칸, 원점은 기호가 놓이는 줄·칸
const GLYPH = {
  2: '<path d="M-.65 -.75L0 -.3 .65 -.75 .3 0 .65 .75 0 .3 -.65 .75 -.3 0z"/>',
  "-2": '<g transform="translate(-.3 0)"><path d="M-.3 -1.9h.11v1.55C.05 -.72 .62 -.6 .56 -.1C.5 .3 .05 .45 -.3 .72z"/></g><g transform="translate(.3 0)"><path d="M-.3 -1.9h.11v1.55C.05 -.72 .62 -.6 .56 -.1C.5 .3 .05 .45 -.3 .72z"/></g>',
  1: '<path d="M-.245 -1.15h.09v2.5h-.09zM.155 -1.35h.09v2.5h-.09zM-.48 -.44l.96 -.24v.28l-.96 .24zM-.48 .4l.96 -.24v.28l-.96 .24z"/>',
  "-1": '<path fill-rule="evenodd" d="M-.3 -1.9h.11v1.55C.05 -.72 .62 -.6 .56 -.1C.5 .3 .05 .45 -.3 .72zM-.19 -.12v.56C.02 .3 .3 .12 .32 -.14C.33 -.42 0 -.38 -.19 -.12z"/>',
  0: '<path d="M-.26 -1.45h.1v2.07h-.1zM.16 -.62h.1v2.07h-.1zM-.26 -.38l.52 -.2v.26l-.52 .2zM-.26 .34l.52 -.2v.26l-.52 .2z"/>',
};
const CLEF_PATH = "M.12 .3C-.3 .32 -.42 -.42 .06 -.52C.6 -.6 .88 -.05 .76 .42C.6 1 -.2 1.14 -.62 .72C-1.1 .22 -.8 -.66 -.24 -1.3C.26 -1.88 .58 -2.5 .48 -3.2C.4 -3.76 .06 -3.9 -.08 -3.4C-.24 -2.8 0 -1.5 .12 -.5L.4 1.6C.46 2.12 .2 2.5 -.24 2.44";
const SAY = { "𝄪":" 겹올림표", "𝄫":" 겹내림표", "♯": " 샵", "♭": " 플랫", "♮": " 제자리표", "▲": "위", "▼": "아래", "◀": "왼쪽", "▶": "오른쪽" };
const say = (t) => String(t).replace(/[𝄪𝄫♯♭♮▲▼◀▶]/gu, (c) => SAY[c]);                // 화면 읽기에는 말로 준다
const signSvg = (a) => `<svg class="sg" viewBox="-.7 -2 1.4 3.5" aria-hidden="true">${GLYPH[a]}</svg>`;
const TRI = { "▲": "M5 1.5L9 8.5H1z", "▼": "M5 8.5L9 1.5H1z", "◀": "M1.5 5L8.5 1v8z", "▶": "M8.5 5L1.5 1v8z" };
const rich = (t) => esc(t).replace(/[𝄪𝄫♯♭♮]/gu, (c) => signSvg({ "𝄪":2,"𝄫":-2,"♯": 1, "♭": -1, "♮": 0 }[c])).replace(/[▲▼◀▶]/g, (c) => `<svg class="tri" viewBox="0 0 10 10" aria-hidden="true"><path d="${TRI[c]}"/></svg>`);   // 글 속의 기호를 그림으로 바꾼다
const ASK_KO = { gap: "재기", grow: "가꾸기", name: "이름표", gather: "모으기", where: "소리 자리", order: "차례 심기", place: "자리 심기", find: "알아보기", gate: "대문", sort: "가르기", move: "이사" };

// ── 악보 창: 줄 하나(또는 나란히 둘)를 왼쪽부터 차례로 놓는다 ──
function staffSvg(rows, W, sp) {
  const H = 9.6 * sp, top = 2.8 * sp, b0 = bottomStep(), y = (step) => top + ((8 - (step - b0)) * sp) / 2, gapX = rows.length > 1 ? 8 : 0, rw = (W - gapX * (rows.length - 1)) / rows.length;
  let out = "", tight = 99, fit = 1;
  rows.forEach((row, r) => {
    const x0 = r * (rw + gapX), parts = row.parts, nN = parts.filter((p) => p.t === "note").length;
    const fixed = (p) => (p.t === "clef" ? 2.7 : p.t === "sig" ? (p.signs.length ? 1 + p.signs.length * (p.wide ? 1.3 : 1.05) : 0) + (p.ask ? 2.1 : 0) + (!p.signs.length && !p.ask ? 1.5 : 0) : p.t === "bar" ? 0.9 : p.t === "dbar" ? 1.1 : p.t === "end" ? 0.7 : 0) * sp;
    const used = parts.reduce((s, p) => s + fixed(p), 0), need = (parts.some((p) => p.t === "note" && !p.hide && p.acc !== null && p.acc !== undefined) ? 2.5 : 1.75) * sp;   // 임시표가 붙는 줄은 음표 사이가 더 넓어야 한다
    let slot = nN ? Math.min(3.6 * sp, (rw - used - 2) / nN) : 0, k = 1;
    if (nN && slot < need) { slot = need; k = (rw - 2) / (used + nN * slot); }      // 줄이 모자라면 그 줄만 줄여 그린다
    if (nN) tight = Math.min(tight, slot / sp);
    fit = Math.min(fit, k);
    const mid = top + 2 * sp, RW = rw / k;
    out += `<g class="row" transform="translate(${x0.toFixed(2)} ${(mid * (1 - k)).toFixed(2)}) scale(${k.toFixed(4)})">`;
    for (let i = 0; i < 5; i++) out += `<line class="ln" x1="0" x2="${RW.toFixed(2)}" y1="${top + i * sp}" y2="${top + i * sp}"/>`;
    let x = 0;
    for (const p of parts) {
      const w = p.t === "note" ? slot : fixed(p);
      if (p.t === "clef") out += `<g class="clef" transform="translate(${x + 1.35 * sp} ${top + 3 * sp}) scale(${sp})"><path d="${CLEF_PATH}"/><circle cx="-.3" cy="2.1" r=".2"/></g>`;
      else if (p.t === "sig") {
        out += `<rect class="board${p.gate ? " gate" : ""}" x="${x + 0.1 * sp}" y="${top - 1.9 * sp}" width="${w - 0.2 * sp}" height="${7.6 * sp}" rx="${0.4 * sp}"/>`;
        p.signs.forEach((s, k) => { out += `<g class="sign${s.ghost ? " ghost" : ""}${p.reveal ? " reveal" : ""}" style="--order:${k}" data-step="${s.step}" transform="translate(${x + (0.5 + (p.wide ? 1.3 : 1.05) * (k + 0.5)) * sp} ${y(s.step)}) scale(${sp})">${s.ghost ? '<circle class="halo" r="1.15"/>' : ""}${GLYPH[s.sign]}</g>`; });
        p.signs.filter((s) => s.ghost).forEach((s) => { out += ledgers(x + (0.5 + (p.wide ? 1.3 : 1.05) * (p.signs.indexOf(s) + 0.5)) * sp, s.step - b0, top, sp, 0.9); });
        if (p.ask) { const ax = x + w - 1.9 * sp; out += `<rect class="ask" x="${ax}" y="${top + 0.6 * sp}" width="${1.6 * sp}" height="${2.8 * sp}" rx="${0.3 * sp}"/><text class="q" x="${ax + 0.8 * sp}" y="${top + 2.55 * sp}" text-anchor="middle" font-size="${1.5 * sp}">?</text>`; }
      } else if (p.t === "bar") out += `<line class="bl" x1="${x + w / 2}" x2="${x + w / 2}" y1="${top}" y2="${top + 4 * sp}"/>`;
      else if (p.t === "dbar") out += `<line class="bl" x1="${x + w / 2 - 0.2 * sp}" x2="${x + w / 2 - 0.2 * sp}" y1="${top}" y2="${top + 4 * sp}"/><line class="bl" x1="${x + w / 2 + 0.2 * sp}" x2="${x + w / 2 + 0.2 * sp}" y1="${top}" y2="${top + 4 * sp}"/>`;
      else if (p.t === "end") out += `<line class="bl" x1="${RW - 0.45 * sp}" x2="${RW - 0.45 * sp}" y1="${top}" y2="${top + 4 * sp}"/><line class="bl thick" x1="${RW - 0.12 * sp}" x2="${RW - 0.12 * sp}" y1="${top}" y2="${top + 4 * sp}"/>`;
      else if (p.t === "note") {
        const cx = x + w * 0.6, pos = p.step - b0, cy = y(p.step);
        if (p.hide) out += `<rect class="ask" x="${cx - 0.8 * sp}" y="${top + 0.6 * sp}" width="${1.6 * sp}" height="${2.8 * sp}" rx="${0.3 * sp}"/><text class="q" x="${cx}" y="${top + 2.55 * sp}" text-anchor="middle" font-size="${1.5 * sp}">?</text>`;
        else {
          out += ledgers(cx, pos, top, sp, 1.05);
          out += `<g class="nt${p.ghost ? " ghost" : ""}${p.ring ? " ring" : ""}" data-i="${p.i}" data-step="${p.step}" transform="translate(${cx.toFixed(2)} ${cy})">`;
          if (p.ring) out += `<circle class="halo" r="${1.15 * sp}"/>`;
          if (p.ghost) out += `<circle class="halo" r="${1.15 * sp}"/>`;
          if (p.head === "w") out += `<ellipse class="hd" rx="${0.8 * sp}" ry="${0.5 * sp}"/><ellipse class="hole" rx="${0.36 * sp}" ry="${0.3 * sp}" transform="rotate(-55)"/>`;
          else out += `<ellipse class="hd" rx="${0.62 * sp}" ry="${0.42 * sp}" transform="rotate(-22)"/><line class="stem" x1="${(pos >= 4 ? -0.56 : 0.56) * sp}" x2="${(pos >= 4 ? -0.56 : 0.56) * sp}" y1="${(pos >= 4 ? 0.12 : -0.12) * sp}" y2="${(pos >= 4 ? 3.1 : -3.1) * sp}"/>`;
          if (p.acc !== null && p.acc !== undefined) out += `<g class="acc" transform="translate(${-1.3 * sp} 0) scale(${sp})">${GLYPH[p.acc]}</g>`;
          out += "</g>";
        }
      }
      x += w;
    }
    out += "</g>";
  });
  return { html: out, H, tight, fit };
}
function ledgers(cx, pos, top, sp, half) {                                        // 덧줄
  let s = "";
  for (let q = -2; q >= pos; q -= 2) s += `<line class="ln" x1="${cx - half * sp}" x2="${cx + half * sp}" y1="${top + ((8 - q) * sp) / 2}" y2="${top + ((8 - q) * sp) / 2}"/>`;
  for (let q = 10; q <= pos; q += 2) s += `<line class="ln" x1="${cx - half * sp}" x2="${cx + half * sp}" y1="${top + ((8 - q) * sp) / 2}" y2="${top + ((8 - q) * sp) / 2}"/>`;
  return s;
}
function staffLabel(rows) { return rows.map((row) => { const sig = row.parts.find((p) => p.t === "sig"), n = row.parts.filter((p) => p.t === "note").length, names = sig ? sig.signs.filter((s) => !s.ghost).map((s) => say(LETTERS[s.L] + (s.sign > 0 ? "♯" : s.sign < 0 ? "♭" : "♮"))) : []; return (row.label ? row.label + ". " : "악보. ") + (names.length ? "표지판 " + names.join(", ") : "빈 표지판") + (n ? `, 음표 ${n}개` : ""); }).join(" / "); }

// ── 꽃밭: 칸 13개와 화분 8개는 한 번만 만들고, 자리와 글만 바꾼다 ──
const BED = { made: false, key: "" };
function makeBed() {
  $("cells").innerHTML = Array.from({ length: 13 }, (_, c) => `<button type="button" class="cell" data-c="${c}" style="left:${(c / 13) * 100}%"><span></span></button>`).join("") + '<i id="seed0" class="seed seed0" hidden></i><i id="seed" class="seed" hidden></i><i id="cursor" class="cursor" hidden><b id="ans"></b></i>';
  $("pots").innerHTML = Array.from({ length: 8 }, (_, i) => `<button type="button" class="pot" data-p="${i}" hidden><span class="lbl"></span><i class="flower"><img class="pot-art" alt="" aria-hidden="true" decoding="async"></i><i class="stalk"></i><i class="body"></i></button>`).join("");
  $("guide").innerHTML = Array.from({ length: 7 }, () => '<span class="seg"></span>').join("");
  BED.made = true;
}
const cx = (pos) => ((pos + 0.5) / 13) * 100 + "%";
function drawBed(b, lit) {
  if (!BED.made) makeBed();
  const bed = $("bed"), cells = $("cells").querySelectorAll(".cell"), pots = $("pots").querySelectorAll(".pot");
  bed.dataset.mode = b.mode;
  cells.forEach((el, c) => {
    const pc = mod(b.bed0 + c, 12), L = NAT.indexOf(pc), white = L >= 0;
    el.className = "cell " + (white ? "white" : "black") + ((b.mode === "plot" && b.cursor === c) || (b.focusCells || []).includes(c) ? " on" : "");
    el.firstChild.textContent = white ? LETTERS[L] : "";
    el.tabIndex = b.mode === "plot" ? 0 : -1;
    el.setAttribute("aria-label", (white ? LETTERS[L] + " 칸" : "검은 칸") + (b.mode === "plot" && b.cursor === c ? ", 고름" : ""));
  });
  const seen = {};
  pots.forEach((el, i) => {
    const p = b.pots[i];
    if (!p) { el.hidden = true; return; }
    const stack = seen[p.pos] ? 1 : 0; seen[p.pos] = 1;
    el.hidden = false; el.dataset.l = p.L; el.dataset.pos = p.pos;
    el.style.left = cx(p.pos); el.style.setProperty("--hue", String(p.name === "?" ? 0 : mod(150 + p.L * 51, 360)));
    el.className = "pot" + (p.lock ? " lock" : "") + (p.twin ? " twin" : "") + (stack ? " stack" : "") + (b.sel === p.L || (b.focusLetters || []).includes(p.L) ? " sel" : "") + (lit === i ? " lit" : "") + (p.a ? " moved" : "");
    el.classList.toggle("concealed", p.name === "?");
    const art = el.querySelector(".pot-art");
    const source = "./assets/garden/pot-" + (p.name === "?" ? "masked" : LETTERS[p.L].toLowerCase()) + ".webp";
    if (art.getAttribute("src") !== source) art.setAttribute("src", source);
    const lbl = el.querySelector(".lbl"); if (lbl.dataset.t !== p.name) { lbl.dataset.t = p.name; lbl.innerHTML = rich(p.name); }
    el.tabIndex = (b.mode === "pots" || b.mode === "pick") && !p.twin ? 0 : -1;
    el.setAttribute("aria-label", (p.name === "?" ? "이름을 가린" : say(p.name)) + " 화분" + (p.lock ? ", 씨앗이 놓인 화분" : "") + (b.sel === p.L ? ", 고름" : ""));
    el.setAttribute("aria-pressed", b.sel === p.L ? "true" : "false");
  });
  const key = JSON.stringify([b.bridges, b.labels, b.guide, bed.clientWidth]);
  if (key !== BED.key) {
    BED.key = key;
    const W = bed.clientWidth, cw = W / 13, mid = (v) => (v + 0.5) * cw;
    $("bridges").setAttribute("viewBox", `0 0 ${W} 22`);
    $("bridges").innerHTML = b.bridges.map((g) => { const x1 = mid(Math.min(g.a, g.b)), x2 = mid(Math.max(g.a, g.b)), m = (x1 + x2) / 2, t = g.hot ? "?" : b.labels ? gapMark(g.n) : ""; return `<path class="arc${g.hot || g.emphasis ? " hot" : ""}" d="M${x1 + 2} 20Q${m} ${g.n === 1 ? 9 : 2} ${x2 - 2} 20"/>` + (t ? `<text class="gl${g.hot || g.emphasis ? " hot" : ""}" x="${m}" y="${g.hot || g.n !== 1 ? 14 : 13}" text-anchor="middle">${t}</text>` : ""); }).join("");
    const segs = $("guide").querySelectorAll(".seg"); let at = 0;
    $("guide").classList.toggle("off", !b.guide);                                 // 본을 쓰지 않을 때도 줄의 자리는 남긴다(꽃밭의 높이가 일감마다 달라지지 않게)
    if (b.guide) b.guide.forEach((n, i) => { segs[i].style.left = cx(at); segs[i].style.width = (n / 13) * 100 + "%"; segs[i].textContent = gapMark(n); segs[i].className = "seg " + (n === 1 ? "half" : "whole"); at += n; });
  }
  const put = (el, pos) => { el.hidden = pos === null || pos === undefined; if (!el.hidden) el.style.left = cx(pos); };
  put($("seed"), b.seed); put($("seed0"), b.seed0);
  put($("cursor"), b.mode === "plot" ? b.cursor : null);
  $("ans").innerHTML = b.answer ? rich(b.answer) : "";
}
