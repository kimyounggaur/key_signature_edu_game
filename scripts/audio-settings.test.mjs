// 소리 설정과 화면 시계의 경계 조건. 실제 단말의 소리와 지연은 실기기 검수에서 듣는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";

const source = readFileSync(new URL("../src/audio.js", import.meta.url), "utf8");
const seq = [{ midi: 60, len: 1, ref: "pot", i: 0 }];

function fixture(volume, screen = "play") {
  const App = { sound: false, speed: 1, screen, save: { settings: { volume } }, S: null };
  const page = vm.createContext({
    App, seq,
    window: {}, navigator: {},
    performance: { now: () => 20000 },
    document: { querySelectorAll: () => [] },
    requestAnimationFrame: () => 1, cancelAnimationFrame: () => {},
    setState: (patch) => Object.assign(App, patch)
  });
  const evaluate = (script) => vm.runInContext(script, page);
  evaluate(source);
  return { App, evaluate };
}

test("꺼진 설정에서는 손짓·화분·효과음이 소리를 깨우지 않고 듣기 표시는 계속된다", () => {
  const { App, evaluate } = fixture(0);
  evaluate(`let requests = 0; Object.defineProperty(window, 'AudioContext', { get() { requests++; } });
    audio(); blip(60); fx('good'); play(seq);`);
  assert.equal(evaluate("requests"), 0);
  assert.equal(evaluate("ctx"), null);
  assert.equal(evaluate("soundOn()"), false);
  assert.equal(evaluate("run.perf"), true);
  assert.equal(evaluate("run.t0"), 20.12);
  assert.equal(App.playing, true);
});

test("소리 크기와 폴백이 master gain과 HUD 상태에 반영된다", () => {
  const { App, evaluate } = fixture(1);
  evaluate("ctx = { state: 'running' }; master = { gain: {} }");
  for (const [volume, gain] of [[1, 0.4], [2, 0.8], [3, 1], [0, 0], [undefined, 0.8]]) {
    App.save.settings.volume = volume;
    evaluate("applyAudioSettings()");
    assert.equal(evaluate("master.gain.value"), gain);
    assert.equal(App.sound, gain > 0);
  }
});

test("듣는 중 끄면 남은 발진기를 취소하고 현재 박 그대로 화면 시계로 전환한다", () => {
  const { App, evaluate } = fixture(2);
  evaluate(`ctx = { state: 'running', currentTime: 8, outputLatency: 0.1 };
    master = { gain: { value: 0.8 } };
    run = { t0: 5, end: 10, perf: false };
    let stops = 0; live.add({ stop() { stops++; } });
  `);
  App.save.settings.volume = 0;
  evaluate("applyAudioSettings()");
  assert.equal(evaluate("stops"), 1);
  assert.equal(evaluate("live.size"), 0);
  assert.equal(evaluate("run.perf"), true);
  assert.ok(Math.abs(evaluate("20 - run.t0") - 2.9) < 1e-8);
  assert.ok(Math.abs(evaluate("run.end - 20") - 2.1) < 1e-8);
  assert.equal(App.save.settings.volume, 0);
});

test("발견·자유 정원의 듣기 중단은 일감 상태를 만들지 않고 현재 화면에 안내한다", () => {
  const { App, evaluate } = fixture(3, "free");
  evaluate("haltRun()");
  assert.equal(App.S, null);
  assert.equal(App.playing, false);
  assert.match(App.notice, /소리 켜기/);
  App.screen = "play"; App.S = { si: 2 };
  evaluate("haltRun()");
  assert.equal(App.S.si, 2);
  assert.equal(App.S.msg.tone, "warn");
});
