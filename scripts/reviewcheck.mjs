// 복습 생성기(초안)의 확인: 갈래 8 × 진도 × 난수 씨앗에서 늘 세 건이 나오는가, 나온 씨앗이 모두 출제 검사를 통과하는가
import { writeFileSync } from "node:fs";
import { load, ROOT } from "./load.mjs";

const L = load();
const { DAYS, SPIKE, KIND_KO, KIND_FROM, seedProblems, reviewOf, poolOf, jobOf } = L;
let pass = 0, fail = 0; const fails = [];
const tally = {};
const ok = (c, m) => { if (c) pass++; else { fail++; const key = m.replace(/\/\d+\/\d+:/, ":").replace(/ — \{.*$/, ""); tally[key] = (tally[key] || 0) + 1; if (fails.length < 6) fails.push(m); } };

// 작성한 일감 전체 및 허용한 무조작 마감 일감도 제품 출제 검사를 통과한다.
const flagged = [];
for (const s of DAYS.flatMap((d) => d.jobs).concat(SPIKE.jobs)) { const p = seedProblems(s); if (p.length) flagged.push([s.id, p]); }
ok(!flagged.length, "작성한 일감의 출제 검사: " + JSON.stringify(flagged));
for (const [kind, reach] of Object.entries(KIND_FROM)) {
  const fallback = reviewOf(kind, reach, 17, 3, 0);
  ok(fallback.generated === 0 && fallback.tried === 0 && fallback.seeds.length === 3, kind + ": 시도 소진 시 세 건 보충");
  ok(fallback.seeds.every((s) => !seedProblems(s).length), kind + ": 보충 일감도 공통 검사 통과");
  const first = reviewOf(kind, reach, 707);
  ok(JSON.stringify(first) === JSON.stringify(reviewOf(kind, reach, 707)), kind + ": 난수 씨앗으로 재현");
}

// 2. 갈래마다, 그 갈래가 열리는 때부터 끝까지, 난수 씨앗 200개
const N = 200, rows = [], REACH = [1, 2, 3, 4, 5, 6, 7, 8];
const t0 = Date.now();
for (const kind of Object.keys(KIND_FROM)) {
  ok(reviewOf(kind, KIND_FROM[kind] - 1, 1).seeds.length === 0, kind + ": 아직 배우지 않은 갈래는 내지 않는다");
  const pools = {};
  for (const reach of REACH.filter((r) => r >= KIND_FROM[kind])) { const key = poolOf(reach).join(","); (pools[key] = pools[key] || []).push(reach); }
  for (const [key, reaches] of Object.entries(pools)) {
    const reach = reaches[0], seen = new Set(), asks = {}; let maxTried = 0, sumTried = 0, short = 0;
    for (let seed = 1; seed <= N; seed++) {
      const r = reviewOf(kind, reach, seed * 7919);
      if (r.generated < 3) short++;
      maxTried = Math.max(maxTried, r.tried); sumTried += r.tried;
      ok(new Set(r.seeds.map((s) => JSON.stringify(Object.assign({}, s, { id: "" })))).size === r.seeds.length, `${kind}/${reach}/${seed}: 세 건이 서로 다르다`);
      for (const s of r.seeds) {
        ok(seedProblems(s).length === 0, `${kind}/${reach}/${seed}: 출제 검사 통과 — ${JSON.stringify(s)}`);
        const j = jobOf(s), kinds = new Set();                                    // 그 갈래의 까닭이 실제로 나오는 일감인가
        for (const st of j.steps) for (const inp of L.inputsOf(st)) if (!st.ok(inp)) kinds.add(L.CAUSE_KIND[st.why(inp).cause]);
        ok(kinds.has(kind), `${kind}/${reach}/${seed}: 틀린 답 가운데 그 갈래의 까닭이 있다 — ${s.ask} ${[...kinds].join(",")}`);
        seen.add(JSON.stringify(Object.assign({}, s, { id: "" }))); asks[s.ask] = (asks[s.ask] || 0) + 1;
      }
    }
    ok(short === 0, `${kind}/${reach}: 세 건이 안 나온 난수 씨앗 ${short}개`);
    rows.push({ kind, ko: KIND_KO[kind], reaches, keys: poolOf(reach).length, runs: N, short, maxTried, meanTried: Math.round((sumTried / N) * 10) / 10, distinct: seen.size, asks });
  }
}
console.log(`복습 생성기 확인 ${pass + fail}개 · 통과 ${pass} · 실패 ${fail} · ${((Date.now() - t0) / 1000).toFixed(1)}초`);
for (const f of fails) console.log("  - " + f);
for (const [k, n] of Object.entries(tally)) console.log("  실패 묶음: " + k + " × " + n);
for (const r of rows) console.log(`${r.ko.padEnd(8)} 끝낸 정원 ${String(r.reaches[0]).padStart(1)}~${r.reaches[r.reaches.length - 1]} · 조 ${String(r.keys).padStart(2)}개 · 세 건이 모자란 경우 ${r.short} · 시도 평균 ${r.meanTried} 최대 ${r.maxTried} · 서로 다른 씨앗 ${r.distinct} · ${Object.entries(r.asks).map(([a, n]) => a + " " + n).join(", ")}`);
writeFileSync(ROOT + "report-review.json", JSON.stringify({ pass, fail, runs: N, rows }, null, 1));
process.exit(fail ? 1 : 0);
