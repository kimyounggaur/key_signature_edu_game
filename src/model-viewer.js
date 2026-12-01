// Self-contained gallery entry point. The renderer and the glTF loader load on first use.
const galleryAssets = new URL('./', import.meta.url);
const groupNames = new Map([
  ['characters', '음이름 화분'], ['gardens', '여덟 정원'], ['buildings', '건물'],
  ['facilities', '시설'], ['props', '소품과 식물'], ['teaching', '학습 도구'],
  ['ui', '화면 구성 요소'], ['backgrounds', '정원 풍경']
]);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const pathFor = (folder, item, ext) => new URL(folder + '/' + item.key + '.' + ext, galleryAssets).href;

let catalog = null;
let catalogRequest = null;
let libraries;
async function fetchCatalog() {
  if (catalog) return catalog;
  if (!catalogRequest) {
    catalogRequest = (async () => {
      const response = await fetch(new URL('manifest.json', galleryAssets));
      if (!response.ok) throw new Error('목록을 불러오지 못했어요.');
      const payload = await response.json();
      const items = (Array.isArray(payload) ? payload : payload.assets)
        .map(item => ({ key: item.key || item.id, name: item.name || item.title,
                        category: item.category }))
        .filter(item => /^[a-z0-9_-]+$/.test(item.key) && item.name && item.category);
      if (!items.length) throw new Error('목록이 비어 있어요.');
      catalog = items;
      return catalog;
    })().finally(() => { catalogRequest = null; });
  }
  return catalogRequest;
}

function rendererLibraries() {
  if (!libraries) libraries = Promise.all([
    import('./vendor/three.module.js'), import('./vendor/GLTFLoader.js')
  ]).catch(error => {libraries = null; throw error;});
  return libraries;
}

function discard(root) {
  if (!root) return;
  const materials = new Set(), geometries = new Set(), textures = new Set();
  root.traverse(obj => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      const values = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const value of values) materials.add(value);
    }
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) {
    texture.dispose();
    texture.source?.data?.close?.();
  }
  for (const geometry of geometries) geometry.dispose();
}

const styleText = `
#modelGallery { position:fixed; inset:0; width:min(974px,calc(100vw - 32px)); max-width:none; max-height:calc(100dvh - 28px); margin:auto; padding:0; overflow:hidden; border:1px solid #b4ba9d; border-radius:22px; background:#f6f1e6; color:#293e35; box-shadow:0 22px 90px #1b302d55; font:15px/1.45 system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif; }
#modelGallery *,#modelGallery *::before,#modelGallery *::after { box-sizing:border-box; }
#modelGallery::backdrop { background:#162b29aa; }
#modelGallery [hidden] { display:none!important; }
#modelGallery h2,#modelGallery h3,#modelGallery p {margin:0;}
#modelGallery button, #modelGallery select {font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;}
#modelGallery button {border:0; background:none;}
#modelGallery :focus-visible {outline:3px solid #196c68;outline-offset:-3px;}
#modelGallery .mg-shell { display:grid; grid-template-rows:auto minmax(0,1fr); height:min(690px,calc(100dvh - 28px)); }
#modelGallery .mg-head {background:#2e5142;color:#fff9ea; display:flex; gap:16px;align-items:center;justify-content:space-between;padding:14px 21px 14px 25px;}
#modelGallery h2 { font-family:Georgia,"Noto Serif KR",serif; font-size:clamp(21px,3vw,27px); letter-spacing:-.045em; }
#modelGallery .mg-close { color:#fff9ea; border:1px solid #97ac9b90; border-radius:50%;width:44px;height:44px;font-size:26px;line-height:1; }
#modelGallery .mg-body { display:grid; grid-template-columns:minmax(185px,27%) minmax(0,1fr); min-height:0; }
#modelGallery .mg-shelf { padding:17px 13px 15px; border-right:1px solid #d3d4bc; display:flex;flex-direction:column;gap:12px;min-height:0; }
#modelGallery .mg-group {display:flex;flex-direction:column;gap:5px;padding:0 3px;font-size:13px;font-weight:650;}
#modelGallery .mg-group select {width:100%;height:42px;padding:0 9px;background:#fbf9f0;border:1px solid #bdc2ad;border-radius:8px;font-size:15px;}
#modelGallery .mg-list {display:flex;flex-direction:column;gap:5px;overflow:auto;min-height:0;scrollbar-width:thin;padding:2px;}
#modelGallery .mg-item {display:flex;align-items:center;gap:10px;text-align:left;font-size:14px;font-weight:600;min-height:52px;border:1px solid transparent;border-radius:9px;padding:4px 7px;}
#modelGallery .mg-item[aria-pressed=true] {background:#e1eadb;border-color:#8da68e;color:#234b36;}
#modelGallery .mg-item img {width:44px;height:44px;object-fit:contain;flex:none;}
#modelGallery .mg-main { display:flex;flex-direction:column;min-width:0;min-height:0;padding:18px 19px 13px;gap:10px; }
#modelGallery .mg-title {display:flex;align-items:baseline;gap:8px;justify-content:space-between;}
#modelGallery h3 { font-size:clamp(18px,2.8vw,24px);letter-spacing:-.04em; }
#modelGallery .mg-count {font-size:13px;color:#55645a;white-space:nowrap;font-variant-numeric:tabular-nums;}
#modelGallery .mg-stage { width:100%;flex:1;min-height:0; position:relative;isolation:isolate; border:1px solid #cdd2bd;border-radius:14px;background:radial-gradient(ellipse at 50% 34%, #fffdf3 4%,#e8eadb 74%,#dce0cc);overflow:hidden; }
#modelGallery .mg-stage canvas,#modelGallery .mg-stage>img {display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:contain; }
#modelGallery .mg-stage canvas {touch-action:none;cursor:grab;} #modelGallery .mg-stage canvas:active {cursor:grabbing;}
#modelGallery .mg-controls {display:flex;align-items:center;justify-content:space-between;gap:8px;}
#modelGallery .mg-controls div {display:flex;gap:4px;}
#modelGallery .mg-controls button {height:44px;min-width:44px;display:grid;place-items:center;background:#fffdf4;border:1px solid #bcc6ae;border-radius:9px;font-size:18px;}
#modelGallery .mg-controls button[data-reset] {padding:0 10px;font-size:13px;}
#modelGallery .mg-controls button:disabled {opacity:.40;cursor:default;}
#modelGallery .mg-status {font-size:13px;color:#4d6155;min-height:19px;}
#modelGallery .mg-stage:focus-visible {outline-offset:-4px;}
@media(max-width:620px){
  #modelGallery { width:calc(100vw - 14px);border-radius:15px;max-height:calc(100dvh - 12px); }
  #modelGallery .mg-shell {height:min(760px,calc(100dvh - 12px));}
  #modelGallery .mg-head {padding:7px 11px 7px 15px;}
  #modelGallery .mg-body {display:flex;flex-direction:column;}
  #modelGallery .mg-shelf { flex:none;padding:7px 10px;gap:5px;border-right:0;border-bottom:1px solid #d3d4bc;}
  #modelGallery .mg-group {flex-direction:row;align-items:center;gap:8px;white-space:nowrap;}
  #modelGallery .mg-group select {width:auto;flex:1;height:38px;}
  #modelGallery .mg-list {flex-direction:row;overflow:auto;max-height:56px;}
  #modelGallery .mg-item {min-height:43px;flex:none;gap:4px;font-size:12px;padding:3px 7px;}
  #modelGallery .mg-item img {width:31px;height:31px;}
  #modelGallery .mg-main {flex:1;padding:8px 10px;gap:5px;} #modelGallery .mg-status {font-size:12px;}
}
@media(max-height:470px) and (orientation:landscape){
  #modelGallery .mg-body {display:grid;grid-template-columns: minmax(135px,26%) minmax(0,1fr);}
  #modelGallery .mg-shelf {min-height:0;} #modelGallery .mg-list {flex-direction:column;max-height:none;}
  #modelGallery .mg-head {padding:4px 13px;} #modelGallery .mg-main {padding:4px 10px;gap:3px;}
}
`;

const dialog = document.createElement('dialog');
dialog.id = 'modelGallery';
dialog.setAttribute('aria-labelledby', 'model-gallery-heading');
dialog.innerHTML = `<div class="mg-shell"><header class="mg-head"><h2 id="model-gallery-heading">정원 3D 도감</h2>
<button class="mg-close" type="button" aria-label="도감 닫기" autofocus>×</button></header>
<div class="mg-body"><aside class="mg-shelf"><label class="mg-group">분류 <select aria-label="모델 분류"></select></label>
<div class="mg-list" role="group" aria-label="모델 목록"></div></aside>
<section class="mg-main" aria-labelledby="model-gallery-selected"><div class="mg-title">
<h3 id="model-gallery-selected">모델</h3><span class="mg-count"></span></div>
<div class="mg-stage" tabindex="0" role="group" aria-label="모델 회전과 확대" aria-describedby="model-gallery-status">
<img alt="" hidden></div><div class="mg-controls" role="group" aria-label="모델 조작">
<div><button data-prev aria-label="이전 모델" title="이전 모델">‹</button><button data-next aria-label="다음 모델" title="다음 모델">›</button></div>
<div><button data-minus aria-label="축소" title="축소">−</button><button data-plus aria-label="확대" title="확대">+</button>
<button data-reset type="button">시점 초기화</button></div></div>
<p id="model-gallery-status" class="mg-status" role="status"></p></section></div></div>`;
const $ = selector => dialog.querySelector(selector);
const stage = $('.mg-stage'), preview = $('.mg-stage img'), shelf = $('.mg-list');
const groupSelect = $('.mg-group select'), status = $('.mg-status'), title = $('.mg-title h3');
const getStatus = value => { if (status.textContent !== value) status.textContent = value; };
const pointer = new Map();
let items = [], selected = -1, opener = null, version = 0, ticket = 0, abortModel;
let three, renderer, scene, model, camera, observer, scheduled = 0, contextUnavailable = false;
let yaw = 0, pitch = .3, zoom = 1, framing = null, neutral = null;
let fallbackOnly = false;
const imageMode = (message) => {
  fallbackOnly = true; preview.hidden = false;
  if (renderer) renderer.domElement.hidden = true;
  for (const q of ['[data-plus]','[data-minus]','[data-reset]']) $(q).disabled = true;
  getStatus(message);
};

function releaseModel() {
  if (model) { scene.remove(model); discard(model); model = null; }
  framing = null;
}
function shutdown() {
  version++; ticket++; abortModel?.abort();
  cancelAnimationFrame(scheduled); scheduled = 0;
  observer?.disconnect(); observer = null; pointer.clear();
  releaseModel();
  if (renderer) {
    const old = renderer; renderer = null;
    old.domElement.remove(); old.dispose(); old.forceContextLoss();
  }
  camera = null; scene = null; contextUnavailable = false;
}
function requestFrame() {
  if (scheduled || document.hidden || !dialog.open || !model || fallbackOnly || !renderer) return;
  scheduled = requestAnimationFrame(() => {
    scheduled = 0;
    if (!renderer || !dialog.open || document.hidden || !framing || !model) return;
    const w = Math.max(1,stage.clientWidth), h = Math.max(1,stage.clientHeight);
    renderer.setSize(w,h,false);
    const aspect = w/h, vertical = Math.max(framing.halfY,framing.halfX/aspect)/zoom;
    camera.top = vertical; camera.bottom = -vertical;
    camera.left = -vertical*aspect; camera.right = vertical*aspect;
    const d = framing.distance, c = Math.cos(pitch);
    camera.position.set(d*Math.sin(yaw)*c,d*Math.sin(pitch),d*Math.cos(yaw)*c).add(framing.center);
    camera.lookAt(framing.center); camera.updateProjectionMatrix();
    try { renderer.render(scene,camera); }
    catch { imageMode('렌더 이미지로 감상할 수 있어요.'); }
  });
}
function orbit(dx,dy) {
  if (fallbackOnly) return;
  yaw += dx; pitch = clamp(pitch+dy,-1.45,1.45); requestFrame();
}
function magnify(scale) {
  if (fallbackOnly) return;
  zoom = clamp(zoom*scale,.48,4.5); requestFrame();
}
function reset() {
  if (!neutral) return;
  ({yaw,pitch,zoom} = neutral); requestFrame();
}
function installCanvas(T) {
  if (renderer) return;
  renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1,2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0,0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true'); canvas.hidden = true; stage.append(canvas);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (renderer?.domElement === canvas && dialog.open) {
      contextUnavailable = true; imageMode('이 기기에서는 렌더 이미지로 감상할 수 있어요.');
    }
  });
  scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xfff9df,0xb7c5b0,2.25));
  const sun = new T.DirectionalLight(0xffe9c8,2.55);
  sun.position.set(-4,7,5); scene.add(sun);
  const rim = new T.DirectionalLight(0xd9ecff,1.25);
  rim.position.set(4,5,-4); scene.add(rim);
  camera = new T.OrthographicCamera(-1,1,1,-1,.001,2000);
}

function frameModel(gltf,category) {
  const T = three;
  model = gltf.scene; scene.add(model); model.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(model,true);
  if (bounds.isEmpty()) throw new Error('Empty geometry');
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const radius = Math.max(.001,size.length()/2);
  const portrait = gltf.cameras?.find(value => value.isOrthographicCamera);
  if (portrait) {
    const place = portrait.getWorldPosition(new T.Vector3());
    const direction = portrait.getWorldDirection(new T.Vector3());
    const distance = Math.max(radius*1.5,center.clone().sub(place).dot(direction));
    framing = { center: place.clone().addScaledVector(direction,distance),distance,
      halfX:Math.abs(portrait.right-portrait.left)/2,
      halfY:Math.abs(portrait.top-portrait.bottom)/2 };
    yaw = Math.atan2(-direction.x,-direction.z); pitch = Math.asin(clamp(-direction.y,-1,1));
  } else {
    const front = category==='characters' || category==='teaching' || category==='ui';
    yaw = front ? .10 : .55;
    pitch = category==='ui' ? .13 : (front ? .16 : .46);
    const dir = new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    const horizontal = new T.Vector3(dir.z,0,-dir.x).normalize();
    const vertical = dir.clone().cross(horizontal).normalize();
    const extent = v => (Math.abs(v.x)*size.x+Math.abs(v.y)*size.y+Math.abs(v.z)*size.z)*.575;
    framing = { center, distance: radius*3, halfX: Math.max(.01,extent(horizontal)),
                halfY: Math.max(.01,extent(vertical)) };
  }
  camera.near = Math.max(.0001,framing.distance/10000);
  camera.far = framing.distance+radius*5;
  zoom = 1; neutral = {yaw,pitch,zoom};
}

async function display(item) {
  const myVersion = ++version;
  abortModel?.abort(); abortModel = new AbortController();
  const signal = abortModel.signal;
  releaseModel(); pointer.clear(); neutral = null;
  preview.src = pathFor('garden',item,'webp'); preview.alt = item.name + ' 렌더 이미지';
  imageMode('3D 모델을 불러오는 중이에요.');
  if (contextUnavailable) {
    imageMode('이 기기에서는 렌더 이미지로 감상할 수 있어요.'); return;
  }
  const active = () => dialog.open && myVersion===version && !signal.aborted && !contextUnavailable;
  try {
    const [T, addons] = await rendererLibraries();
    if (!active()) return;
    three = T;
    try { installCanvas(T); }
    catch { contextUnavailable = true; imageMode('이 기기에서는 렌더 이미지로 감상할 수 있어요.'); return; }
    const url = pathFor('models',item,'glb');
    const response = await fetch(url,{signal});
    if (!response.ok) throw new Error('Missing model');
    const data = await response.arrayBuffer();
    if (!active()) return;
    const gltf = await new addons.GLTFLoader().parseAsync(data,new URL('./',url).href);
    if (!active()) { discard(gltf.scene); return; }
    frameModel(gltf,item.category);
    fallbackOnly = false; preview.hidden = true; renderer.domElement.hidden = false;
    for (const q of ['[data-plus]','[data-minus]','[data-reset]']) $(q).disabled = false;
    getStatus('드래그나 방향키로 회전하고, + 또는 −로 크기를 바꿔요.');
    requestFrame();
  } catch {
    if (active()) { releaseModel(); imageMode('이 모델은 렌더 이미지로 감상할 수 있어요.'); }
  }
}
function select(index, reveal) {
  if (!items.length) return;
  selected = (index+items.length)%items.length;
  const item = items[selected];
  title.textContent = item.name;
  $('.mg-count').textContent = (selected+1)+' / '+items.length;
  const buttons = [...shelf.querySelectorAll('button')];
  buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i===selected)));
  if (reveal) buttons[selected]?.scrollIntoView({block:'nearest',inline:'nearest'});
  display(item);
}
function setGroup(group, key) {
  groupSelect.value = group;
  items = catalog.filter(item=>item.category===group);
  const fragment = document.createDocumentFragment();
  items.forEach((item,i) => {
    const b = document.createElement('button');
    b.className='mg-item'; b.type='button'; b.dataset.galleryIndex=String(i);
    const img=document.createElement('img'); img.loading='lazy'; img.decoding='async'; img.alt='';
    img.src=pathFor('garden',item,'webp');
    const name=document.createElement('span'); name.textContent=item.name;
    b.append(img,name); fragment.append(b);
  });
  shelf.replaceChildren(fragment); shelf.scrollTop=0; shelf.scrollLeft=0;
  select(Math.max(0,items.findIndex(item=>item.key===key)),Boolean(key));
}
async function openGallery(key) {
  if (!dialog.isConnected) {
    const styles=document.createElement('style'); styles.textContent=styleText;
    document.head.append(styles); document.body.append(dialog);
  }
  if (!dialog.open) {
    opener = document.activeElement;
    dialog.showModal();
    observer = new ResizeObserver(requestFrame); observer.observe(stage);
  }
  const mine=++ticket;
  getStatus('모델 목록을 불러오는 중이에요.');
  try {
    const data=await fetchCatalog();
    if (!dialog.open || mine!==ticket) return;
    const groups=new Set(data.map(item=>item.category));
    const ordered=[...new Set([...groupNames.keys(),...groups])].filter(group=>groups.has(group));
    groupSelect.replaceChildren(...ordered.map(group=>new Option(groupNames.get(group)||group,group)));
    const target=data.find(item=>item.key===key) || items[selected] || data.find(item=>item.category===ordered[0]);
    setGroup(target.category,target.key);
  } catch { if (dialog.open && mine===ticket) getStatus('모델 목록을 열 수 없어요. 도감을 닫고 다시 열어 주세요.'); }
}

groupSelect.addEventListener('change',()=>setGroup(groupSelect.value));
shelf.addEventListener('click',event=>{
  const item=event.target.closest('[data-gallery-index]');
  if (item) select(Number(item.dataset.galleryIndex),false);
});
$('.mg-close').addEventListener('click',()=>dialog.close());
$('[data-prev]').addEventListener('click',()=>select(selected-1,true));
$('[data-next]').addEventListener('click',()=>select(selected+1,true));
$('[data-plus]').addEventListener('click',()=>magnify(1.23));
$('[data-minus]').addEventListener('click',()=>magnify(1/1.23));
$('[data-reset]').addEventListener('click',reset);
dialog.addEventListener('close',()=>{ shutdown(); if(opener?.isConnected) opener.focus({preventScroll:true}); });
dialog.addEventListener('click',event=>{
  if (event.target!==dialog) return;
  const r=dialog.getBoundingClientRect();
  if (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) dialog.close();
});
dialog.addEventListener('keydown',event=>{
  if (event.key==='Escape' || event.target===groupSelect) return;
  const key=event.key;
  if (event.target===stage && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)) {
    event.preventDefault(); orbit(({ArrowLeft:-.14,ArrowRight:.14})[key]||0,({ArrowUp:.12,ArrowDown:-.12})[key]||0);
  } else if (key==='ArrowLeft'||key==='ArrowRight') {
    event.preventDefault();select(selected+(key==='ArrowLeft'?-1:1),true);
  } else if (['+','=','-','_'].includes(key)) {
    event.preventDefault(); magnify(key==='+'||key==='='?1.16:1/1.16);
  } else if (key==='Home' && event.target===stage) {event.preventDefault(); reset();}
});
stage.addEventListener('wheel',event=>{
  if (fallbackOnly) return;
  event.preventDefault(); magnify(Math.exp(clamp(-event.deltaY*.002,-.45,.45)));
},{passive:false});
stage.addEventListener('pointerdown',event=>{
  if (fallbackOnly || event.button!==0) return;
  stage.focus({preventScroll:true});
  stage.setPointerCapture(event.pointerId);
  pointer.set(event.pointerId,[event.clientX,event.clientY]);
});
stage.addEventListener('pointermove',event=>{
  const old=pointer.get(event.pointerId);
  if (!old) return;
  const current=[event.clientX,event.clientY];
  if (pointer.size===1) orbit((old[0]-current[0])*.009,(current[1]-old[1])*.007);
  if (pointer.size===2) {
    const other=[...pointer.entries()].find(([id])=>id!==event.pointerId)[1];
    const before=Math.hypot(old[0]-other[0],old[1]-other[1]);
    const after=Math.hypot(current[0]-other[0],current[1]-other[1]);
    if (before>1 && after>1) magnify(after/before);
  }
  pointer.set(event.pointerId,current);
});
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  stage.addEventListener(event,e=>pointer.delete(e.pointerId));
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) { cancelAnimationFrame(scheduled); scheduled=0; }
  else requestFrame();
});
document.addEventListener('click',event=>{
  const button=event.target.closest?.('#modelsBtn,[data-open-garden-model]');
  if (button) openGallery(button.dataset.openGardenModel);
});
window.addEventListener('garden:open-model',event=>openGallery(event.detail?.key));
