// 제품 콘텐츠가 실제 이론·채점·악보 그리기 함수와 함께 동작하는지 확인한다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext, Script } from "node:vm";
import { ROOT } from "./load.mjs";

const source = ["theory", "flow", "seeds", "view", "store", "screens"]
  .map((name) => readFileSync(ROOT + "src/" + name + ".js", "utf8"))
  .join("\n\n");
const vm = (expression) => runInNewContext(source + "\n" + expression, {}, { filename: "garden-product.js" });
const api = vm("({DAYS, F, jobOf, KEYS, keyScale, harmonicMinor, melodicMinorUp, midiOf, staffSvg, sigSigns, sigPart, clef, writeAcc, noteParts, SCENES, MORE, STORE, CAUSE_KIND, SCREENS, keyName})");
const native = (value) => JSON.parse(JSON.stringify(value));
let passed = 0;

function equal(actual, expected, name) {
  assert.deepEqual(native(actual), expected, name);
  passed++;
}
function check(condition, name) {
  assert.ok(condition, name);
  passed++;
}
function checkView(view, name) {
  check(Array.isArray(view.staff) && view.bed && Array.isArray(view.bed.pots), name + " 악보와 꽃밭");
  check(view.bed.pots.every(p => Number.isFinite(p.pos) && p.pos >= 0 && p.pos <= 12), name + " 화분 위치");
  if (!view.staff.length) return;
  for (const [width, spacing] of [[296, 10], [366, 12]]) {
    const rendered = api.staffSvg(view.staff, width, spacing);
    check(typeof rendered.html === "string" && rendered.html.length > 0 && !/undefined|NaN|Infinity/.test(rendered.html), name + " SVG " + width);
  }
}
function checkSound(sound, name) {
  check(Array.isArray(sound) && sound.every(e => Number.isInteger(e.midi) && e.midi >= 0 && e.midi <= 127 && e.len > 0), name + " 재생음");
}

const html = readFileSync(ROOT + "src/frame.html", "utf8");
const ids = [...html.matchAll(/\bid="([\w-]+)"/g)].map(match => match[1]);
equal(new Set(ids).size, ids.length, "기본 틀의 ID는 고유");
equal((html.match(/\/\*JS\*\//g) || []).length, 1, "스크립트 삽입 위치");
equal((html.match(/\/\*CSS\*\//g) || []).length, 1, "스타일 삽입 위치");
const runtime = readFileSync(ROOT + "src/run.js", "utf8");
new Script(runtime, { filename: "run.js" });
const { DAYS, F } = api;
const jobs = DAYS.flatMap(day => day.jobs);
equal(DAYS.map(day => day.jobs.length), [7, 8, 8, 8, 8, 8, 8, 8], "정원별 일감 수");
equal(new Set(jobs.map(seed => seed.id)).size, 63, "정식 일감 63건");
const kinds = { choice: 0, pots: 0, plot: 0, pick: 0, staff: 0 };
const { STORE } = api;
STORE.configure(api.CAUSE_KIND);
let save = STORE.defaults();
const earned = [[0], [-2,-1,1,2], [], [-4,-3,3,4,5], [], [], [], [-7,-6,-5,6,7]];
for (const [dayIndex, day] of DAYS.entries()) {
  check(STORE.unlocked(save, dayIndex), day.id + " 진도로 열림");
  const oldCards = new Set(save.cards);
  save = STORE.begin(save, day);
  for (const [jobIndex, seed] of day.jobs.entries()) {
    const job = api.jobOf(seed);
    let state = F.open(job);
    for (const [index, step] of job.steps.entries()) {
      kinds[step.kind]++;
      equal(state.si, index, seed.id + " 판단 순서");
      checkView(job.view(state), seed.id);
      checkSound(job.sound(state), seed.id);
      state = { ...state, input: step.fix() };
      state = { ...state, ...F.confirm(job, state) };
    }
    check(state.phase === "done" && !state.helped, seed.id + " 확정으로 완료");
    save = STORE.record(save, day, jobIndex, {id: job.id, key: job.key, mark: "full", causes: state.causes});
    equal(save.jobs[seed.id], 2, seed.id + " 결과 저장");
  }
  save = STORE.finish(save, day, save.active.results);
  check(save.days[day.id].done && save.days[day.id].stamp, day.id + " 첫 완주 도장");
  equal([...save.cards].filter(k => !oldCards.has(k)).sort((a,b) => a-b), earned[dayIndex], day.id + " 새 도감 카드");
}
equal(kinds, { choice: 9, pots: 27, plot: 10, pick: 14, staff: 8 }, "다섯 조작의 정식 판단 68개");
equal([...save.cards].sort((a,b) => a-b), Array.from({length: 15}, (_, i) => i-7), "완주 시 15장 해금");
equal(save.stats, {jobs: 63, full: 63, half: 0, reviews: 0}, "정식 완주 통계");

const sceneTriggers = ["d0-03", "d1-01", "d1-03", "d2", "d2-03", "d3", "d3-04", "d4", "d4-02", "d4-04", "d5", "d5-03", "d6", "d6-05", "d7-02", "d7-07"];
equal(api.SCENES.map(s => s.id), Array.from({ length: 16 }, (_, i) => "S" + (i + 1)), "발견 장면 16개");
equal(api.SCENES.map(s => s.trigger.after || s.trigger.enter), sceneTriggers, "발견 시점");
equal(api.SCENES.map(s => s.pages.length), [3,3,3,3,3,3,4,3,3,4,3,4,3,3,3,3], "발견 장면 51장");
equal(api.MORE.map(s => [s.id, s.afterDay, s.pages.length]), [["M1",5,3], ["M2",7,3], ["M3",4,3], ["M4",6,3], ["M5",7,3]], "심화 5개와 해금 시점");
for (const scene of [...api.SCENES, ...api.MORE]) {
  for (const [index, card] of scene.pages.entries()) {
    const name = scene.id + "-" + (index + 1);
    check(typeof card.say === "string" && card.say.trim().length > 0 && [...card.say].length <= 40, name + " 문구 1~40자");
    const view = card.view();
    checkView(view, name);
    checkSound(card.sound(), name);
  }
}
const scene = (id) => api.SCENES.find(s => s.id === id).pages;
const midis = (page) => Array.from(page.sound(), item => item.midi);
const parts = (page) => page.view().staff.flatMap(row => row.parts);
const accCount = (page) => parts(page).filter(p => p.t === "note" && p.acc != null).length;
const s4 = scene("S4");
equal(accCount(s4[0]), 4, "S4 악보에 반복된 임시표");
equal(accCount(s4[2]), 0, "S4 조표로 모으면 임시표가 사라짐");
equal(midis(s4[0]), midis(s4[2]), "S4 모으기 전후 같은 가락");
const s12Signs = scene("S12").slice(0, 3).map(page => parts(page).filter(p => p.t === "sig").at(-1).signs.map(s => [s.L, s.sign]));
equal(s12Signs, [[[0,0],[3,1]], [[3,1],[0,0]], [[3,1]]], "S12 교육용·뒤에·새 표지판만");
const s14 = scene("S14");
const right = midis(s14[0]), wrong = midis(s14[1]);
equal(midis(s14[2]), right, "S14 조표 복원");
equal(wrong.map((v, i) => v - right[i]), [0,0,1,0], "S14 원래 조표를 두면 셋째 음만 반음 높음");
const s16 = scene("S16");
check(parts(s16[1]).some(p => p.t === "note" && p.acc === 1), "S16 화성단음계의 올림은 음표 앞에 표시");
check(parts(s16[1]).filter(p => p.t === "sig").every(p => p.signs.length === 0), "S16 A단조 빈 조표 유지");

const model = api.SCREENS.model;
const map = model({screen: "map", save: STORE.defaults(), available: false});
check(map.read.includes("기록이 저장되지 않아요"), "지도에 메모리 폴백 안내");
equal((map.content.match(/data-action="day:d[0-7]"/g) || []).length, 8, "지도에 정원 8곳");
for (const k of api.KEYS) {
  for (const mode of ["major", "minor"]) {
    const card = model({screen: "book", book: {tab: "cards", key: k, mode}, save});
    checkView(card.view, api.keyName(k) + " 카드");
    equal(card.listenSeq.map(e => e.midi), Array.from(api.keyScale(k, mode), api.midiOf), "도감 재생 " + k + "/" + mode);
    check(card.card.includes(api.keyName(k)) && card.card.includes(api.keyName(k, "minor")), "카드의 장조·나란한조 " + k);
  }
  const cases = {major: api.keyScale(k), minor: api.keyScale(k,"minor"), harmonic: api.harmonicMinor(k), melodic: api.melodicMinorUp(k)};
  for (const [mode, scale] of Object.entries(cases)) {
    const name = "자유 정원 " + k + "/" + mode;
    const screen = model({screen: "free", free: {key: k, mode}, save});
    const staff = screen.view.staff[0].parts;
    const notes = scale.map(p => ({ ...p, bar: 0 }));
    const state = Array(7).fill(0);
    for (const sign of api.sigSigns(k)) state[sign.L] = sign.sign;
    equal(staff.find(p => p.t === "sig").signs, native(api.sigSigns(k)), name + " 고정 조표");
    equal(staff.filter(p => p.t === "note").map(p => p.acc), native(api.writeAcc(notes, () => state)), name + " 임시표");
    equal(screen.listenSeq.map(e => e.midi), Array.from(scale, api.midiOf), name + " 재생");
    equal(screen.view.bed.pots.map(p => screen.view.bed.bed0 + p.pos), Array.from(scale, api.midiOf), name + " 화분");
    checkView(screen.view, name);
  }
}
console.log("제품 콘텐츠·렌더러 확인 " + passed + "개 통과 · 정원 8곳/63건/68판단 · S1~S16 51장 · M1~M5 15장 · 도감 15장 · 자유 정원 60가지");
