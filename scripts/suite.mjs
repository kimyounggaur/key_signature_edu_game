// 엔진, 일감 모델, 흐름의 검사. run(lib)은 묶음별 통과·실패 수를 돌려준다. 변이 검사가 같은 함수를 다시 부른다
export function run(lib, o = {}) {
  const { LETTERS, MAJOR, MINOR, NAT, KEYS, TONIC, FORMULA, STAFF_LO, STAFF_HI, CLEF, CAUSE_KIND, DAYS, SPIKE, F } = lib;
  const { mod, midiOf, stepOf, fromStep, hz, pitch, scaleOf, tonicOf, keyScale, keyState, sameState, keyOfState, keyOfTonic, sigLetters, harmonicMinor, melodicMinorUp } = lib;
  const { nm, nmKo, keyName, keyNameKo, bottomStep, posOf, signStep, sigSteps, sigSigns, signsOfState, posKo, gateOf, gateSigns, stateOfSigns, writeAcc, readAt, tuneOf, moveOf, movePitch, moveTune, jobOf, rng } = lib;
  const out = { groups: {}, fails: [], stat: {} };
  let cur = "";
  const group = (name) => { cur = name; out.groups[name] = out.groups[name] || { pass: 0, fail: 0 }; };
  const ok = (cond, msg) => { if (cond) out.groups[cur].pass++; else { out.groups[cur].fail++; if (out.fails.length < 40) out.fails.push(cur + ": " + msg); } };
  const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} — 얻은 값 ${JSON.stringify(a)}, 기대 ${JSON.stringify(b)}`);
  const names = (ps) => ps.map(nm).join(" ");
  const gaps = (sc) => sc.slice(0, -1).map((p, i) => midiOf(sc[i + 1]) - midiOf(p));
  const stepName = (s) => LETTERS[mod(s, 7)] + Math.floor(s / 7);

  // ── TH-01 공식과 제자리 ──
  group("TH-01 공식");
  eq(MAJOR, [2, 2, 1, 2, 2, 2, 1], "장음계 공식");
  eq(NAT, [0, 2, 4, 5, 7, 9, 11], "글자의 제자리는 공식의 누적합");
  eq(MINOR, [2, 1, 2, 2, 1, 2, 2], "자연단음계는 장음계를 여섯째부터 읽은 것");
  eq(MAJOR.reduce((a, b) => a + b), 12, "공식의 합은 한 옥타브");
  eq(midiOf(pitch("C4")), 60, "C4 = 60"); eq(midiOf(pitch("A4")), 69, "A4 = 69"); eq(midiOf(pitch("Bb3")), 58, "B♭3 = 58"); eq(midiOf(pitch("F#5")), 78, "F♯5 = 78");
  ok(Math.abs(hz(69) - 440) < 1e-9 && Math.abs(hz(81) - 880) < 1e-9 && Math.abs(hz(60) - 261.6256) < 1e-3, "주파수 공식");
  for (let s = 20; s < 50; s++) eq(stepOf(fromStep(s)), s, "계단 왕복");

  // ── TH-02 열다섯 조 ──
  group("TH-02 열다섯 조");
  eq(KEYS.length, 15, "조는 열다섯");
  const EXPECT_MAJOR = { "-7": "C♭ D♭ E♭ F♭ G♭ A♭ B♭ C♭", "-6": "G♭ A♭ B♭ C♭ D♭ E♭ F G♭", "-5": "D♭ E♭ F G♭ A♭ B♭ C D♭", "-4": "A♭ B♭ C D♭ E♭ F G A♭", "-3": "E♭ F G A♭ B♭ C D E♭", "-2": "B♭ C D E♭ F G A B♭", "-1": "F G A B♭ C D E F", 0: "C D E F G A B C", 1: "G A B C D E F♯ G", 2: "D E F♯ G A B C♯ D", 3: "A B C♯ D E F♯ G♯ A", 4: "E F♯ G♯ A B C♯ D♯ E", 5: "B C♯ D♯ E F♯ G♯ A♯ B", 6: "F♯ G♯ A♯ B C♯ D♯ E♯ F♯", 7: "C♯ D♯ E♯ F♯ G♯ A♯ B♯ C♯" };
  for (const k of KEYS) {
    const sc = keyScale(k);
    eq(names(sc), EXPECT_MAJOR[k], `${k}: 장음계의 이름`);
    eq(gaps(sc), MAJOR, `${k}: 다리가 공식과 같다`);
    eq(sc.slice(0, 7).map((p) => p.L).sort().join(""), "0123456", `${k}: 글자가 한 번씩`);
    ok(sc.every((p) => Math.abs(p.a) <= 1), `${k}: 겹표가 없다`);
    eq(keyState(k).reduce((a, b) => a + b, 0), k, `${k}: 옮긴 화분 수 = 조표 수`);
    ok(keyState(k).every((a) => a === 0 || a === Math.sign(k)), `${k}: 한쪽 표만 쓴다`);
    eq(keyOfState(keyState(k)), k, `${k}: 상태에서 조 찾기`);
    eq(keyOfTonic(tonicOf(k)), k, `${k}: 으뜸음에서 조 찾기`);
    ok(midiOf(sc[7]) - midiOf(sc[0]) === 12 && sc[7].L === sc[0].L && sc[7].a === sc[0].a, `${k}: 여덟째는 한 옥타브 위 으뜸음`);
    ok(posOf(stepOf(sc[0])) >= STAFF_LO && posOf(stepOf(sc[7])) <= STAFF_HI - 1, `${k}: 음계가 오선에 든다`);
    if (k < 7) { const up = keyScale(k + 1)[0], fifth = sc[4]; ok(up.L === fifth.L && up.a === fifth.a, `${k}: 다섯째 음이 다음 ♯ 쪽 조의 으뜸음`); }
    if (k > -7) { const dn = keyScale(k - 1)[0], fourth = sc[3]; ok(dn.L === fourth.L && dn.a === fourth.a, `${k}: 넷째 음이 다음 ♭ 쪽 조의 으뜸음`); }
  }
  eq(names(keyScale(1)), "G A B C D E F♯ G", "초안: G장조"); eq(names(keyScale(-1)), "F G A B♭ C D E F", "초안: F장조");
  eq(keyState(0), [0, 0, 0, 0, 0, 0, 0], "초안: C장조는 옮긴 화분이 없다"); eq(sigLetters(0), [], "초안: C장조의 조표는 0개");
  ok(!names(keyScale(-1)).includes("A♯"), "초안: F장조의 넷째는 A♯이 아니다");
  eq(keyOfTonic(pitch("G#")), null, "G♯장조는 통상 조가 아니다"); ok(scaleOf(pitch("G#")).some((p) => p.a === 2), "G♯장조에는 겹올림이 든다");
  eq(keyOfTonic(pitch("Fb")), null, "F♭장조는 통상 조가 아니다");
  for (const [a, b] of [[5, -7], [6, -6], [7, -5]]) eq(mod(midiOf(tonicOf(a)), 12), mod(midiOf(tonicOf(b)), 12), `딴이름한소리 조 ${keyName(a)}와 ${keyName(b)}`);

  // ── TH-03 조표의 차례 ──
  group("TH-03 조표의 차례");
  eq(sigLetters(7).map((L) => LETTERS[L]).join(""), "FCGDAEB", "♯의 차례"); eq(sigLetters(-7).map((L) => LETTERS[L]).join(""), "BEADGCF", "♭의 차례");
  eq(sigLetters(7).slice().reverse(), sigLetters(-7), "♭의 차례는 ♯의 거꾸로");
  for (const k of KEYS) {
    const d = Math.sign(k), sig = sigLetters(k);
    eq(sig, sigLetters(7 * d || 7).slice(0, Math.abs(k)), `${k}: 차례의 앞에서부터 ${Math.abs(k)}개`);
    eq(sig.length, Math.abs(k), `${k}: 표의 수`);
    ok(sig.every((L) => keyState(k)[L] === d) && keyState(k).filter((a) => a).length === sig.length, `${k}: 차례의 글자와 상태가 같다`);
    for (let i = 1; i < sig.length; i++) eq(mod(sig[i] - sig[i - 1], 7), d > 0 ? 4 : 3, `${k}: 표는 ${d > 0 ? "5도" : "4도"}씩 위로`);
  }
  // ── TH-04 원리: 마지막 ♯은 이끎음 ──
  group("TH-04 원리");
  for (let k = 1; k <= 7; k++) {
    const sig = sigLetters(k), last = sig[k - 1], sc = keyScale(k);
    eq(sc[6].L, last, `♯ ${k}개: 마지막 ♯은 일곱째 음`);
    eq(midiOf(sc[7]) - midiOf(sc[6]), 1, `♯ ${k}개: 으뜸음은 마지막 ♯의 한 칸 위`);
    eq(mod(last + 1, 7), sc[0].L, `♯ ${k}개: 으뜸음의 글자는 마지막 ♯의 다음 글자`);
  }
  for (let k = 1; k <= 7; k++) {
    const sig = sigLetters(-k), sc = keyScale(-k);
    eq(sc[3].L, sig[k - 1], `♭ ${k}개: 마지막 ♭은 넷째 음`);
    if (k >= 2) ok(sc[0].L === sig[k - 2] && sc[0].a === -1, `♭ ${k}개: 끝에서 둘째 ♭이 으뜸음`);
  }
  // ── TH-05 단조 ──
  group("TH-05 단조");
  const EXPECT_MINOR = { "-7": "A♭", "-6": "E♭", "-5": "B♭", "-4": "F", "-3": "C", "-2": "G", "-1": "D", 0: "A", 1: "E", 2: "B", 3: "F♯", 4: "C♯", 5: "G♯", 6: "D♯", 7: "A♯" };
  for (const k of KEYS) {
    const mn = keyScale(k, "minor"), mj = keyScale(k), st = [0, 0, 0, 0, 0, 0, 0];
    mn.slice(0, 7).forEach((p) => { st[p.L] = p.a; });
    eq(nm(mn[0]), EXPECT_MINOR[k], `${k}: 나란한 단조의 으뜸음`);
    ok(mn[0].L === mj[5].L && mn[0].a === mj[5].a, `${k}: 단조의 으뜸음은 장조의 여섯째`);
    eq(mod(midiOf(mj[0]) - midiOf(mn[0]), 12), 3, `${k}: 장조의 으뜸음에서 세 칸 아래`);
    eq(gaps(mn), MINOR, `${k}: 자연단음계의 다리`); eq(st, keyState(k), `${k}: 자연단음계와 장음계는 표지판이 같다`);
    ok(keyName(k) !== keyName(k, "minor"), `${k}: 표지판이 같아도 다른 조`);
    eq(keyOfTonic(tonicOf(k, "minor"), "minor"), k, `${k}: 단조 으뜸음에서 조 찾기`);
    const h = harmonicMinor(k), m = melodicMinorUp(k);
    eq(gaps(h), [2, 1, 2, 2, 1, 3, 1], `${k}: 화성단음계의 다리`); eq(gaps(m), [2, 1, 2, 2, 2, 2, 1], `${k}: 가락단음계(올라갈 때)의 다리`);
    ok(h[6].a === mn[6].a + 1 && h.every((p, i) => i === 6 || p.a === mn[i].a), `${k}: 화성단음계는 일곱째만 올린다`);
  }
  eq(names(harmonicMinor(0)), "A B C D E F G♯ A", "A 화성단음계"); eq(names(harmonicMinor(-3)), "C D E♭ F G A♭ B C", "C 화성단음계: B♭이 제자리로");
  eq(names(harmonicMinor(5)), "G♯ A♯ B C♯ D♯ E F𝄪 G♯", "G♯ 화성단음계: 겹올림");
  eq(keyName(0), "C장조"); eq(keyName(0, "minor"), "A단조"); eq(keyNameKo(1), "사장조"); eq(keyNameKo(-2), "내림나장조"); eq(keyNameKo(3, "minor"), "올림바단조"); eq(nmKo(pitch("Eb")), "내림마");

  // ── TH-06 오선의 자리 ──
  group("TH-06 오선의 자리");
  const EXPECT_SIG = {
    treble: ["F5 C5 G5 D5 A4 E5 B4", "B4 E5 A4 D5 G4 C5 F4"], bass: ["F3 C3 G3 D3 A2 E3 B2", "B2 E3 A2 D3 G2 C3 F2"],
    alto: ["F4 C4 G4 D4 A3 E4 B3", "B3 E4 A3 D4 G3 C4 F3"], tenor: ["F3 C4 G3 D4 A3 E4 B3", "B3 E4 A3 D4 G3 C4 F3"],
  };
  eq(stepName(bottomStep("treble")), "E4", "높은음자리표의 맨 아랫줄"); eq(stepName(bottomStep("bass")), "G2", "낮은음자리표의 맨 아랫줄"); eq(stepName(bottomStep("alto")), "F3", "알토의 맨 아랫줄"); eq(stepName(bottomStep("tenor")), "D3", "테너의 맨 아랫줄");
  for (const c of Object.keys(CLEF)) {
    eq(sigSteps(7, c).map(stepName).join(" "), EXPECT_SIG[c][0], `${c}: ♯ 일곱 개의 자리`); eq(sigSteps(-7, c).map(stepName).join(" "), EXPECT_SIG[c][1], `${c}: ♭ 일곱 개의 자리`);
    for (const k of KEYS) {
      const st = sigSteps(k, c);
      ok(st.every((s) => posOf(s, c) >= -1 && posOf(s, c) <= 9), `${c} ${k}: 덧줄을 쓰지 않는다`);
      eq(st.map((s) => mod(s, 7)), sigLetters(k), `${c} ${k}: 자리의 글자가 차례와 같다`);
      eq(new Set(st).size, st.length, `${c} ${k}: 자리가 겹치지 않는다`);
      eq(st, sigSteps(7 * Math.sign(k) || 7, c).slice(0, Math.abs(k)), `${c} ${k}: 큰 조표의 앞부분과 같다`);
    }
    for (const d of [1, -1]) for (let L = 0; L < 7; L++) { const s = signStep(L, d, c), lo = stepOf(d > 0 ? CLEF[c].sharpLo : CLEF[c].flatLo); ok(s >= lo && s <= lo + 6 && mod(s, 7) === L, `${c}: 창 안의 단 하나의 계단`); }
  }
  eq(posKo(pitch("F5").o * 7 + 3), "다섯째 줄"); eq(posKo(stepOf(pitch("C5"))), "셋째 칸"); eq(posKo(stepOf(pitch("G5"))), "윗줄 바로 위"); eq(posKo(stepOf(pitch("B4"))), "셋째 줄"); eq(posKo(stepOf(pitch("F4"))), "첫째 칸");
  eq(signsOfState([1, 0, 0, 1, 0, 0, 0]).map((x) => LETTERS[x.L]).join(""), "FC", "아무 상태나 ♯ 차례로 그린다"); eq(signsOfState([0, 0, -1, 0, 0, 0, -1]).map((x) => LETTERS[x.L]).join(""), "BE", "♭ 차례로 그린다");

  // ── TH-07 대문(조표 변경) ──
  group("TH-07 대문");
  for (const a of KEYS) for (const b of KEYS) {
    const g = gateOf(a, b), sa = keyState(a), sb = keyState(b);
    const all = g.back.concat(g.keep, g.fresh, g.flip).sort();
    eq(all, sa.map((v, L) => (v || sb[L] ? L : -1)).filter((L) => L >= 0), `${a}→${b}: 옮겨진 글자를 넷으로 나눈다`);
    for (const pol of ["teach", "after", "bare"]) {
      const signs = gateSigns(a, b, pol);
      eq(stateOfSigns(signs), sb, `${a}→${b} ${pol}: 표시 방식이 달라도 새 정원의 자리는 같다`);
      ok(signs.every((x) => posOf(x.step) >= -1 && posOf(x.step) <= 9), `${a}→${b} ${pol}: 표가 오선 안에 있다`);
    }
    eq(gateSigns(a, b, "teach").filter((x) => x.sign === 0).length, g.back.length + g.flip.length, `${a}→${b}: 돌아가는 글자마다 ♮ 하나`);
    eq(gateSigns(a, b, "bare").filter((x) => x.sign === 0).length, b === 0 ? Math.abs(a) : 0, `${a}→${b}: 새 표지판만 방식의 ♮`);
    eq(gateSigns(a, b, "teach").filter((x) => x.sign).map((x) => x.L), sigLetters(b), `${a}→${b}: 새 표지판은 제 차례대로`);
    if (a * b > 0 && Math.abs(b) < Math.abs(a)) { const s = gateSigns(a, b, "after"); ok(s.slice(0, Math.abs(b)).every((x) => x.sign) && s.slice(Math.abs(b)).every((x) => x.sign === 0), `${a}→${b}: after는 ♮를 뒤에`); }
  }
  eq(gateOf(1, 0), { back: [3], keep: [], fresh: [], flip: [] }, "초안: G→C는 F가 돌아간다"); eq(gateOf(2, 1), { back: [0], keep: [3], fresh: [], flip: [] }, "초안: D→G는 C가 돌아가고 F는 그대로");
  eq(gateOf(1, -1), { back: [3], keep: [], fresh: [6], flip: [] }, "초안: G→F는 F가 돌아가고 B를 내린다"); eq(gateOf(7, -1).flip, [6], "C♯→F: B는 ♯에서 ♭으로");
  eq(gateSigns(2, 1).map((x) => LETTERS[x.L] + x.sign), ["C0", "F1"], "D→G 학습용 표시"); eq(gateSigns(2, 1, "after").map((x) => LETTERS[x.L] + x.sign), ["F1", "C0"], "D→G after"); eq(gateSigns(2, 1, "bare").map((x) => LETTERS[x.L] + x.sign), ["F1"], "D→G 새 표지판만");
  eq(gateSigns(1, 0, "bare").map((x) => LETTERS[x.L] + x.sign), ["F0"], "G→C는 어느 방식에서나 ♮");

  // ── TH-08 악보 쓰기와 읽기 ──
  group("TH-08 쓰기와 읽기");
  const R = rng(20261121), tok = () => { const d = 1 + Math.floor(R() * 7), q = R(); return (q < 0.12 ? "#" : q < 0.24 ? "b" : "") + d + (R() < 0.3 ? "'" : ""); };
  let trips = 0;
  for (let t = 0; t < 400; t++) {
    const k = KEYS[Math.floor(R() * 15)], text = [tok(), tok(), tok(), tok(), "|", tok(), tok(), tok(), tok()].join(" ");
    let notes; try { notes = tuneOf(text, k); } catch (e) { continue; }
    for (const w of KEYS) {
      const st = keyState(w), acc = writeAcc(notes, () => st), x = { acc, sigAt: () => st, sigBar: () => 0, sigStep: (L) => (st[L] ? signStep(L, st[L]) : null), nat: () => false };
      ok(notes.every((n, i) => readAt(notes, i, x) === n.a), `쓰고 읽으면 소리가 같다(${text}, 조 ${k}, 표지판 ${w})`); trips++;
      ok(acc.every((a, i) => a === null || a === notes[i].a), "적은 표는 그 음의 변화량");
    }
    if (notes.every((n) => !n.ch)) eq(writeAcc(notes, () => keyState(k)).filter((a) => a !== null).length, 0, `조 안의 가락은 제 표지판에서 표가 0개(${text})`);
  }
  out.stat.trips = trips;
  const g1 = tuneOf("1 7, 5 7 | 1' 7 7, 1", 1), sG = keyState(1), xG = { acc: writeAcc(g1, () => sG), sigAt: () => sG, sigBar: () => 0, sigStep: (L) => (sG[L] ? signStep(L, sG[L]) : null), nat: () => false };
  eq(names(g1), "G F♯ D F♯ G F♯ F♯ G", "G장조 가락"); ok(g1.every((n, i) => n.L !== 3 || readAt(g1, i, xG) === 1), "초안: G장조의 모든 옥타브의 F가 F♯");
  ok(g1.some((n) => n.L === 3 && n.bar === 1) && g1.every((n, i) => !(n.L === 3 && n.bar === 1) || readAt(g1, i, xG) === 1), "초안: 조표는 다음 마디에도 닿는다");
  eq(writeAcc(g1, () => keyState(0)).filter((a) => a !== null).length, 4, "표지판이 없으면 ♯ 네 개"); eq(writeAcc(g1, () => sG).filter((a) => a !== null).length, 0, "표지판이 있으면 0개");
  eq(g1.map((n, i) => readAt(g1, i, xG, "oct")).join(""), "00010100", "오개념 oct: 표가 그려진 줄의 F만 올린다"); eq(g1.map((n, i) => readAt(g1, i, xG, "bar")).join(""), "01010000", "오개념 bar: 첫 마디만");
  const c1 = tuneOf("3 #4 5 3 | 4 2 7, 1", 1), xC = { acc: writeAcc(c1, () => sG), sigAt: () => sG, sigBar: () => 0, sigStep: (L) => (sG[L] ? signStep(L, sG[L]) : null), nat: () => false };
  eq(xC.acc, [null, 1, null, null, null, null, null, null], "임시표는 한 번만 적는다"); eq(readAt(c1, 4, xC), 0, "임시표는 다음 마디에 닿지 않는다"); eq(readAt(c1, 4, xC, "carry"), 1, "오개념 carry");

  // ── TH-09 가락과 옮겨심기 ──
  group("TH-09 옮겨심기");
  for (const a of KEYS) for (const b of KEYS) for (const up of [true, false]) {
    const mv = moveOf(a, b, up), A = keyScale(a), B = keyScale(b);
    ok(A.every((p, i) => { const q = movePitch(p, mv); return q.L === B[i].L && q.a === B[i].a; }), `${a}→${b}: 몇째 음이 그대로 몇째 음으로`);
    ok(A.every((p) => midiOf(movePitch(p, mv)) - midiOf(p) === mv.semis && stepOf(movePitch(p, mv)) - stepOf(p) === mv.steps), `${a}→${b}: 모든 음이 같은 칸, 같은 계단만큼`);
    for (const ch of [1, -1]) { const p = { L: A[3].L, a: A[3].a + ch, o: A[3].o }, q = movePitch(p, mv); eq(q.a - keyState(b)[q.L], ch, `${a}→${b}: 임시표로 올리거나 내린 음도 같은 만큼`); }
    if (mv.steps % 7) ok(up ? mv.steps > 0 && mv.semis >= 0 : mv.steps < 0 && mv.semis <= 0, `${a}→${b}: 방향`);
  }
  eq(moveOf(0, 1, true), { steps: 4, semis: 7 }, "C→G 위로"); eq(moveOf(0, 1, false), { steps: -3, semis: -5 }, "C→G 아래로"); eq(moveOf(0, 2, true), { steps: 1, semis: 2 }, "C→D"); eq(moveOf(1, -1, false), { steps: -1, semis: -2 }, "G→F 아래로");
  eq(names(moveTune(tuneOf("1 2 3 1", 0, "major", 0), moveOf(0, 2))), "D E F♯ D", "도레미도를 D장조로"); eq(names(tuneOf("1 3 5 3 | 4 2 1 1", 2, "minor")), "B D F♯ D E C♯ B B", "B단조 가락");
  let threw = false; try { tuneOf("1 1'' 1,,", 0); } catch (e) { threw = true; } ok(threw, "오선에 들지 않는 가락은 받지 않는다");
  for (const k of KEYS) ok(tuneOf("1 2 3 4 | 5 6 7 1'", k).every((n) => posOf(stepOf(n)) >= STAFF_LO && posOf(stepOf(n)) <= STAFF_HI), `${k}: 가락이 오선에 든다`);

  // ── JB 일감: 씨앗에서 만든 모든 일감 ──
  const ALLOWED = ["id", "ask", "tonic", "at", "start", "guide", "labels", "mode", "deg", "key", "tune", "tune2", "have", "place", "from", "to", "up", "sh", "steps", "truth", "policy", "final"];
  const days = DAYS.concat(o.spike === false ? [] : [SPIKE]), texts = new Map(), kinds = {}, causes = {}, rows = [];
  const note = (t, where) => { if (!texts.has(t)) texts.set(t, where); };
  let wrongs = 0, rights = 0, stepsN = 0, views = 0;
  const ready0 = [];
  const { inputsOf, seedProblems } = lib;
  group("공통 출제 검사");
  const emptyFinal = DAYS[0].jobs[6], whereTarget = DAYS[2].jobs[3];
  eq(seedProblems(emptyFinal), [], "빈 정원 마감만 무조작 답을 허용한다");
  ok(seedProblems({ ...emptyFinal, id: "test-repeated" }).some((m) => m.includes("손대지")), "다른 씨앗의 무조작 정답은 탈락");
  ok(seedProblems({ ...emptyFinal, answer: [] }).some((m) => m.includes("허용하지 않는")), "금지한 정답 필드를 검사한다");
  ok(seedProblems({ ...whereTarget, at: 3 }).some((m) => m.includes("오개념")), "채점은 가능한데 겨누는 오개념이 없는 씨앗도 거부한다");
  ok(seedProblems({ ...DAYS[2].jobs[7], tune: "1 2 1 #4 | 5 4 7 1'" }).some((m) => m.includes("가장 적은")), "모으기의 최솟값이 여럿이면 거부한다");
  for (const day of days) {
    group("JB " + day.id);
    eq(day.jobs.filter((s) => s.final).length, 1, `${day.id}: 마감 일감은 하나`); ok(day.jobs[day.jobs.length - 1].final, `${day.id}: 마감 일감이 마지막`);
    for (const seed of day.jobs) {
      eq(seedProblems(seed), [], `${seed.id}: 제품 출제 검사`);
      ok(Object.keys(seed).every((key) => ALLOWED.includes(key)), `${seed.id}: 씨앗에는 재료만 적는다`);
      let job; try { job = jobOf(seed); } catch (e) { ok(false, `${seed.id}: 일감을 만들 수 없다 — ${e.message}`); continue; }
      ok(job.card && job.steps.length >= 1, `${seed.id}: 문장과 단계`); note(job.card, seed.id + " 카드");
      // 바른 길: 단계마다 정답을 내고 확정한다
      let S = F.open(job);
      for (let i = 0; i < job.steps.length; i++) {
        const st = job.steps[i];
        kinds[st.kind] = (kinds[st.kind] || 0) + 1; stepsN++; note(st.card, seed.id + " 카드"); note(st.hint, seed.id + " 안내");
        ok(st.ok(st.fix()), `${seed.id}/${i}: 고쳐 준 답이 정답`);
        const v0 = job.view(S); views++;
        ok(v0.bed.pots.every((p) => p.pos >= 0 && p.pos <= 12), `${seed.id}/${i}: 화분이 꽃밭 13칸 안에 있다`);
        ok(v0.staff.every((row) => row.parts.filter((p) => p.t === "note").every((p) => posOf(p.step) >= STAFF_LO && posOf(p.step) <= STAFF_HI)), `${seed.id}/${i}: 음표가 오선 창 안에 있다`);
        if (st.ok(st.init())) ready0.push(seed.id);
        const accepted = inputsOf(st).filter((inp) => st.ok(inp)).length;
        ok(accepted === 1 || (st.kind === "plot" && accepted === 2 && st.ok({ cell: 0 }) && st.ok({ cell: 12 })), `${seed.id}/${i}: 받아들이는 답은 하나(${accepted})`);
        // 틀린 길: 낼 수 있는 모든 답
        for (const inp of inputsOf(st)) {
          if (st.ok(inp)) { rights++; continue; }
          wrongs++;
          const w = st.why(inp);
          ok(w && CAUSE_KIND[w.cause] && w.text, `${seed.id}/${i}: 틀린 답 ${JSON.stringify(inp)}에 까닭이 있다`);
          if (w) { causes[w.cause] = (causes[w.cause] || 0) + 1; note(w.text, seed.id + " 까닭:" + w.cause); }
          const S1 = Object.assign({}, S, { input: inp }), p1 = F.confirm(job, S1), S2 = Object.assign({}, S1, p1), p2 = F.confirm(job, S2), S3 = Object.assign({}, S2, p2);
          ok(p1.tries === 1 && p1.helped && p1.msg.tone === "bad" && S2.input === inp, `${seed.id}/${i}: 1차는 까닭만 말하고 답을 그대로 둔다`);
          ok(p2.tries === 2 && st.ok(S3.input) && p2.msg.tone === "warn", `${seed.id}/${i}: 2차는 고쳐 두고 확정을 기다린다`);
          note(p2.msg.text, seed.id + " 교정");
          const p3 = F.confirm(job, S3); ok(i === job.steps.length - 1 ? p3.phase === "done" : p3.si === i + 1, `${seed.id}/${i}: 고친 뒤 확정하면 넘어간다`);
        }
        if (st.pass) note(st.pass, seed.id + " 통과");
        const p = F.confirm(job, Object.assign({}, S, { input: st.fix() }));
        ok(i === job.steps.length - 1 ? p.phase === "done" && p.msg.tone === "good" : p.si === i + 1 && p.tries === 0, `${seed.id}/${i}: 정답을 확정하면 넘어간다`);
        S = Object.assign({}, S, { input: st.fix() }, p);
      }
      ok(S.phase === "done" && !S.helped && S.causes.length === 0, `${seed.id}: 바른 길은 한 번에 끝난다`); note(job.done(), seed.id + " 완료");
      const vd = job.view(S); views++; ok(vd.bed.pots.every((p) => p.pos >= 0 && p.pos <= 12), `${seed.id}: 끝난 화면의 화분`);
      ok(Array.isArray(job.sound(S)) && job.sound(S).every((x) => x.midi >= 48 && x.midi <= 96), `${seed.id}: 들려줄 소리가 있다`);
      // 방식마다의 출제 검사
      if (seed.ask === "gather") {
        let best = Infinity, at = [];
        for (let m = 0; m < 2187; m++) { const st = [0, 1, 2, 3, 4, 5, 6].map((L) => (Math.floor(m / 3 ** L) % 3) - 1), t = job.total(st); if (t < best) { best = t; at = [st]; } else if (t === best) at.push(st); }
        ok(at.length === 1 && sameState(at[0], job.goal), `${seed.id}: 표가 가장 적은 표지판은 정답 하나뿐`);
        ok(job.total(job.start) > job.total(job.goal), `${seed.id}: 모으면 표가 준다`);
        ok(sigLetters(seed.key).every((L) => job.notes.filter((n) => n.L === L && !n.ch).length >= 2), `${seed.id}: 조표의 글자가 두 번 이상 나온다`);
      }
      if (seed.ask === "where") {
        const n = job.target, sig = keyState(job.key)[n.L];
        ok(posOf(stepOf(n)) >= STAFF_LO, `${seed.id}: 표적 음표`);
        const oldA = seed.to !== undefined ? keyState(seed.from)[n.L] : null;      // 겨누는 오개념이 고를 칸: 대문 뒤에는 앞 표지판대로(같으면 제자리로), 그 밖에는 표지판을 빼고(제자리 음이면 임시표를 끌고 와서)
        const w = job.steps[0].why({ cell: mod(NAT[n.L] + (oldA !== null ? (oldA !== n.a ? oldA : 0) : n.a ? 0 : 1), 12) });
        rows.push([seed.id, "겨누는 까닭", w.cause]);
        ok((oldA !== null ? ["old", "natall"] : ["oct", "bar", "nokey", "carry"]).includes(w.cause), `${seed.id}: 겨누는 오개념의 답이 정답과 다르다(${w.cause})`);   // 대문 뒤에서는 조바꿈의 오개념을, 그 밖에서는 적용 범위의 오개념을 겨눈다
      }
      if (seed.ask === "find" && seed.tune) { const t = tuneOf(seed.tune, seed.key, seed.mode); eq(t[t.length - 1].L, job.tonicL, `${seed.id}: 가락이 으뜸음으로 끝난다`); ok(t[0].L !== tonicOf(seed.key, seed.mode === "major" ? "minor" : "major").L || seed.mode === "minor", `${seed.id}: 첫 음이 나란한조의 으뜸음이 아니다`); }
      if (seed.ask === "move") ok(job.cells[0] !== job.cells[1] && job.mv.steps !== 0, `${seed.id}: 씨앗이 옮겨진다`);
      if (seed.ask === "grow") ok(job.key !== null, `${seed.id}: 통상 조의 음계`);
    }
  }
  group("JB 구성");
  eq(DAYS.map((d) => d.jobs.length), [7, 8, 8, 8, 8, 8, 8, 8], "정원마다의 일감 수");
  eq(ready0, ["d0-07"], "손대지 않아도 정답인 일감은 빈 정원의 마감 하나뿐");
  const got = new Set(); DAYS.forEach((d) => d.jobs.forEach((s) => { const k = jobOf(s).key; if (k !== null) got.add(k); }));
  eq([...got].sort((a, b) => a - b), KEYS, "열다섯 조가 모두 한 번 이상 나온다");
  eq(new Set(DAYS.flatMap((d) => d.jobs.map((s) => s.id))).size, 63, "일감의 id가 겹치지 않는다");
  ok(Object.keys(causes).every((c) => CAUSE_KIND[c]), "까닭 코드가 모두 갈래에 든다");
  const longest = [...texts.keys()].sort((a, b) => b.length - a.length)[0];
  ok(longest.length <= 60, `가장 긴 문구가 60자 이내(${longest.length}자: ${longest})`);
  ok([...texts.keys()].every((t) => !/undefined|NaN|null|\[object/.test(t)), "문구에 빈 값이 없다");
  ok([...texts.keys()].every((t) => !t.includes("병행조")), "'병행조'를 쓰지 않는다");
  ok([...texts.keys()].every((t) => !/틀렸|정답|오답/.test(t)), "'틀렸어요', '정답', '오답'을 쓰지 않는다");
  Object.assign(out.stat, { wrongs, rights, stepsN, views, kinds, causes, texts: texts.size, longest: longest.length, longestText: longest, rows });
  out.texts = texts;

  // ── FL 흐름 ──
  group("FL 흐름");
  const jg = jobOf({ id: "t-1", ask: "grow", tonic: "G" }); let S = F.open(jg);
  eq(F.nudge(jg, S, 1).msg.tone, "warn", "고르지 않고 옮기면 안내만"); S = Object.assign(S, F.sel(jg, S, 4));
  eq(F.nudge(jg, S, 1).msg.text, "씨앗이 놓인 화분은 움직이지 않아요.", "씨앗 화분은 잠겨 있다"); S = Object.assign(S, F.sel(jg, S, 3));
  const n1 = F.nudge(jg, S, 1); eq(n1.input.alt[3], 1, "F를 올린다"); S = Object.assign(S, n1); ok(F.nudge(jg, S, 1).input === undefined, "한 칸까지만");
  const dn = F.confirm(jg, S); eq(dn.phase, "done", "G장조 완성"); ok(/F♯/.test(dn.msg.text), "완료 문구에 F♯");
  S = Object.assign(S, dn); eq(F.nudge(jg, S, -1), {}, "끝난 뒤에는 옮기지 않는다"); eq(F.confirm(jg, S), {}, "끝난 뒤에는 채점하지 않는다");
  const jc = jobOf({ id: "t-2", ask: "grow", tonic: "C", final: true }); eq(F.confirm(jc, F.open(jc)).phase, "done", "초안: C장조는 아무것도 옮기지 않아도 정답");
  const jw = jobOf(DAYS[2].jobs[3]); S = F.open(jw);
  eq(F.confirm(jw, S).msg.text, "칸을 먼저 골라요.", "고르지 않은 확정은 채점하지 않는다"); eq(F.confirm(jw, S).tries, undefined, "틀린 횟수가 늘지 않는다");
  eq(F.cell(jw, S, 1, true).input.cell, 6, "◀ ▶ 를 처음 누르면 가운데 칸"); eq(F.cell(jw, Object.assign({}, S, { input: { cell: 12 } }), 1, true).input.cell, 12, "칸은 12에서 멈춘다");
  ok(jw.steps[0].ok({ cell: jw.goalCell }) && jw.goalCell === 6, "d2-04의 정답은 F♯ 칸");
  const jgt = jobOf(DAYS[2].jobs[0]); S = F.open(jgt); S = Object.assign(S, F.sel(jgt, S, 0)); eq(F.nudge(jgt, S, -1).msg.text, "꽃밭 밖으로는 옮길 수 없어요.", "C♭은 창 밖");
  const jp = jobOf(DAYS[3].jobs[2]); S = F.open(jp); eq(F.step(jp, S, 99).input.step, jp.steps[0].hi, "오선 자리는 창 안에서 멈춘다"); eq(jp.steps[0].target, 38, "F♯은 F5");
  const jo = jobOf(DAYS[3].jobs[6]); S = F.open(jo); S = Object.assign(S, F.sel(jo, S, 5)); const po = F.confirm(jo, S); eq([po.si, po.tries], [1, 0], "차례를 맞히면 자리 단계로"); eq(jo.steps[1].target, 33, "A♯은 A4");
  const j54 = jobOf(DAYS[5].jobs[3]), j55 = jobOf(DAYS[5].jobs[4]);
  eq([nm(j54.target), j54.goalCell], ["C", 0], "초안: D→G 뒤의 C는 제자리"); eq([nm(j55.target), j55.goalCell], ["F♯", 6], "초안: D→G 뒤의 F는 F♯");
  eq(j54.steps[0].why({ cell: 1 }).cause, "old", "앞 표지판으로 읽으면 old"); eq(j55.steps[0].why({ cell: 5 }).cause, "natall", "♮를 보고 모두 제자리로 읽으면 natall");
  group("문구 잠금");
  const JB = (d, i) => jobOf(DAYS[d].jobs[i]), Z = [0, 0, 0, 0, 0, 0, 0], why = (j, inp, si = 0) => j.steps[si].why(inp).text;
  eq(why(JB(1, 0), { alt: Z }), "E에서 F까지는 반음(한 칸)인데 이 자리에는 온음(두 칸)이 필요해요.", "초안의 예시 문장");
  eq(JB(1, 0).steps[0].fixText({ alt: Z }), "F 화분을 한 칸 올리면 맞아요. 옮겨 두었어요. 확정을 눌러요.", "가꾸기의 교정");
  eq(JB(0, 6).done(), "C장조 정원이 완성됐어요. 모든 화분이 제자리예요. 옮기지 않는 것도 답이에요.", "빈 정원의 완료");
  eq(JB(1, 3).done(), "D장조 정원이 완성됐어요. 제자리를 떠난 화분은 F♯ C♯, 둘이에요.", "가꾸기의 완료");
  eq(why(JB(1, 2), { opt: JB(1, 2).steps[0].opts.indexOf("A♯") }), "A♯은 같은 칸이지만 A 화분은 이미 셋째 자리에 있어요. 글자는 한 번씩만 써요.", "이름표: 딴이름");
  eq(why(JB(1, 2), { opt: JB(1, 2).steps[0].opts.indexOf("B") }), "B의 제자리는 한 칸 오른쪽이에요. 이 화분은 한 칸 내려와 있어요.", "이름표: 제자리 이름");
  eq(why(JB(2, 0), { alt: Z }), "F가 나올 때마다 ♯이 붙어요. F 화분을 올려 표지판에 모아요.", "모으기: 빠진 글자");
  eq(why(JB(2, 7), { alt: [1, 0, 0, 1, 0, 0, 0] }), "C는 가끔만 올리는 음이에요. 표지판에 두면 다른 C에 ♮가 필요해요.", "모으기: 가끔만 올리는 음");
  eq(JB(2, 0).done(), "표가 4개에서 1개로 줄었어요. 소리는 그대로예요.", "모으기의 완료"); eq(JB(2, 0).steps[0].hint, "지금 악보의 표 4개, 표지판 0개예요. 화분을 옮기면 함께 바뀌어요.", "모으기의 안내");
  eq(why(JB(2, 3), { cell: 5 }), "표지판의 ♯은 그 줄의 F만이 아니에요. 높은 F도 낮은 F도 올려요.", "소리 자리: 옥타브"); eq(why(JB(2, 4), { cell: 5 }), "표지판은 마디가 바뀌어도 그대로예요. 다음 표지판이 나올 때까지 닿아요.", "소리 자리: 마디");
  eq(why(JB(2, 6), { cell: 1 }), "임시표는 그 마디에서 끝나요. 다음 마디의 C는 표지판을 따라요.", "소리 자리: 임시표");
  eq(JB(3, 0).card, "D장조에서 다섯째 화분으로 가면 A장조예요. 새로 올릴 화분을 골라요.", "차례 심기의 카드"); eq(why(JB(3, 0), { sel: 5 }), "B E A는 ♭ 차례예요. ♯은 F C G D A E B 차례로 늘어요.", "차례 심기: 거꾸로");
  eq(JB(3, 3).card, "C♯을 표지판에 심어요. 오선의 어느 자리일까요?", "자리 심기의 카드"); eq(why(JB(3, 3), { step: 28 }), "글자는 맞아요. ♯은 둘째 칸 A부터 윗줄 바로 위 G까지에만 심어요.", "자리 심기: 옥타브"); eq(why(JB(3, 5), { step: 41 - 14 }), "글자는 맞아요. ♭은 첫째 칸 F부터 넷째 칸 E까지에만 심어요.", "자리 심기: ♭의 창");
  eq(why(JB(4, 0), { sel: 0 }), "C♯은 마지막 ♯이에요. 마지막 ♯은 일곱째 음이고 으뜸음은 그 한 칸 위예요.", "알아보기: 마지막 ♯"); eq(JB(4, 0).done(), "D장조예요. 마지막 ♯ C♯의 한 칸 위가 으뜸음이에요.", "알아보기의 완료");
  eq(JB(4, 4).done(), "E단조예요. G장조와 표지판이 같은 나란한조예요.", "나란한조의 완료"); eq(why(JB(4, 2), { sel: 5 }), "A♭은 마지막 ♭이에요. 마지막 ♭은 넷째 음이에요. 넷째에서 거꾸로 세어요.", "알아보기: 마지막 ♭");
  eq(why(JB(5, 1), { alt: [1, 0, 0, 1, 0, 0, 0] }), "G장조에는 C♯이 없어요. C 화분을 제자리로 돌려요.", "대문: 남은 변화"); eq(why(JB(5, 1), { alt: Z }), "F♯은 G장조에도 있어요. 그대로 둬요.", "대문: 지운 변화");
  eq(JB(5, 1).done(), "제자리로 C · 그대로 F♯. 대문의 ♮는 돌아간 화분을 알려요.", "대문의 완료"); eq(why(JB(5, 3), { cell: 1 }), "대문을 지나면 새 표지판만 따라요. 앞 표지판의 C♯은 끝났어요.", "대문 뒤: 앞 표지판");
  eq(why(JB(5, 4), { cell: 5 }), "♮가 붙은 글자는 C뿐이에요. F♯은 새 표지판에도 있어요.", "대문 뒤: ♮를 모두에게"); eq(why(JB(5, 6), { cell: 11 }), "새 표지판에 B♭이 있어요. 대문 뒤의 B는 한 칸 내려요.", "대문 뒤: 새 표");
  eq(JB(6, 2).card, "가락 전체를 두 칸 위로 옮겨 심어요. 으뜸음 씨앗이 갈 칸을 골라요.", "이사의 카드"); eq(why(JB(6, 4), { step: 32 }), "다른 음은 모두 세 계단씩 옮겼어요. 이 음도 같은 만큼 옮겨요.", "이사: 다른 간격");
  eq(JB(6, 2).done(), "같은 가락이 C장조에서 D장조로 옮겨졌어요. 음 사이의 간격은 그대로예요.", "이사의 완료"); eq(JB(6, 0).done(), "가락은 그대로이고 높이만 통째로 달라졌어요. 조옮김이에요.", "가르기의 완료");
  eq(why(JB(2, 0), { alt: [1, 0, 0, 1, 0, 0, 0] }), "C는 이 가락에 없어요. 표지판의 표만 하나 늘어요.", "모으기: 가락에 없는 글자"); eq(why(JB(2, 0), { alt: [0, 1, 0, 1, 0, 0, 0] }), "D는 옮기지 않는 음이에요. 표지판에 두면 D마다 ♮가 필요해요.", "모으기: 옮기지 않는 음");
  group("FL 흐름");
  eq([lib.bedFor(keyState(0)), lib.bedFor(keyState(4), keyState(-4)), lib.bedFor(keyState(-6)), lib.bedFor(keyState(7))], [60, 60, 59, 60], "꽃밭의 창은 C4부터, C♭이 있으면 B3부터");
  let noWin = false; try { lib.bedFor(keyState(7), keyState(-6)); } catch (e) { noWin = true; } ok(noWin, "B♯과 C♭이 함께 있으면 한 창에 들지 않는다");
  ok(JB(2, 6).steps[0].ok({ cell: 0 }) && JB(2, 6).steps[0].ok({ cell: 12 }) && !JB(2, 6).steps[0].ok({ cell: 1 }), "C는 왼쪽 끝 칸과 오른쪽 끝 칸 모두 정답");
  eq([JB(6, 4).steps[0].fix().step, JB(6, 4).steps[0].init().step, JB(6, 6).steps[0].fix().step], [33, 30, 35], "이사: 옮긴 음의 자리(A4, 처음은 E4, d6-07은 C5)");
  const jn = jobOf({ id: "t-3", ask: "where", key: 1, tune: "5 7 1' 5 | 3 2 1 1", at: 2 }); eq(jn.steps[0].why({ cell: 5 }).cause, "nokey", "같은 줄, 첫 마디에서 표지판을 빼고 읽으면 nokey"); eq(jn.steps[0].why({ cell: 4 }).cause, "dir", "방향을 거꾸로 읽으면 dir");
  return out;
}
