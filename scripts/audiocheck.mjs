// 소리 점검: 발진기 생성을 가로채 주파수, 예약 시각, 취소 여부를 적는다. 실제 소리는 듣지 않는다
import { open, ROOT } from "./pw.mjs";
import { writeFileSync } from "node:fs";
const SPY = () => {
  const log = []; window.__audio = log; window.__noise = [];
  const AC = window.AudioContext; if (!AC) return;
  const mk = AC.prototype.createOscillator, mb = AC.prototype.createBufferSource;
  AC.prototype.createOscillator = function () {
    const c = this, o = mk.call(this), e = { freq: null, startAt: null, stopAt: null, calledAt: null, cancels: [], wave: false };
    const set = o.frequency.setValueAtTime.bind(o.frequency); o.frequency.setValueAtTime = (v, w) => { e.freq = Math.round(v * 100) / 100; return set(v, w); };
    const pw = o.setPeriodicWave.bind(o); o.setPeriodicWave = (w) => { e.wave = true; return pw(w); };
    const start = o.start.bind(o); o.start = (w) => { e.startAt = w; e.calledAt = c.currentTime; log.push(e); return start(w); };
    const stop = o.stop.bind(o); o.stop = (w) => { if (w === undefined) e.cancels.push(c.currentTime); else e.stopAt = w; return stop(w); };
    return o;
  };
  AC.prototype.createBufferSource = function () { const s = mb.call(this), c = this, start = s.start.bind(s); s.start = (w) => { window.__noise.push({ at: w, calledAt: c.currentTime }); return start(w); }; return s; };
};
const out = { pass: 0, fail: 0, fails: [], facts: {} };
const ok = (cond, msg) => { if (cond) out.pass++; else { out.fail++; out.fails.push(msg); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const tapAt = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
const logOf = (page) => page.evaluate(() => window.__audio.map((e) => Object.assign({}, e)));
const mark = (page) => page.evaluate(() => window.__audio.length);
const since = async (page, n) => (await logOf(page)).slice(n);

{
  const { browser, page, errors } = await open(390, 844, "#sp-2", SPY);
  ok(await page.isVisible("#soundBtn"), "첫 손짓 전에는 소리 켜기가 보인다");
  await tapAt(page, '#pots .pot:not(.twin)[data-l="3"] .flower'); await page.waitForTimeout(120);
  ok(!(await page.isVisible("#soundBtn")) && (await page.evaluate(() => ctx.state)) === "running", "첫 손짓에 소리가 켜지고 소리 켜기가 사라진다");
  let L = await logOf(page); ok(L.length === 1 && L[0].freq === 698.46 && L[0].wave, `화분을 누르면 그 화분의 소리(F5 698.46Hz): ${JSON.stringify(L.map((e) => e.freq))}`);
  // 듣기: 여덟 음을 한 번에 예약한다
  let n = await mark(page); await page.tap("#listenBtn"); await page.waitForTimeout(60);
  L = await since(page, n); const beat = 60 / 84;
  ok(JSON.stringify(L.map((e) => e.freq)) === JSON.stringify([392, 440, 493.88, 523.25, 587.33, 659.26, 698.46, 783.99]), `G에서 시작하는 여덟 음(F는 아직 제자리): ${JSON.stringify(L.map((e) => e.freq))}`);
  ok(L.every((e) => Math.abs(e.calledAt - L[0].calledAt) < 0.02) && L[7].startAt - L[7].calledAt > 4.9, "여덟 음을 처음에 한꺼번에 예약한다(마지막 음은 5초 앞서 예약)");
  ok(L.every((e, i) => near(e.startAt - L[0].startAt, i * beat)), "음의 간격이 한 박(♩=84에서 0.7143초)");
  ok(near(L[0].startAt - L[0].calledAt, 0.12, 1e-6), "첫 음은 0.12초 뒤");
  ok(L.slice(0, 7).every((e) => near(e.stopAt - e.startAt, beat * 0.92 + 0.03)) && near(L[7].stopAt - L[7].startAt, 2 * beat * 0.92 + 0.03), "마지막 음만 두 박");
  out.facts.scale = L.map((e) => [e.freq, Math.round((e.startAt - L[0].startAt) * 10000) / 10000]);
  ok((await page.textContent("#listenBtn")) === "멈춤", "듣는 동안 단추는 멈춤");
  const lit = []; for (let i = 0; i < 9; i++) { await page.waitForTimeout(i ? 714 : 200); lit.push(await page.evaluate(() => { const e = document.querySelector("#pots .pot.lit"); return e ? Number(e.dataset.p) : -1; })); }
  ok(JSON.stringify(lit.slice(0, 8)) === JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7]), `지금 나는 음의 화분이 차례로 밝아진다: ${lit.join(",")}`);
  await page.waitForTimeout(1200);
  ok((await page.textContent("#listenBtn")) === "듣기" && !(await page.evaluate(() => App.playing)) && (await page.locator(".lit").count()) === 0, "끝나면 단추와 표시가 돌아온다");
  // 멈춤과 다시 시작: 앞선 예약을 시작 전에 취소한다
  n = await mark(page); await page.tap("#listenBtn"); await page.waitForTimeout(250); await page.tap("#listenBtn"); await page.waitForTimeout(60);
  L = await since(page, n); ok(L.length === 8 && L.every((e) => e.cancels.length === 1) && L.slice(1).every((e) => e.cancels[0] < e.startAt), "멈추면 여덟 음이 모두 취소되고, 아직 나지 않은 음은 시작 전에 끝난다");
  n = await mark(page); await page.tap("#listenBtn"); await page.waitForTimeout(150); await tapAt(page, '#pots .pot:not(.twin)[data-l="2"] .flower'); await page.waitForTimeout(60);
  L = await since(page, n); ok(L.length === 9 && L.slice(0, 8).every((e) => e.cancels.length === 1) && L[8].freq === 659.26 && L[8].cancels.length === 0 && (await page.textContent("#listenBtn")) === "듣기", "듣는 도중 화분을 누르면 앞선 재생을 취소하고 그 화분의 소리만 낸다");
  // 빠르기
  await page.tap("#speedBtn"); n = await mark(page); await page.tap("#listenBtn"); await page.waitForTimeout(60); L = await since(page, n);
  ok(L.every((e, i) => near(e.startAt - L[0].startAt, (i * 60) / 108)), "빠르게(♩=108)에서는 간격이 0.5556초"); await page.tap("#listenBtn");
  await page.tap("#speedBtn"); n = await mark(page); await page.tap("#listenBtn"); await page.waitForTimeout(60); L = await since(page, n);
  ok(L.every((e, i) => near(e.startAt - L[0].startAt, i * 1)), "느리게(♩=60)에서는 간격이 1초"); await page.tap("#listenBtn"); await page.tap("#speedBtn");
  // 정답: 효과음은 잡음, 이어서 완성된 음계
  await tapAt(page, '#pots .pot:not(.twin)[data-l="3"] .flower'); await page.tap("#sharpBtn"); await page.waitForTimeout(60);
  L = await logOf(page); ok(L[L.length - 1].freq === 739.99, "올린 화분의 소리(F♯5 739.99Hz)");
  n = await mark(page); const nz = await page.evaluate(() => window.__noise.length); await page.tap("#mainBtn"); await page.waitForTimeout(80);
  L = await since(page, n); ok(JSON.stringify(L.map((e) => e.freq)) === JSON.stringify([392, 440, 493.88, 523.25, 587.33, 659.26, 739.99, 783.99]), `완성된 G장조 음계가 저절로 난다: ${JSON.stringify(L.map((e) => e.freq))}`);
  ok(near(L[0].startAt - L[0].calledAt, 0.42, 1e-6), "효과음 뒤 0.3초를 두고 시작한다");
  ok((await page.evaluate(() => window.__noise.length)) - nz === 2 && L.every((e) => e.wave), "효과음은 잡음 두 번이고 발진기는 모두 같은 음색");
  out.facts.done = L.map((e) => e.freq);
  // 소리가 멈추면 알린다
  await page.waitForTimeout(300); await page.evaluate(() => ctx.suspend()); await page.waitForTimeout(400);
  ok((await page.textContent("#readText")) === "소리가 멈춰서 듣기를 멈췄어요. 소리 켜기를 눌러 주세요." && (await page.isVisible("#soundBtn")) && !(await page.evaluate(() => App.playing)), "소리가 멈추면 듣기를 멈추고 알린다");
  await page.tap("#soundBtn"); await page.waitForTimeout(200); ok((await page.evaluate(() => ctx.state)) === "running" && !(await page.isVisible("#soundBtn")), "소리 켜기를 누르면 다시 켜진다");
  ok(errors.length === 0, "콘솔 오류 0: " + errors[0]);
  await browser.close();
}
{ // 가락: 표지판을 어떻게 두어도 소리는 그대로
  const { browser, page } = await open(390, 844, "#sp-4", SPY);
  let n = await mark(page); await page.tap("#listenBtn"); await page.waitForTimeout(60); let L = await since(page, n); const tune = [392, 369.99, 587.33, 739.99, 783.99, 739.99, 369.99, 392];
  ok(JSON.stringify(L.map((e) => e.freq)) === JSON.stringify(tune), `가락의 소리: ${JSON.stringify(L.map((e) => e.freq))}`); await page.tap("#listenBtn");
  await tapAt(page, '#pots .pot[data-l="3"] .flower'); await page.tap("#sharpBtn"); await tapAt(page, '#pots .pot[data-l="0"] .flower'); await page.tap("#sharpBtn");
  n = await mark(page); await page.tap("#listenBtn"); await page.waitForTimeout(60); L = await since(page, n);
  ok(JSON.stringify(L.map((e) => e.freq)) === JSON.stringify(tune), "표지판을 바꿔도 가락의 소리는 같다"); await page.tap("#listenBtn");
  const lit = []; n = await mark(page); await page.tap("#listenBtn"); for (let i = 0; i < 3; i++) { await page.waitForTimeout(i ? 714 : 250); lit.push(await page.evaluate(() => { const e = document.querySelector("#staff .nt.lit"); return e ? Number(e.dataset.i) : -1; })); }
  ok(JSON.stringify(lit) === "[0,1,2]", `지금 나는 음표가 차례로 밝아진다: ${lit.join(",")}`);
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await page.waitForTimeout(60);
  { const L2 = await since(page, n), now = await page.evaluate(() => ctx.currentTime); ok(!(await page.evaluate(() => App.playing)) && L2.filter((e) => e.startAt > now).length >= 4 && L2.filter((e) => e.startAt > now).every((e) => e.cancels.length === 1), "화면이 가려지면 듣기를 멈추고 남은 음을 취소한다"); }
  await browser.close();
}
{ // 칸의 소리와 이사의 끝
  const { browser, page } = await open(390, 844, "#sp-5", SPY);
  await tapAt(page, '#cells .cell[data-c="6"]'); await page.waitForTimeout(60); let L = await logOf(page); ok(L[L.length - 1].freq === 369.99, "칸을 누르면 그 칸의 소리(F♯4 369.99Hz)");
  await page.evaluate(() => { openJob(9); const j = App.job; for (const st of j.steps.slice(0, -1)) { flow({ input: st.fix() }); flow(F.confirm(j, App.S)); } flow({ input: j.steps[j.steps.length - 1].fix() }); });
  const n = await mark(page); await page.tap("#mainBtn"); await page.waitForTimeout(80); L = await since(page, n);
  ok(JSON.stringify(L.map((e) => e.freq)) === JSON.stringify([261.63, 293.66, 329.63, 261.63, 293.66, 329.63, 369.99, 293.66]), `이사가 끝나면 원래 가락과 옮긴 가락이 이어서 난다: ${JSON.stringify(L.map((e) => e.freq))}`);
  out.facts.move = L.map((e) => e.freq);
  await browser.close();
}
{ // 소리를 쓸 수 없을 때: 화면 시계로 표시만 이어 간다
  const { browser, page, errors } = await open(390, 844, "#sp-2", () => { window.AudioContext = undefined; window.webkitAudioContext = undefined; });
  await page.tap("#listenBtn"); const lit = []; for (let i = 0; i < 3; i++) { await page.waitForTimeout(i ? 714 : 250); lit.push(await page.evaluate(() => { const e = document.querySelector("#pots .pot.lit"); return e ? Number(e.dataset.p) : -1; })); }
  ok(JSON.stringify(lit) === "[0,1,2]" && (await page.isVisible("#soundBtn")), `소리가 없어도 화분이 차례로 밝아지고 소리 켜기가 남는다: ${lit.join(",")}`);
  await page.evaluate(() => { stopRun(); const j = App.job; flow({ input: j.steps[0].fix() }); }); await page.tap("#mainBtn"); await page.waitForTimeout(60);
  ok((await page.evaluate(() => App.S.phase)) === "done" && errors.length === 0, "소리 없이도 일감을 끝낼 수 있다");
  await browser.close();
}
console.log(`소리 확인 ${out.pass + out.fail}개 · 통과 ${out.pass} · 실패 ${out.fail}`); for (const f of out.fails) console.log("  - " + f);
console.log(JSON.stringify(out.facts));
writeFileSync(ROOT + "report-audio.json", JSON.stringify(out, null, 1));
process.exit(out.fail ? 1 : 0);
