// ═══ 6 STORE ═══ 한 기기의 학습 기록. 저장이 막혀도 같은 세션의 기록을 유지한다.
const STORE = (() => {
  const key = 'ksg_save_v1';
  const backupKey = 'ksg_save_backup';
  const dayIds = Array.from({length: 8}, (_, i) => 'd' + i);
  const moreAfter = {d4: ['M3'], d5: ['M1'], d6: ['M4'], d7: ['M2', 'M5']};
  const jobCount = id => id === 'd0' ? 7 : 8;
  const jobId = (day, i) => day + '-' + String(i + 1).padStart(2, '0');
  const isKey = value => Number.isInteger(value) && Math.abs(value) <= 7;
  const dictionary = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const listOf = value => Array.isArray(value) ? value : [];
  const unique = values => [...new Set(values)];
  const knownValue = (value, values, fallback) => values.includes(value) ? value : fallback;
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const today = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };
  let causeKinds = Object.create(null);
  let memory = null;
  let unavailable = false;

  function defaults() {
    return {
      version: 1,
      settings: {volume: 2, speed: 1, gatePolicy: 'teach', koNames: false, motion: 'auto', openAll: false,
        seen: {choice: false, pots: false, plot: false, pick: false, staff: false}},
      days: Object.fromEntries(dayIds.map(id => [id, {done: false, stamp: false, runs: 0, best: 0}])),
      jobs: {}, cards: [], scenes: [], more: [], causes: {}, recent: [], active: null,
      stats: {jobs: 0, full: 0, half: 0, reviews: 0}, savedAt: today(),
    };
  }

  function configure(mapping) {
    causeKinds = Object.assign(Object.create(null), dictionary(mapping));
  }
  function knownCause(value) {
    return typeof value === 'string' && Object.hasOwn(causeKinds, value);
  }
  function cleanResult(input, id) {
    if (!input || input.id !== id || !['half', 'full'].includes(input.mark)) return null;
    return {id, mark: input.mark, causes: listOf(input.causes).filter(knownCause)};
  }

  function normalize(raw) {
    const safe = defaults(), data = dictionary(raw);
    const s = dictionary(data.settings);
    safe.settings.volume = knownValue(s.volume, [0,1,2,3], 2);
    safe.settings.speed = knownValue(s.speed, [0,1,2], 1);
    safe.settings.gatePolicy = knownValue(s.gatePolicy, ['teach','after','bare'], 'teach');
    safe.settings.motion = knownValue(s.motion, ['auto','less'], 'auto');
    for (const name of ['koNames','openAll']) safe.settings[name] = s[name] === true;
    for (const name of Object.keys(safe.settings.seen)) safe.settings.seen[name] = dictionary(s.seen)[name] === true;
    const days = dictionary(data.days), jobs = dictionary(data.jobs);
    for (const day of dayIds) {
      const v = dictionary(days[day]), n = jobCount(day);
      safe.days[day] = {done: v.done === true, stamp: v.stamp === true, runs: count(v.runs), best: Math.min(n, count(v.best))};
      for (let i = 0; i < n; i++) {
        const id = jobId(day, i);
        if (jobs[id] === 1 || jobs[id] === 2) safe.jobs[id] = jobs[id];
      }
    }
    safe.cards = unique(listOf(data.cards).filter(isKey));
    safe.scenes = unique(listOf(data.scenes).filter(id => typeof id === 'string' && /^S([1-9]|1[0-6])$/.test(id)));
    safe.more = unique(listOf(data.more).filter(id => typeof id === 'string' && /^M[1-5]$/.test(id)));
    for (const [id, n] of Object.entries(dictionary(data.causes))) if (knownCause(id) && count(n)) safe.causes[id] = n;
    safe.recent = listOf(data.recent).filter(knownCause).slice(-40);
    const a = dictionary(data.active);
    if (dayIds.includes(a.day) && Number.isInteger(a.idx) && a.idx >= 0 && a.idx <= jobCount(a.day)) {
      const results = [];
      for (let i = 0; i < a.idx; i++) {
        const r = cleanResult(listOf(a.results)[i], jobId(a.day, i));
        if (!r) break;
        results.push(r);
      }
      // 손상된 방문도 실제로 확인할 수 있는 마지막 완료 지점까지 복원한다.
      safe.active = {day: a.day, idx: results.length, results};
    }
    for (const name of Object.keys(safe.stats)) safe.stats[name] = count(dictionary(data.stats)[name]);
    if (typeof data.savedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.savedAt)) safe.savedAt = data.savedAt;
    return safe;
  }

  function read() {
    if (unavailable) return {save: normalize(memory), available: false};
    try {
      const storage = globalThis.localStorage;
      const raw = storage.getItem(key);
      if (raw === null) return {save: defaults(), available: true};
      let data;
      try { data = JSON.parse(raw); } catch { data = null; }
      if (!data || data.version !== 1) {
        // 백업이 성공하기 전에는 원본을 덮어쓰지 않는다.
        storage.setItem(backupKey, raw);
        return {save: defaults(), available: true};
      }
      memory = normalize(data);
      return {save: normalize(memory), available: true};
    } catch {
      unavailable = true;
      return {save: normalize(memory), available: false};
    }
  }

  function write(save) {
    memory = normalize({...save, savedAt: today()});
    if (unavailable) return false;
    try {
      globalThis.localStorage.setItem(key, JSON.stringify(memory));
      return true;
    } catch {
      unavailable = true;
      return false;
    }
  }

  function clear() {
    memory = defaults();
    try {
      globalThis.localStorage.removeItem(backupKey);
      globalThis.localStorage.removeItem(key);
      unavailable = false;
      return true;
    } catch {
      unavailable = true;
      return false;
    }
  }

  function begin(save, day) {
    if (!day || !dayIds.includes(day.id)) return save;
    return {...save, active: {day: day.id, idx: 0, results: []}};
  }

  function withCauses(save, additions) {
    const valid = listOf(additions).filter(knownCause);
    if (!valid.length) return save;
    const causes = {...save.causes};
    for (const id of valid) causes[id] = (causes[id] || 0) + 1;
    return {...save, causes, recent: save.recent.concat(valid).slice(-40)};
  }

  function record(save, day, idx, result) {
    if (!day || !dayIds.includes(day.id) || !Number.isInteger(idx) || !day.jobs[idx]) return save;
    const entry = cleanResult(result, day.jobs[idx].id);
    if (!entry) return save;
    let active = save.active;
    if (!active || active.day !== day.id) {
      if (idx !== 0) return save;
      active = {day: day.id, idx: 0, results: []};
    }
    if (active.idx !== idx) return save;
    const rank = entry.mark === 'full' ? 2 : 1;
    const stats = {...save.stats, jobs: save.stats.jobs + 1, [entry.mark]: save.stats[entry.mark] + 1};
    return withCauses({
      ...save, stats, jobs: {...save.jobs, [entry.id]: Math.max(rank, save.jobs[entry.id] || 0)},
      cards: isKey(result.key) && !save.cards.includes(result.key) ? [...save.cards, result.key] : save.cards,
      active: {day: day.id, idx: idx + 1, results: [...active.results, entry]},
    }, entry.causes);
  }

  function finish(save, day, results) {
    const active = save.active;
    if (!day || !dayIds.includes(day.id) || !active || active.day !== day.id || active.idx !== day.jobs.length) return save;
    const checked = results || active.results;
    if (!Array.isArray(checked) || checked.length !== day.jobs.length ||
        !checked.every((r, i) => r && r.id === day.jobs[i].id && r.mark === active.results[i].mark)) return save;
    const full = active.results.filter(r => r.mark === 'full').length;
    const prev = save.days[day.id];
    const done = {done: true, runs: prev.runs + 1, best: Math.max(prev.best, full), stamp: prev.stamp || full >= Math.ceil(day.jobs.length * 0.8)};
    return {...save, active: null, days: {...save.days, [day.id]: done}, more: unique([...save.more, ...(moreAfter[day.id] || [])])};
  }

  function scene(save, id) {
    return typeof id === 'string' && /^S([1-9]|1[0-6])$/.test(id) && !save.scenes.includes(id)
      ? {...save, scenes: [...save.scenes, id]} : save;
  }

  function review(save, results, branch) {
    if (!Array.isArray(results) || results.length !== 3 || results.some(r => !r || !['full','half'].includes(r.mark))) return save;
    let updated = {...save, stats: {...save.stats, reviews: save.stats.reviews + 1}};
    for (const r of results) {
      if (r.mark === 'half') {
        updated = withCauses(updated, r.causes);
      } else {
        const kind = r.kind || branch;
        const index = updated.recent.findIndex(c => causeKinds[c] === kind);
        if (index >= 0) updated = {...updated, recent: updated.recent.filter((_, i) => i !== index)};
      }
    }
    return updated;
  }

  function unlocked(save, i) {
    return Number.isInteger(i) && i >= 0 && i < dayIds.length && (i === 0 || save.settings.openAll || save.days[dayIds[i - 1]].done);
  }

  return {configure, defaults, read, write, clear, begin, record, finish, scene, review, unlocked};
})();
