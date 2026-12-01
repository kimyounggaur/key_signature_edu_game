// ═══ 8 STATE ═══
const App = { screen: "map", day: SPIKE, idx: 0, job: null, S: null, results: [], speed: 1, playing: false, sound: false, sp: 10, size: "base", tests: null, save: null, available: true, demo: false, scene: null, book: {tab:"home",key:0,page:0,mode:"major"}, free: {key:0,mode:"major"}, review: null, notice: "", resetPending: false, coach: 0, newCards: [] };
const DRAWN = {staff:"",panel:"",aux:""};
const VERSION = "0.9.1";
function setState(patch) { Object.assign(App, patch); render(); }
function persist(save) {
  if (App.demo) return;
  const available = STORE.write(save);
  setState({save,available:App.available && available});
}
function flow(patch) {
  if (!patch || !Object.keys(patch).length) return;
  setState({S:Object.assign({},App.S,patch),notice:""});
}
function openJob(idx) {
  stopRun();
  const seed = Object.assign({},App.day.jobs[idx]);
  if (seed.policy === undefined) seed.policy = App.save.settings.gatePolicy;
  const job=jobOf(seed);
  setState({screen:"play",idx,job,S:F.open(job),playing:false,notice:"",coach:0});
}
function showMap() {
  stopRun();
  if (!App.demo && App.screen==="play" && !App.review) persist(Object.assign({},App.save,{active:{day:App.day.id,idx:App.idx+(App.S.phase==="done"?1:0),results:App.results}}));
  setState({screen:"map",playing:false,notice:"",review:null,resetPending:false,demo:false});
}
function startDay(id,resume=false) {
  const day = DAYS.find(d=>d.id===id);
  if (!day) return;
  if (!STORE.unlocked(App.save,DAYS.indexOf(day))) {setState({notice:"앞 정원을 끝내면 열려요."});return;}
  stopRun();
  const active=resume&&App.save.active&&App.save.active.day===id ? App.save.active : null;
  const idx=active?active.idx:0, results=active?active.results:[];
  setState({demo:false,day,results,review:null,notice:"",newCards:[]});
  if (!active) persist(STORE.begin(App.save,day));
  if(idx>=day.jobs.length) {finishDay();return;}
  openJob(idx);
  if(idx===0) maybeScene("enter",day.id);
  else maybeScene("after",day.jobs[idx-1].id);
}
function maybeScene(event,id) {
  if(App.demo || App.review) return false;
  const scene=SCENES.find(s=>(event==="enter"?s.trigger.enter===id:s.trigger.after===id)&&!App.save.scenes.includes(s.id));
  if (!scene) return false;
  showScene(scene.id,{screen:"play"});
  return true;
}
function showScene(id,back) {
  stopRun();
  const found=SCENES.concat(MORE).find(s=>s.id===id);
  if(found) setState({screen:"scene",scene:{id,page:0,back:back||{screen:"book"}},playing:false,notice:""});
}
function closeScene(complete=true) {
  const scene=App.scene;
  if(complete && !App.demo && scene.id.startsWith("S")) persist(STORE.scene(App.save,scene.id));
  setState(Object.assign({scene:null,playing:false},scene.back||{screen:"map"}));
}
function finishDay() {
  stopRun();
  if(!App.demo && !App.review) persist(STORE.finish(App.save,App.day,App.results));
  setState({screen:"end",playing:false});
}
function chooseReviewKind() {
  const reach=DAYS.filter(d=>App.save.days[d.id].done).length;
  const unlocked=Object.keys(KIND_FROM).filter(k=>KIND_FROM[k]<=reach);
  const counts=Object.fromEntries(unlocked.map(k=>[k,0]));
  App.save.recent.forEach(c=>{if(CAUSE_KIND[c] in counts) counts[CAUSE_KIND[c]]++;});
  const most=unlocked.slice().sort((a,b)=>counts[b]-counts[a]||KIND_FROM[a]-KIND_FROM[b]);
  return {reach,kind:most[0],mixed:!most.some(k=>counts[k]),unlocked};
}
function startReview() {
  const info=chooseReviewKind();
  if(!info.kind){setState({notice:"빈 정원을 끝내면 복습이 열려요."});return;}
  const started=performance.now(), randomSeed=Date.now()>>>0;
  const kinds=info.mixed ? [0,1,2].map(i=>info.unlocked[i%info.unlocked.length]) : [info.kind,info.kind,info.kind];
  const used=new Set();
  const seeds=kinds.map((kind,i)=>{
    const candidates=reviewOf(kind,info.reach,randomSeed+i,3).seeds;
    const seed=candidates.find(item=>{const copy=Object.assign({},item);delete copy.id;delete copy.final;return !used.has(JSON.stringify(copy));})||candidates[0];
    const copy=Object.assign({},seed);delete copy.id;delete copy.final;used.add(JSON.stringify(copy));
    return Object.assign({},seed,{id:"review-"+i});
  });
  setState({demo:false,review:{kind:info.kind,kinds,mixed:info.mixed},day:{id:"review",name:"복습",jobs:seeds},results:[],notice:""});
  openJob(0);
  if(info.mixed)setState({notice:"걸린 곳이 없어요. 배운 것에서 고루 세 건을 낼게요."});
  if(performance.now()-started>500) setState({notice:"복습을 준비했어요."});
}
const COACH = {
  choice:["보기 가운데 하나를 눌러요.","골랐으면 아래의 확정을 눌러요."],
  pots:["먼저 옮길 화분을 눌러요.","♭ ♯ 단추로 한 칸씩 옮겨요. 다리도 함께 바뀌어요.","다 옮겼으면 확정을 눌러요."],
  plot:["꽃밭의 칸을 눌러요. ◀ ▶ 단추로 한 칸씩 옮겨도 돼요.","골랐으면 확정을 눌러요."],
  pick:["화분을 눌러 골라요.","골랐으면 확정을 눌러요."],
  staff:["▲ ▼ 단추로 한 계단씩 옮겨요.","자리를 찾았으면 확정을 눌러요."]
};
function coachText(){
  if(App.demo||!App.job||App.S.phase!=="ask"||App.S.tries||App.S.msg.tone==="warn")return "";
  const kind=App.job.steps[App.S.si].kind;
  return App.save.settings.seen[kind]?"":COACH[kind][App.coach]||"";
}
function coachEvent(event){
  if(App.demo||!App.job||App.S.phase!=="ask")return;
  const kind=App.job.steps[App.S.si].kind;
  if(App.save.settings.seen[kind])return;
  const target=kind==="pots"?(event==="select"?1:event==="move"?2:App.coach):["select","move"].includes(event)?1:App.coach;
  setState({coach:Math.max(App.coach,target)});
}
function completeCoach(kind){
  if(App.demo||App.save.settings.seen[kind])return;
  const settings=Object.assign({},App.save.settings,{seen:Object.assign({},App.save.settings.seen,{[kind]:true})});
  setState({save:Object.assign({},App.save,{settings}),coach:0});
}

// ═══ 9 SCREEN ═══
function setRich(el,text) {text=String(text||"");if(el.dataset.t===text)return;el.dataset.t=text;el.innerHTML=rich(text);el.setAttribute("aria-label",say(text));}
function drawView(v) {
  $("staffWin").hidden=false;$("bed").hidden=false;
  const W=$("stage").clientWidth, key=JSON.stringify([v.staff,W,App.sp]);
  if(key!==DRAWN.staff){
    DRAWN.staff=key;
    const s=staffSvg(v.staff,W,App.sp), svg=$("staff");
    svg.setAttribute("viewBox",`0 0 ${W} ${s.H}`);svg.setAttribute("width",W);svg.setAttribute("height",s.H);
    svg.dataset.tight=s.tight.toFixed(2);svg.dataset.fit=s.fit.toFixed(3);svg.innerHTML=s.html;
    svg.setAttribute("aria-label",staffLabel(v.staff));
    $("rowLabs").hidden=v.staff.length<2;
    [0,1].forEach(i=>{$("lab"+i).textContent=v.staff[i]&&v.staff[i].label||"";});
  }
  drawBed(v.bed,run&&run.lit&&run.lit.ref==="pot"?run.lit.i:-1);
}
function render(){
  if(!App.save)return;
  $("app").className="app "+App.size+(App.sound?"":" nosound")+(App.save.settings.motion==="less"?" less-motion":"");
  $("app").dataset.day=String(Math.max(0,DAYS.indexOf(App.day)));
  $("stage").dataset.screen=App.screen;
  $("app").dataset.screen=App.screen;
  const buildings = ["greenhouse", "seed-lodge", "potting-workshop", "seed-lodge", "atlas-pavilion", "garden-gate-open", "transport-crate", "greenhouse"];
  const building = "./assets/garden/" + buildings[Math.max(0, DAYS.indexOf(App.day))] + ".webp";
  if ($("sceneryBuilding").getAttribute("src") !== building) $("sceneryBuilding").setAttribute("src", building);
  $("stage").classList.toggle("job-done",App.screen==="play"&&App.S?.phase==="done");
  $("homeBtn").hidden=App.screen==="map";
  $("settingsBtn").hidden=App.screen!=="map";
  $("end").hidden=true;
  $("screenPanel").hidden=true;$("screenAux").hidden=true;
  $("staffWin").hidden=false;$("bed").hidden=false;
  if(App.screen==="play") {renderPlay();return;}
  const model=SCREENS.model(App);
  $("tag").textContent=model.tag||"조표 정원";
  $("dayName").textContent=model.title||"조표 정원";
  $("dots").innerHTML="";$("dots").removeAttribute("aria-label");
  $("soundBtn").hidden=App.sound;$("speedBtn").textContent=SPEEDS[App.speed].ko;
  setRich($("cardText"),model.card);
  $("readout").className="readout plain";
  setRich($("readText"),App.notice||model.read);
  for(const g of ["pots","plot","pick","staff","choice","done"])$("g-"+g).hidden=true;
  if(model.view)drawView(model.view);
  else{
    $("staffWin").hidden=true;$("bed").hidden=true;$("screenPanel").hidden=false;
    const content=model.content||"";
    if(DRAWN.panel!==content){DRAWN.panel=content;$("screenPanel").innerHTML=content;}
  }
  $("screenAux").hidden=false;
  const aux=(model.aux||[]).map(b=>`<button type="button" class="btn" data-action="${esc(b.action)}" aria-label="${esc(say(b.label))}" ${b.disabled?"disabled":""}>${rich(b.label)}</button>`).join("");
  if(aux!==DRAWN.aux){DRAWN.aux=aux;$("screenAux").innerHTML=aux;}
  $("listenBtn").hidden=!(model.listenSeq&&model.listenSeq.length);
  $("listenBtn").textContent=App.playing?"멈춤":"듣기";
  $("mainBtn").textContent=model.main.label;
  $("mainBtn").dataset.action=model.main.action;
  $("mainBtn").disabled=!!model.main.disabled;
}
function renderPlay(){
  const { job, S } = App;
  if (!job) return;
  $("listenBtn").hidden=false;$("mainBtn").disabled=false;
  const st = job.steps[S.si], done = S.phase === "done", kind = done ? "done" : st.kind, v = job.view(S), last = App.idx === App.day.jobs.length - 1;
  $("app").className = "app " + App.size + (App.sound ? "" : " nosound") + (App.save.settings.motion === "less" ? " less-motion" : "");
  $("dayName").textContent = App.day.name;
  $("dots").innerHTML = App.day.jobs.map((_, i) => `<li class="${i < App.results.length ? App.results[i].mark : i === App.idx ? "now" : ""}"></li>`).join("");
  $("dots").setAttribute("aria-label", `일감 ${App.day.jobs.length}건 가운데 ${App.idx + 1}번째`);
  $("soundBtn").hidden = App.sound; $("speedBtn").textContent = SPEEDS[App.speed].ko;
  $("tag").textContent = job.final ? "마감 일감" : ASK_KO[job.ask];
  setRich($("cardText"), st.card);
  // 무대: 악보 창은 그릴 것이 달라졌을 때만 다시 만든다
  const W = $("staffWin").clientWidth, key = JSON.stringify([v.staff, W, App.sp]);
  if (key !== DRAWN.staff) {
    DRAWN.staff = key;
    const s = staffSvg(v.staff, W, App.sp), svg = $("staff");
    svg.setAttribute("viewBox", `0 0 ${W} ${s.H}`); svg.setAttribute("width", W); svg.setAttribute("height", s.H); svg.dataset.tight = s.tight.toFixed(2); svg.dataset.fit = s.fit.toFixed(3);
    $("rowLabs").hidden = v.staff.length < 2; [0, 1].forEach((i) => { $("lab" + i).textContent = v.staff[i] && v.staff[i].label ? v.staff[i].label : ""; });
    svg.innerHTML = s.html; svg.setAttribute("aria-label", staffLabel(v.staff));
    if (run && run.lit) paintLit(run.lit);
  }
  drawBed(v.bed, run && run.lit && run.lit.ref === "pot" ? run.lit.i : -1);
  const ro = $("readout"); ro.className = "readout " + (S.msg.tone || "plain"); setRich($("readText"), App.notice || coachText() || S.msg.text);
  // 조작부: 묶음은 모두 미리 있고 보이는 것만 바꾼다
  for (const g of ["pots", "plot", "pick", "staff", "choice", "done"]) $("g-" + g).hidden = g !== kind;
  if (kind === "choice") [0, 1, 2].forEach((i) => { const b = $("opt" + i); b.hidden = i >= st.opts.length; if (!b.hidden) { setRich(b, st.opts[i]); b.setAttribute("aria-pressed", S.input.opt === i ? "true" : "false"); b.className = "btn opt" + (S.input.opt === i ? " on" : ""); } });
  $("listenBtn").textContent = App.playing ? "멈춤" : done ? "다시 듣기" : "듣기";
  $("mainBtn").textContent = done ? (last ? "마치기" : "다음 일감") : "확정";
  $("mark").textContent = done ? (S.helped ? "도움 받음" : "한 번에") : ""; $("markDot").className = "dot" + (S.helped ? " half" : "");

}

// ═══ 10 INPUT ═══
function measure(){
  const h=window.innerHeight, size=h<620?"narrow":h<760?"base":"roomy", byH=size==="narrow"?10:size==="base"?11:13;
  BED.key="";
  setState({size,sp:Math.min(byH,Math.floor(($("stage").clientWidth/29.6)*2)/2)});
}
const potMidi=(b,p)=>b.bed0+p.pos;
function pickPot(d){
  const {job,S}=App,b=job.view(S).bed,ps=b.pots.filter(p=>!p.twin).sort((a,b)=>a.pos-b.pos), at=ps.findIndex(p=>p.L===S.input.sel);
  const p=ps[at<0?(d>0?0:ps.length-1):clamp(at+d,0,ps.length-1)];
  if(p){flow(F.sel(job,S,p.L));coachEvent("select");blip(potMidi(b,p));}
}
function nudge(d){
  const {job,S}=App, patch=F.nudge(job,S,d);flow(patch);
  if(patch.input){coachEvent("move");const b=job.view(App.S).bed,p=b.pots.find(p=>p.L===patch.input.sel);if(p)blip(potMidi(b,p));}
}
function moveCell(d){const patch=F.cell(App.job,App.S,d,true);flow(patch);if(patch.input){coachEvent("select");blip(App.job.view(App.S).bed.bed0+patch.input.cell);}}
function moveStep(d){const patch=F.step(App.job,App.S,d,true);flow(patch);if(patch.input){coachEvent("move");const p=fromStep(patch.input.step), a=App.job.goal?App.job.goal[p.L]:keyState(App.job.key)[p.L];blip(midiOf({L:p.L,a,o:p.o}));}}
function confirm(){
  const {job,S}=App,kind=job.steps[S.si].kind,patch=F.confirm(job,S);
  if(!Object.keys(patch).length)return;
  flow(patch);
  if(patch.phase==="done"){
    completeCoach(kind);
    const result={id:job.id,mark:App.S.helped?"half":"full",causes:App.S.causes.slice(),key:job.key};
    if(App.review)result.kind=App.review.kinds[App.idx];
    const results=App.results.concat(result);
    setState({results});
    if(!App.demo&&!App.review){
      if(job.key!==null&&!App.save.cards.includes(job.key))setState({newCards:App.newCards.concat(job.key)});
      persist(STORE.record(App.save,App.day,App.idx,result));
    }
    play(job.sound(App.S),0.3);fx("good");
  } else if(patch.tries) fx("bad");
  else if(patch.si!==undefined){completeCoach(kind);setState({coach:0});fx("step");}
}
function next(){
  if(!App.demo&&!App.review && maybeScene("after",App.job.id))return;
  if(App.idx+1<App.day.jobs.length)openJob(App.idx+1);
  else if(App.review){
    persist(STORE.review(App.save,App.results,App.review.kind));
    setState({screen:"map",review:null,playing:false,notice:"복습 세 건을 마쳤어요."});stopRun();
  }else finishDay();
}
function listen(){
  if(App.playing){stopRun();setState({playing:false});return;}
  const seq=App.screen==="play"?App.job.sound(App.S):SCREENS.model(App).listenSeq||[];
  if(seq.length)play(seq);
  else if(App.screen==="play")flow({msg:{tone:"warn",text:App.job.steps[App.S.si].need||"들려줄 소리가 아직 없어요."}});
}
function updateSetting(key){
  if(key==="reset"){
    if(!App.resetPending){setState({resetPending:true,notice:"기록을 모두 지울까요? 한 번 더 누르면 지워요."});return;}
    const available=STORE.clear();
    stopRun();setState({save:STORE.defaults(),available,resetPending:false,notice:"처음 상태로 돌아왔어요.",speed:1,sound:false});
    applyAudioSettings();return;
  }
  const settings=Object.assign({},App.save.settings);
  const values={volume:[0,1,2,3],gatePolicy:["teach","after","bare"],motion:["auto","less"]};
  if(key in values){const v=values[key];settings[key]=v[(v.indexOf(settings[key])+1)%v.length];}
  else settings[key]=!settings[key];
  persist(Object.assign({},App.save,{settings}));applyAudioSettings();
}
function action(name){
  const [type,value]=name.split(":");
  if(type==="day"){startDay(value);return;}
  if(type==="setting"){updateSetting(value);return;}
  if(type==="scene"){
    const allowed=App.save.settings.openAll||(value.startsWith("S")?App.save.scenes:App.save.more).includes(value);
    if(allowed)showScene(value,{screen:"book"});return;
  }
  if(type==="book" && value){setState({book:Object.assign({},App.book,{tab:value,page:0})});return;}
  if(name==="map"){showMap();return;}
  if(name==="settings"){stopRun();setState({screen:"settings",notice:"",resetPending:false,playing:false});return;}
  if(name==="book"){stopRun();setState({screen:"book",notice:"",playing:false,book:{tab:"home",key:0,page:0,mode:"major"}});return;}
  if(name==="continue"){
    const active=App.save.active;
    startDay(active?active.day:(DAYS.find(d=>!App.save.days[d.id].done)||DAYS[0]).id,!!active);return;
  }
  if(name==="review"){stopRun();startReview();return;}
  if(name==="free"){
    if(!App.save.days.d7.done&&!App.save.settings.openAll){setState({notice:"열다섯 정원을 끝내면 열려요."});return;}
    stopRun();setState({screen:"free",notice:"",playing:false});return;
  }
  if(name==="replay"){if(App.demo){setState({results:[]});openJob(0);}else startDay(App.day.id);return;}
  if(name==="next-day"){const day=DAYS[DAYS.indexOf(App.day)+1];if(day)startDay(day.id);else showMap();return;}
  if(name==="scene-prev"||name==="scene-next"){
    stopRun();const scene=SCENES.concat(MORE).find(s=>s.id===App.scene.id), page=App.scene.page+(name==="scene-next"?1:-1);
    if(page>=scene.pages.length)closeScene();else setState({scene:Object.assign({},App.scene,{page:Math.max(0,page)}),playing:false});return;
  }
  if(name==="card-prev"||name==="card-next"||name==="card-mode"){
    stopRun();setState({playing:false,book:Object.assign({},App.book,name==="card-mode"?{mode:App.book.mode==="minor"?"major":"minor"}:{key:clamp(App.book.key+(name==="card-next"?1:-1),-7,7)})});return;
  }
  if(name==="book-page-prev"||name==="book-page-next"){setState({book:Object.assign({},App.book,{page:clamp(App.book.page+(name==="book-page-next"?1:-1),0,1)})});return;}
  if(name==="free-prev"||name==="free-next"||name==="free-mode"){
    const modes=["major","minor","harmonic","melodic"];
    stopRun();setState({playing:false,free:Object.assign({},App.free,name==="free-mode"?{mode:modes[(modes.indexOf(App.free.mode)+1)%4]}:{key:clamp(App.free.key+(name==="free-next"?1:-1),-7,7)})});return;
  }
  if(name==="listen")listen();
}
function wire(){
  $("homeBtn").addEventListener("click",showMap);
  $("modelsBtn").addEventListener("click",()=>{stopRun();setState({playing:false});});
  $("fullscreenBtn").addEventListener("click",async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else setState({notice:"이 브라우저에서는 전체 화면을 지원하지 않아요."});
    } catch { setState({notice:"전체 화면을 열지 못했어요. 다시 눌러 주세요."}); }
  });
  $("settingsBtn").addEventListener("click",()=>action("settings"));
  $("app").addEventListener("click",e=>{const target=e.target.closest("[data-action]");if(target&&target.id!=="mainBtn"&&!target.disabled)action(target.dataset.action);});
  $("bed").addEventListener("click",e=>{
    if(App.screen!=="play"){
      if(App.screen==="free"||(App.screen==="book"&&App.book.tab==="cards")){
        const v=SCREENS.model(App).view,hit=e.target.closest(".pot");if(v&&hit){const p=v.bed.pots[Number(hit.dataset.p)];if(p)blip(potMidi(v.bed,p));}
      }return;
    }
    const {job,S}=App;if(S.phase!=="ask")return;
    const b=job.view(S).bed,r=$("cells").getBoundingClientRect(),x=(e.clientX-r.left)/r.width*13,byKey=e.detail===0;
    if(b.mode==="plot"){const hit=e.target.closest(".cell"),c=byKey&&hit?Number(hit.dataset.c):clamp(Math.floor(x),0,12);flow(F.cell(job,S,c));coachEvent("select");blip(b.bed0+c);return;}
    if(b.mode!=="pots"&&b.mode!=="pick")return;
    const hit=byKey?e.target.closest(".pot"):null, pots=b.pots.filter(p=>!p.twin), p=hit?b.pots[Number(hit.dataset.p)]:pots.sort((a,b)=>Math.abs(a.pos+.5-x)-Math.abs(b.pos+.5-x))[0];
    if(p){flow(F.sel(job,S,p.L));coachEvent("select");blip(potMidi(b,p));}
  });
  $("flatBtn").addEventListener("click",()=>nudge(-1));$("sharpBtn").addEventListener("click",()=>nudge(1));
  $("potPrevBtn").addEventListener("click",()=>pickPot(-1));$("potNextBtn").addEventListener("click",()=>pickPot(1));
  $("leftBtn").addEventListener("click",()=>moveCell(-1));$("rightBtn").addEventListener("click",()=>moveCell(1));
  $("prevBtn").addEventListener("click",()=>pickPot(-1));$("nextBtn").addEventListener("click",()=>pickPot(1));
  $("downBtn").addEventListener("click",()=>moveStep(-1));$("upBtn").addEventListener("click",()=>moveStep(1));
  [0,1,2].forEach(i=>$("opt"+i).addEventListener("click",()=>{flow(F.opt(App.job,App.S,i));coachEvent("select");}));
  $("listenBtn").addEventListener("click",listen);
  $("mainBtn").addEventListener("click",()=>App.screen==="play"?(App.S.phase==="done"?next():confirm()):action($("mainBtn").dataset.action));
  $("speedBtn").addEventListener("click",()=>{const speed=(App.speed+1)%3;setState({speed});if(!App.demo)persist(Object.assign({},App.save,{settings:Object.assign({},App.save.settings,{speed})}));});
  $("soundBtn").addEventListener("click",()=>{if(App.save.settings.volume===0)persist(Object.assign({},App.save,{settings:Object.assign({},App.save.settings,{volume:2})}));audio();applyAudioSettings();});
  $("againBtn").addEventListener("click",()=>{setState({results:[]});openJob(0);});
  window.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||$("modelGallery")?.open)return;
    if(e.key==="Escape"&&App.screen!=="map"){e.preventDefault();if(App.screen==="scene")closeScene(false);else showMap();return;}
    if(App.screen!=="play")return;
    const S=App.S,kind=S.phase==="done"?"done":App.job.steps[S.si].kind,k=e.key,onBtn=document.activeElement&&document.activeElement.tagName==="BUTTON";
    const hit=fn=>{e.preventDefault();fn();};
    if(k==="Enter"&&!onBtn)return hit(()=>$("mainBtn").click());
    if(kind==="pots"){if(k==="ArrowLeft")return hit(()=>pickPot(-1));if(k==="ArrowRight")return hit(()=>pickPot(1));if(k==="ArrowUp")return hit(()=>nudge(1));if(k==="ArrowDown")return hit(()=>nudge(-1));}
    if(kind==="pick"){if(k==="ArrowLeft")return hit(()=>pickPot(-1));if(k==="ArrowRight")return hit(()=>pickPot(1));}
    if(kind==="plot"){if(k==="ArrowLeft")return hit(()=>moveCell(-1));if(k==="ArrowRight")return hit(()=>moveCell(1));}
    if(kind==="staff"){if(k==="ArrowUp")return hit(()=>moveStep(1));if(k==="ArrowDown")return hit(()=>moveStep(-1));}
    if(kind==="choice"&&/^[1-3]$/.test(k)&&Number(k)<=App.job.steps[S.si].opts.length)return hit(()=>{flow(F.opt(App.job,S,Number(k)-1));coachEvent("select");});
  });
  ["click","touchstart","keydown"].forEach(ev=>window.addEventListener(ev,()=>{audio();if(soundOn()!==App.sound)setState({sound:soundOn()});},{passive:true,capture:true}));
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&run){stopRun();setState({playing:false});}});
  window.addEventListener("error",()=>{stopRun();setState({screen:"map",playing:false,notice:"문제가 생겼어요. 지도로 돌아갈게요."});});
  let timer=0;window.addEventListener("resize",()=>{clearTimeout(timer);timer=setTimeout(measure,80);});
}
// ═══ 11 TESTS ═══
function selfTest(){
  const T = [], ok = (name, cond) => T.push([name, !!cond]), nmS = (ps) => ps.map(nm).join(" "), L7 = (k) => sigLetters(k).map((L) => LETTERS[L]).join("");
  ok("글자의 제자리는 공식의 누적합", NAT.join(" ") === "0 2 4 5 7 9 11");
  ok("G장조", nmS(keyScale(1)) === "G A B C D E F♯ G"); ok("F장조", nmS(keyScale(-1)) === "F G A B♭ C D E F");
  ok("C♯장조", nmS(keyScale(7)) === "C♯ D♯ E♯ F♯ G♯ A♯ B♯ C♯"); ok("C♭장조", nmS(keyScale(-7)) === "C♭ D♭ E♭ F♭ G♭ A♭ B♭ C♭");
  ok("열다섯 조의 다리가 공식과 같다", KEYS.every((k) => keyScale(k).slice(0, 7).every((p, i, sc) => midiOf(keyScale(k)[i + 1]) - midiOf(p) === MAJOR[i])));
  ok("♯의 차례", L7(7) === "FCGDAEB"); ok("♭의 차례", L7(-7) === "BEADGCF");
  ok("마지막 ♯은 일곱째 음", [1, 2, 3, 4, 5, 6, 7].every((k) => keyScale(k)[6].L === sigLetters(k)[k - 1]));
  ok("끝에서 둘째 ♭이 으뜸음", [2, 3, 4, 5, 6, 7].every((k) => keyScale(-k)[0].L === sigLetters(-k)[k - 2]));
  ok("나란한 단조", KEYS.every((k) => mod(midiOf(tonicOf(k)) - midiOf(tonicOf(k, "minor")), 12) === 3) && keyName(0, "minor") === "A단조");
  ok("높은음자리표의 ♯ 자리", sigSteps(7).join(" ") === "38 35 39 36 33 37 34"); ok("높은음자리표의 ♭ 자리", sigSteps(-7).join(" ") === "34 37 33 36 32 35 31");
  ok("대문 D→G", JSON.stringify(gateOf(2, 1)) === '{"back":[0],"keep":[3],"fresh":[],"flip":[]}');
  ok("표시 방식이 달라도 자리는 같다", KEYS.every((a) => KEYS.every((b) => ["teach", "after", "bare"].every((p) => sameState(stateOfSigns(gateSigns(a, b, p)), keyState(b))))));
  const g = tuneOf("1 7, 5 7 | 1' 7 7, 1", 1);
  ok("표지판이 없으면 ♯ 네 개, 있으면 0개", writeAcc(g, () => keyState(0)).filter((a) => a !== null).length === 4 && writeAcc(g, () => keyState(1)).every((a) => a === null));
  ok("옮겨심기 C→D", nmS(moveTune(tuneOf("1 2 3 1", 0, "major", 0), moveOf(0, 2))) === "D E F♯ D");
  ok("주파수 공식", Math.abs(hz(69) - 440) < 1e-9 && Math.abs(hz(60) - 261.6256) < 1e-3);
  ok("스파이크의 일감이 모두 만들어진다", SPIKE.jobs.every((s) => jobOf(s).steps.length >= 1));
  ok("스파이크의 일감을 바른 답으로 끝낼 수 있다", SPIKE.jobs.every((s) => { const j = jobOf(s); let S = F.open(j); for (const st of j.steps) S = Object.assign({}, S, { input: st.fix() }, F.confirm(j, Object.assign({}, S, { input: st.fix() }))); return S.phase === "done" && !S.helped; }));
  ok("C장조는 옮기지 않아도 정답", F.confirm(jobOf({ id: "t", ask: "grow", tonic: "C", final: true }), F.open(jobOf({ id: "t", ask: "grow", tonic: "C", final: true }))).phase === "done");
  ok("A♯은 B♭의 이름이 될 수 없다", jobOf({ id: "t", ask: "name", tonic: "F", deg: 4 }).steps[0].opts.includes("A♯") && !nmS(keyScale(-1)).includes("A♯"));
  ok("D→G 뒤의 C는 제자리, F는 F♯", jobOf(SPIKE.jobs[8]).goalCell === 6 && jobOf({ id: "t", ask: "where", from: 2, to: 1, tune: "1 3 7 1'", tune2: "4 3 7, 1", at: 5 }).goalCell === 0);
  ok("상태를 바꾸는 곳은 setState 하나", !/App\.[a-zA-Z]+\s*=[^=]/.test(render.toString() + wire.toString() + confirm.toString() + next.toString() + openJob.toString()));
  return { total: T.length, pass: T.filter((x) => x[1]).length, fails: T.filter((x) => !x[1]).map((x) => x[0]), list: T };
}


// ═══ 12 BOOT ═══
async function fileFingerprint(script){
  if(!globalThis.crypto?.subtle||typeof BUILD_FRAME==="undefined")return;
  const bytes=new TextEncoder().encode(BUILD_FRAME[0]+script+BUILD_FRAME[1]);
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  setState({fileHash:Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("")});
}
function boot(){
  const script=document.currentScript?.textContent;
  STORE.configure(CAUSE_KIND);
  const stored=STORE.read(), tests=selfTest();
  window.__tests=tests;
  setState({save:stored.save,available:stored.available,tests,speed:stored.save.settings.speed});
  wire();document.querySelectorAll("[data-rich]").forEach(el=>setRich(el,el.textContent));
  $("potPrevBtn").setAttribute("aria-label","앞 화분");$("potNextBtn").setAttribute("aria-label","다음 화분");measure();
  const m=/^#(sp|d[0-7])(?:-(\d+))?$/.exec(location.hash);
  if(m){const day=m[1]==="sp"?SPIKE:DAYS[Number(m[1].slice(1))];setState({demo:true,day,results:[]});openJob(m[2]?clamp(Number(m[2])-1,0,day.jobs.length-1):0);}
  else if(location.hash==="#test"){
    setState({demo:true,screen:"end",day:SPIKE,results:[]});
    $("screenPanel").hidden=false;$("screenPanel").innerHTML='<ul class="test-list">'+tests.list.map(x=>'<li>'+esc(x[0])+' · '+(x[1]?'통과':'확인 필요')+'</li>').join('')+'</ul>';
  }
  if(script)fileFingerprint(script).catch(()=>{});
}
boot();
