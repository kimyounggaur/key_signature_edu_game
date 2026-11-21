// ═══ 1 THEORY ═══ 순수 함수. window와 document를 부르지 않는다
// 적어 두는 수치는 장음계의 공식 하나다. 글자의 제자리, 조표의 차례, 열다섯 조, 단조, 오선의 자리, 대문의 표, 옮겨심기는 모두 여기서 만든다
const LETTERS = "CDEFGAB";
const MAJOR = [2, 2, 1, 2, 2, 2, 1];                                             // 장음계의 다리: 온 온 반 온 온 온 반(칸 수)
const mod = (a, n) => ((a % n) + n) % n;
const rot = (arr, k) => arr.slice(k).concat(arr.slice(0, k));
const NAT = MAJOR.slice(0, 6).reduce((a, n) => a.concat(a[a.length - 1] + n), [0]);  // 글자의 제자리: C 0 · D 2 · E 4 · F 5 · G 7 · A 9 · B 11
const MINOR = rot(MAJOR, 5);                                                     // 자연단음계: 장음계를 여섯째 음부터 읽은 것. 온 반 온 온 반 온 온
const FORMULA = { major: MAJOR, minor: MINOR };

// ── 높이: 음 = { L 글자 0~6, a 변화량(♯ +1, ♭ −1), o 옥타브 }. 글자와 소리를 따로 둔다 ──
const midiOf = (p) => 12 * (p.o + 1) + NAT[p.L] + p.a;                           // C4 = 60
const stepOf = (p) => 7 * p.o + p.L;                                             // 오선의 계단: 줄이나 칸 하나가 한 계단
const fromStep = (s, a = 0) => ({ L: mod(s, 7), a, o: Math.floor(s / 7) });
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const ACC = { bb: -2, b: -1, "": 0, "#": 1, x: 2 };
function pitch(text) {                                                           // "F#" "Bb3" → 음. 옥타브를 안 적으면 4
  const m = /^([A-G])(bb|b|#|x)?(\d)?$/.exec(text);
  if (!m) throw new Error("음이름을 읽을 수 없다: " + text);
  return { L: LETTERS.indexOf(m[1]), a: ACC[m[2] || ""], o: m[3] === undefined ? 4 : Number(m[3]) };
}

// ── 음계: 으뜸음에서 공식대로 쌓는다. 글자는 차례대로 한 번씩 쓴다(딴이름으로 바꾸지 않는다) ──
function scaleOf(tonic, formula = MAJOR) {
  const out = [{ L: tonic.L, a: tonic.a, o: tonic.o }];
  let midi = midiOf(tonic);
  formula.forEach((n, i) => { midi += n; const p = fromStep(stepOf(tonic) + i + 1); p.a = midi - midiOf(p); out.push(p); });
  return out;                                                                    // 여덟 음: 으뜸음부터 한 옥타브 위 으뜸음까지
}

// ── 열다섯 조: C에서 다섯째 음으로 일곱 번(♯ 쪽 +1…+7), 넷째 음으로 일곱 번(♭ 쪽 −1…−7) ──
const TONIC = (() => { const t = { 0: { L: 0, a: 0, o: 4 } }; for (let k = 1; k <= 7; k++) { t[k] = scaleOf(t[k - 1])[4]; t[-k] = scaleOf(t[1 - k])[3]; } return t; })();
const KEYS = Array.from({ length: 15 }, (_, i) => i - 7);
const homeOct = (L) => (L === 6 ? 3 : 4);                                        // 음계가 오선에 들도록 B와 B♭만 한 옥타브 아래에서 시작한다
function tonicOf(k, mode = "major") { const t = mode === "minor" ? scaleOf(TONIC[k])[5] : TONIC[k]; return { L: t.L, a: t.a, o: homeOct(t.L) }; }
const keyScale = (k, mode = "major") => scaleOf(tonicOf(k, mode), FORMULA[mode]);
function keyState(k) { const s = [0, 0, 0, 0, 0, 0, 0]; scaleOf(TONIC[k]).slice(0, 7).forEach((p) => { s[p.L] = p.a; }); return s; }   // 글자마다의 기본 자리 = 조표의 뜻
const sameState = (x, y) => x.every((v, i) => v === y[i]);
function keyOfState(s) { const k = KEYS.find((q) => sameState(keyState(q), s)); return k === undefined ? null : k; }
function keyOfTonic(p, mode = "major") { const k = KEYS.find((q) => { const t = tonicOf(q, mode); return t.L === p.L && t.a === p.a; }); return k === undefined ? null : k; }
function sigLetters(k) {                                                         // 조표의 차례: 조를 하나씩 건널 때마다 새로 옮기는 글자
  const out = [], d = Math.sign(k);
  for (let q = d; d && q !== k + d; q += d) { const a = keyState(q - d), b = keyState(q); out.push(b.findIndex((v, L) => v !== a[L])); }
  return out;
}
const raised = (scale, deg) => scale.map((p, i) => (i === deg - 1 ? { L: p.L, a: p.a + 1, o: p.o } : p));
const harmonicMinor = (k) => raised(keyScale(k, "minor"), 7);                    // 화성단음계: 일곱째를 올린다. 조표가 아니라 임시표로 적는다
const melodicMinorUp = (k) => raised(raised(keyScale(k, "minor"), 6), 7);        // 가락단음계(올라갈 때): 여섯째와 일곱째를 올린다

// ── 이름 ──
const SIGN = { "-2": "𝄫", "-1": "♭", 0: "", 1: "♯", 2: "𝄪" };
const SIGN_SAY = { "-2": "더블플랫", "-1": "플랫", 0: "", 1: "샵", 2: "더블샵" };
const nm = (p) => LETTERS[p.L] + SIGN[p.a];                                      // "F♯"
const GANADA = "다라마바사가나";                                                   // C D E F G A B의 우리말 음이름
const nmKo = (p) => (p.a > 0 ? "올림" : p.a < 0 ? "내림" : "") + GANADA[p.L];
const MODE_KO = { major: "장조", minor: "단조" };
const keyName = (k, mode = "major") => nm(tonicOf(k, mode)) + MODE_KO[mode];     // "G장조"
const keyNameKo = (k, mode = "major") => nmKo(tonicOf(k, mode)) + MODE_KO[mode]; // "사장조"
const ORD = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째", "여덟째"];
const NUM = ["영", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "열한", "열두"];
const gapKo = (n) => (n === 1 ? "반음(한 칸)" : n === 2 ? "온음(두 칸)" : n === 0 ? "같은 칸" : n < 0 ? "뒤바뀐 자리" : NUM[n] + " 칸");
const gapMark = (n) => (n === 1 ? "반" : n === 2 ? "온" : n + "칸");
const formulaKo = (f) => f.map(gapMark).join(" ");                               // "온 온 반 온 온 온 반"

// ── 음자리표와 조표의 자리 ──
// 기준 음이 놓이는 줄(아래에서부터)과, 조표가 놓이는 일곱 계단 창의 아래 끝. 이론표가 아니라 자리표의 정의다
const P = (L, o) => ({ L, a: 0, o });
const CLEF = {
  treble: { ko: "높은음자리표", ref: P(4, 4), line: 2, sharpLo: P(5, 4), flatLo: P(3, 4) },   // G4가 둘째 줄. ♯은 A4~G5, ♭은 F4~E5
  bass: { ko: "낮은음자리표", ref: P(3, 3), line: 4, sharpLo: P(5, 2), flatLo: P(3, 2) },     // F3이 넷째 줄. ♯은 A2~G3, ♭은 F2~E3
  alto: { ko: "가온음자리표(알토)", ref: P(0, 4), line: 3, sharpLo: P(5, 3), flatLo: P(3, 3) }, // C4가 셋째 줄. ♯은 A3~G4, ♭은 F3~E4
  tenor: { ko: "가온음자리표(테너)", ref: P(0, 4), line: 4, sharpLo: P(3, 3), flatLo: P(3, 3) }, // C4가 넷째 줄. ♯도 ♭도 F3~E4
};
const bottomStep = (clef = "treble") => stepOf(CLEF[clef].ref) - 2 * (CLEF[clef].line - 1);   // 맨 아랫줄의 계단
const posOf = (step, clef = "treble") => step - bottomStep(clef);                // 맨 아랫줄 0 · 줄은 짝수 · 칸은 홀수 · 맨 윗줄 8
const signLo = (sign, clef = "treble") => stepOf(sign > 0 ? CLEF[clef].sharpLo : CLEF[clef].flatLo);
const signStep = (L, sign, clef = "treble") => { const lo = signLo(sign, clef); return lo + mod(L - lo, 7); };   // 창 안에서 그 글자가 놓이는 단 하나의 계단
const sigSteps = (k, clef = "treble") => sigLetters(k).map((L) => signStep(L, Math.sign(k), clef));
const sigSigns = (k, clef = "treble") => sigLetters(k).map((L) => ({ L, sign: Math.sign(k), step: signStep(L, Math.sign(k), clef) }));
function signsOfState(state, clef = "treble") {                                  // 아무 상태나 표지판으로 그린다(모으기에서 쓴다). ♯을 ♯ 차례로, 이어서 ♭을 ♭ 차례로
  const pick = (d) => sigLetters(7 * d).filter((L) => state[L] === d).map((L) => ({ L, sign: d, step: signStep(L, d, clef) }));
  return pick(1).concat(pick(-1));
}
function posKo(step, clef = "treble") {
  const p = posOf(step, clef);
  if (p >= 0 && p <= 8) return ORD[Math.floor(p / 2)] + (p % 2 ? " 칸" : " 줄");
  return p === 9 ? "윗줄 바로 위" : p === -1 ? "아랫줄 바로 아래" : p > 9 ? "위 덧줄 쪽" : "아래 덧줄 쪽";
}

// ── 대문: 조표가 바뀌는 곳. 새 표지판은 앞 표지판을 통째로 갈아 끼운다 ──
function gateOf(kA, kB) {
  const a = keyState(kA), b = keyState(kB);
  return {
    back: sigLetters(kA).filter((L) => b[L] === 0),                              // 제자리로 돌아가는 글자(앞 조표의 차례)
    keep: sigLetters(kB).filter((L) => a[L] === b[L]),                           // 그대로인 글자
    fresh: sigLetters(kB).filter((L) => a[L] === 0),                             // 새로 옮기는 글자
    flip: sigLetters(kB).filter((L) => a[L] !== 0 && a[L] !== b[L]),             // ♯에서 ♭으로, ♭에서 ♯으로 넘어가는 글자
  };
}
// 대문에 적는 표. 표시 방식은 관습이고 소리와 무관하다
// teach: 돌아가는 글자를 ♮로 먼저 알린다(학습용 기본) · after: 같은 쪽으로 줄어들 때는 ♮를 뒤에 · bare: 새 표지판만. 새 표지판이 비면 ♮
function gateSigns(kA, kB, policy = "teach", clef = "treble") {
  const g = gateOf(kA, kB), dA = Math.sign(kA);
  const nat = sigLetters(kA).filter((L) => g.back.includes(L) || g.flip.includes(L)).map((L) => ({ L, sign: 0, step: signStep(L, dA, clef) }));
  const sig = sigSigns(kB, clef);
  if (policy === "bare") return kB === 0 ? nat : sig;
  if (policy === "after" && kA * kB > 0) return sig.concat(nat);
  return nat.concat(sig);
}
function stateOfSigns(signs) { const s = [0, 0, 0, 0, 0, 0, 0]; signs.forEach((x) => { if (x.sign) s[x.L] = x.sign; }); return s; }   // 읽는 법: ♮는 알림이고, 남는 것은 새 표지판의 표다

// ── 악보 쓰기와 읽기 ──
// 음표 = { L, o, a 소리의 변화량, bar 마디 }. sigAt(bar) = 그 마디에 걸린 표지판의 상태
// 쓰기: 소리는 그대로 두고 꼭 필요한 임시표만 적는다. 임시표는 그 마디, 그 줄·칸에만 닿는다
function writeAcc(notes, sigAt) {
  let bar = -1, mem = {};
  return notes.map((n) => {
    if (n.bar !== bar) { bar = n.bar; mem = {}; }
    const s = stepOf(n), now = s in mem ? mem[s] : sigAt(n.bar)[n.L];
    if (n.a === now) return null;
    mem[s] = n.a;
    return n.a;
  });
}
// 읽기: i번째 음표의 소리를 적힌 것에서 구한다. model은 잘못 읽는 방식 하나를 켠다
// x = { acc 적힌 임시표들, sigAt, oldAt(앞 표지판의 상태), sigBar(bar)(그 표지판이 걸린 마디), sigStep(L, bar)(그 글자의 표가 그려진 계단), nat(bar)(대문에 ♮가 있는가) }
function readAt(notes, i, x, model = "") {
  const n = notes[i], s = stepOf(n);
  let got = null;
  for (let j = 0; j < i; j++) if (stepOf(notes[j]) === s && x.acc[j] !== null && (notes[j].bar === n.bar || model === "carry")) got = x.acc[j];
  if (x.acc[i] !== null) return x.acc[i];
  if (got !== null) return got;
  const sig = x.sigAt(n.bar)[n.L], old = x.oldAt ? x.oldAt(n.bar) : null;
  if (model === "nokey") return 0;
  if (model === "oct") return x.sigStep(n.L, n.bar) === s ? sig : 0;             // 표가 그려진 줄·칸에만 닿는다고 읽는다
  if (model === "bar") return n.bar === x.sigBar(n.bar) ? sig : 0;               // 표지판이 첫 마디에만 닿는다고 읽는다
  if (model === "old") return old ? old[n.L] : sig;                              // 대문을 지나고도 앞 표지판으로 읽는다
  if (model === "add") return old ? sig || old[n.L] : sig;                       // 두 표지판을 더해서 읽는다
  if (model === "natall") return old && x.nat(n.bar) ? 0 : sig;                  // ♮를 보고 모두 제자리라고 읽는다
  if (model === "dir") return -sig;                                              // ♯과 ♭의 방향을 거꾸로 읽는다
  return sig;
}

// ── 가락 씨앗: "5 3 1' 7, | 6 5 #4 5" ──
// 숫자는 음계의 몇째 음 · ' 한 옥타브 위 · , 한 옥타브 아래 · 앞의 # b 는 그 음만 올리거나 내린다(임시표) · | 마디선
const STAFF_LO = -3;                                                             // 그릴 수 있는 자리: 아래 덧줄 하나 밑(높은음자리표의 B3)부터
const STAFF_HI = 11;                                                             // 위 덧줄 하나 위(B5)까지
function tuneOf(text, k, mode = "major", shift = null, clef = "treble") {
  const sc = keyScale(k, mode), t0 = stepOf(sc[0]), raw = [];
  let bar = 0;
  for (const w of text.trim().split(/\s+/)) {
    if (w === "|") { bar++; continue; }
    const m = /^([#b]?)([1-7])([',]*)$/.exec(w);
    if (!m) throw new Error("가락을 읽을 수 없다: " + w);
    const d = Number(m[2]) - 1, up = [...m[3]].reduce((s, c) => s + (c === "'" ? 1 : -1), 0), ch = m[1] === "#" ? 1 : m[1] === "b" ? -1 : 0;
    raw.push({ deg: d + 1, ch, s: t0 + d + 7 * up, a: sc[d].a + ch, bar });
  }
  const b0 = bottomStep(clef), fits = (sh) => raw.every((r) => r.s + 7 * sh - b0 >= STAFF_LO && r.s + 7 * sh - b0 <= STAFF_HI);
  const mean = raw.reduce((s, r) => s + r.s, 0) / raw.length;
  const sh = shift !== null ? shift : [0, -1, 1, -2, 2].filter(fits).sort((x, y) => Math.abs(mean + 7 * x - b0 - 4) - Math.abs(mean + 7 * y - b0 - 4))[0];
  if (sh === undefined || !fits(sh)) throw new Error("가락이 오선에 들어가지 않는다: " + text);
  return raw.map((r) => { const p = fromStep(r.s + 7 * sh, r.a); return { L: p.L, a: p.a, o: p.o, bar: r.bar, deg: r.deg, ch: r.ch }; });
}

// ── 옮겨심기(조옮김): 모든 음을 같은 계단 수, 같은 칸 수만큼 옮긴다 ──
function moveOf(kA, kB, up = true) {
  const a = tonicOf(kA), b = tonicOf(kB), steps = mod(b.L - a.L, 7), raw = mod(NAT[b.L] + b.a - NAT[a.L] - a.a, 12);
  const semis = raw + 12 * Math.round(((steps * 12) / 7 - raw) / 12);            // 계단 수에 맞는 쪽의 칸 수(C♭→B는 여섯 계단, 열두 칸)
  return up ? { steps, semis } : { steps: steps - 7, semis: semis - 12 };
}
function movePitch(p, mv) { const q = fromStep(stepOf(p) + mv.steps); q.a = midiOf(p) + mv.semis - midiOf(q); return q; }
const moveTune = (notes, mv) => notes.map((n) => Object.assign({}, n, movePitch(n, mv)));
