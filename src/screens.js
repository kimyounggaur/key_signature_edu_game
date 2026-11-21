// 제품 화면은 모델만 만든다. 렌더러가 같은 다섯 줄과 악보·꽃밭을 재사용한다.
const SCREENS = (() => {
  const action = (label, name, disabled = false) => ({ label, action: name, disabled });
  const backToMap = () => action("지도로", "map");
  const result = (fields) => Object.assign({
    title: "", tag: "", card: "", read: "", content: null, view: null,
    aux: [], main: backToMap(), listenSeq: [],
  }, fields);
  const canEnter = (save, index) => STORE.unlocked(save, index);
  const memoryOnly = (app) => app.available === false;
  const noStorage = "이 기기에는 기록이 저장되지 않아요. 창을 닫으면 사라져요.";
  const modes = { major: "장조", minor: "자연단음계", harmonic: "화성단음계", melodic: "가락단음계" };
  function ornament(kind, iconClass = "tile-state") {
    const shapes = {
      lock: '<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      next: '<path d="m8.5 5 6.5 7-6.5 7"/>',
      card: '<rect x="6" y="5" width="13" height="16" rx="2"/><path d="M4 16V4a2 2 0 0 1 2-2h10m-7 8h6m-6 4h6"/>',
      scene: '<path d="M3 5c4-1 6 0 9 2 3-2 6-3 9-2v14c-4-1-6 0-9 2-3-2-6-3-9-2Zm9 2v14"/>',
      leaf: '<path d="M4 19C2 10 8 4 20 4c0 11-6 16-13 14m-3 3 12-13"/>',
    };
    return '<svg class="' + iconClass + '" aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + shapes[kind] + '</svg>';
  }
  // 여덟 정원은 서로 다른 잎·꽃 실루엣을 쓴다. 읽을 이름과 진도는 버튼에 따로 있다.
  const petalProfiles = [
    [4, 3, 7, -7], [5, 4, 9, 8], [5, 3, 12, -12], [6, 4, 7, 4],
    [7, 3, 9, -4], [5, 5, 7, 9], [6, 3, 11, -9], [8, 3, 8, 7],
  ];
  function flower(index) {
    const [count, width, reach, slant] = petalProfiles[index];
    const petals = Array.from({ length: count }, (_, i) =>
      '<ellipse cx="0" cy="' + (-reach * .62) + '" rx="' + width + '" ry="' + (reach * .64) + '" transform="rotate(' + (i * 360 / count + slant) + ')"/>').join("");
    return '<svg class="tile-art" aria-hidden="true" width="47" height="48" viewBox="0 0 48 52" fill="none">'
      + '<ellipse cx="24" cy="48" rx="12" ry="2" fill="var(--soil-edge)" opacity=".3"/>'
      + '<path d="M24 39c2-8 1-15 0-22" stroke="var(--leaf)" stroke-width="1.7"/>'
      + '<path d="M25 33c-1-7-7-9-12-8 1 5 5 9 12 8Zm0-5c1-7 7-8 11-9 0 5-4 10-11 9Z" fill="var(--leaf)"/>'
      + '<g transform="translate(23 15)" fill="' + (index % 2 ? 'var(--board)' : 'var(--leaf-soft)') + '" stroke="var(--leaf)" stroke-width="1.5">' + petals
      + '<circle r="3" fill="var(--lit)"/></g>'
      + '<path d="M15 36h18l-2 10c-4 2-10 2-14 0Z" fill="var(--soil)" stroke="var(--pot)" stroke-width="1.5"/>'
      + '<rect x="14.5" y="34.5" width="19" height="3.5" rx="1.4" fill="var(--board)" stroke="var(--pot)" stroke-width="1.5"/></svg>';
  }
  function stampFor(index, mapTile = true) {
    const count = 5 + index;
    const rim = Array.from({length: count * 2}, (_, i) => {
      const a = i * Math.PI / count - Math.PI / 2, radius = i % 2 ? 8 : 10;
      return [12 + radius * Math.cos(a), 12 + radius * Math.sin(a)].map(n => n.toFixed(1)).join(",");
    }).join(" ");
    return '<svg class="' + (mapTile ? 'tile-state' : 'visit-stamp') + '" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="var(--leaf-soft)" stroke="var(--leaf)" stroke-width="1.7"><polygon points="' + rim + '"/><path d="m8.7 12 2.2 2.4 4.4-5.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  }
  function map(app) {
    const save = app.save;
    const resumed = DAYS.findIndex((d) => d.id === save.active?.day);
    const first = DAYS.findIndex((d, i) => canEnter(save, i) && !save.days[d.id]?.done);
    const next = resumed >= 0 ? resumed : first >= 0 ? first : 0;
    const tiles = DAYS.map((day, i) => {
      const ready = canEnter(save, i), progress = save.days[day.id] || {};
      const marks = day.jobs.map((job) => save.jobs[job.id] || 0);
      const dots = marks.map((mark) => '<i class="' + (mark === 2 ? "full" : mark === 1 ? "half" : "") + '"></i>').join("");
      const label = i + "단 " + day.name + (ready ? ", " + marks.filter(Boolean).length + "건 완료" : ", 잠김") + (progress.stamp ? ", 도장 획득" : "");
      return '<button type="button" class="garden-tile' + (!ready ? ' locked' : '') + (i === next ? ' current' : '') + (progress.done ? ' completed' : '') + '" data-action="day:' + day.id + '" aria-label="' + esc(label) + '">'
        + flower(i) + '<span class="tile-copy"><span class="tile-index">' + i + '단</span><strong class="tile-title">' + esc(day.name)
        + '</strong><span class="tile-dots" aria-hidden="true">' + dots + '</span></span>' + (progress.stamp ? stampFor(i) : ornament(ready ? "next" : "lock")) + '</button>';
    });
    const finished = DAYS.every((d) => save.days[d.id]?.done);
    const count = Object.values(save.days).filter((d) => d.stamp).length;
    return result({
      title: "조표 정원", tag: "정원 지도",
      card: resumed >= 0 ? DAYS[next].name + "에서 하던 일감을 이어 가요." : finished ? "가꾸고 싶은 정원을 골라요." : DAYS[next].name + "에서 " + (save.stats.jobs ? "다음 일감을 시작해요." : "첫 일감을 시작해요."),
      read: memoryOnly(app) ? noStorage : "도장 " + count + "/8 · 표지판 카드 " + save.cards.length + "/15 · 발견 장면 " + save.scenes.length + "/16",
      content: '<div class="garden-map">' + tiles.join("") + '</div>',
      aux: [action("도감", "book"), action("복습", "review"), action("자유 정원", "free")],
      main: action("이어 하기", "continue"),
    });
  }
  function end(app) {
    const day = app.day, rows = app.results, tally = {};
    if(app.demo && location.hash==="#test")return result({tag:"동작 확인",card:"페이지 자가검사를 확인해요.",read:"검사 "+app.tests.pass+"/"+app.tests.total,content:'<ul class="test-list">'+app.tests.list.map(t=>'<li>'+esc(t[0])+' · '+(t[1]?"통과":"확인 필요")+'</li>').join("")+'</ul>',main:backToMap()});
    rows.forEach((r) => r.causes?.forEach((c) => { const group = KIND_KO[CAUSE_KIND[c]]; if (group) tally[group] = (tally[group] || 0) + 1; }));
    const full = rows.filter((r) => r.mark === "full").length;
    const threshold = Math.ceil(day.jobs.length * 0.8), stamp = full >= threshold;
    const marks = rows.map((r) => {
      const job = day.jobs.find((j) => j.id === r.id);
      return '<li aria-label="' + esc((job ? ASK_KO[job.ask] : "일감") + ", " + (r.mark === "full" ? "한 번에" : "도움 받음")) + '"><i class="dot' + (r.mark === "full" ? "" : " half") + '" aria-hidden="true"></i>' + esc(job ? ASK_KO[job.ask] : "일감") + '</li>';
    }).join("");
    const causes = Object.entries(tally).map(([group, n]) => group + " " + n + "번").join(" · ");
    const earned = app.newCards || [];
    const last = day.id === DAYS[DAYS.length - 1].id;
    return result({
      tag: "마무리", title: day.name, card: "오늘의 정원 일을 마쳤어요.",
      read: stamp ? "도장을 받았어요." + (earned.length ? " 새 카드 " + earned.length + "장을 얻었어요." : "") : "한 번에 " + threshold + "건이면 도장을 받아요. 다시 가꿔 볼 수 있어요.",
      content: '<div class="visit-end"><div class="visit-counts"><strong>한 번에 ' + full + '건</strong> · <span>도움 받음 ' + (rows.length - full) + '건</span>' + (stamp ? stampFor(Math.max(0, DAYS.findIndex((d) => d.id === day.id)), false) : "") + '</div>'
        + '<ul class="visit-jobs">' + marks + '</ul><p class="visit-causes">' + esc(causes ? "걸린 곳 · " + causes : "걸린 곳이 없어요.") + '</p>'
        + (earned.length ? '<p class="visit-cards">새 카드 · ' + rich(earned.map((k) => keyName(k)).join(", ")) + '</p>' : '') + '</div>',
      aux: [action("다시 가꾸기", "replay"), action("지도로", "map")],
      main: last ? action("도감 보기", "book") : action("다음 정원", "next-day"),
    });
  }
  function menuButton(label, name, icon, info = "", locked = false) {
    return '<button type="button" class="collection-tile' + (locked ? ' locked' : '') + '" data-action="' + esc(name) + '"' + (locked ? ' disabled' : '') + '>'
      + (info ? ornament(icon,"book-icon") + '<b>' + rich(label) + '</b>' : '<strong>' + (locked ? ornament("lock","book-lock") + ' ' : '') + rich(label) + '</strong>') + (info ? '<small>' + esc(info) + '</small>' : '') + '</button>';
  }
  function book(app) {
    const tab = app.book.tab, save = app.save;
    if (tab === "cards") return cardModel(app);
    if (tab === "scenes" || tab === "more") {
      const discoveries = tab === "scenes", items = discoveries ? SCENES : MORE, seen = discoveries ? save.scenes : save.more;
      const page = clamp(app.book.page || 0, 0, Math.ceil(items.length / 8) - 1);
      const buttons = items.slice(page * 8, (page + 1) * 8).map((s) => {
        const open = save.settings.openAll || seen.includes(s.id);
        return menuButton(s.title, "scene:" + s.id, open ? discoveries ? "scene" : "leaf" : "lock", "", !open);
      });
      return result({ tag: "도감", title: discoveries ? "발견 장면" : "더 알아보기",
        card: discoveries ? "다시 보고 싶은 발견 장면을 골라요." : "더 알아보고 싶은 이야기를 골라요.",
        read: (page + 1) + " / " + Math.ceil(items.length / 8) + "쪽 · " + seen.length + " / " + items.length + (discoveries ? "장면을 봤어요." : "개가 열렸어요."),
        content: '<div class="book-grid">' + buttons.join("") + '</div>',
        aux: discoveries ? [action("◀ 앞 쪽", "book-page-prev", page === 0), action("다음 쪽 ▶", "book-page-next", (page + 1) * 8 >= items.length)] : [],
        main: action("도감으로", "book:home") });
    }
    return result({
      tag: "도감", title: "정원의 도감", card: "가꾼 정원의 표지판과 발견을 다시 살펴봐요.",
      read: "일감을 끝내면 그 조의 표지판 카드를 얻어요.",
      content: '<div class="book-menu">' + [
        menuButton("표지판 카드", "book:cards", "card", save.cards.length + " / 15"),
        menuButton("발견 장면", "book:scenes", "scene", save.scenes.length + " / 16"),
        menuButton("더 알아보기", "book:more", "leaf", save.more.length + " / 5"),
      ].join("") + '</div>',
    });
  }
  const signature = (k) => sigLetters(k).map((L) => nm({ L, a: Math.sign(k) })).join(" ");
  function cardModel(app) {
    const k = clamp(app.book.key || 0, -7, 7), mode = app.book.mode === "minor" ? "minor" : "major";
    const open = app.save.settings.openAll || app.save.cards.includes(k);
    const state = keyState(k), bed0 = bedFor(state), sc = keyScale(k, mode);
    const sign = sigLetters(k), last = sign.length ? nm({ L: sign[sign.length - 1], a: Math.sign(k) }) : "";
    const clue = k > 0 ? "마지막 ♯ " + last + "의 한 칸 위가 으뜸음이에요. " + last + "은 일곱째 음(이끎음)이에요."
      : k === -1 ? "♭이 하나면 B♭에서 넷을 거꾸로 세요. F장조예요."
      : k < -1 ? "끝에서 둘째 ♭이 장조의 으뜸음 " + nm(tonicOf(k)) + "예요." : "빈 표지판은 C장조와 A단조가 함께 써요.";
    const title = open ? keyName(k) + " · " + keyNameKo(k) : "아직 얻지 못한 카드";
    const card = open ? keyName(k) + " · " + keyNameKo(k) + " / " + keyName(k, "minor") + " · " + keyNameKo(k, "minor") + (k ? "  |  " + signature(k) : "") : "표지판의 자리를 살펴봐요. 이 조의 일감을 마치면 카드가 열려요.";
    const staff = [{ parts: [clef(), sigPart(sigSigns(k))].concat(open ? noteParts(sc, null, { head: "w" }) : []) }];
    const bed = { bed0, pots: open ? statePots(state, bed0) : [], bridges: [], mode: "none", seed: open ? cellOf(sc[0].L, sc[0].a, bed0) : null };
    return result({ tag: "표지판 카드", title, card, read: open ? clue : (k ? (k > 0 ? "♯" : "♭") + " " + Math.abs(k) + "개" : "빈 표지판"),
      view: {staff, bed}, listenSeq: open ? seqOf(sc, "note") : [],
      aux: [action("♭ 쪽", "card-prev", k === -7), action("♯ 쪽", "card-next", k === 7), action(mode === "major" ? "단조로" : "장조로", "card-mode", !open)],
      main: backToMap() });
  }
  function free(app) {
    const k = clamp(app.free.key || 0, -7, 7), mode = app.free.mode || "major";
    const minor = mode !== "major", label = modes[mode];
    const scale = mode === "harmonic" ? harmonicMinor(k) : mode === "melodic" ? melodicMinorUp(k) : keyScale(k, minor ? "minor" : "major");
    const notes = scale.map((p) => Object.assign({bar: 0}, p)), state = keyState(k);
    const bed0 = midiOf(scale[0]), alt = state.slice();
    scale.forEach((p) => { alt[p.L] = p.a; });
    const pots = scalePots(scale, alt, bed0), bridges = bridgesOf(pots);
    const spelling = nm(scale[0]) + (mode === "major" ? "장조" : " " + label);
    const title = app.save.settings.koNames ? spelling + " · " + keyNameKo(k, minor ? "minor" : "major") : spelling;
    return result({ tag: "자유 정원", title, card: title + (mode === "melodic" ? " · 올라갈 때" : ""),
      read: k ? "표지판 · " + signature(k) : "빈 표지판이에요.",
      view: { staff: [{ parts: [clef(), sigPart(sigSigns(k))].concat(noteParts(notes, writeAcc(notes, () => state), {head:"w"})) }],
        bed: { bed0, pots, bridges, labels: true, mode: "pick", seed: 0 } },
      aux: [action("◀ ♭ 쪽", "free-prev", k === -7), action("♯ 쪽 ▶", "free-next", k === 7)],
      main: action("음계 바꾸기 · " + label, "free-mode"),
      listenSeq: seqOf(scale, "pot") });
  }
  function scene(app) {
    const {id, page: n} = app.scene, isMore = id.startsWith("M"), rows = isMore ? MORE : SCENES;
    const item = rows.find((s) => s.id === id);
    if (!item) return book(Object.assign({}, app, {book: {tab: "home"}}));
    const i = clamp(n || 0, 0, item.pages.length - 1), last = i === item.pages.length - 1, page = item.pages[i];
    const seq = page.sound();
    return result({ title: item.title, tag: isMore ? "더 알아보기" : "발견", card: page.say, read: (i + 1) + " / " + item.pages.length,
      view: page.view(), listenSeq: seq, aux: [action("앞 장", "scene-prev", i === 0)],
      main: action(last ? "알겠어요" : "다음", "scene-next") });
  }
  function settings(app) {
    const s = app.save.settings;
    const options = [
      ["volume", "소리", ["끄기","작게","보통","크게"][s.volume]], ["gatePolicy", "대문의 ♮", {teach:"먼저 적기",after:"뒤에 적기",bare:"적지 않기"}[s.gatePolicy]],
      ["koNames", "조 이름에 우리말 함께", s.koNames ? "켜기" : "끄기"], ["motion", "움직임 줄이기", s.motion === "less" ? "줄이기" : "기기의 설정대로"],
      ["openAll", "모두 열기(강사용)", s.openAll ? "켜기" : "끄기"], ["reset", "기록 지우기", app.resetPending ? "한 번 더 눌러 지우기" : "지우기"],
    ];
    return result({ title: "설정", tag: "설정", card: app.resetPending ? "정원 기록과 설정을 지울까요? 한 번 더 눌러요." : "정원에서 사용할 설정을 골라요.",
      read: (memoryOnly(app) ? noStorage : "이 기기에 저장돼요.") + " · v" + VERSION + (app.tests ? " · 검사 " + app.tests.pass + "/" + app.tests.total : "") + (app.fileHash ? " · " + app.fileHash.slice(0,8) : ""),
      content: '<div class="settings-list">' + options.map(([key, label, value]) =>
        '<button type="button" class="setting-row" data-action="setting:' + key + '"><span>' + rich(label) + '</span><strong>' + esc(value) + '</strong></button>').join("") + '</div>',
    });
  }
  const handlers = { map, end, book, free, scene, settings };
  return { model(app) { const output = (handlers[app.screen] || map)(app); if (app.notice) output.read = app.notice; return output; } };
})();
