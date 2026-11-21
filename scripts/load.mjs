// 브라우저용 평범한 스크립트(내보내기 없음)를 Node에서 그대로 읽어 들인다. 같은 글자를 스파이크와 검사가 함께 쓴다
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../", import.meta.url));              // 저장소의 뿌리: scripts/의 한 칸 위
export const SRC = ["theory.js", "flow.js", "seeds.js"].map((f) => ROOT + "src/" + f);
export const readAll = (files = SRC) => files.map((f) => readFileSync(f, "utf8")).join("\n");
export function loadText(src) {
  const names = new Set();
  for (const m of src.matchAll(/^(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  return new Function(src + "\nreturn {" + [...names].join(",") + "};")();
}
export const load = (files = SRC) => loadText(readAll(files));
