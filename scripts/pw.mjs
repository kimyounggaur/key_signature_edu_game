// 헤드리스 Chrome(모바일 에뮬레이션: 터치, 화면 배율 2) 공통 도구
// Playwright는 저장소에 설치한 것을 쓴다(npm i -D playwright). 다른 곳에 있으면 PW_DIR, 시스템의 Chrome을 쓰려면 CHROME에 경로를 준다
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
export const ROOT = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(process.env.PW_DIR || ROOT + "node_modules/");
export const { chromium } = require("playwright");
export const FILE = pathToFileURL(ROOT + "dist/index.html").href;
export async function open(w, h, hash = "", init = null, still = true) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--autoplay-policy=no-user-gesture-required", "--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: still ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [], requests = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => { if (!r.url().startsWith("file:")) requests.push(r.url()); });
  if (init) await page.addInitScript(init);
  await page.goto(FILE + hash);
  await page.waitForTimeout(150);
  return { browser, page, errors, requests };
}
