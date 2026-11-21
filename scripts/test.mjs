import { load } from "./load.mjs";
import { run } from "./suite.mjs";
const r = run(load());
let pass = 0, fail = 0;
for (const [name, g] of Object.entries(r.groups)) { pass += g.pass; fail += g.fail; console.log((g.fail ? "✗ " : "✓ ") + name.padEnd(22) + String(g.pass).padStart(7) + (g.fail ? "  실패 " + g.fail : "")); }
console.log(`\n단언 ${pass + fail}개 · 통과 ${pass} · 실패 ${fail} · 묶음 ${Object.keys(r.groups).length}`);
for (const f of r.fails.slice(0, 25)) console.log("  - " + f);
const s = r.stat; console.log(`쓰고 읽기 ${s.trips}번 · 틀린 답 ${s.wrongs}가지 · 바른 답 ${s.rights} · 단계 ${s.stepsN} · 화면 ${s.views} · 문구 ${s.texts}가지 · 가장 긴 문구 ${s.longest}자`);
console.log("단계 종류", JSON.stringify(s.kinds)); console.log("까닭", JSON.stringify(s.causes)); console.log("가장 긴:", s.longestText);
if (process.argv.includes("--rows")) console.log(s.rows.map((r) => r.join(" ")).join("\n"));
process.exit(fail ? 1 : 0);
