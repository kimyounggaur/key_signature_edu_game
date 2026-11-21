// 흐름 점검: 실제 터치와 키보드로 일감을 끝까지. 바른 길, 두 번 틀리는 길, 키보드만, 고르지 않은 확정, 화면 크기 바꾸기, 가장 가까운 화분
import { open, ROOT } from "./pw.mjs";
import { writeFileSync } from "node:fs";

const out = { groups: {}, fails: [] };
let cur = "";
const group = (g) => { cur = g; out.groups[g] = out.groups[g] || { pass: 0, fail: 0 }; };
const ok = (cond, msg) => { if (cond) out.groups[cur].pass++; else { out.groups[cur].fail++; if (out.fails.length < 40) out.fails.push(cur + ": " + msg); } };

const snap = (page) => page.evaluate(() => { const st = App.job.steps[App.S.si]; return { id: App.job.id, idx: App.idx, n: App.day.jobs.length, si: App.S.si, steps: App.job.steps.length, phase: App.S.phase, tries: App.S.tries, helped: App.S.helped, input: App.S.input, tone: App.S.msg.tone, text: App.S.msg.text, kind: st.kind, fix: st.fix(), lock: st.lock || [], lo: st.lo, hi: st.hi, okNow: st.ok(App.S.input), ready: st.ready(App.S.input), nOpts: st.opts ? st.opts.length : 0, wrongOpt: st.opts ? st.opts.findIndex((_, i) => !st.ok({ opt: i })) : -1, wrongSel: st.kind === "pick" ? [0, 1, 2, 3, 4, 5, 6].find((x) => !st.ok({ sel: x })) : -1, wrongCell: st.kind === "plot" ? [...Array(13).keys()].find((x) => !st.ok({ cell: x })) : -1, results: App.results.map((r) => r.mark), screen: App.screen, causes: App.S.causes }; });
async function tapAt(page, sel) { const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
const tapPot = (page, L) => tapAt(page, `#pots .pot:not(.twin)[data-l="${L}"] .flower`);
const tapCell = (page, c) => tapAt(page, `#cells .cell[data-c="${c}"]`);
const tapBtn = (page, id) => page.tap("#" + id);
async function endCounts(page, full, half) {
  const counts = page.locator("#screenPanel .visit-counts");
  return (await counts.locator("strong").textContent()) === "한 번에 " + full + "건"
    && (await counts.locator("span").first().textContent()) === "도움 받음 " + half + "건";
}

async function answer(page, s, target) {                                          // 지금 단계에 target 답을 손으로 넣는다
  if (s.kind === "choice") await tapBtn(page, "opt" + target.opt);
  else if (s.kind === "plot") await tapCell(page, target.cell);
  else if (s.kind === "pick") await tapPot(page, target.sel);
  else if (s.kind === "staff") { const d = target.step - s.input.step; for (let i = 0; i < Math.abs(d); i++) await tapBtn(page, d > 0 ? "upBtn" : "downBtn"); }
  else for (let L = 0; L < 7; L++) { const d = target.alt[L] - s.input.alt[L]; if (!d) continue; await tapPot(page, L); for (let i = 0; i < Math.abs(d); i++) await tapBtn(page, d > 0 ? "sharpBtn" : "flatBtn"); }
}
async function wrongInput(page, s) {                                              // 손으로 낼 수 있는 틀린 답 하나
  if (s.kind === "choice") return answer(page, s, { opt: s.wrongOpt });
  if (s.kind === "plot") return answer(page, s, { cell: s.wrongCell });
  if (s.kind === "pick") return answer(page, s, { sel: s.wrongSel });
  if (s.kind === "staff") { if (s.okNow) await tapBtn(page, s.input.step < s.hi ? "upBtn" : "downBtn"); return undefined; }
  if (!s.okNow) return undefined;                                                 // 처음 상태가 이미 틀린 답이다
  const L = [0, 1, 2, 3, 4, 5, 6].find((x) => !s.lock.includes(x) && s.input.alt[x] === 0 && x !== 0 && x !== 6);
  await tapPot(page, L); await tapBtn(page, "sharpBtn");
  return undefined;
}

async function rightPath(w, h, hash) {
  const { browser, page, errors, requests } = await open(w, h, hash);
  group(`바른 길 ${hash} ${w}×${h}`);
  let s = await snap(page);
  const n = s.n;
  for (let i = 0; i < n; i++) {
    s = await snap(page); ok(s.idx === i && s.phase === "ask" && s.si === 0, `${s.id}: 일감이 열린다`);
    for (let k = 0; k < s.steps; k++) {
      s = await snap(page);
      await answer(page, s, s.fix);
      const a = await snap(page); ok(JSON.stringify(a.input.alt || a.input.cell || a.input.step || a.input.opt || a.input.sel) === JSON.stringify(s.fix.alt || s.fix.cell || s.fix.step || s.fix.opt || s.fix.sel) || a.okNow, `${s.id}/${k}: 손으로 넣은 답이 정답과 같다`);
      ok(a.tries === 0 && a.phase === "ask", `${s.id}/${k}: 고르는 것만으로는 채점하지 않는다`);
      await tapBtn(page, "mainBtn");
      const b = await snap(page); ok(k === s.steps - 1 ? b.phase === "done" && b.tone === "good" : b.si === k + 1 && b.tries === 0, `${s.id}/${k}: 확정하면 넘어간다`);
    }
    s = await snap(page); ok(s.results.length === i + 1 && s.results[i] === "full" && !s.helped, `${s.id}: 한 번에 끝낸 기록`);
    ok((await page.textContent("#mark")) === "한 번에" && (await page.getAttribute("#markDot", "class")) === "dot" && (await page.textContent("#mainBtn")) === (i === n - 1 ? "마치기" : "다음 일감"), `${s.id}: 끝난 화면의 표시`);
    await tapBtn(page, "mainBtn");
  }
  s = await snap(page); ok(s.screen === "end" && (await page.isVisible("#screenPanel .visit-end")), "마지막 일감 뒤에 마침 화면");
  ok(await endCounts(page, n, 0), "마침 화면의 요약");
  ok(errors.length === 0 && requests.length === 0, `콘솔 오류 ${errors.length}, 외부 요청 ${requests.length}`);
  await browser.close();
}

async function wrongPath(w, h, hash) {
  const { browser, page, errors } = await open(w, h, hash);
  group(`틀린 길 ${hash} ${w}×${h}`);
  let s = await snap(page);
  const n = s.n;
  for (let i = 0; i < n; i++) {
    s = await snap(page);
    for (let k = 0; k < s.steps; k++) {
      s = await snap(page);
      if (s.kind !== "pots" && s.kind !== "staff") {                              // 고르지 않은 확정은 채점하지 않는다
        await tapBtn(page, "mainBtn"); const z = await snap(page);
        ok(z.tries === 0 && z.tone === "warn" && !z.helped, `${s.id}/${k}: 고르지 않고 확정하면 안내만 한다`);
      }
      await wrongInput(page, s);
      const w0 = await snap(page); ok(!w0.okNow, `${s.id}/${k}: 틀린 답을 넣었다`);
      await tapBtn(page, "mainBtn");
      const a = await snap(page); ok(a.tries === 1 && a.tone === "bad" && a.si === k && a.phase === "ask" && JSON.stringify(a.input) === JSON.stringify(w0.input), `${s.id}/${k}: 1차는 까닭을 말하고 내 답을 그대로 둔다`);
      ok((await page.getAttribute("#readout", "class")).includes("bad") && (await page.isVisible("#readout .ic-bad")), `${s.id}/${k}: 틀림 표시가 색과 그림으로 보인다`);
      await tapBtn(page, "mainBtn");
      const b = await snap(page); ok(b.tries === 2 && b.tone === "warn" && b.okNow && b.si === k && b.text.endsWith("확정을 눌러요."), `${s.id}/${k}: 2차는 고쳐 두고 확정을 기다린다`);
      await tapBtn(page, "mainBtn");
      const c = await snap(page); ok(k === s.steps - 1 ? c.phase === "done" : c.si === k + 1 && c.tries === 0, `${s.id}/${k}: 고친 뒤 확정하면 넘어간다`);
    }
    s = await snap(page); ok(s.results[i] === "half" && s.causes.length === 2 * s.steps, `${s.id}: 도움 받은 기록과 까닭 ${s.causes.length}개`);
    ok((await page.textContent("#mark")) === "도움 받음" && (await page.getAttribute("#markDot", "class")) === "dot half", `${s.id}: 도움 받음 표시(글과 반쪽 동그라미)`);
    await tapBtn(page, "mainBtn");
  }
  s = await snap(page); ok(s.screen === "end" && await endCounts(page, 0, n), "마침 화면의 요약");
  ok(/걸린 곳.+[가-힣] \d+번/.test(await page.textContent("#screenPanel .visit-causes")), "걸린 곳이 갈래별로 보인다");
  await page.tap('#screenAux [data-action="replay"]');
  s = await snap(page);
  ok(s.screen === "play" && s.idx === 0 && s.results.length === 0, "처음부터 다시");
  ok(await page.evaluate(() => App.demo && localStorage.getItem("ksg_save_v1") === null), "체험 다시 가꾸기가 기존 학습 기록을 만들지 않는다");
  ok(errors.length === 0, "콘솔 오류 0");
  await browser.close();
}

async function keyboard(w, h, hash) {
  const { browser, page, errors } = await open(w, h, hash);
  group(`키보드만 ${hash} ${w}×${h}`);
  let s = await snap(page);
  const n = s.n, press = async (k, t = 1) => { for (let i = 0; i < t; i++) await page.keyboard.press(k); };
  for (let i = 0; i < n; i++) {
    s = await snap(page);
    for (let k = 0; k < s.steps; k++) {
      s = await snap(page);
      if (s.kind === "choice") await press(String(s.fix.opt + 1));
      else if (s.kind === "plot") { await press("ArrowRight"); const z = await snap(page); const d = s.fix.cell - z.input.cell; await press(d > 0 ? "ArrowRight" : "ArrowLeft", Math.abs(d)); }
      else if (s.kind === "staff") { const d = s.fix.step - s.input.step; await press(d > 0 ? "ArrowUp" : "ArrowDown", Math.abs(d)); }
      else if (s.kind === "pick") { for (let t = 0; t < 8; t++) { const z = await snap(page); if (z.input.sel === s.fix.sel) break; await press("ArrowRight"); } }
      else for (let L = 0; L < 7; L++) { const z0 = await snap(page), d = s.fix.alt[L] - z0.input.alt[L]; if (!d) continue; if (z0.input.sel === null) await press("ArrowRight"); for (let t = 0; t < 16; t++) { const z = await snap(page); if (z.input.sel === L) break; const pos = await page.evaluate(([a, b]) => { const p = App.job.view(App.S).bed.pots.filter((x) => !x.twin); return p.find((x) => x.L === a).pos - p.find((x) => x.L === b).pos; }, [L, z.input.sel]); await press(pos > 0 ? "ArrowRight" : "ArrowLeft"); } await press(d > 0 ? "ArrowUp" : "ArrowDown", Math.abs(d)); }
      const a = await snap(page); ok(a.okNow, `${s.id}/${k}: 키보드로 정답을 넣었다`);
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await press("Enter");
      const b = await snap(page); ok(k === s.steps - 1 ? b.phase === "done" : b.si === k + 1, `${s.id}/${k}: Enter로 확정`);
    }
    await press("Enter");
  }
  s = await snap(page); ok(s.screen === "end" && s.results.every((r) => r === "full"), "키보드만으로 하루를 끝낸다");
  ok(errors.length === 0, "콘솔 오류 0");
  await browser.close();
}

async function extras() {
  group("그 밖의 조작");
  const { browser, page, errors } = await open(390, 844, "#sp-2");
  // 가장 가까운 화분: G장조 창에서 E는 9번 칸, F는 10번 칸
  const cells = await page.locator("#cells").boundingBox(), cw = cells.width / 13, y = (await page.locator("#pots").boundingBox()).y + 30;
  await page.touchscreen.tap(cells.x + 9.9 * cw, y); let s = await snap(page); ok(s.input.sel === 2, "두 화분 사이를 누르면 가까운 쪽(E)이 골라진다");
  await page.touchscreen.tap(cells.x + 10.2 * cw, y); s = await snap(page); ok(s.input.sel === 3, "조금 오른쪽을 누르면 F가 골라진다");
  await page.touchscreen.tap(cells.x + 12.6 * cw, y); s = await snap(page); ok(s.input.sel === 3, "맨 오른쪽(쌍둥이 화분)을 누르면 가장 가까운 일곱째 화분이 골라진다");
  await page.touchscreen.tap(cells.x + 0.4 * cw, y); await tapBtn(page, "sharpBtn"); s = await snap(page); ok(s.input.alt[4] === 0 && s.text === "씨앗이 놓인 화분은 움직이지 않아요.", "씨앗 화분은 옮겨지지 않는다");
  await tapPot(page, 3); await tapBtn(page, "sharpBtn"); await tapBtn(page, "sharpBtn"); s = await snap(page); ok(s.input.alt[3] === 1 && s.text === "제자리에서 한 칸까지만 옮길 수 있어요.", "한 칸까지만 옮겨진다");
  ok((await page.getAttribute('#pots .pot:not(.twin)[data-l="3"]', "aria-label")) === "F 샵 화분, 고름", "화면 읽기에는 말로 준다");
  ok((await page.locator("#staff .acc").count()) === 1, "화분을 올리면 악보의 음표에 ♯이 붙는다");
  // 화면 크기를 바꿔도 상태가 남고 넘치지 않는다
  await page.setViewportSize({ width: 320, height: 545 }); await page.waitForTimeout(250);
  s = await snap(page); const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, size: App.size, sp: App.sp, w: document.getElementById("staff").getBoundingClientRect().width }));
  ok(s.input.alt[3] === 1 && s.input.sel === 3, "화면 크기를 바꿔도 내 답이 남는다"); ok(m.sw <= 320 && m.sh <= 545 && m.size === "narrow" && m.sp === 10 && Math.abs(m.w - 293.5) <= 1, `320×545로 줄이면 다시 그린다(${JSON.stringify(m)})`);
  // 가장 낮은 높이: 522px에서는 무대 안에 다 들어가고, 521px에서는 세로로 돌려 달라고 알린다
  const fitAt = async (h) => { await page.setViewportSize({ width: 320, height: h }); await page.waitForTimeout(250); return page.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(), st = r("stage"); return { sh: document.documentElement.scrollHeight, over: Math.max(st.top - r("staffWin").top, r("bed").bottom - st.bottom), turn: getComputedStyle(document.getElementById("turn")).display !== "none" }; }); };
  const f522 = await fitAt(522), f521 = await fitAt(521);
  out.lowest = { f522, f521 };
  ok(f522.sh <= 522 && f522.over <= 0.5 && !f522.turn, `320×522에서는 다섯 줄이 다 들어간다(${JSON.stringify(f522)})`); ok(f521.turn, "높이가 522px보다 낮으면 세로로 돌려 달라고 알린다");
  await page.setViewportSize({ width: 664, height: 390 }); await page.waitForTimeout(250);
  const land = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, bed: document.getElementById("bed").getBoundingClientRect().bottom, stage: document.getElementById("stage").getBoundingClientRect().bottom }));
  out.landscape = land; ok(await page.isVisible("#turn"), "눕힌 화면에서도 세로로 돌려 달라고 알린다");
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250);
  ok(!(await page.isVisible("#turn")), "세로로 돌아오면 알림이 사라진다");
  // 빠르기 단추와 소리 켜기
  ok(!(await page.isVisible("#soundBtn")) && (await page.isVisible("#speedBtn")), "소리가 켜지면 빠르기 단추가 보인다");
  await tapBtn(page, "speedBtn"); ok((await page.textContent("#speedBtn")) === "빠르게", "빠르기: 보통 → 빠르게"); await tapBtn(page, "speedBtn"); ok((await page.textContent("#speedBtn")) === "느리게", "빠르기: 빠르게 → 느리게");
  await page.evaluate(() => openJob(6)); await tapBtn(page, "listenBtn"); ok((await page.textContent("#readText")) === "화분을 먼저 골라요." && !(await page.evaluate(() => App.playing)), "씨앗을 놓기 전에 듣기를 누르면 안내만 한다");
  ok((await page.getAttribute("#downBtn", "aria-label")) === "아래 아래로" || (await page.getAttribute("#leftBtn", "aria-label")) === "왼쪽 왼쪽 칸", "세모는 그림으로 그리고 말로 읽는다");
  ok(errors.length === 0, "콘솔 오류 0");
  await browser.close();
  // 움직임: 평소에는 화분이 0.18초에 옮겨지고, 동작 줄이기에서는 바로 옮겨진다
  const a = await open(390, 844, "#sp-2", null, false), b = await open(390, 844, "#sp-2", null, true);
  const dur = (p) => p.evaluate(() => getComputedStyle(document.querySelector("#pots .pot")).transitionDuration);
  ok((await dur(a.page)) === "0.18s" && (await dur(b.page)) === "0s", "동작 줄이기를 따른다");
  ok((await a.page.evaluate(() => window.__tests.pass + "/" + window.__tests.total)) === "24/24", "페이지 자가검사 24/24");
  await a.browser.close(); await b.browser.close();
}

await rightPath(390, 844, "#sp"); await rightPath(320, 545, "#sp");
for (const d of ["#d0", "#d1", "#d2", "#d3", "#d4", "#d5", "#d6", "#d7"]) await rightPath(390, 844, d);
await wrongPath(390, 844, "#sp"); await wrongPath(320, 545, "#sp");
for (const d of ["#d0", "#d1", "#d2", "#d3", "#d4", "#d5", "#d6", "#d7"]) await wrongPath(360, 640, d);
await keyboard(390, 664, "#sp"); await keyboard(800, 600, "#d6");
await extras();
let pass = 0, fail = 0, right = 0, wrong = 0, keys = 0, extra = 0;
for (const [g, v] of Object.entries(out.groups)) { pass += v.pass; fail += v.fail; if (g.startsWith("바른")) right += v.pass; else if (g.startsWith("틀린")) wrong += v.pass; else if (g.startsWith("키보드")) keys += v.pass; else extra += v.pass; if (v.fail) console.log("✗ " + g + " 실패 " + v.fail); }
console.log(`흐름 확인 ${pass + fail}개 · 통과 ${pass} · 실패 ${fail} · 바른 길 ${right} · 틀린 길 ${wrong} · 키보드 ${keys} · 그 밖 ${extra}`);
for (const f of out.fails) console.log("  - " + f);
console.log("눕힌 화면(664×390):", JSON.stringify(out.landscape)); console.log("가장 낮은 높이:", JSON.stringify(out.lowest));
writeFileSync(ROOT + "report-flow.json", JSON.stringify({ pass, fail, right, wrong, keys, extra, groups: out.groups, landscape: out.landscape, lowest: out.lowest }, null, 1));
process.exit(fail ? 1 : 0);
