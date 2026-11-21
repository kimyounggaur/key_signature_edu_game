// 화면의 크기·그림·음향은 각 전용 검사에서 다룬다. 여기서는 실제 부팅,
// 단추 이벤트, 화면 전환 및 영구 저장을 새 VM에서 반복해 확인한다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { ROOT } from "./load.mjs";

const files = ["theory", "flow", "seeds", "view", "audio", "store", "screens", "run"];
const source = files.map(f => readFileSync(ROOT + "src/" + f + ".js", "utf8")).join("\n");
const entry = /\bboot\(\);\s*$/;
assert.ok(entry.test(source), "부팅 진입점");
const ids = [...readFileSync(ROOT + "src/frame.html", "utf8").matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]);
const storage = new Map();
const checks = [];
function test(name, fn) {
  try { fn(); checks.push([name, true]); }
  catch (error) { checks.push([name, false]); console.error(name + "\n" + error.stack); }
}

function makeNode() {
  const events = new Map();
  return {
    setAttribute(name,value) { this[name]=String(value); },
    dataset: {}, clientWidth: 320, style: {setProperty(){}},
    addEventListener(type, handler) { if (!events.has(type)) events.set(type, []); events.get(type).push(handler); },
    click() { for (const handler of events.get("click") || []) handler({target: this, detail: 0}); }
  };
}
function open(hash = "", records = storage) {
  const nodes = new Map(ids.map(id => [id, makeNode()]));
  const window = makeNode();
  window.innerHeight = 640;
  const document = { ...makeNode(), getElementById: id => nodes.get(id), querySelectorAll: () => [], activeElement: null };
  const localStorage = {
    getItem: k => records.get(k) ?? null,
    setItem: (k, v) => records.set(k, String(v)),
    removeItem: k => records.delete(k)
  };
  const ctx = {window, document, location:{hash}, navigator:{}, localStorage, performance, console};
  const api = runInNewContext(source.replace(entry, `
    const originalTests = selfTest();
    render = () => {};
    play = () => {};
    stopRun = () => {};
    fx = () => {};
    boot();
    ({App, F, flow, action, next, confirm, chooseReviewKind, STORE, SCENES, MORE, originalTests, sameSeed,
      freezeRandom: n => { Date.now = () => n; }})
  `), ctx, { filename: "garden-app.js" });
  return Object.assign(api, {nodes, window, saved: () => JSON.parse(records.get("ksg_save_v1") || "null")});
}
function readScene(app, seen) {
  while (app.App.screen === "scene") {
    const current = app.App.scene;
    const page = current.page;
    if (page === 0) seen?.push(current.id);
    const scene = [...app.SCENES, ...app.MORE].find(s => s.id === current.id);
    assert.ok(page >= 0 && page < scene.pages.length);
    app.action("scene-next");
    if (page < scene.pages.length - 1) assert.equal(app.App.scene.page, page + 1);
  }
}
function completeJob(app) {
  const { App } = app;
  assert.equal(App.screen, "play");
  const job = App.job, n = App.results.length;
  let steps = 0;
  while (App.S.phase !== "done") {
    assert.ok(++steps <= job.steps.length);
    app.flow({input: job.steps[App.S.si].fix()});
    app.nodes.get("mainBtn").click();
  }
  assert.equal(App.results.length, n + 1);
}
function throughDay(app, seen) {
  let turns = 0;
  while (app.App.screen !== "end") {
    assert.ok(++turns <= 30);
    if (app.App.screen === "scene") readScene(app, seen);
    else if (app.App.S.phase === "done") app.next();
    else completeJob(app);
  }
}
function firstGarden() {
  const app = open("", new Map());
  app.action("continue"); throughDay(app);
  app.action("map");
  return app;
}

test("기본 부팅, 저장 전 진행 잠금, 페이지 자가검사 24개", () => {
  const app = open();
  assert.equal(app.App.screen, "map");
  assert.equal(app.originalTests.pass, 24);
  assert.equal(app.window.__tests.pass, app.window.__tests.total);
  for (const action of ["day:d7", "review", "free"]) { app.action(action); assert.equal(app.App.screen, "map"); }
  app.action("continue");
  assert.equal(app.App.job.id, "d0-01");
  app.nodes.get("mainBtn").click();
  assert.equal(app.App.results.length, 0);
  assert.equal(app.App.S.tries, 0);
});

test("전체 63건, 첫 교정, 방문 재개, 발견 16개, 누적 통계 및 8개 도장", () => {
  storage.clear();
  let app = open(); const seen = [];
  app.action("continue");
  const first = app.App.job.steps[0], wrong = first.opts.findIndex((_, i) => !first.ok({opt:i}));
  app.nodes.get("opt" + wrong).click();
  app.nodes.get("mainBtn").click();
  assert.equal(app.App.S.tries, 1); assert.equal(app.App.results.length, 0);
  app.nodes.get("mainBtn").click();
  assert.equal(app.App.S.tries, 2); assert.equal(app.App.S.phase, "ask");
  app.nodes.get("mainBtn").click();
  assert.equal(app.App.results[0].mark, "half");
  app.action("map"); app = open(); app.action("continue");
  assert.equal(app.App.job.id, "d0-02");
  for (let day = 0; day < 8; day++) {
    if (day > 0) app.action("next-day");
    throughDay(app, seen);
    assert.equal(app.App.save.days["d" + day].stamp, true);
    assert.equal(app.App.save.days["d" + day].runs, 1);
  }
  const save = app.saved();
  assert.deepEqual(save.stats, {jobs:63, full:62, half:1, reviews:0});
  assert.equal(save.cards.length, 15); assert.equal(save.scenes.length, 16);
  assert.deepEqual(seen, Array.from({length:16}, (_, i) => "S" + (i+1)));
  assert.ok(Object.values(save.settings.seen).every(Boolean));
  assert.equal(save.active, null);
  app.action("map"); app.action("free"); assert.equal(app.App.screen, "free");
  app.action("free-mode"); assert.equal(app.App.free.mode, "minor");
  app.action("map"); app.action("book"); app.action("book:more"); app.action("scene:M2");
  readScene(app); assert.equal(app.App.screen, "book");
  assert.deepEqual(app.saved().stats, save.stats);
});

test("설정 재로드 및 모두 열기, 기록 삭제 2단계", () => {
  const records = new Map();
  let app = open("", records); app.action("settings");
  for (const key of ["motion", "gatePolicy", "openAll"]) app.action("setting:" + key);
  app = open("", records);
  assert.equal(app.App.save.settings.motion, "less");
  assert.equal(app.App.save.settings.gatePolicy, "after");
  assert.equal(app.App.save.settings.openAll, true);
  app.action("free"); assert.equal(app.App.screen, "free");
  app.action("map"); app.action("settings");
  app.action("setting:reset"); assert.equal(app.App.resetPending, true); assert.equal(records.has("ksg_save_v1"), true);
  app.action("setting:reset"); assert.equal(app.App.resetPending, false); assert.equal(records.has("ksg_save_v1"), false);
});

test("복습 정답은 약한 갈래의 가장 오래된 기록을 지우며 정원 통계에 가산되지 않음", () => {
  const app = open();
  const before = app.saved();
  assert.equal(before.stats.jobs, 63);
  app.action("review"); assert.equal(app.App.screen, "play"); assert.equal(app.App.day.jobs.length, 3);
  assert.equal(app.App.review.kind, "gap");
  for (let i = 0; i < 3; i++) { completeJob(app); app.next(); }
  assert.equal(app.App.screen, "map");
  const after = app.saved();
  assert.deepEqual(after.stats, {...before.stats, reviews:1});
  assert.deepEqual(after.jobs, before.jobs);
  assert.equal(after.recent.length, 0);
});

test("최초 0단 완료 뒤 어려움 없는 복습도 매번 서로 다른 세 건", () => {
  const app = firstGarden();
  for (let i = 1; i <= 20; i++) {
    app.freezeRandom(i); app.action("review");
    assert.equal(app.App.review.mixed, true);
    assert.equal(new Set(app.App.day.jobs.map(app.sameSeed)).size, 3, "난수 씨앗 " + i);
    app.action("map");
  }
});

test("발견 직전과 첫 장에서 닫고 재개해도 미확인 S1을 다시 표시", () => {
  for (const stage of ["done", "scene"]) {
    const records = new Map();
    let app = open("", records);
    app.action("continue");
    for (let i = 0; i < 3; i++) { completeJob(app); if (i < 2 || stage === "scene") app.next(); }
    assert.equal(app.App.screen, stage === "done" ? "play" : "scene");
    app = open("", records); app.action("continue");
    assert.equal(app.App.screen, "scene", stage + " 상태에서 새 방문");
    assert.equal(app.App.scene.id, "S1"); readScene(app);
    assert.equal(app.App.job.id, "d0-04");
    assert.equal(app.saved().stats.jobs, 3);
  }
});

test("해시 체험은 기록을 변경하지 않음", () => {
  const records = new Map();
  const a = open("#d3-5", records);
  assert.equal(a.App.job.id, "d3-05"); completeJob(a); a.next();
  assert.equal(records.size, 0);
  for (const hash of ["#sp", "#d7"]) {
    const demo = open(hash, records);
    const firstId = demo.App.job.id;
    throughDay(demo);
    demo.action("replay");
    assert.equal(demo.App.demo, true);
    assert.equal(demo.App.job.id, firstId);
    assert.equal(demo.App.screen, "play");
    assert.equal(demo.App.results.length, 0);
    assert.equal(records.size, 0);
  }
});

for (const [name, success] of checks) console.log((success ? "✓ " : "✗ ") + name);
if (checks.some(([, success]) => !success)) process.exitCode = 1;
