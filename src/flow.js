// ═══ 2 FLOW ═══ 일감 모델과 흐름. 순수 함수. window와 document를 부르지 않는다
// 일감에는 씨앗만 적는다. 정답, 보기, 까닭, 문구 속 이름과 수는 모두 여기서 만든다

// ── 말: 이름 뒤의 토씨를 소리에 맞춘다(♯은 샵, ♭은 플랫으로 읽는다) ──
function batchim(w) { const c = w[w.length - 1]; if (c === "♯" || c === "♭") return true; const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k <= 11171 && k % 28 !== 0; }
const J = (w, a, b) => w + (batchim(w) ? a : b);                                  // J("F♯", "은", "는") → "F♯은"
const X = (L) => LETTERS[L];
const SG = (a) => (a > 0 ? "♯" : a < 0 ? "♭" : "♮");
const UP = (a) => (a > 0 ? "올려" : "내려");
const XS = (L, a) => X(L) + SG(a);                                               // "F♯"
const COUNT = ["", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱"];
const list = (Ls) => Ls.map(X).join(" ");
const zero = () => [0, 0, 0, 0, 0, 0, 0];

// ── 꽃밭: 한 줄로 편 건반 13칸. bed0은 맨 왼쪽 칸의 건반 번호 ──
function bedFor(...states) {                                                      // 화분 일곱 개가 한 창에 드는 왼쪽 끝: C4, 안 되면 B3
  for (const b of [60, 59]) if (states.every((s) => s.every((a, L) => { const x = 60 + NAT[L] + a - b; return x >= 0 && x <= 12; }))) return b;
  throw new Error("꽃밭 한 창에 들어가지 않는다");
}
const statePots = (state, bed0) => state.map((a, L) => ({ L, a, pos: 60 + NAT[L] + a - bed0, name: nm({ L, a }) }));
const scalePots = (sc, alt, bed0, q = -1) => sc.map((p, i) => { const a = alt[p.L]; return { L: p.L, a, pos: midiOf({ L: p.L, a, o: p.o }) - bed0, twin: i === 7, lock: i === 0 || i === 7, name: i === q ? "?" : nm({ L: p.L, a }), i }; });
const bridgesOf = (pots) => pots.slice(0, -1).map((p, i) => ({ i, a: p.pos, b: pots[i + 1].pos, n: pots[i + 1].pos - p.pos }));
const cellOf = (L, a, bed0) => mod(60 + NAT[L] + a - bed0, 12);
const sameCell = (c, d) => c !== null && mod(c, 12) === mod(d, 12);

// ── 악보 창에 놓을 것들 ──
const clef = () => ({ t: "clef" });
const sigPart = (signs, o = {}) => Object.assign({ t: "sig", signs }, o);
function noteParts(notes, acc, o = {}) {                                          // o.ring 동그라미 · o.ghost 옮기는 중인 음 · o.hide 가릴 음 · o.head 음표 모양 · o.i0 재생 차례의 시작
  const out = [];
  let bar = notes.length ? notes[0].bar : 0;
  notes.forEach((n, i) => {
    if (n.bar !== bar) { out.push({ t: "bar" }); bar = n.bar; }
    out.push({ t: "note", head: o.head || "q", step: o.ghost === i ? o.ghostStep : stepOf(n), acc: acc ? acc[i] : null, ring: o.ring === i, ghost: o.ghost === i, hide: !!(o.hide && o.hide(i)), i: (o.i0 || 0) + i });
  });
  return out;
}
function tunePair(s) {                                                           // 대문 앞뒤의 가락. 뒤 가락은 앞 가락의 끝 음에서 가장 가까운 옥타브에 놓는다
  const A = tuneOf(s.tune, s.from, "major", s.sh === undefined ? null : s.sh), gb = A[A.length - 1].bar + 1, last = stepOf(A[A.length - 1]);
  const fit = [0, -1, 1, -2, 2].map((sh) => { try { return tuneOf(s.tune2, s.to, "major", sh); } catch (e) { return null; } }).filter(Boolean).sort((x, y) => Math.abs(stepOf(x[0]) - last) - Math.abs(stepOf(y[0]) - last))[0];
  return { A, B: fit.map((n) => Object.assign({}, n, { bar: n.bar + gb })), gb };
}
const seqOf = (ps, ref, i0 = 0) => ps.map((p, i) => ({ midi: midiOf(p), len: 1, ref, i: i0 + i }));

// ── 단계의 틀 ──
const potsInit = (alt) => () => ({ alt: alt.slice(), sel: null });
const always = () => true;
function potsStep(o) { return Object.assign({ kind: "pots", ready: always, need: "", hint: "화분을 고르고 ♭ ♯ 단추로 한 칸씩 옮겨요." }, o); }
function oneStep(kind, key, o) { return Object.assign({ kind, ready: (inp) => inp[key] !== null, need: kind === "choice" ? "보기를 먼저 골라요." : kind === "plot" ? "칸을 먼저 골라요." : "화분을 먼저 골라요." }, o); }

const BUILD = {};

// ── 재기: 다리 하나가 몇 칸인가(고르기) ──
BUILD.gap = (j, s) => {
  const sc = scaleOf(pitch(s.tonic)), bed0 = midiOf(sc[0]), i = s.at - 1, n = midiOf(sc[i + 1]) - midiOf(sc[i]), alt = zero(), a = nm(sc[i]), b = nm(sc[i + 1]);
  const opts = ["한 칸 · 반음", "두 칸 · 온음"], say = n === 1 ? `${a}와 ${b} 사이에는 검은 칸이 없어요. 한 칸, 반음이에요.` : `${a}와 ${b} 사이에는 검은 칸이 하나 있어요. 두 칸, 온음이에요.`;
  j.card = `${a}에서 ${b}까지는 몇 칸일까요? 꽃밭의 칸을 세어 봐요.`;
  j.steps = [oneStep("choice", "opt", { opts, init: () => ({ opt: null }), hint: "보기를 고르고 확정을 눌러요.", ok: (inp) => inp.opt === n - 1, why: () => ({ cause: "count", text: say }), fix: () => ({ opt: n - 1 }), fixText: () => `${n === 1 ? "한 칸, 반음" : "두 칸, 온음"}이에요. 골라 두었어요. 확정을 눌러요.` })];
  j.done = () => `${a}에서 ${b}까지는 ${n === 1 ? "한 칸, 반음" : "두 칸, 온음"}이에요.`;
  j.view = () => { const pots = scalePots(sc, alt, bed0); return { staff: [{ parts: [clef(), sigPart([])].concat(noteParts(sc, null, { head: "w" })) }], bed: { bed0, pots, bridges: bridgesOf(pots).map((x) => Object.assign(x, { hot: x.i === i })), labels: false, guide: null, seed: 0, mode: "none" } }; };
  j.sound = () => seqOf([sc[i], sc[i + 1]], "pot", i);
  j.key = null;
};

// ── 가꾸기: 화분을 옮겨 음계의 다리를 맞춘다 ──
BUILD.grow = (j, s) => {
  const mode = s.mode || "major", f = FORMULA[mode], t = pitch(s.tonic), tonic = { L: t.L, a: t.a, o: homeOct(t.L) }, sc = scaleOf(tonic, f), bed0 = midiOf(tonic);
  const goal = zero(); sc.slice(0, 7).forEach((p) => { goal[p.L] = p.a; });
  const start = zero(); start[tonic.L] = tonic.a; (s.start || []).forEach((w) => { const p = pitch(w); start[p.L] = p.a; });
  const off = start.filter((a, L) => a !== goal[L]).length, kind = mode === "minor" ? "자연단음계" : "장음계", title = mode === "minor" ? `${nm(tonic)} 자연단음계` : `${nm(tonic)}장조`;
  const guide = s.guide !== undefined ? s.guide : !s.final, labels = s.labels !== undefined ? s.labels : !s.final;
  const pots = (alt, q) => scalePots(sc, alt, bed0, q);
  j.card = s.start && off === 1 ? `${title} 정원에서 화분 하나가 자리를 벗어났어요. 다리를 살펴 바로 옮겨요.` : `${nm(tonic)} ${kind} 정원이에요. 다리가 ${formulaKo(f)}이 되게 화분을 옮겨요.`;
  j.steps = [potsStep({
    init: potsInit(start), lock: [tonic.L], hint: guide ? "위의 본과 아래 다리를 견주고, 화분을 골라 ♭ ♯ 로 옮겨요." : "화분을 고르고 ♭ ♯ 단추로 한 칸씩 옮겨요.",
    ok: (inp) => sameState(inp.alt, goal),
    why: (inp) => { const b = bridgesOf(pots(inp.alt)).find((x) => x.n !== f[x.i]), p = pots(inp.alt); return { cause: "gap", text: `${p[b.i].name}에서 ${p[b.i + 1].name}까지는 ${gapKo(b.n)}인데 이 자리에는 ${gapKo(f[b.i])}이 필요해요.` }; },
    fix: () => ({ alt: goal.slice(), sel: null }),
    fixText: (inp) => { const d = goal.map((a, L) => a - inp.alt[L]), moved = d.map((v, L) => (v ? L : -1)).filter((L) => L >= 0); return (moved.length === 1 && Math.abs(d[moved[0]]) === 1 ? `${X(moved[0])} 화분을 한 칸 ${d[moved[0]] > 0 ? "올리면" : "내리면"} 맞아요. ` : "본에 맞게 ") + "옮겨 두었어요. 확정을 눌러요."; },
  })];
  j.done = () => { const moved = sc.slice(0, 7).filter((p) => p.a); return `${title} 정원이 완성됐어요. ` + (moved.length ? `제자리를 떠난 화분은 ${moved.map(nm).join(" ")}${moved.length === 1 ? " 하나예요." : ", " + J(COUNT[moved.length], "이에요.", "예요.")}` : "모든 화분이 제자리예요. 옮기지 않는 것도 답이에요."); };
  j.view = (S) => { const alt = S.phase === "done" ? goal : S.input.alt, p = pots(alt); return { staff: [{ parts: [clef(), sigPart([])].concat(noteParts(sc, sc.map((q) => alt[q.L] || null), { head: "w" })) }], bed: { bed0, pots: p, bridges: bridgesOf(p), labels, guide: guide ? f : null, seed: 0, mode: "pots", sel: S.input.sel } }; };
  j.sound = (S) => { const alt = S.phase === "done" ? goal : S.input.alt; return seqOf(sc.map((p) => ({ L: p.L, a: alt[p.L], o: p.o })), "pot"); };
  j.key = keyOfTonic(tonic, mode); j.goal = goal; j.mode = mode;
};

// ── 이름표: 화분의 이름을 고른다. 글자는 한 번씩만 쓴다 ──
BUILD.name = (j, s) => {
  const t = pitch(s.tonic), tonic = { L: t.L, a: t.a, o: homeOct(t.L) }, sc = scaleOf(tonic), bed0 = midiOf(tonic), q = s.deg - 1, p = sc[q], k = keyOfTonic(tonic);
  const alt = zero(); sc.slice(0, 7).forEach((x) => { alt[x.L] = x.a; });
  const nb = fromStep(stepOf(p) + (p.a < 0 ? -1 : 1)); nb.a = midiOf(p) - midiOf(nb);          // 같은 칸의 이웃 글자 이름
  const plain = { L: p.L, a: 0 }, raw = [{ p, kind: "ok" }, { p: nb, kind: "spell" }, { p: plain, kind: "plain" }];
  const order = shuffled([0, 1, 2], seedNum(s.id)), opts = order.map((x) => nm(raw[x].p)), kinds = order.map((x) => raw[x].kind), okAt = kinds.indexOf("ok");
  const seat = sc.slice(0, 7).findIndex((x) => x.L === nb.L);
  j.card = `${keyName(k)} 정원의 ${ORD[q]} 화분이에요. 이름표를 골라요.`;
  j.steps = [oneStep("choice", "opt", {
    opts, init: () => ({ opt: null }), hint: "글자는 한 번씩만 써요. 보기를 고르고 확정을 눌러요.", ok: (inp) => inp.opt === okAt,
    why: (inp) => kinds[inp.opt] === "spell"
      ? { cause: "spell", text: `${J(nm(nb), "은", "는")} 같은 칸이지만 ${X(nb.L)} 화분은 이미 ${ORD[seat]} 자리에 있어요. 글자는 한 번씩만 써요.` }
      : { cause: "plain", text: `${X(p.L)}의 제자리는 한 칸 ${p.a < 0 ? "오른쪽" : "왼쪽"}이에요. 이 화분은 한 칸 ${p.a < 0 ? "내려와" : "올라와"} 있어요.` },
    fix: () => ({ opt: okAt }), fixText: () => `${ORD[q]} 화분은 ${J(nm(p), "이에요", "예요")}. 골라 두었어요. 확정을 눌러요.`,
  })];
  j.done = () => `${ORD[q]} 화분은 ${J(nm(p), "이에요", "예요")}. ${sc.slice(0, 7).map(nm).join(" ")}, 글자가 한 번씩이에요.`;
  j.view = (S) => { const open = S.phase === "done", pots = scalePots(sc, alt, bed0, open ? -1 : q); return { staff: [{ parts: [clef(), sigPart([])].concat(noteParts(sc, sc.map((x) => x.a || null), { head: "w", hide: (i) => !open && i === q })) }], bed: { bed0, pots, bridges: bridgesOf(pots), labels: true, guide: MAJOR, seed: 0, mode: "none" } }; };
  j.sound = () => seqOf(sc, "pot");
  j.key = k;
};

// ── 모으기: 가락에 자꾸 나오는 표를 표지판으로 모은다 ──
BUILD.gather = (j, s) => {
  const notes = tuneOf(s.tune, s.key), goal = keyState(s.key), start = zero(); (s.start || []).forEach((w) => { const p = pitch(w); start[p.L] = p.a; });
  const bed0 = 60, count = (st) => writeAcc(notes, () => st).filter((a) => a !== null).length, board = (st) => st.filter((a) => a).length, total = (st) => count(st) + board(st);
  const d = Math.sign(s.key), has = (L) => notes.some((n) => n.L === L), odd = (L) => notes.some((n) => n.L === L && n.ch);
  j.card = s.start ? "표지판이 가락과 맞지 않아요. 표가 가장 적어지게 화분을 고쳐요." : `같은 표가 자꾸 나와요. 늘 ${d > 0 ? "올리는" : "내리는"} 화분을 옮겨 표지판에 모아요.`;
  j.steps = [potsStep({
    init: potsInit(start), lock: [], bed0, hint: `지금 악보의 표 ${count(start)}개, 표지판 ${board(start)}개예요. 화분을 옮기면 함께 바뀌어요.`, tell: (st) => `악보의 표 ${count(st)}개, 표지판 ${board(st)}개`,
    ok: (inp) => sameState(inp.alt, goal),
    why: (inp) => {
      const a = inp.alt, flip = a.findIndex((v, L) => v && goal[L] && v !== goal[L]), miss = sigLetters(s.key).find((L) => !a[L]), extra = a.findIndex((v, L) => v && !goal[L]);
      if (flip >= 0) return { cause: "flip", text: `${X(flip)}는 ${goal[flip] > 0 ? "올리는" : "내리는"} 음이에요. 화분을 반대쪽으로 옮겨요.` };
      if (miss !== undefined) return { cause: "miss", text: `${X(miss)}가 나올 때마다 ${J(SG(goal[miss]), "이", "가")} 붙어요. ${X(miss)} 화분을 ${UP(goal[miss])} 표지판에 모아요.` };
      const L = extra, word = a[L] > 0 ? "올리는" : "내리는";
      return { cause: "extra", text: !has(L) ? `${X(L)}는 이 가락에 없어요. 표지판의 표만 하나 늘어요.` : odd(L) ? `${X(L)}는 가끔만 ${word} 음이에요. 표지판에 두면 다른 ${X(L)}에 ♮가 필요해요.` : `${X(L)}는 옮기지 않는 음이에요. 표지판에 두면 ${X(L)}마다 ♮가 필요해요.` };
    },
    fix: () => ({ alt: goal.slice(), sel: null }),
    fixText: () => `표지판에는 ${sigLetters(s.key).map((L) => X(L) + SG(d)).join(" ")}만 두면 돼요. 옮겨 두었어요. 확정을 눌러요.`,
  })];
  j.done = () => { const left = count(goal), t0 = total(start); return `표가 ${t0}개에서 ${total(goal)}개로 줄었어요. 소리는 그대로예요.` + (left ? ` 한 번뿐인 표는 임시표로 남겨요.` : ""); };
  j.status = (S) => { const st = S.phase === "done" ? goal : S.input.alt; return `악보의 표 ${count(st)}개 · 표지판 ${board(st)}개`; };
  j.view = (S) => { const st = S.phase === "done" ? goal : S.input.alt; return { staff: [{ parts: [clef(), sigPart(signsOfState(st))].concat(noteParts(notes, writeAcc(notes, () => st)), [{ t: "end" }]) }], bed: { bed0, pots: statePots(st, bed0), bridges: [], labels: false, guide: null, seed: null, mode: "pots", sel: S.input.sel } }; };
  j.sound = () => seqOf(notes, "note");
  j.key = s.key; j.goal = goal; j.total = total; j.count = count; j.start = start; j.notes = notes;
};

// ── 소리 자리: 동그라미 친 음이 꽃밭의 어느 칸에서 소리 나는가 ──
BUILD.where = (j, s) => {
  const gate = s.to !== undefined, kA = gate ? s.from : s.key, pair = gate ? tunePair(s) : null, A = gate ? pair.A : tuneOf(s.tune, kA), gb = gate ? pair.gb : 0;
  const B = gate ? pair.B : [], notes = A.concat(B), i = s.at - 1, n = notes[i], bed0 = 60;
  const sA = keyState(kA), sB = gate ? keyState(s.to) : sA, sigAt = (bar) => (gate && bar >= gb ? sB : sA), policy = s.policy || "teach";
  const marks = gate ? gateSigns(s.from, s.to, policy) : [], acc = writeAcc(notes, sigAt);
  const x = { acc, sigAt, oldAt: (bar) => (gate && bar >= gb ? sA : null), sigBar: (bar) => (gate && bar >= gb ? gb : 0), sigStep: (L, bar) => { const a = sigAt(bar)[L]; return a ? signStep(L, a) : null; }, nat: () => marks.some((m) => m.sign === 0) };
  const cell = (a) => cellOf(n.L, a, bed0), goal = cell(n.a), sig = sigAt(n.bar)[n.L], old = gate && n.bar >= gb ? sA[n.L] : 0, L = X(n.L);
  const TEXT = {
    carry: () => `임시표는 그 마디에서 끝나요. 다음 마디의 ${L}는 표지판을 따라요.`,
    old: () => (sig === 0 ? `대문을 지나면 새 표지판만 따라요. 앞 표지판의 ${J(XS(n.L, old), "은", "는")} 끝났어요.` : `새 표지판에 ${J(XS(n.L, sig), "이", "가")} 있어요. 대문 뒤의 ${L}는 한 칸 ${UP(sig)}요.`),
    natall: () => `♮가 붙은 글자는 ${list(gateOf(s.from, s.to).back)}뿐이에요. ${J(XS(n.L, sig), "은", "는")} 새 표지판에도 있어요.`,
    oct: () => `표지판의 ${J(SG(sig), "은", "는")} 그 줄의 ${L}만이 아니에요. 높은 ${L}도 낮은 ${L}도 ${UP(sig)}요.`,
    bar: () => "표지판은 마디가 바뀌어도 그대로예요. 다음 표지판이 나올 때까지 닿아요.",
    nokey: () => `표지판에 ${J(XS(n.L, sig), "이", "가")} 있어요. 모든 ${L}를 한 칸 ${UP(sig)}요.`,
    dir: () => (sig > 0 ? "♯은 오른쪽으로 한 칸이에요. 높아지는 쪽이에요." : "♭은 왼쪽으로 한 칸이에요. 낮아지는 쪽이에요."),
    letter: () => `이 음의 글자는 ${L}예요. ${L}의 자리에서 찾아요.`,
  };
  j.card = gate ? "대문을 지났어요. 동그라미 친 음의 소리 자리를 꽃밭에서 골라요." : "표지판을 보고, 동그라미 친 음의 소리 자리를 꽃밭에서 골라요.";
  j.steps = [oneStep("plot", "cell", {
    init: () => ({ cell: null }), hint: "꽃밭의 칸을 고르고 확정을 눌러요.", ok: (inp) => sameCell(inp.cell, goal),
    why: (inp) => { const m = ["carry", "old", "add", "natall", "oct", "bar", "nokey", "dir"].find((w) => { const a = readAt(notes, i, x, w); return a !== n.a && sameCell(inp.cell, cell(a)); }); const c = m === "add" ? "old" : m || "letter"; return { cause: c, text: TEXT[c]() }; },
    fix: () => ({ cell: goal }), fixText: () => `이 음은 ${J(nm(n), "이에요", "예요")}. 칸을 골라 두었어요. 확정을 눌러요.`,
  })];
  j.done = () => `이 음은 ${J(nm(n), "이에요", "예요")}. ` + (gate ? "대문 뒤에는 새 표지판만 따라요." : acc.some((a, q) => a !== null && notes[q].L === n.L && q < i) ? "임시표는 앞 마디에서 끝났어요." : sig ? `표지판의 ${SG(sig)} 하나가 모든 ${L}에 닿아요.` : `${L}는 표지판에 없어요. 제자리예요.`);
  j.view = (S) => {
    const o = { ring: i }, parts = [clef(), sigPart(sigSigns(kA))].concat(noteParts(A, acc, o));
    if (gate) parts.push({ t: "dbar" }, sigPart(marks, { gate: true }), ...noteParts(B, acc.slice(A.length), { ring: i - A.length, i0: A.length }));
    parts.push({ t: "end" });
    return { staff: [{ parts }], bed: { bed0, pots: [], bridges: [], labels: false, guide: null, seed: null, mode: "plot", cursor: S.phase === "done" ? goal : S.input.cell, answer: S.phase === "done" ? nm(n) : "" } };
  };
  j.sound = () => seqOf(notes, "note");
  j.key = gate ? s.to : s.key; j.goalCell = goal; j.target = n; j.notes = notes;
};

// ── 차례 심기: 다음에 옮길 화분을 고르고(차례), 오선의 자리에 심는다(자리) ──
function placeStep(key, have, o = {}) {
  const d = Math.sign(key), L = sigLetters(key)[have], T = signStep(L, d), lo = signLo(d), b0 = bottomStep(), name = X(L) + SG(d);
  const from = have ? signStep(sigLetters(key)[have - 1], d) : b0 + 6;             // 처음 자리: 앞 표가 놓인 높이. 첫 표는 넷째 줄에서 시작한다(F♯의 자리도 B♭의 자리도 아니다)
  const span = `${SG(d)}은 ${posKo(lo)} ${X(mod(lo, 7))}부터 ${posKo(lo + 6)} ${X(mod(lo + 6, 7))}까지에만 심어요.`;
  return Object.assign({
    kind: "staff", ready: always, need: "", init: () => ({ step: from }), lo: b0 - 1, hi: b0 + 9, hint: "▲ ▼ 단추로 자리를 옮기고 확정을 눌러요.",
    ok: (inp) => inp.step === T,
    why: (inp) => (mod(inp.step, 7) !== L ? { cause: "line", text: `그 자리는 ${X(mod(inp.step, 7))}예요. ${X(L)}의 자리를 찾아요.` } : { cause: "octave", text: `글자는 맞아요. ${span}` }),
    fix: () => ({ step: T }), fixText: () => `${J(name, "은", "는")} ${posKo(T)}에 심어요. 옮겨 두었어요. 확정을 눌러요.`, target: T, name,
  }, o);
}
BUILD.order = (j, s) => {
  const d = Math.sign(s.key), all7 = sigLetters(7 * d), opp = sigLetters(-7 * d), L = all7[s.have], st0 = keyState(d * s.have), st1 = keyState(d * (s.have + 1)), bed0 = bedFor(st0, st1);
  const word = d > 0 ? "올릴" : "내릴", done = d > 0 ? "올렸" : "내렸", name = X(L) + SG(d), chain = `${SG(d)}은 ${list(all7)} 차례로 늘어요.`;
  j.card = s.final ? `${SG(d)} 표지판의 ${ORD[s.have]} 표를 심을 차례예요. 어느 화분일까요?` : `${keyName(d * s.have)}에서 ${d > 0 ? "다섯째" : "넷째"} 화분으로 가면 ${J(keyName(d * (s.have + 1)), "이에요", "예요")}. 새로 ${word} 화분을 골라요.`;
  j.steps = [oneStep("pick", "sel", {
    init: () => ({ sel: null }), hint: `새로 ${word} 화분을 고르고 확정을 눌러요.`, ok: (inp) => inp.sel === L,
    why: (inp) => (st0[inp.sel] ? { cause: "have", text: `${X(inp.sel)}는 이미 ${done}어요. 아직 제자리인 화분에서 골라요.` } : inp.sel === opp[s.have] ? { cause: "reverse", text: `${list(opp.slice(0, s.have + 1))}${s.have ? "는" : "부터 세는 것은"} ${SG(-d)} 차례예요. ${chain}` } : { cause: "order", text: `${X(inp.sel)}는 아직 차례가 아니에요. ${chain}` }),
    fix: () => ({ sel: L }), fixText: () => `${ORD[s.have]} 표는 ${J(name, "이에요", "예요")}. 골라 두었어요. 확정을 눌러요.`,
    pass: `${J(name, "이", "가")} ${ORD[s.have]} 표예요. 이제 오선의 자리에 심어요.`,
  })];
  if (s.place) j.steps.push(placeStep(s.key, s.have));
  j.done = () => `${J(name, "이", "가")} ${ORD[s.have]} 표예요. ${keyName(d * (s.have + 1))}의 ${d > 0 ? "일곱째" : "넷째"} 음이에요.`;
  j.view = (S) => {
    const placing = S.si === 1 && S.phase !== "done", open = S.phase === "done", signs = sigSigns(d * (s.have + (open ? 1 : 0)));
    if (placing) signs.push({ L, sign: d, step: S.input.step, ghost: true });
    const st = open || placing ? st1 : st0;
    return { staff: [{ parts: [clef(), sigPart(signs, { ask: !open && !placing, wide: true })] }], bed: { bed0, pots: statePots(st, bed0), bridges: [], labels: false, guide: null, seed: null, mode: placing || open ? "none" : "pick", sel: open || placing ? L : S.input.sel } };
  };
  j.sound = (S) => seqOf(keyScale(d * (s.have + (S.phase === "done" ? 1 : 0))), "none");
  j.key = d * (s.have + 1);
};
BUILD.place = (j, s) => {
  const d = Math.sign(s.key), L = sigLetters(s.key)[s.have], st1 = keyState(d * (s.have + 1)), bed0 = bedFor(st1), st = placeStep(s.key, s.have);
  j.card = `${J(st.name, "을", "를")} 표지판에 심어요. 오선의 어느 자리일까요?`;
  j.steps = [st];
  j.done = () => `${J(st.name, "은", "는")} ${J(posKo(st.target), "이에요", "예요")}. 표지판의 ${ORD[s.have]} 표예요.`;
  j.view = (S) => { const open = S.phase === "done", signs = sigSigns(d * (s.have + (open ? 1 : 0))); if (!open) signs.push({ L, sign: d, step: S.input.step, ghost: true }); return { staff: [{ parts: [clef(), sigPart(signs, { wide: true })] }], bed: { bed0, pots: statePots(st1, bed0), bridges: [], labels: false, guide: null, seed: null, mode: "none", sel: L } }; };
  j.sound = () => seqOf(keyScale(d * (s.have + 1)), "none");
  j.key = d * (s.have + 1);
};

// ── 알아보기: 표지판(과 가락)을 보고 으뜸음 화분에 씨앗을 심는다 ──
BUILD.find = (j, s) => {
  const k = s.key, mode = s.mode, st = keyState(k), bed0 = bedFor(st), T = tonicOf(k, mode), other = tonicOf(k, mode === "major" ? "minor" : "major"), f = FORMULA[mode];
  const sig = sigLetters(k), last = sig.length ? sig[sig.length - 1] : -1, notes = s.tune ? tuneOf(s.tune, k, mode) : [], end = notes.length ? notes[notes.length - 1] : null, pn = (L) => nm({ L, a: st[L] });
  const walk = (L) => { const sc = []; for (let i = 0; i < 8; i++) { const p = fromStep(28 + L + i); p.a = st[p.L]; sc.push(p); } return sc; };   // 그 화분에서 시작해 표지판대로 여덟 음
  j.card = s.tune ? "가락이 끝나는 음을 살펴요. 으뜸음 화분에 씨앗을 심어요." : `이 표지판을 쓰는 ${MODE_KO[mode]}의 으뜸음 화분에 씨앗을 심어요.`;
  j.steps = [oneStep("pick", "sel", {
    init: () => ({ sel: null }), hint: "화분을 고르면 씨앗이 놓여요. 확정을 눌러요.", ok: (inp) => inp.sel === T.L,
    why: (inp) => {
      const L = inp.sel;
      if (L === other.L) return { cause: "rel", text: end ? `${J(pn(L), "은", "는")} 같은 표지판을 쓰는 ${MODE_KO[mode === "major" ? "minor" : "major"]}의 으뜸음이에요. 가락이 끝나는 음을 봐요.` : `${J(pn(L), "은", "는")} 같은 표지판을 쓰는 ${MODE_KO[mode === "major" ? "minor" : "major"]}의 으뜸음이에요. ${MODE_KO[mode]}의 으뜸음을 찾아요.` };
      if (end) return { cause: "end", text: `이 가락은 ${J(nm(end), "으로", "로")} 끝나요. 끝나는 음의 화분에 씨앗을 심어요.` };
      if (L === last && mode === "major") return k > 0 ? { cause: "last", text: `${J(pn(L), "은", "는")} 마지막 ♯이에요. 마지막 ♯은 일곱째 음이고 으뜸음은 그 한 칸 위예요.` } : { cause: "lastflat", text: `${J(pn(L), "은", "는")} 마지막 ♭이에요. 마지막 ♭은 넷째 음이에요. 넷째에서 거꾸로 세어요.` };
      const w = walk(L), q = w.slice(0, 7).findIndex((p, i) => midiOf(w[i + 1]) - midiOf(p) !== f[i]);
      return { cause: "pattern", text: `${pn(L)}에서 시작하면 ${ORD[q]} 다리가 ${gapMark(midiOf(w[q + 1]) - midiOf(w[q]))}이에요. ${mode === "major" ? "장음계" : "자연단음계"}는 거기가 ${gapMark(f[q])}이에요.` };
    },
    fix: () => ({ sel: T.L }), fixText: () => `으뜸음은 ${J(nm(T), "이에요", "예요")}. 씨앗을 놓아 두었어요. 확정을 눌러요.`,
  })];
  j.done = () => {
    const name = keyName(k, mode);
    if (mode === "minor") return `${J(name, "이에요", "예요")}. ${J(keyName(k), "과", "와")} 표지판이 같은 나란한조예요.`;
    if (k > 0) return `${J(name, "이에요", "예요")}. 마지막 ♯ ${pn(last)}의 한 칸 위가 으뜸음이에요.`;
    if (k < -1) return `${J(name, "이에요", "예요")}. 끝에서 둘째 ♭이 으뜸음이에요.`;
    return k ? `${J(name, "이에요", "예요")}. 마지막 ♭ ${pn(last)}이 넷째 음이에요.` : `${J(name, "이에요", "예요")}. 표지판이 비어 있어요.`;
  };
  j.view = (S) => {
    const sel = S.phase === "done" ? T.L : S.input.sel, pots = statePots(st, bed0), parts = [clef(), sigPart(sigSigns(k), { wide: !notes.length })].concat(noteParts(notes, null));
    if (notes.length) parts.push({ t: "end" });
    return { staff: [{ parts }], bed: { bed0, pots, bridges: [], labels: false, guide: null, seed: sel === null ? null : pots[sel].pos, mode: "pick", sel } };
  };
  j.sound = (S) => (notes.length ? seqOf(notes, "note") : S.phase === "done" ? seqOf(keyScale(k, mode), "none") : S.input.sel === null ? [] : seqOf(walk(S.input.sel), "none"));
  j.key = k; j.mode = mode; j.tonicL = T.L;
};

// ── 대문: 앞 정원의 화분을 새 정원의 자리로 옮긴다(조바꿈) ──
function gateWhy(a0, goal, to) {
  return (inp) => {
    const a = inp.alt, name = keyName(to), stay = a.findIndex((v, L) => v && !goal[L] && a0[L]), lost = a.findIndex((v, L) => goal[L] && a0[L] === goal[L] && v !== goal[L]), fresh = a.findIndex((v, L) => goal[L] && v !== goal[L]);
    if (stay >= 0) return { cause: "stay", text: `${name}에는 ${J(XS(stay, a0[stay]), "이", "가")} 없어요. ${X(stay)} 화분을 제자리로 돌려요.` };
    if (lost >= 0) return { cause: "lost", text: `${J(XS(lost, goal[lost]), "은", "는")} ${name}에도 있어요. 그대로 둬요.` };
    if (fresh >= 0) return { cause: "fresh", text: `${name}에는 ${J(XS(fresh, goal[fresh]), "이", "가")} 필요해요. ${X(fresh)} 화분을 한 칸 ${UP(goal[fresh])}요.` };
    const stray = a.findIndex((v, L) => v && !goal[L]);
    return { cause: "stray", text: `${X(stray)}는 ${name}에서 제자리예요. 화분을 돌려 놓아요.` };
  };
}
BUILD.gate = (j, s) => {
  const a0 = keyState(s.from), goal = keyState(s.to), bed0 = bedFor(a0, goal), { A, B } = tunePair(s), policy = s.policy || "teach", g = gateOf(s.from, s.to);
  const part = (t, Ls, a) => (Ls.length ? `${t} ${Ls.map((L) => X(L) + (a ? SG(a[L]) : "")).join(" ")}` : "");
  j.card = `${keyName(s.from)} 정원에서 ${keyName(s.to)} 정원으로 들어가요. 화분을 새 정원에 맞게 옮겨요.`;
  j.steps = [potsStep({ init: potsInit(a0), lock: [], bed0, hint: "돌아갈 화분, 그대로 둘 화분, 새로 옮길 화분을 가려요.", ok: (inp) => sameState(inp.alt, goal), why: gateWhy(a0, goal, s.to), fix: () => ({ alt: goal.slice(), sel: null }), fixText: () => `${keyName(s.to)}의 자리로 옮겨 두었어요. 확정을 눌러요.` })];
  j.done = () => [part("제자리로", g.back.concat(g.flip)), part("그대로", g.keep, goal), part("새로", g.fresh.concat(g.flip), goal)].filter(Boolean).join(" · ") + ". " + (g.back.length ? "대문의 ♮는 돌아간 화분을 알려요." : "돌아간 화분이 없어 ♮도 없어요.");
  j.view = (S) => {
    const open = S.phase === "done", st = open ? goal : S.input.alt;
    const parts = [clef(), sigPart(sigSigns(s.from))].concat(noteParts(A, null), [{ t: "dbar" }, sigPart(open ? gateSigns(s.from, s.to, policy) : [], { gate: true, ask: !open })], noteParts(B, null, { i0: A.length }), [{ t: "end" }]);
    return { staff: [{ parts }], bed: { bed0, pots: statePots(st, bed0), bridges: [], labels: false, guide: null, seed: null, mode: "pots", sel: S.input.sel } };
  };
  j.sound = () => seqOf(A.concat(B), "note");
  j.key = s.to; j.goal = goal; j.a0 = a0;
};

// ── 가르기: 조바꿈인가 조옮김인가(고르기) ──
BUILD.sort = (j, s) => {
  const move = s.truth === "move", A = move ? tuneOf(s.tune, s.from, "major", s.sh === undefined ? null : s.sh) : tunePair(s).A, mv = moveOf(s.from, s.to, s.up !== false);
  const B = move ? moveTune(A, mv) : tunePair(s).B, okAt = move ? 1 : 0;
  const say = move ? "가락은 그대로이고 높이만 통째로 달라졌어요. 조옮김이에요." : "한 곡 안에서 대문을 지나며 조가 달라졌어요. 조바꿈이에요.";
  j.card = move ? `노래가 ${s.up === false ? "높아서" : "낮아서"} 가락 전체를 다른 높이로 다시 적었어요. 무엇이라고 할까요?` : "노래 중간에 대문이 있고 거기서부터 표지판이 달라져요. 무엇이라고 할까요?";
  j.steps = [oneStep("choice", "opt", { opts: ["조바꿈", "조옮김"], init: () => ({ opt: null }), hint: "악보를 살펴보고 골라요.", ok: (inp) => inp.opt === okAt, why: () => ({ cause: "kind", text: say }), fix: () => ({ opt: okAt }), fixText: () => `${move ? "조옮김" : "조바꿈"}이에요. 골라 두었어요. 확정을 눌러요.` })];
  j.done = () => say;
  j.view = () => {
    const st = keyState(s.to), bed0 = bedFor(st), bed = { bed0, pots: statePots(st, bed0), bridges: [], labels: false, guide: null, seed: null, mode: "none" };
    if (move) return { staff: [{ label: "원래 가락", parts: [clef(), sigPart(sigSigns(s.from))].concat(noteParts(A, null), [{ t: "end" }]) }, { label: "옮긴 가락", parts: [clef(), sigPart(sigSigns(s.to))].concat(noteParts(B, null, { i0: A.length }), [{ t: "end" }]) }], bed };
    return { staff: [{ parts: [clef(), sigPart(sigSigns(s.from))].concat(noteParts(A, null), [{ t: "dbar" }, sigPart(gateSigns(s.from, s.to, s.policy || "teach"), { gate: true })], noteParts(B, null, { i0: A.length }), [{ t: "end" }]) }], bed };
  };
  j.sound = () => seqOf(A.concat(B), "note");
  j.key = null;
};

// ── 이사: 가락을 통째로 옮겨 심는다(조옮김). 씨앗 → 표지판 → 음표 ──
BUILD.move = (j, s) => {
  const up = s.up !== false, mv = moveOf(s.from, s.to, up), A = tuneOf(s.tune, s.from, "major", s.sh === undefined ? null : s.sh), B = moveTune(A, mv), a0 = keyState(s.from), goal = keyState(s.to), bed0 = bedFor(a0, goal);
  const tA = tonicOf(s.from), tB = tonicOf(s.to), cA = cellOf(tA.L, tA.a, bed0), cB = cellOf(tB.L, tB.a, bed0), n = Math.abs(mv.semis), d = Math.abs(mv.steps), way = up ? "위" : "아래", side = up ? "오른쪽" : "왼쪽";
  const i = (s.at || 1) - 1, T = stepOf(B[i]), from = stepOf(A[i]), b0 = bottomStep(), has = (w) => s.steps.includes(w);
  if (B.some((p) => posOf(stepOf(p)) < STAFF_LO || posOf(stepOf(p)) > STAFF_HI)) throw new Error("옮긴 가락이 오선에 들어가지 않는다: " + s.id);
  if (up ? cB < cA : cB > cA) throw new Error("씨앗이 한 창 안에서 옮겨지지 않는다: " + s.id);
  const make = {
    seed: () => oneStep("plot", "cell", {
      card: `가락 전체를 ${NUM[n]} 칸 ${way}로 옮겨 심어요. 으뜸음 씨앗이 갈 칸을 골라요.`, init: () => ({ cell: null }), hint: `씨앗은 지금 ${nm(tA)}에 있어요. 검은 칸도 한 칸이에요.`, ok: (inp) => inp.cell === cB,
      why: (inp) => ((inp.cell - cA) * (cB - cA) <= 0 ? { cause: "away", text: `${way}로 옮겨요. 꽃밭에서는 ${side}이에요.` } : { cause: "far", text: `${nm(tA)}에서 ${NUM[n]} 칸을 하나씩 세어요. 검은 칸도 한 칸이에요.` }),
      fix: () => ({ cell: cB }), fixText: () => `${NUM[n]} 칸 ${way}는 ${J(nm(tB), "이에요", "예요")}. 골라 두었어요. 확정을 눌러요.`, pass: `새 으뜸음은 ${J(nm(tB), "이에요", "예요")}. 모든 음이 같은 만큼 옮겨져요.`,
    }),
    key: () => potsStep({ card: `새 으뜸음은 ${J(nm(tB), "이에요", "예요")}. ${keyName(s.to)} 정원에 맞게 화분을 옮겨요.`, init: potsInit(a0), lock: [], bed0, hint: "새 정원의 표지판에 맞게 화분을 옮겨요.", ok: (inp) => sameState(inp.alt, goal), why: gateWhy(a0, goal, s.to), fix: () => ({ alt: goal.slice(), sel: null }), fixText: () => `${keyName(s.to)}의 자리로 옮겨 두었어요. 확정을 눌러요.`, pass: `${keyName(s.to)} 표지판이 섰어요.` }),
    note: () => ({
      kind: "staff", ready: always, need: "", card: "다른 음은 모두 옮겨 심었어요. 빈 자리의 음도 같은 만큼 옮겨요.", init: () => ({ step: from }), lo: b0 + STAFF_LO, hi: b0 + STAFF_HI, hint: s.final ? "다른 음들이 얼마나 옮겨졌는지 살펴요." : `다른 음은 모두 오선에서 ${NUM[d]} 계단 ${up ? "올라갔어요" : "내려갔어요"}.`,
      ok: (inp) => inp.step === T,
      why: (inp) => (inp.step === from ? { cause: "stayed", text: `이 음은 아직 옮기지 않았어요. 다른 음처럼 ${NUM[d]} 계단 ${up ? "올려요" : "내려요"}.` } : (inp.step - from) * (T - from) < 0 ? { cause: "back", text: `다른 음은 모두 ${way}로 갔어요. 이 음도 ${way}로 옮겨요.` } : { cause: "shift", text: `다른 음은 모두 ${NUM[d]} 계단씩 옮겼어요. 이 음도 같은 만큼 옮겨요.` }),
      fix: () => ({ step: T }), fixText: () => `${NUM[d]} 계단 ${way}는 ${J(nm(B[i]), "이에요", "예요")}. 옮겨 두었어요. 확정을 눌러요.`,
    }),
  };
  j.steps = s.steps.map((w) => Object.assign(make[w](), { name: w }));
  j.card = j.steps[0].card;
  j.done = () => `같은 가락이 ${keyName(s.from)}에서 ${J(keyName(s.to), "으로", "로")} 옮겨졌어요. 음 사이의 간격은 그대로예요.`;
  j.view = (S) => {
    const open = S.phase === "done", now = open ? "" : j.steps[S.si].name, at = (w) => s.steps.indexOf(w), passed = (w) => open || !has(w) || S.si > at(w);
    const sigOn = passed("seed") && passed("key"), notesOn = sigOn, st = now === "key" ? S.input.alt : sigOn ? goal : a0;
    const right = [clef(), sigPart(sigOn ? sigSigns(s.to) : [], { ask: !sigOn })];
    if (notesOn) right.push(...noteParts(B, null, { i0: A.length, ghost: now === "note" ? i : -1, ghostStep: now === "note" ? S.input.step : 0 }));
    right.push({ t: "end" });
    const bed = { bed0, pots: statePots(st, bed0), bridges: [], labels: false, guide: null, seed: passed("seed") ? cB : null, seed0: cA, mode: now === "seed" ? "plot" : now === "key" ? "pots" : "none", cursor: now === "seed" ? S.input.cell : null, sel: now === "key" ? S.input.sel : null };
    return { staff: [{ label: "원래 가락", parts: [clef(), sigPart(sigSigns(s.from))].concat(noteParts(A, null, { ring: has("note") && !open ? i : -1 }), [{ t: "end" }]) }, { label: "옮긴 가락", parts: right }], bed };
  };
  j.sound = (S) => (S.phase === "done" ? seqOf(A.concat(B), "note") : seqOf(A, "note"));
  j.key = s.to; j.goal = goal; j.a0 = a0; j.cells = [cA, cB]; j.mv = mv;
};

// ── 일감 만들기 ──
function seedNum(id) { let h = 2166136261; for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffled(arr, seed) { const r = rng(seed), a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const q = Math.floor(r() * (i + 1)); [a[i], a[q]] = [a[q], a[i]]; } return a; }
function jobOf(seed) {
  const j = { id: seed.id, ask: seed.ask, seed, final: !!seed.final };
  BUILD[seed.ask](j, seed);
  j.steps.forEach((st) => { if (!st.card) st.card = j.card; });
  return j;
}

// ── 까닭의 갈래: 기록 화면과 복습이 쓴다 ──
const CAUSE_KIND = {
  count: "gap", gap: "gap", spell: "spell", plain: "spell",
  miss: "scope", extra: "scope", flip: "scope", oct: "scope", bar: "scope", nokey: "scope", carry: "scope", dir: "scope", letter: "scope",
  have: "order", reverse: "order", order: "order", line: "place", octave: "place",
  last: "find", lastflat: "find", rel: "find", end: "find", pattern: "find",
  stay: "change", lost: "change", fresh: "change", stray: "change", old: "change", natall: "change",
  kind: "move", far: "move", away: "move", stayed: "move", shift: "move", back: "move",
};
const KIND_KO = { gap: "간격", spell: "음이름", scope: "적용 범위", order: "조표 차례", place: "오선의 자리", find: "조 알아보기", change: "조바꿈", move: "조옮김" };

// ── 흐름: (일감, 상태, 입력) → 바뀔 값만 돌려준다. 화면 없이 일감을 끝까지 흉내 낼 수 있다 ──
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const F = {
  open(job) { const st = job.steps[0]; return { si: 0, tries: 0, helped: false, phase: "ask", input: st.init(), msg: { tone: "", text: st.hint }, causes: [] }; },
  sel(job, S, L) {                                                               // 화분 고르기(화분 옮기기와 화분 고르기 단계)
    const st = job.steps[S.si];
    if (S.phase !== "ask" || (st.kind !== "pots" && st.kind !== "pick")) return {};
    return { input: Object.assign({}, S.input, { sel: L }) };
  },
  nudge(job, S, d) {                                                             // ♭ ♯ 단추: 고른 화분을 한 칸 옮긴다
    const st = job.steps[S.si], inp = S.input;
    if (S.phase !== "ask" || st.kind !== "pots") return {};
    if (inp.sel === null) return { msg: { tone: "warn", text: "화분을 먼저 골라요." } };
    if (st.lock.includes(inp.sel)) return { msg: { tone: "warn", text: "씨앗이 놓인 화분은 움직이지 않아요." } };
    const v = inp.alt[inp.sel] + d, pos = st.bed0 === undefined ? 6 : 60 + NAT[inp.sel] + v - st.bed0;
    if (Math.abs(v) > 1) return { msg: { tone: "warn", text: "제자리에서 한 칸까지만 옮길 수 있어요." } };
    if (pos < 0 || pos > 12) return { msg: { tone: "warn", text: "꽃밭 밖으로는 옮길 수 없어요." } };
    const alt = inp.alt.slice(); alt[inp.sel] = v;
    return { input: { alt, sel: inp.sel }, msg: { tone: "", text: `${nm({ L: inp.sel, a: inp.alt[inp.sel] })} → ${nm({ L: inp.sel, a: v })}` + (st.tell ? " · " + st.tell(alt) : "") } };
  },
  cell(job, S, c, by = false) {                                                  // 칸 고르기: 바로 누르거나 ◀ ▶ 로 한 칸씩
    const st = job.steps[S.si];
    if (S.phase !== "ask" || st.kind !== "plot") return {};
    return { input: { cell: clamp(by ? (S.input.cell === null ? 6 : S.input.cell + c) : c, 0, 12) } };
  },
  step(job, S, v, by = false) {                                                  // 오선 자리: ▲ ▼ 로 한 계단씩
    const st = job.steps[S.si];
    if (S.phase !== "ask" || st.kind !== "staff") return {};
    return { input: { step: clamp(by ? S.input.step + v : v, st.lo, st.hi) } };
  },
  opt(job, S, i) { const st = job.steps[S.si]; return S.phase === "ask" && st.kind === "choice" ? { input: { opt: i } } : {}; },
  confirm(job, S) {                                                              // 채점은 여기서만 한다
    const st = job.steps[S.si];
    if (S.phase !== "ask") return {};
    if (!st.ready(S.input)) return { msg: { tone: "warn", text: st.need } };
    if (st.ok(S.input)) {
      if (S.si === job.steps.length - 1) return { phase: "done", msg: { tone: "good", text: job.done() } };
      const nx = job.steps[S.si + 1];
      return { si: S.si + 1, tries: 0, input: nx.init(), msg: { tone: "good", text: st.pass || nx.hint } };
    }
    const w = st.why(S.input), causes = S.causes.concat(w.cause);
    if (S.tries === 0) return { tries: 1, helped: true, causes, msg: { tone: "bad", text: w.text } };       // 1차: 까닭만 말한다
    return { tries: S.tries + 1, helped: true, causes, input: st.fix(), msg: { tone: "warn", text: st.fixText(S.input) } };   // 2차: 고쳐 두고 확정을 기다린다
  },
};

// ── 복습 출제: 작성한 씨앗과 같은 검사를 통과한 새 일감 ──
const KIND_FROM = { gap: 1, spell: 2, scope: 3, order: 4, place: 4, find: 5, change: 6, move: 7 };   // 그 갈래를 복습에 낼 수 있게 되는 때: 끝낸 정원의 수
const poolOf = (reach) => (reach <= 1 ? [0] : reach <= 3 ? [-2, -1, 0, 1, 2] : reach <= 7 ? [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5] : KEYS);   // 이미 만난 조만 쓴다
const txt = (p) => LETTERS[p.L] + (p.a > 0 ? "#" : p.a < 0 ? "b" : "");

// ── 출제 검사: 씨앗 하나가 일감으로 쓸 만한가. 문제를 글로 돌려준다(없으면 빈 배열) ──
function inputsOf(st) {                                                           // 그 단계에서 낼 수 있는 답 전부
  if (st.kind === "choice") return st.opts.map((_, i) => ({ opt: i }));
  if (st.kind === "plot") return Array.from({ length: 13 }, (_, c) => ({ cell: c }));
  if (st.kind === "staff") return Array.from({ length: st.hi - st.lo + 1 }, (_, i) => ({ step: st.lo + i }));
  if (st.kind === "pick") return [0, 1, 2, 3, 4, 5, 6].map((L) => ({ sel: L }));
  const base = st.init().alt, free = [0, 1, 2, 3, 4, 5, 6].filter((L) => !st.lock.includes(L)), res = [];
  const rec = (i, alt) => { if (i === free.length) { res.push({ alt: alt.slice(), sel: null }); return; } for (const v of [-1, 0, 1]) { const pos = st.bed0 === undefined ? 6 : 60 + NAT[free[i]] + v - st.bed0; if (pos < 0 || pos > 12) continue; alt[free[i]] = v; rec(i + 1, alt); } };
  rec(0, base.slice());
  return res;
}
const SEED_FIELDS = new Set(["id", "ask", "tonic", "at", "start", "guide", "labels", "mode", "deg", "key", "tune",
  "tune2", "have", "place", "from", "to", "up", "sh", "steps", "truth", "policy", "final"]);

function seedProblems(seed) {
  if (!seed || typeof seed !== "object") return ["씨앗 자료가 비어 있다"];
  const forbidden = Object.keys(seed).find((field) => !SEED_FIELDS.has(field));
  if (forbidden) return ["허용하지 않는 씨앗 항목: " + forbidden];
  try {
    return inspectSeed(seed, jobOf(seed));
  } catch (error) {
    return ["일감을 만들 수 없다: " + error.message];
  }
}

function inspectSeed(seed, job) {
  const bad = [];
  const say = (problem) => bad.push(problem);
  const text = (message) => {
    if (!message || /undefined|NaN|null|\[object/.test(message)) say("문구에 빈 값: " + message);
    else if (message.length > 60) say("문구가 60자를 넘는다: " + message);
    else if (message.includes("병행조")) say("허용하지 않는 용어: " + message);
  };
  const emptyFinal = seed.id === "d0-07" && seed.final === true && seed.ask === "grow" && seed.tonic === "C";
  let S = F.open(job);
  text(job.card);
  for (let i = 0; i < job.steps.length; i++) {
    const st = job.steps[i], all = inputsOf(st), v = job.view(S);
    text(st.card); text(st.hint);
    if (!st.ok(st.fix())) say(i + ": 고쳐 준 답이 정답이 아니다");
    if (st.ok(st.init()) && !emptyFinal) say(i + ": 손대지 않아도 정답이다");
    if (!v.bed.pots.every((p) => p.pos >= 0 && p.pos <= 12)) say(i + ": 화분이 꽃밭 밖에 있다");
    if (!v.staff.every((row) => row.parts.filter((p) => p.t === "note").every((p) => posOf(p.step) >= STAFF_LO && posOf(p.step) <= STAFF_HI))) say(i + ": 음표가 오선 창 밖에 있다");
    const acc = all.filter((inp) => st.ok(inp)).length;
    if (!(acc === 1 || (st.kind === "plot" && acc === 2 && st.ok({ cell: 0 }) && st.ok({ cell: 12 })))) say(i + ": 받아들이는 답이 하나가 아니다(" + acc + ")");
    for (const inp of all) { if (st.ok(inp)) continue; const w = st.why(inp); if (!w || !CAUSE_KIND[w.cause]) say(i + ": 까닭이 없는 답 " + JSON.stringify(inp)); else text(w.text); }
    text(st.fixText(st.init()));
    S = Object.assign({}, S, { input: st.fix() }, F.confirm(job, Object.assign({}, S, { input: st.fix() })));
  }
  if (S.phase !== "done") say("바른 답으로 끝나지 않는다"); else text(job.done());
  if (!job.sound(S).every((x) => x.midi >= 48 && x.midi <= 96)) say("소리가 범위 밖이다");
  if (seed.ask === "gather") {
    let best = Infinity, n = 0, at = null;
    for (let m = 0; m < 2187; m++) { const st = [0, 1, 2, 3, 4, 5, 6].map((L) => (Math.floor(m / 3 ** L) % 3) - 1), t = job.total(st); if (t < best) { best = t; n = 1; at = st; } else if (t === best) n++; }
    if (n !== 1 || !sameState(at, job.goal)) say("표가 가장 적은 표지판이 정답 하나가 아니다");
    if (!(job.total(job.start) > job.total(job.goal))) say("모아도 표가 줄지 않는다");
    if (!sigLetters(seed.key).every((L) => job.notes.filter((x) => x.L === L && !x.ch).length >= 2)) say("조표의 글자가 두 번 이상 나오지 않는다");
  }
  if (seed.ask === "where") {
    const n = job.target, oldA = seed.to !== undefined ? keyState(seed.from)[n.L] : null;
    const cell = mod(NAT[n.L] + (oldA !== null ? (oldA !== n.a ? oldA : 0) : n.a ? 0 : 1), 12);
    const w = job.steps[0].why({ cell });
    if (job.steps[0].ok({ cell })) say("겨누는 오개념의 칸이 바른 칸과 같다");
    if (!(oldA !== null ? ["old", "natall"] : ["oct", "bar", "nokey", "carry"]).includes(w.cause)) say("겨누는 오개념이 없다(" + w.cause + ")");   // 대문 뒤에서는 조바꿈의 오개념을, 그 밖에서는 적용 범위의 오개념을 겨눈다
  }
  if (seed.ask === "find" && seed.tune) {
    const t = tuneOf(seed.tune, seed.key, seed.mode);
    if (t[t.length - 1].L !== job.tonicL) say("가락이 으뜸음으로 끝나지 않는다");
    if (seed.mode === "major" && t[0].L === tonicOf(seed.key, "minor").L) say("첫 음이 나란한조의 으뜸음이다");
  }
  if (seed.ask === "move" && !(job.cells[0] !== job.cells[1] && job.mv.steps !== 0)) say("씨앗이 옮겨지지 않는다");
  if (seed.ask === "grow" && job.key === null) say("통상 조의 음계가 아니다");
  return bad;
}

// ── 후보 만들기: 갈래마다 씨앗 하나를 무작위로 짓는다. 쓸 수 없으면 null ──
const MAKE = {
  gap(keys, pick, R) {
    const k = pick(keys), t = tonicOf(k);
    if (R() < 0.4) return { ask: "gap", tonic: txt(t), at: 1 + Math.floor(R() * 7) };
    const goal = keyState(k), L = pick([0, 1, 2, 3, 4, 5, 6].filter((x) => x !== t.L)), st = goal.slice();
    st[L] = pick([-1, 0, 1].filter((x) => x !== goal[L]));                         // 화분 하나만 자리를 벗어나게 한다
    return { ask: "grow", tonic: txt(t), start: st.map((a, x) => (a && x !== t.L ? txt({ L: x, a }) : null)).filter(Boolean), guide: false };
  },
  spell(keys, pick) {
    const k = pick(keys.filter((x) => x)); if (k === undefined) return null;
    const degs = [2, 3, 4, 5, 6, 7].filter((d) => keyScale(k)[d - 1].a);
    return { ask: "name", tonic: txt(tonicOf(k)), deg: pick(degs) };
  },
  scope(keys, pick, R) {
    const k = pick(keys.filter((x) => x)); if (k === undefined) return null;
    const tune = pick(BARS) + " | " + pick(ENDS);
    return R() < 0.6 ? { ask: "where", key: k, tune, at: 1 + Math.floor(R() * 8) } : { ask: "gather", key: k, tune };
  },
  order(keys, pick) { const k = pick(keys.filter((x) => x)); return k === undefined ? null : { ask: "order", key: k, have: Math.abs(k) - 1 }; },
  place(keys, pick) { const k = pick(keys.filter((x) => x)); return k === undefined ? null : { ask: "place", key: k, have: Math.abs(k) - 1 }; },
  find(keys, pick, R) {
    const s = { ask: "find", key: pick(keys), mode: R() < 0.5 ? "major" : "minor" };
    if (R() < 0.4) s.tune = pick(BARS) + " | " + pick(ENDS);
    return s;
  },
  change(keys, pick, R) {
    const a = pick(keys), b = pick(keys.filter((x) => x !== a && Math.abs(x - a) <= 3)); if (b === undefined) return null;
    const s = { ask: R() < 0.5 ? "gate" : "where", from: a, to: b, tune: pick(BARS), tune2: pick(ENDS) };
    if (s.ask === "where") s.at = 5 + Math.floor(R() * 4);                          // 대문 뒤의 음만 묻는다
    return s;
  },
  move(keys, pick, R) {
    const a = pick(keys), b = pick(keys.filter((x) => x !== a && Math.abs(x - a) <= 2)); if (b === undefined) return null;
    const up = R() < 0.5, tune = pick(BARS), form = pick(["sortMove", "sortGate", "seed", "note", "seedKey", "all"]);   // 표지판 단계만 있는 이사는 내지 않는다(그 까닭은 조바꿈 갈래다)
    if (form === "sortMove") return { ask: "sort", truth: "move", from: a, to: b, up, tune };
    if (form === "sortGate") return { ask: "sort", truth: "gate", from: a, to: b, tune, tune2: pick(ENDS) };
    const steps = { seed: ["seed"], note: ["note"], seedKey: ["seed", "key"], all: ["seed", "key", "note"] }[form], s = { ask: "move", from: a, to: b, up, tune, steps };
    if (steps.includes("note")) s.at = 1 + Math.floor(R() * 4);
    return s;
  },
};

// ── 복습 한 벌: 지정한 난수 씨앗에서 재현되는 세 건과 직접 생성된 수 ──
const sameSeed = (s) => JSON.stringify(Object.keys(s).filter((k) => k !== "id" && k !== "final").sort().map((k) => [k, s[k]]));
const REVIEW_ASKS = {
  gap: ["gap", "grow"], spell: ["name"], scope: ["gather", "where"], order: ["order"],
  place: ["place", "order"], find: ["find"], change: ["gate", "where"], move: ["sort", "move"],
};

function matchesReviewKind(seed, kind) {
  if (seed.ask === "where") return kind === (seed.to === undefined ? "scope" : "change");
  if (kind === "place" && seed.ask === "order") return !!seed.place;
  if (seed.id === "d0-07") return false;
  return REVIEW_ASKS[kind].includes(seed.ask);
}
function reviewOf(kind, reach, seed, want = 3, tries = 80) {
  if (!Object.hasOwn(KIND_FROM, kind) || reach < KIND_FROM[kind]) return { seeds: [], tried: 0, generated: 0 };
  const authored = new Set(DAYS.flatMap((d) => d.jobs.map(sameSeed)));
  const R = rng(seed), keys = poolOf(reach), pick = (arr) => arr[Math.floor(R() * arr.length)], seeds = [], seen = new Set();
  let tried = 0;
  while (seeds.length < want && tried < tries) {
    tried++;
    const s = MAKE[kind](keys, pick, R);
    if (!s) continue;
    const sig = sameSeed(s);
    if (seen.has(sig) || authored.has(sig)) continue;                               // 같은 것을 두 번 내지 않고, 이미 푼 일감을 그대로 내지 않는다
    seen.add(sig);
    s.id = `rv-${kind}-${seeds.length + 1}`;
    if (seedProblems(s).length === 0) seeds.push(s);
  }
  const generated = seeds.length;
  if (generated < want) {
    // 재시도 예산을 소진하면 이미 끝낸 정원의 같은 갈래 일감으로 채운다.
    const available = DAYS.slice(0, reach).flatMap((day) => day.jobs).filter((s) => matchesReviewKind(s, kind));
    const filled = new Set(seeds.map(sameSeed));
    const add = (candidate) => {
      const item = { ...candidate, id: `rv-${kind}-${seeds.length + 1}` };
      delete item.final;
      if (seeds.length < want && !filled.has(sameSeed(item)) && !seedProblems(item).length) {
        filled.add(sameSeed(item));
        seeds.push(item);
      }
    };
    for (const item of shuffled(available, seed)) {
      if (seeds.length === want) break;
      add(item);
    }
    // 이름표를 처음 연 때에는 기출이 두 건뿐이다. 남는 자리는 이미 배운 조에서 직접 열거한다.
    if (seeds.length < want && kind === "spell") {
      for (const k of keys) for (let deg = 2; deg <= 7; deg++) {
        if (keyScale(k)[deg - 1].a) add({ ask: "name", tonic: txt(tonicOf(k)), deg });
      }
    }
  }
  return { seeds, tried, generated };
}
