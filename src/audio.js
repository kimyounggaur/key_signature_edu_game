// ═══ 5 AUDIO ═══ 합성음만 쓴다. 한 번의 재생은 오디오 클록에 한꺼번에 예약하고 묶음으로 취소한다. 타이머로 음을 잇지 않는다
let ctx = null;
let master = null;
let wave = null;
let noiseBuf = null;
let run = null;                                                                   // 지금의 재생: { t0, beat, items, end, perf, lit }
let raf = 0;
const live = new Set();
const SPEEDS = [{ ko: "느리게", bpm: 60 }, { ko: "보통", bpm: 84 }, { ko: "빠르게", bpm: 108 }];
const PARTIALS = [0, 1, 0.5, 0.3, 0.16, 0.08, 0.04];                              // 배음 여섯 개의 세기. 음높이가 있는 소리는 이 음색 하나뿐이다
const VOLUME_GAINS = [0, 0.4, 0.8, 1];
function selectedGain() {
  return VOLUME_GAINS[App.save?.settings?.volume] ?? VOLUME_GAINS[2];
}
function applyAudioSettings() {
  const gain = selectedGain();
  if (master) master.gain.value = gain;
  if (gain === 0) {
    if (run && !run.perf) {
      // 예약된 음은 모두 끄고 이미 흐른 박을 보존해 시각 표시를 이어 간다.
      const shift = performance.now() / 1000 - (ctx.currentTime - lat());
      run.t0 += shift;
      run.end += shift;
      run.perf = true;
    }
    silence();
  } else if (navigator.userActivation?.isActive) {
    audio();
  }
  if (App.sound !== soundOn()) setState({ sound: soundOn() });
}
function audio() {                                                                // 컨텍스트를 만들거나 깨운다. 손짓(click, touchstart, keydown) 안에서 부른다
  if (selectedGain() === 0) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      if (navigator.audioSession) { try { navigator.audioSession.type = "playback"; } catch (e) { /* 지원하지 않는 브라우저 */ } }   // iPhone의 무음 스위치에서도 소리가 나게(실기기 미확인)
      master = ctx.createGain(); master.gain.value = selectedGain(); master.connect(ctx.destination);
      wave = ctx.createPeriodicWave(new Float32Array(PARTIALS.length), new Float32Array(PARTIALS));
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ctx.addEventListener("statechange", () => { if (ctx.state !== "running" && run && !run.perf) haltRun(); if (App.sound !== soundOn()) setState({ sound: soundOn() }); });
    }
    if (ctx.state !== "running") { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    return ctx;
  } catch (e) { return null; }
}
const soundOn = () => selectedGain() > 0 && !!ctx && ctx.state === "running";
const lat = () => (ctx ? ctx.outputLatency || ctx.baseLatency || 0 : 0);
const keep = (node) => { live.add(node); node.addEventListener("ended", () => live.delete(node)); };
const silence = () => { live.forEach((n) => { try { n.stop(); } catch (e) { /* 이미 끝남 */ } }); live.clear(); };
function tone(midi, when, dur, peak) {                                            // 주파수는 440 × 2^((midi − 69) / 12)에서만 나온다
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.setPeriodicWave(wave); o.frequency.setValueAtTime(hz(midi), when);
  g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(peak, when + 0.012);
  g.gain.setValueAtTime(peak, when + Math.max(0.03, dur - 0.08)); g.gain.linearRampToValueAtTime(0.0001, when + dur);
  o.connect(g); g.connect(master); o.start(when); o.stop(when + dur + 0.03); keep(o);
}
function burst(when, dur, freq, q, peak) {                                        // 효과음은 잡음으로 만든다(음높이가 없다)
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(peak, when); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(when); s.stop(when + dur + 0.02); keep(s);
}
function blip(midi) { if (run) { stopRun(); setState({ playing: false }); } if (audio() && soundOn()) tone(midi, ctx.currentTime + 0.01, 0.32, 0.24); }   // 화분이나 칸을 고를 때의 짧은 소리
function fx(kind) {
  if (!soundOn()) return;
  const t = ctx.currentTime + 0.01;
  if (kind === "good") { burst(t, 0.05, 1900, 1.4, 0.5); burst(t + 0.09, 0.09, 950, 0.9, 0.45); }
  else if (kind === "step") burst(t, 0.05, 1500, 1.4, 0.4);
  else burst(t, 0.1, 280, 0.9, 0.4);
}
// 재생: seq = [{ midi, len(박), ref("pot" | "note" | "none"), i }]. 마지막 음은 두 박으로 늘인다
function play(seq, wait = 0) {
  stopRun();
  if (!seq.length) return;
  const a = audio(), on = soundOn(), beat = 60 / SPEEDS[App.speed].bpm, t0 = (on ? a.currentTime : performance.now() / 1000) + 0.12 + wait;
  let at = 0;
  const items = seq.map((x, k) => { const it = { midi: x.midi, ref: x.ref, i: x.i, at, len: k === seq.length - 1 ? 2 : x.len }; at += it.len; return it; });
  if (on) items.forEach((it) => tone(it.midi, t0 + it.at * beat, it.len * beat * 0.92, 0.26));
  run = { t0, beat, items, end: t0 + at * beat + 0.08, perf: !on, lit: null, c0: on ? a.currentTime : 0, p0: performance.now(), seen: -1, seenAt: 0 };
  setState({ playing: true });
  raf = requestAnimationFrame(frame);
}
function frame() {
  const r = run;
  if (!r) return;
  const now = r.perf ? performance.now() / 1000 : ctx.currentTime - lat();
  if (!r.perf) {                                                                  // 소리 시계가 0.8초 넘게 서 있으면 멈추고 알린다
    if (ctx.currentTime !== r.seen) { r.seen = ctx.currentTime; r.seenAt = performance.now(); }
    else if (performance.now() - r.seenAt > 800) { haltRun(); return; }
  }
  const b = (now - r.t0) / r.beat, it = r.items.find((x) => b >= x.at && b < x.at + x.len) || null;
  if (it !== r.lit) { r.lit = it; paintLit(it); }
  if (now >= r.end) { stopRun(); setState({ playing: false }); return; }
  raf = requestAnimationFrame(frame);
}
function paintLit(it) {                                                           // 지금 나는 음을 화분이나 음표에 비춘다. 다시 그리지 않고 표시만 얹는다
  document.querySelectorAll(".lit").forEach((e) => e.classList.remove("lit"));
  if (!it) return;
  const el = it.ref === "pot" ? document.querySelector(`.pot[data-p="${it.i}"]`) : it.ref === "note" ? document.querySelector(`.nt[data-i="${it.i}"]`) : null;
  if (el) el.classList.add("lit");
}
function stopRun() { cancelAnimationFrame(raf); raf = 0; silence(); run = null; paintLit(null); }
function haltRun() {
  const text = "소리가 멈춰서 듣기를 멈췄어요. 소리 켜기를 눌러 주세요.";
  stopRun();
  if (App.screen === "play" && App.S) {
    setState({ playing: false, S: { ...App.S, msg: { tone: "warn", text } } });
  } else {
    setState({ playing: false, notice: text });
  }
}
