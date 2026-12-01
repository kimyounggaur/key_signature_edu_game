// 3D 도감의 실제 배포 파일과 이름표 일감의 가림·공개 경로를 검사한다.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { ROOT } from "./load.mjs";

const read = path => readFileSync(ROOT + path);
const source = file => read("src/" + file).toString();
const catalog = JSON.parse(read("assets/manifest.json"));
const keys = new Set(catalog.map(item => item.key));
const categories = { buildings: 4, facilities: 10, props: 12, gardens: 8, backgrounds: 4, ui: 8, teaching: 3, characters: 7 };
assert.equal(catalog.length, 56);
assert.equal(keys.size, 56, "도감 항목의 고유 키");
for (const [group, count] of Object.entries(categories)) {
  assert.equal(catalog.filter(item => item.category === group).length, count, group);
}

const graphics = new Set();
function checkWebP(path) {
  const bytes = read(path);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", path);
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, path);
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP", path);
  assert.match(bytes.toString("ascii", 12, 16), /^VP8[ LX]$/, path);
  graphics.add(path.replace(/^\.\//, ""));
}

for (const { key, name, model, image } of catalog) {
  assert.match(key, /^[a-z0-9-]+$/);
  assert.ok(name.trim(), key);
  assert.equal(model, "./assets/models/" + key + ".glb", key);
  assert.equal(image, "./assets/garden/" + key + ".webp", key);
  const bytes = read(model);
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", model);
  assert.equal(bytes.readUInt32LE(4), 2, model);
  assert.equal(bytes.readUInt32LE(8), bytes.length, model);
  assert.equal(bytes.toString("ascii", 16, 20), "JSON", model);
  const jsonEnd = 20 + bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString("utf8", 20, jsonEnd));
  assert.ok(gltf.scenes[gltf.scene ?? 0]?.nodes.length && gltf.meshes.length, model);
  assert.equal(bytes.toString("ascii", jsonEnd + 4, jsonEnd + 8), "BIN\0", model);
  assert.equal(jsonEnd + 8 + bytes.readUInt32LE(jsonEnd), bytes.length, model);
  assert.ok([...gltf.buffers, ...(gltf.images || [])].every(item => !item.uri), model + " 내장 리소스");
  checkWebP(image);
}
const mask = "assets/garden/pot-masked.webp";
checkWebP(mask);
for (const key of "cdefgab") {
  assert.ok(!read(mask).equals(read("assets/garden/pot-" + key + ".webp")), "가린 화분과 " + key);
}
assert.deepEqual(new Set(readdirSync(ROOT + "assets/models")), new Set([...keys].map(k => k + ".glb")));
assert.deepEqual(new Set(readdirSync(ROOT + "assets/garden").map(f => "assets/garden/" + f)), graphics);

function checkImage(path) {
  assert.ok(graphics.has(path.replace(/^\.\//, "")), "누락된 그림 " + path);
}
function checkImageTags(html) {
  for (const [, path] of html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) checkImage(path);
}
checkImageTags(source("frame.html"));
for (const [, , path] of source("style.css").matchAll(/url\(\s*(["']?)([^)"']+)\1\s*\)/g)) checkImage(path);

function node(children = []) {
  const parts = new Map(), attributes = new Map();
  return {
    dataset: {}, clientWidth: 320, style: {setProperty() {}}, classList: {toggle() {}}, firstChild: {},
    setAttribute(key, value) { attributes.set(key, value); },
    getAttribute(key) { return attributes.get(key); },
    removeAttribute(key) { attributes.delete(key); },
    querySelectorAll() { return children; },
    querySelector(selector) {
      if (!parts.has(selector)) parts.set(selector, node());
      return parts.get(selector);
    }
  };
}
const elements = new Map();
const byId = id => {
  if (!elements.has(id)) {
    const count = {pots: 8, cells: 13, guide: 7}[id] || 0;
    elements.set(id, node(Array.from({length: count}, () => node())));
  }
  return elements.get(id);
};
const files = ["theory", "flow", "seeds", "view", "audio", "store", "screens", "run"];
const game = files.map(file => source(file + ".js")).join("\n").replace(/\bboot\(\);\s*$/, "");
const api = runInNewContext(game + "\nApp.save=STORE.defaults(); ({App,DAYS,jobOf,F,drawBed,render});",
  {document: {getElementById: byId}});

// 지도·도감에서 실제로 조립한 URL과 각 단계의 배경 소품 경로를 검사한다.
for (const day of api.DAYS) {
  api.App.day = day;
  for (const screen of ["map", "book"]) {
    api.App.screen = screen;
    api.render();
    const html = byId("screenPanel").innerHTML;
    assert.match(html, /assets\/garden\//, screen);
    checkImageTags(html);
    checkImage(byId("sceneryBuilding").getAttribute("src"));
  }
}

const answers = { "d1-03": "B♭", "d1-07": "C♯", "d7-02": "B♯", "d7-04": "F♭" };
const questions = Array.from(api.DAYS).flatMap(day => Array.from(day.jobs)).filter(seed => seed.ask === "name");
assert.deepEqual(questions.map(seed => seed.id).sort(), Object.keys(answers).sort());
for (const seed of questions) {
  const job = api.jobOf(seed), initial = api.F.open(job), bed = job.view(initial).bed;
  const index = bed.pots.findIndex(pot => pot.name === "?");
  assert.equal(bed.pots.filter(pot => pot.name === "?").length, 1, seed.id);
  const pot = byId("pots").querySelectorAll()[index];
  const art = pot.querySelector(".pot-art"), label = pot.querySelector(".lbl");
  const correct = job.steps[0].fix();
  const wrong = {...initial, input: {opt: (correct.opt + 1) % job.steps[0].opts.length}};
  for (const state of [initial, {...wrong, ...api.F.confirm(job, wrong)}]) {
    api.drawBed(job.view(state).bed);
    assert.equal(art.getAttribute("src"), "./" + mask, seed.id);
    assert.equal(label.dataset.t, "?", seed.id);
    assert.equal(pot.getAttribute("aria-label"), "이름을 가린 화분", seed.id);
  }
  const guess = {...initial, input: correct};
  api.drawBed(job.view({...guess, ...api.F.confirm(job, guess)}).bed);
  const answer = answers[seed.id];
  assert.equal(label.dataset.t, answer, seed.id);
  assert.equal(art.getAttribute("src"), "./assets/garden/pot-" + answer[0].toLowerCase() + ".webp", seed.id);
  assert.doesNotMatch(pot.getAttribute("aria-label"), /가린/, seed.id);
}
console.log("리마스터 검사 통과 · GLB 56개 · WebP 57개 · 8단계 지도/도감 그림 · 이름표 가림/공개 4건");
