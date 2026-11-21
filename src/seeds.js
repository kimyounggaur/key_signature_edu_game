// ═══ 3 SEEDS ═══ 일감의 씨앗. 방식(ask)과 재료만 적는다. 정답, 보기, 까닭, 문구는 일감 모델이 만든다
// ask: gap 재기 · grow 가꾸기 · name 이름표 · gather 모으기 · where 소리 자리 · order 차례 심기 · place 자리 심기 · find 알아보기 · gate 대문 · sort 가르기 · move 이사
// tonic 으뜸음 · key 조표(♯은 +, ♭은 −) · start 처음부터 옮겨져 있는 화분 · guide 본을 보여 준다 · tune 가락(음계의 몇째 음) · at 몇 번째 음표
// have 이미 심은 표의 수 · place 고른 뒤 오선에도 심는다 · mode 장조·단조 · from, to 앞 정원과 새 정원 · steps 이사의 단계 · final 마감 일감(도움 끔)
const DAYS = [
  { id: "d0", name: "빈 정원", jobs: [
    { id: "d0-01", ask: "gap", tonic: "C", at: 1 },
    { id: "d0-02", ask: "gap", tonic: "C", at: 3 },
    { id: "d0-03", ask: "gap", tonic: "C", at: 7 },
    { id: "d0-04", ask: "grow", tonic: "C", start: ["F#"] },
    { id: "d0-05", ask: "grow", tonic: "C", start: ["Bb"] },
    { id: "d0-06", ask: "grow", tonic: "C", start: ["Eb", "F#"] },
    { id: "d0-07", ask: "grow", tonic: "C", final: true },
  ] },
  { id: "d1", name: "간격 정원", jobs: [
    { id: "d1-01", ask: "grow", tonic: "G" },
    { id: "d1-02", ask: "grow", tonic: "F" },
    { id: "d1-03", ask: "name", tonic: "F", deg: 4 },
    { id: "d1-04", ask: "grow", tonic: "D", guide: false },
    { id: "d1-05", ask: "grow", tonic: "Bb", guide: false },
    { id: "d1-06", ask: "grow", tonic: "G", start: ["F#", "C#"], guide: false },
    { id: "d1-07", ask: "name", tonic: "D", deg: 7 },
    { id: "d1-08", ask: "grow", tonic: "F", start: ["Bb", "Eb"], final: true },
  ] },
  { id: "d2", name: "표지판 만들기", jobs: [
    { id: "d2-01", ask: "gather", key: 1, tune: "1 7, 5 7 | 1' 7 7, 1" },
    { id: "d2-02", ask: "gather", key: -1, tune: "1 4, 1 4 | 5 4 4, 1" },
    { id: "d2-03", ask: "gather", key: 2, tune: "1 3 7 1' | 3' 7 3 1" },
    { id: "d2-04", ask: "where", key: 1, tune: "3 2 1 7, | 1 3 5 1'", at: 4 },
    { id: "d2-05", ask: "where", key: 1, tune: "5 6 7 1' | 7 6 5 5", at: 5 },
    { id: "d2-06", ask: "where", key: -2, tune: "1' 7 5 3 | 4 5 6 1'", at: 5 },
    { id: "d2-07", ask: "where", key: 1, tune: "3 #4 5 3 | 4 2 7, 1", at: 5 },
    { id: "d2-08", ask: "gather", key: 1, tune: "1 7, 1 #4 | 5 4 7 1'", final: true },
  ] },
  { id: "d3", name: "순서 심기", jobs: [
    { id: "d3-01", ask: "order", key: 3, have: 2 },
    { id: "d3-02", ask: "order", key: 4, have: 3 },
    { id: "d3-03", ask: "place", key: 1, have: 0 },
    { id: "d3-04", ask: "place", key: 2, have: 1 },
    { id: "d3-05", ask: "order", key: -3, have: 2 },
    { id: "d3-06", ask: "place", key: -1, have: 0 },
    { id: "d3-07", ask: "order", key: 5, have: 4, place: true },
    { id: "d3-08", ask: "order", key: -4, have: 3, place: true, final: true },
  ] },
  { id: "d4", name: "정원 알아보기", jobs: [
    { id: "d4-01", ask: "find", key: 2, mode: "major" },
    { id: "d4-02", ask: "find", key: 4, mode: "major" },
    { id: "d4-03", ask: "find", key: -3, mode: "major" },
    { id: "d4-04", ask: "find", key: -1, mode: "major" },
    { id: "d4-05", ask: "find", key: 1, mode: "minor" },
    { id: "d4-06", ask: "find", key: -1, mode: "minor" },
    { id: "d4-07", ask: "find", key: 2, mode: "minor", tune: "1 3 5 3 | 4 2 1 1" },
    { id: "d4-08", ask: "find", key: -2, mode: "major", tune: "3 5 4 2 | 3 2 1 1", final: true },
  ] },
  { id: "d5", name: "다음 정원의 대문", jobs: [
    { id: "d5-01", ask: "gate", from: 1, to: 0, tune: "5 7 1' 7", tune2: "4 3 2 1" },
    { id: "d5-02", ask: "gate", from: 2, to: 1, tune: "1 3 7 1'", tune2: "4 3 7, 1" },
    { id: "d5-03", ask: "gate", from: 1, to: -1, tune: "1 7, 1 3", tune2: "4 3 1 1" },
    { id: "d5-04", ask: "where", from: 2, to: 1, tune: "1 3 7 1'", tune2: "4 3 7, 1", at: 5 },
    { id: "d5-05", ask: "where", from: 2, to: 1, tune: "1 3 7 1'", tune2: "4 3 7, 1", at: 7 },
    { id: "d5-06", ask: "gate", from: -2, to: -1, tune: "1 4 3 1", tune2: "5 7 1' 1'" },
    { id: "d5-07", ask: "where", from: 1, to: -1, tune: "1 7, 1 3", tune2: "4 3 1 1", at: 5 },
    { id: "d5-08", ask: "gate", from: -1, to: 2, tune: "1 3 4 5", tune2: "3 2 7, 1", final: true },
  ] },
  { id: "d6", name: "정원 이사", jobs: [
    { id: "d6-01", ask: "sort", truth: "move", from: 0, to: 1, up: false, tune: "1 2 3 1", sh: 1 },
    { id: "d6-02", ask: "sort", truth: "gate", from: 0, to: 1, tune: "1 2 3 1", tune2: "5 4 3 2" },
    { id: "d6-03", ask: "move", from: 0, to: 2, tune: "1 2 3 1", sh: 0, steps: ["seed"] },
    { id: "d6-04", ask: "move", from: 0, to: 1, tune: "1 3 5 3", sh: 0, steps: ["key"] },
    { id: "d6-05", ask: "move", from: 0, to: -1, tune: "1 3 5 3", sh: 0, steps: ["note"], at: 2 },
    { id: "d6-06", ask: "move", from: 1, to: -1, up: false, tune: "5 3 1 3", steps: ["seed", "key"] },
    { id: "d6-07", ask: "move", from: 1, to: 2, up: false, tune: "5 7 1' 7", sh: 0, steps: ["note"], at: 2 },
    { id: "d6-08", ask: "move", from: -1, to: 1, tune: "3 2 1 5,", steps: ["seed", "key", "note"], at: 4, final: true },
  ] },
  { id: "d7", name: "열다섯 정원", jobs: [
    { id: "d7-01", ask: "grow", tonic: "F#", start: ["C#", "G#", "D#", "A#"], guide: false },
    { id: "d7-02", ask: "name", tonic: "C#", deg: 7 },
    { id: "d7-03", ask: "grow", tonic: "Gb", start: ["Bb", "Eb", "Ab", "Db"], guide: false },
    { id: "d7-04", ask: "name", tonic: "Cb", deg: 4 },
    { id: "d7-05", ask: "find", key: -5, mode: "major" },
    { id: "d7-06", ask: "grow", tonic: "E", mode: "minor", guide: false },
    { id: "d7-07", ask: "grow", tonic: "C", mode: "minor", start: ["Bb", "Eb"], guide: false },
    { id: "d7-08", ask: "gather", key: -3, tune: "1 5, 4 7, | 5 4 7 1'", start: ["Bb", "Eb", "Ab", "Db"], final: true },
  ] },
];
// 스파이크의 하루: 조작마다 하나씩 열 건
const SPIKE = { id: "sp", name: "조표 정원 스파이크", jobs: [
  { id: "sp-01", ask: "gap", tonic: "C", at: 3 },
  { id: "sp-02", ask: "grow", tonic: "G" },
  { id: "sp-03", ask: "name", tonic: "F", deg: 4 },
  { id: "sp-04", ask: "gather", key: 1, tune: "1 7, 5 7 | 1' 7 7, 1" },
  { id: "sp-05", ask: "where", key: 1, tune: "3 2 1 7, | 1 3 5 1'", at: 4 },
  { id: "sp-06", ask: "order", key: 3, have: 2, place: true },
  { id: "sp-07", ask: "find", key: -3, mode: "major" },
  { id: "sp-08", ask: "gate", from: 2, to: 1, tune: "1 3 7 1'", tune2: "4 3 7, 1" },
  { id: "sp-09", ask: "where", from: 2, to: 1, tune: "1 3 7 1'", tune2: "4 3 7, 1", at: 7 },
  { id: "sp-10", ask: "move", from: 0, to: 2, tune: "1 2 3 1", sh: 0, steps: ["seed", "key", "note"], at: 3, final: true },
] };
// 가락 은행: 네 음짜리 마디. v1.0의 일감이 쓰는 마디에서 모았다. 재료이지 정답표가 아니다
const BARS = ["1 2 3 1", "1 3 5 3", "5 3 1 3", "1 3 7 1'", "5 7 1' 7", "1 7, 1 3", "1 4 3 1", "5 6 7 1'", "3 5 4 2", "1 7, 5 7", "3 2 1 7,", "1' 7 5 3", "1 3 4 5"];   // 여는 마디
const ENDS = ["4 3 2 1", "4 3 7, 1", "3 2 1 1", "4 2 1 1", "5 4 7 1'", "1' 7 7, 1", "3 2 7, 1", "4 5 6 1'", "1 3 5 1'", "5 7 1' 1'"];                                  // 닫는 마디: 으뜸음으로 끝난다

// 발견 장면도 일감의 악보·꽃밭·재생 자료를 그대로 쓴다. 화면을 다룰 일은 없다.
function lessonBoard(k, label, reveal = false) {
  return { label, parts: [clef(), sigPart(sigSigns(k), { wide: true, reveal })] };
}
function lessonRow(k, notes, { label = "", focus = [], whole = false, i0 = 0 } = {}) {
  const acc = writeAcc(notes, () => keyState(k));
  const parts = noteParts(notes, acc, { head: whole ? "w" : "q", i0 });
  parts.forEach((p) => { if (p.t === "note") p.ring = focus.includes(p.i - i0); });
  return { label, parts: [clef(), sigPart(sigSigns(k)), ...parts, { t: "end" }] };
}
function lessonGarden(k, { mode = "major", alt, pitches, board = k, seed = true, sel, focus = [], bridges = [], guide, rows } = {}) {
  const notes = pitches || keyScale(k, mode);
  const spelling = alt || notes.slice(0, 7).reduce((st, p) => { st[p.L] = p.a; return st; }, zero());
  const bed0 = midiOf(notes[0]), pots = scalePots(notes, spelling, bed0);
  const arcs = bridgesOf(pots).map((g) => Object.assign(g, { emphasis: bridges.includes(g.i) }));
  return {
    staff: rows || [lessonBoard(board)],
    bed: { bed0, pots, bridges: arcs, labels: true, guide, mode: "none",
      sel, focusLetters: focus, seed: seed === true ? 0 : seed === false ? null : seed },
  };
}
function lessonKeys() {
  return { staff: [], bed: { bed0: 60, pots: [], bridges: [], labels: false, seed: null, mode: "none" } };
}
function lessonJob(id, { complete = true, policy, rings = [] } = {}) {
  const seed = DAYS.flatMap((d) => d.jobs).find((j) => j.id === id);
  const job = jobOf(policy ? Object.assign({}, seed, { policy }) : seed);
  const state = F.open(job);
  if (complete) {
    state.si = job.steps.length - 1;
    state.input = job.steps[state.si].fix();
    state.phase = "done";
  }
  const view = job.view(state);
  view.bed.mode = "none";
  view.staff.forEach((row) => row.parts.forEach((p) => {
    if (p.t === "note" && rings.includes(p.i)) p.ring = true;
  }));
  return { view, sound: job.sound(state) };
}
function lessonChase(scale, degrees) {
  return degrees.map((d) => ({ midi: midiOf(scale[d - 1]), ref: "pot", i: d - 1, len: 1 }));
}
function lessonRaisedMinor() {
  const notes = harmonicMinor(0);
  return lessonGarden(0, { pitches: notes, sel: notes[6].L, rows: [lessonRow(0, notes, { whole: true, focus: [6] })] });
}
function lessonTransposition(bare) {
  const original = tuneOf("1 3 4 5", 0, "major", 0);
  const moved = moveTune(original, moveOf(0, -1, true));
  const board = bare ? 0 : -1;
  const heard = moved.map((p) => Object.assign({}, p, { a: keyState(board)[p.L] }));
  const rows = [lessonRow(0, original, { label: "원래 가락" }),
    lessonRow(board, heard, { label: "옮긴 가락", focus: [2], i0: original.length })];
  return { view: lessonGarden(-1, { rows, alt: keyState(board) }), sound: seqOf(heard, "note", original.length) };
}
function lessonSpelling() {
  const sharp = keyScale(7), flat = keyScale(-7);
  const rows = [lessonRow(7, [sharp[6]], { label: "C♯장조 · 일곱째", whole: true, focus: [0] }),
    lessonRow(-7, [flat[3]], { label: "C♭장조 · 넷째", whole: true, i0: 1, focus: [0] })];
  return lessonGarden(-7, { rows, sel: flat[3].L });
}
function lessonGateFocus() {
  const v = lessonJob("d5-01", { rings: [4] }).view;
  v.bed.sel = 3;
  v.bed.focusCells = [cellOf(3, 0, v.bed.bed0)];
  return v;
}
function lessonClarinet(transposeWritten) {
  const original = tuneOf("1 2 3 1", 0, "major", 0);
  const instrumentKey = transposeWritten ? 2 : 0;
  const soundingKey = transposeWritten ? 0 : -2;
  const written = transposeWritten ? moveTune(original, moveOf(0, 2, true)) : original;
  const sounding = moveTune(written, moveOf(instrumentKey, soundingKey, false));
  return lessonGarden(soundingKey, { rows: [lessonRow(instrumentKey, written, { label: "클라리넷 악보" }),
    lessonRow(soundingKey, sounding, { label: "실제 소리", i0: written.length })] });
}
const lessonSilent = () => [];
const lessonHearScale = (k, mode = "major") => () => seqOf(keyScale(k, mode), "pot");
const lessonHearDegrees = (k, degrees) => () => lessonChase(keyScale(k), degrees);
const lessonFromJob = (id, options) => () => lessonJob(id, options).view;
const lessonHearJob = (id, begin = 0, end) => () => lessonJob(id).sound.slice(begin, end);
const lessonScale = (k, options) => () => lessonGarden(k, options);
function lessonPage(say, view, sound = lessonSilent) { return { say, view, sound }; }

const SCENES = [
  { id: "S1", title: "건반을 펴면", trigger: { day: "d0", after: "d0-03" }, pages: [
    lessonPage("피아노 건반을 한 줄로 펴면 꽃밭이 돼요.", lessonKeys),
    lessonPage("흰 칸이든 검은 칸이든 한 칸이 반음이에요.", lessonKeys, () => Array.from({length: 13}, (_, i) => ({midi: 60 + i, len: 1, ref: "cell", i}))),
    lessonPage("E와 F, B와 C 사이에는 검은 칸이 없어요. 한 칸뿐이에요.", lessonScale(0, { bridges: [2, 6] }), lessonHearDegrees(0, [3, 4, 7, 8])),
  ] },
  { id: "S2", title: "화분 하나, 다리 둘", trigger: { day: "d1", after: "d1-01" }, pages: [
    lessonPage("화분 하나를 옮기면 양쪽 다리가 함께 달라져요.", lessonScale(1, { alt: keyState(0), guide: MAJOR, bridges: [5, 6] })),
    lessonPage("F를 한 칸 올리면 E–F는 온음, F♯–G는 반음이 돼요.", lessonScale(1, { sel: 3, guide: MAJOR, bridges: [5, 6] }), lessonHearDegrees(1, [6, 7, 8])),
    lessonPage("그래서 G장조에서 옮기는 화분은 F 하나예요.", lessonScale(1, { guide: MAJOR }), lessonHearScale(1)),
  ] },
  { id: "S3", title: "글자는 한 번씩", trigger: { day: "d1", after: "d1-03" }, pages: [
    lessonPage("음계에는 일곱 글자가 한 번씩 들어가요.", lessonScale(-1)),
    lessonPage("A♯과 B♭은 같은 칸이에요. 소리도 같아요.", lessonScale(-1, { sel: 6 }), lessonHearDegrees(-1, [4])),
    lessonPage("하지만 A는 이미 셋째 자리에 있어요. 넷째는 B♭이에요.", lessonScale(-1, { sel: 6, focus: [5, 6] }), lessonHearScale(-1)),
  ] },
  { id: "S4", title: "같은 표가 자꾸", trigger: { day: "d2", enter: "d2" }, pages: [
    lessonPage("G장조 가락을 적어 봤어요. F마다 ♯이 붙어요.", lessonFromJob("d2-01", { complete: false }), lessonHearJob("d2-01")),
    lessonPage("늘 올리는 음이라면 맨 앞에 한 번만 적으면 돼요.", lessonFromJob("d2-01")),
    lessonPage("이 표지판이 조표예요. 소리는 그대로예요.", lessonFromJob("d2-01"), lessonHearJob("d2-01")),
  ] },
  { id: "S5", title: "표지판과 임시표", trigger: { day: "d2", after: "d2-03" }, pages: [
    lessonPage("표지판의 표는 그 글자의 모든 음에 닿아요.", lessonFromJob("d2-01", { rings: [1, 3, 5, 6] }), lessonHearJob("d2-01")),
    lessonPage("마디가 바뀌어도 닿아요. 다음 표지판이 나올 때까지예요.", lessonFromJob("d2-01", { rings: [5, 6] })),
    lessonPage("음표 앞의 임시표는 그 마디, 그 줄·칸에서만 통해요.", lessonFromJob("d2-07", { rings: [1, 4] }), lessonHearJob("d2-07")),
  ] },
  { id: "S6", title: "다섯째로 가면 ♯ 하나 더", trigger: { day: "d3", enter: "d3" }, pages: [
    lessonPage("C장조의 다섯째 화분 G에 씨앗을 옮겨 심어요.", lessonScale(0, { seed: 7, sel: 4 }), lessonHearDegrees(0, [1, 5])),
    lessonPage("G장조가 되려면 F를 올려야 해요. ♯이 하나 늘었어요.", lessonScale(1, { sel: 3 }), lessonHearScale(1)),
    lessonPage("다섯째로 갈 때마다 하나씩, F C G D A E B 차례예요.", lessonScale(7, { rows: [lessonBoard(7, "", true)] })),
  ] },
  { id: "S7", title: "넷째로 가면 ♭ 하나 더", trigger: { day: "d3", after: "d3-04" }, pages: [
    lessonPage("이번에는 C장조의 넷째 화분 F로 가요.", lessonScale(0, { seed: 5, sel: 3 }), lessonHearDegrees(0, [1, 4])),
    lessonPage("F장조가 되려면 B를 내려야 해요. ♭이 하나 늘었어요.", lessonScale(-1, { sel: 6 }), lessonHearScale(-1)),
    lessonPage("넷째로 갈 때마다 하나씩, B E A D G C F 차례예요.", lessonScale(-7, { rows: [lessonBoard(-7, "", true)] })),
    lessonPage("♯의 차례를 거꾸로 읽은 것과 같아요.", lessonScale(0, { rows: [lessonBoard(7, "샵의 차례"), lessonBoard(-7, "플랫의 차례")] })),
  ] },
  { id: "S8", title: "마지막 ♯의 한 칸 위", trigger: { day: "d4", enter: "d4" }, pages: [
    lessonPage("새로 올리는 화분은 늘 새 정원의 일곱째였어요.", lessonScale(3, { sel: 4 })),
    lessonPage("일곱째의 한 칸 위가 으뜸음이에요.", lessonScale(3, { sel: 4, bridges: [6] }), lessonHearDegrees(3, [7, 8])),
    lessonPage("마지막 ♯이 G♯이면 A장조예요.", lessonScale(3), lessonHearScale(3)),
  ] },
  { id: "S9", title: "끝에서 둘째 ♭", trigger: { day: "d4", after: "d4-02" }, pages: [
    lessonPage("새로 내리는 화분은 늘 새 정원의 넷째였어요.", lessonScale(-3, { sel: 5 })),
    lessonPage("하나 앞의 ♭은 앞 정원의 넷째, 곧 이 정원의 으뜸음이에요.", lessonScale(-3, { sel: 2 }), lessonHearScale(-3)),
    lessonPage("♭이 하나뿐이면 B♭에서 넷을 거꾸로 세요. F장조예요.", lessonScale(-1, { sel: 6 }), lessonHearDegrees(-1, [4, 3, 2, 1])),
  ] },
  { id: "S10", title: "같은 표지판, 두 으뜸음", trigger: { day: "d4", after: "d4-04" }, pages: [
    lessonPage("표지판 하나를 장조와 단조가 함께 써요.", lessonScale(1, { seed: false })),
    lessonPage("G에서 시작하면 G장조예요.", lessonScale(1), lessonHearScale(1)),
    lessonPage("여섯째 화분 E에서 시작하면 E단조예요. 나란한조라고 해요.", lessonScale(1, { mode: "minor" }), lessonHearScale(1, "minor")),
    lessonPage("표지판만으로는 알 수 없어요. 가락이 끝나는 음을 봐요.", lessonFromJob("d4-07", { rings: [7] }), lessonHearJob("d4-07")),
  ] },
  { id: "S11", title: "대문", trigger: { day: "d5", enter: "d5" }, pages: [
    lessonPage("노래 중간에 조가 바뀌기도 해요. 조바꿈이에요.", lessonFromJob("d5-01"), lessonHearJob("d5-01")),
    lessonPage("겹세로줄 뒤에 새 표지판을 세워요. 여기가 대문이에요.", lessonFromJob("d5-01")),
    lessonPage("대문을 지나면 새 표지판만 따라요.", lessonGateFocus, lessonHearJob("d5-01", 4)),
  ] },
  { id: "S12", title: "표시는 셋, 소리는 하나", trigger: { day: "d5", after: "d5-03" }, pages: [
    lessonPage("대문의 ♮는 제자리로 돌아간 화분을 알려 줘요.", lessonFromJob("d5-02", { policy: "teach" })),
    lessonPage("♮를 새 표지판 뒤에 적는 악보도 있어요.", lessonFromJob("d5-02", { policy: "after" })),
    lessonPage("♮를 아예 적지 않는 악보도 있어요.", lessonFromJob("d5-02", { policy: "bare" })),
    lessonPage("어느 쪽이든 화분의 자리와 소리는 같아요.", lessonFromJob("d5-02", { policy: "bare" }), lessonHearJob("d5-02")),
  ] },
  { id: "S13", title: "이사", trigger: { day: "d6", enter: "d6" }, pages: [
    lessonPage("노래가 너무 높으면 가락 전체를 낮춰 적어요.", lessonFromJob("d6-01"), lessonHearJob("d6-01", 0, 4)),
    lessonPage("가락을 통째로 옮기는 것, 조옮김이에요.", lessonFromJob("d6-01", { rings: [4, 5, 6, 7] }), lessonHearJob("d6-01", 4)),
    lessonPage("조바꿈은 한 곡 안에서, 조옮김은 곡을 통째로예요.", lessonFromJob("d6-02")),
  ] },
  { id: "S14", title: "반만 옮기면", trigger: { day: "d6", after: "d6-05" }, pages: [
    lessonPage("조옮김은 씨앗, 표지판, 음표를 함께 옮겨요.", () => lessonTransposition(false).view, () => lessonTransposition(false).sound),
    lessonPage("음표만 옮기고 표지판을 두면 어떻게 될까요?", () => lessonTransposition(true).view, () => lessonTransposition(true).sound),
    lessonPage("간격이 달라져서 다른 가락이 돼요. 표지판도 함께 옮겨요.", () => lessonTransposition(false).view, () => lessonTransposition(false).sound),
  ] },
  { id: "S15", title: "자리는 흰 칸, 이름은 글자", trigger: { day: "d7", after: "d7-02" }, pages: [
    lessonPage("C♯장조의 일곱째는 흰 칸 C 자리에 있어요.", lessonScale(7, { sel: 6 }), lessonHearDegrees(7, [7])),
    lessonPage("하지만 이름은 B♯이에요. B 화분이 한 칸 올라왔으니까요.", lessonScale(7, { sel: 6, rows: [lessonRow(7, keyScale(7), { whole: true, focus: [6] })] })),
    lessonPage("이름은 칸이 아니라 화분의 글자가 정해요.", lessonSpelling),
  ] },
  { id: "S16", title: "단조의 임시표", trigger: { day: "d7", after: "d7-07" }, pages: [
    lessonPage("자연단음계의 일곱째를 한 칸 올리면 화성단음계예요.", lessonRaisedMinor, () => seqOf(harmonicMinor(0), "pot")),
    lessonPage("이 ♯은 표지판에 넣지 않아요. 그때마다 임시표로 적어요.", lessonRaisedMinor),
    lessonPage("표지판은 나란한 장조와 같은 것을 그대로 써요.", lessonScale(0, { mode: "minor", rows: [lessonBoard(0, "C장조"), lessonBoard(0, "A단조")] })),
  ] },
];

const MORE = [
  { id: "M1", title: "표지판이 바뀌어도, 바뀌지 않아도", afterDay: 5, pages: [
    lessonPage("표지판이 바뀐다고 늘 조바꿈인 것은 아니에요.", lessonFromJob("d5-01")),
    lessonPage("읽기 쉬우라고 표지판만 바꿔 적는 악보도 있어요.", lessonFromJob("d2-01", { complete: false })),
    lessonPage("표지판은 그대로 두고 임시표만으로 조가 바뀌기도 해요.", lessonFromJob("d2-07")),
  ] },
  { id: "M2", title: "표가 더 많은 조", afterDay: 7, pages: [
    lessonPage("G♯장조를 만들면 F에 ♯이 두 번 붙어요. 겹올림표예요.", lessonKeys),
    lessonPage("이런 조는 읽기 어려워서 같은 소리의 A♭장조로 적어요.", lessonScale(-4)),
    lessonPage("그래서 이 정원에는 표가 일곱 개까지인 조만 있어요.", lessonScale(7, { rows: [lessonBoard(-7), lessonBoard(7)] })),
  ] },
  { id: "M3", title: "장조도 단조도 아닌 음악", afterDay: 4, pages: [
    lessonPage("표지판이 비었다고 모두 C장조나 A단조는 아니에요.", lessonScale(0, { seed: false })),
    lessonPage("장조·단조가 아닌 음계나, 조가 없는 음악도 있어요.", lessonKeys),
    lessonPage("끝나는 음도 단서일 뿐이에요. 늘 으뜸음으로 끝나지는 않아요.", lessonFromJob("d4-07", { rings: [7] })),
  ] },
  { id: "M4", title: "악기마다 다른 악보", afterDay: 6, pages: [
    lessonPage("B♭ 클라리넷은 적힌 음보다 두 칸 낮게 소리 나요.", () => lessonClarinet(false)),
    lessonPage("그래서 악보를 미리 두 칸 높게 옮겨 적어 둬요.", () => lessonClarinet(true)),
    lessonPage("조옮김은 이런 악기의 악보를 만들 때도 써요.", lessonFromJob("d6-01")),
  ] },
  { id: "M5", title: "같은으뜸조", afterDay: 7, pages: [
    lessonPage("C장조와 C단조는 으뜸음이 같아요. 같은으뜸조라고 해요.", lessonScale(0, { rows: [lessonBoard(0, "C장조"), lessonBoard(-3, "C단조")] })),
    lessonPage("나란한조는 표지판이 같고, 같은으뜸조는 으뜸음이 같아요.", lessonScale(-3, { rows: [lessonBoard(-3, "E♭장조"), lessonBoard(-3, "C단조")] })),
    lessonPage("C단조의 표지판은 ♭ 셋이에요. C장조와는 달라요.", lessonScale(-3, { mode: "minor" })),
  ] },
];
