// 변이 검사: 소스의 한 군데를 일부러 틀리게 바꾸고, 검사가 그것을 잡는지 본다. Node 검사와 페이지 자가검사를 따로 센다
import { readFileSync, writeFileSync } from "node:fs";
import { loadText, ROOT } from "./load.mjs";
import { run } from "./suite.mjs";

const dir = ROOT + "src/", files = { T: "theory.js", F: "flow.js", S: "seeds.js" };
const src = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, readFileSync(dir + f, "utf8")]));
const runJs = readFileSync(dir + "run.js", "utf8");
const selfSrc = runJs.slice(runJs.indexOf("function selfTest()"), runJs.indexOf("// ═══ 10 BOOT"));
const STUBS = "\nfunction render(){} function wire(){} function confirm(){} function next(){} function openJob(){}\n";

// [파일, 찾을 글, 바꿀 글, 무엇을 틀리게 했는가, (몇 번째 것)]
const M = [
  ["T", "const MAJOR = [2, 2, 1, 2, 2, 2, 1];", "const MAJOR = [2, 2, 2, 1, 2, 2, 1];", "장음계 공식의 반음 자리"],
  ["T", "const MINOR = rot(MAJOR, 5);", "const MINOR = rot(MAJOR, 4);", "자연단음계를 다섯째부터 읽음"],
  ["T", "12 * (p.o + 1) + NAT[p.L] + p.a", "12 * p.o + NAT[p.L] + p.a", "건반 번호의 옥타브"],
  ["T", "const stepOf = (p) => 7 * p.o + p.L;", "const stepOf = (p) => 7 * p.o + p.L + 1;", "오선의 계단이 한 칸 밀림"],
  ["T", "(midi - 69) / 12", "(midi - 60) / 12", "주파수의 기준 음"],
  ["T", "(midi - 69) / 12", "(midi - 69) / 13", "주파수의 옥타브 나눔"],
  ["T", "p.a = midi - midiOf(p); out.push(p);", "p.a = 0; out.push(p);", "음계에 변화표를 붙이지 않음"],
  ["T", "t[k] = scaleOf(t[k - 1])[4];", "t[k] = scaleOf(t[k - 1])[3];", "♯ 쪽 조를 넷째 음으로 건넘"],
  ["T", "t[-k] = scaleOf(t[1 - k])[3];", "t[-k] = scaleOf(t[1 - k])[4];", "♭ 쪽 조를 다섯째 음으로 건넘"],
  ["T", "(L === 6 ? 3 : 4)", "(4)", "B와 B♭의 음계가 오선을 벗어남"],
  ["T", 'mode === "minor" ? scaleOf(TONIC[k])[5] : TONIC[k]', 'mode === "minor" ? scaleOf(TONIC[k])[2] : TONIC[k]', "단조의 으뜸음을 셋째 음으로"],
  ["T", "scaleOf(TONIC[k]).slice(0, 7).forEach", "scaleOf(TONIC[k]).slice(0, 6).forEach", "상태에서 일곱째 글자를 빠뜨림"],
  ["T", "d && q !== k + d; q += d", "d && q !== k; q += d", "조표의 차례에서 마지막 표를 빠뜨림"],
  ["T", "{ L: p.L, a: p.a + 1, o: p.o }", "{ L: p.L, a: p.a - 1, o: p.o }", "화성단음계의 일곱째를 내림"],
  ["T", 'raised(keyScale(k, "minor"), 7);', 'raised(keyScale(k, "minor"), 6);', "화성단음계에서 여섯째를 올림"],
  ["T", 'ref: P(4, 4), line: 2, sharpLo: P(5, 4), flatLo: P(3, 4)', 'ref: P(4, 4), line: 2, sharpLo: P(3, 4), flatLo: P(3, 4)', "높은음자리표의 ♯ 창"],
  ["T", 'ref: P(4, 4), line: 2, sharpLo: P(5, 4), flatLo: P(3, 4)', 'ref: P(4, 4), line: 2, sharpLo: P(5, 4), flatLo: P(5, 4)', "높은음자리표의 ♭ 창"],
  ["T", 'ref: P(4, 4), line: 2,', 'ref: P(4, 4), line: 3,', "높은음자리표의 기준 줄"],
  ["T", 'ref: P(3, 3), line: 4, sharpLo: P(5, 2)', 'ref: P(3, 3), line: 3, sharpLo: P(5, 2)', "낮은음자리표의 기준 줄"],
  ["T", "sharpLo: P(3, 3), flatLo: P(3, 3) },", "sharpLo: P(5, 3), flatLo: P(3, 3) },", "테너의 ♯ 창을 다른 자리표처럼"],
  ["T", "- 2 * (CLEF[clef].line - 1)", "- (CLEF[clef].line - 1)", "맨 아랫줄 계산"],
  ["T", "return lo + mod(L - lo, 7); };", "return lo + mod(L, 7); };", "창 안의 계단 계산"],
  ["T", "back: sigLetters(kA).filter((L) => b[L] === 0),", "back: sigLetters(kA).filter((L) => b[L] !== 0),", "대문: 돌아가는 글자를 거꾸로"],
  ["T", "keep: sigLetters(kB).filter((L) => a[L] === b[L]),", "keep: sigLetters(kB).filter((L) => a[L] !== b[L]),", "대문: 그대로인 글자를 거꾸로"],
  ["T", "fresh: sigLetters(kB).filter((L) => a[L] === 0),", "fresh: sigLetters(kB).filter((L) => a[L] !== 0),", "대문: 새 글자를 거꾸로"],
  ["T", 'if (policy === "bare") return kB === 0 ? nat : sig;', 'if (policy === "bare") return sig;', "새 표지판만 방식에서 C장조로 갈 때 ♮를 빠뜨림"],
  ["T", 'policy === "after" && kA * kB > 0', 'policy === "after" && kA * kB < 0', "after 방식의 조건"],
  ["T", "  return nat.concat(sig);", "  return sig.concat(nat);", "학습용 표시에서 ♮를 뒤에"],
  ["T", "if (x.sign) s[x.L] = x.sign;", "s[x.L] = x.sign || 1;", "♮를 ♯으로 읽음"],
  ["T", "if (n.bar !== bar) { bar = n.bar; mem = {}; }", "if (n.bar !== bar) { bar = n.bar; }", "쓰기: 마디가 바뀌어도 임시표를 기억"],
  ["T", "    mem[s] = n.a;", "", "쓰기: 같은 마디에서 임시표를 되풀이"],
  ["T", "const s = stepOf(n), now = s in mem", "const s = n.L, now = s in mem", "쓰기: 임시표가 모든 옥타브에 닿음"],
  ["T", '(notes[j].bar === n.bar || model === "carry")', "(true)", "읽기: 임시표가 다음 마디에도 닿음"],
  ["T", "x.sigStep(n.L, n.bar) === s ? sig : 0;", "x.sigStep(n.L, n.bar) === s ? 0 : sig;", "오개념 oct를 거꾸로"],
  ["T", "n.bar === x.sigBar(n.bar) ? sig : 0;", "n.bar === x.sigBar(n.bar) ? 0 : sig;", "오개념 bar를 거꾸로"],
  ["T", 'if (model === "old") return old ? old[n.L] : sig;', 'if (model === "old") return sig;', "오개념 old가 정답과 같음"],
  ["T", 'if (model === "natall") return old && x.nat(n.bar) ? 0 : sig;', 'if (model === "natall") return sig;', "오개념 natall이 정답과 같음"],
  ["T", "s: t0 + d + 7 * up, a: sc[d].a + ch", "s: t0 + d + 6 * up, a: sc[d].a + ch", "가락: 옥타브가 여섯 계단"],
  ["T", "s: t0 + d + 7 * up, a: sc[d].a + ch", "s: t0 + d + 7 * up, a: sc[d].a", "가락: 임시표를 버림"],
  ["T", "steps = mod(b.L - a.L, 7), raw", "steps = mod(a.L - b.L, 7), raw", "옮김: 계단의 방향"],
  ["T", "{ steps: steps - 7, semis: semis - 12 }", "{ steps: steps - 6, semis: semis - 12 }", "옮김: 아래로 갈 때의 계단"],
  ["T", "q.a = midiOf(p) + mv.semis - midiOf(q);", "q.a = midiOf(p) + mv.steps - midiOf(q);", "옮김: 칸 대신 계단을 더함"],
  ["T", "const semis = raw + 12 * Math.round(((steps * 12) / 7 - raw) / 12);", "const semis = raw;", "옮김: C♭→B의 칸 수"],
  ["T", 'ORD[Math.floor(p / 2)] + (p % 2 ? " 칸" : " 줄")', 'ORD[Math.ceil(p / 2)] + (p % 2 ? " 칸" : " 줄")', "자리의 이름"],
  ["T", "nm(tonicOf(k, mode)) + MODE_KO[mode];     ", "nm(tonicOf(k)) + MODE_KO[mode];     ", "단조의 이름에 장조의 으뜸음"],
  ["T", '(p.a > 0 ? "올림" : p.a < 0 ? "내림" : "")', '(p.a > 0 ? "내림" : p.a < 0 ? "올림" : "")', "우리말 음이름의 올림과 내림"],
  ["F", 'if (c === "♯" || c === "♭") return true;', "", "토씨: ♯ ♭ 뒤의 받침"],
  ["F", "for (const b of [60, 59])", "for (const b of [59, 60])", "꽃밭의 창을 B부터"],
  ["F", "mod(c, 12) === mod(d, 12);", "c === d;", "한 옥타브 위의 같은 칸을 틀리다고 봄"],
  ["F", "init: potsInit(start), lock: [tonic.L], hint: guide ?", "init: potsInit(start), lock: [], hint: guide ?", "씨앗 화분이 잠기지 않음"],
  ["F", "    ok: (inp) => sameState(inp.alt, goal),\n    why: (inp) => { const b = bridgesOf", "    ok: () => true,\n    why: (inp) => { const b = bridgesOf", "가꾸기가 아무 답이나 받음"],
  ["F", "find((x) => x.n !== f[x.i])", "find((x) => x.n === f[x.i])", "가꾸기의 까닭이 맞는 다리를 가리킴"],
  ["F", "fromStep(stepOf(p) + (p.a < 0 ? -1 : 1))", "fromStep(stepOf(p) + (p.a < 0 ? 1 : -1))", "이름표의 딴이름 보기가 반대쪽 글자"],
  ["F", "miss = sigLetters(s.key).find((L) => !a[L])", "miss = sigLetters(s.key).find((L) => a[L])", "모으기: 빠진 글자를 거꾸로"],
  ["F", "const d = Math.sign(s.key), has = (L) => notes.some((n) => n.L === L), odd", "const d = Math.sign(s.key), has = (L) => notes.some((n) => n.L !== L), odd", "모으기: 가락에 없는 글자를 있다고 봄"],
  ["F", "goal = cell(n.a), sig = sigAt", "goal = cell(0), sig = sigAt", "소리 자리의 정답이 늘 제자리"],
  ["F", '["carry", "old", "add", "natall", "oct", "bar", "nokey", "dir"]', '["carry", "old", "add", "natall", "bar", "nokey", "dir"]', "오개념 oct를 가리지 못함"],
  ["F", '["carry", "old", "add", "natall", "oct", "bar", "nokey", "dir"]', '["old", "add", "natall", "oct", "bar", "nokey", "dir"]', "오개념 carry를 가리지 못함"],
  ["F", "L = all7[s.have], st0", "L = all7[s.have + 1], st0", "차례 심기의 정답이 한 칸 뒤"],
  ["F", '(st0[inp.sel] ? { cause: "have"', '(!st0[inp.sel] ? { cause: "have"', "차례 심기: 이미 옮긴 화분을 거꾸로"],
  ["F", "T = signStep(L, d), lo = signLo(d)", "T = signStep(L, -d), lo = signLo(d)", "자리 심기: ♯을 ♭의 창에"],
  ["F", "T = tonicOf(k, mode), other", "T = tonicOf(k), other", "알아보기: 단조를 물어도 장조의 으뜸음"],
  ["F", 'return k > 0 ? { cause: "last"', 'return k < 0 ? { cause: "last"', "알아보기: ♯과 ♭의 까닭이 뒤바뀜"],
  ["F", "stay = a.findIndex((v, L) => v && !goal[L] && a0[L])", "stay = a.findIndex((v, L) => v && goal[L] && a0[L])", "대문: 남은 변화를 가리지 못함"],
  ["F", "bed0, hint: \"돌아갈 화분, 그대로 둘 화분, 새로 옮길 화분을 가려요.\", ok: (inp) => sameState(inp.alt, goal)", "bed0, hint: \"돌아갈 화분, 그대로 둘 화분, 새로 옮길 화분을 가려요.\", ok: (inp) => sameState(inp.alt, a0)", "대문: 앞 정원의 자리를 정답으로"],
  ["F", "mv = moveOf(s.from, s.to, up), A", "mv = moveOf(s.to, s.from, up), A", "이사: 거꾸로 옮김"],
  ["F", "ok: (inp) => inp.cell === cB,", "ok: (inp) => inp.cell === cA,", "이사: 씨앗이 제자리"],
  ["F", "T = stepOf(B[i]), from = stepOf(A[i])", "T = stepOf(A[i]), from = stepOf(A[i])", "이사: 옮기지 않은 음이 정답"],
  ["F", "if (Math.abs(v) > 1) return", "if (Math.abs(v) > 2) return", "화분이 두 칸까지 옮겨짐"],
  ["F", "if (S.tries === 0) return { tries: 1,", "if (S.tries !== 0) return { tries: 1,", "1차에 바로 고쳐 줌"],
  ["F", "if (!st.ready(S.input)) return", "if (false) return", "고르지 않은 확정을 채점함"],
  ["F", "S.input.cell + c) : c, 0, 12)", "S.input.cell + c) : c, 0, 13)", "칸이 꽃밭 밖으로"],
  ["F", 'old: "change", natall: "change",', 'old: "change",', "까닭 하나가 갈래에 없음"],
  ["F", "if (S.si === job.steps.length - 1) return { phase: \"done\"", "if (S.si === job.steps.length) return { phase: \"done\"", "마지막 단계에서 끝나지 않음"],
  ["S", `{ id: "d2-04", ask: "where", key: 1, tune: "3 2 1 7, | 1 3 5 1'", at: 4 },`, `{ id: "d2-04", ask: "where", key: 1, tune: "3 2 1 7, | 1 3 5 1'", at: 3 },`, "씨앗: 겨누는 음이 표지판과 무관"],
  ["S", `{ id: "d5-02", ask: "gate", from: 2, to: 1,`, `{ id: "d5-02", ask: "gate", from: 2, to: 2,`, "씨앗: 대문 앞뒤가 같은 조"],
  ["S", `{ id: "d1-08", ask: "grow", tonic: "F", start: ["Bb", "Eb"], final: true },`, `{ id: "d1-08", ask: "grow", tonic: "F", start: ["Bb", "Eb"] },`, "씨앗: 마감 일감이 없음"],
  ["S", `tune: "1 7, 1 #4 | 5 4 7 1'", final: true }`, `tune: "1 2 1 #4 | 5 4 7 1'", final: true }`, "씨앗: 표가 가장 적은 표지판이 둘"],
  ["S", `mode: "minor", tune: "1 3 5 3 | 4 2 1 1" },`, `mode: "minor", tune: "1 3 5 3 | 4 2 1 3" },`, "씨앗: 가락이 으뜸음으로 끝나지 않음"],
  ["S", `{ id: "d7-05", ask: "find", key: -5, mode: "major" },`, `{ id: "d7-05", ask: "find", key: -4, mode: "major" },`, "씨앗: 열다섯 조 가운데 하나가 빠짐"],
  ["S", `{ id: "d6-06", ask: "move", from: 1, to: -1, up: false,`, `{ id: "d6-06", ask: "move", from: 1, to: -1, up: true,`, "씨앗: 씨앗이 한 창 밖으로 옮겨짐"],
  ["S", `{ id: "d0-07", ask: "grow", tonic: "C", final: true },`, `{ id: "d0-07", ask: "grow", tonic: "C", final: true, answer: "none" },`, "씨앗에 정답을 적음"],
  ["F", "if (forbidden) return", "if (false) return", "출제 검사: 금지한 씨앗 필드를 허용"],
  ["F", "st.ok(st.init()) && !emptyFinal", "st.ok(st.init()) && emptyFinal", "출제 검사: 유일한 무조작 마감 예외 반전"],
  ["F", "n !== 1 || !sameState(at, job.goal)", "false", "출제 검사: 유일한 최솟값 생략"],
];

const rows = [];
let caughtNode = 0, caughtPage = 0, missing = 0;
for (const [f, a, b, what, nth] of M) {
  const text = src[f];
  if (!text.includes(a)) { console.log("찾을 수 없음: " + what + " :: " + a.slice(0, 60)); missing++; continue; }
  let idx = -1; for (let i = 0; i <= (nth || 0); i++) idx = text.indexOf(a, idx + 1);
  const mutated = Object.assign({}, src, { [f]: text.slice(0, idx) + b + text.slice(idx + a.length) }), all = mutated.T + "\n" + mutated.F + "\n" + mutated.S;
  let node = false, page = false, detail = "";
  try { const r = run(loadText(all)); const bad = Object.entries(r.groups).filter(([, g]) => g.fail); node = bad.length > 0; detail = bad.map(([n]) => n).slice(0, 3).join(", "); } catch (e) { node = true; detail = "예외: " + String(e.message).slice(0, 50); }
  try { const lib = loadText(all + STUBS + selfSrc + "\nconst __self = selfTest();"); page = lib.__self.pass < lib.__self.total; } catch (e) { page = true; }
  caughtNode += node ? 1 : 0; caughtPage += page ? 1 : 0;
  rows.push({ file: files[f], what, node, page, detail });
  if (!node) console.log("살아남음(Node): " + what);
}
console.log(`\n변이 ${rows.length}가지 · Node 검사가 잡은 것 ${caughtNode} · 페이지 자가검사가 잡은 것 ${caughtPage} · 찾지 못한 변이 ${missing}`);
writeFileSync(ROOT + "report-mutate.json", JSON.stringify({ total: rows.length, node: caughtNode, page: caughtPage, rows }, null, 1));
process.exit(caughtNode === rows.length && !missing ? 0 : 1);
