import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {load} from './load.mjs';

const {CAUSE_KIND, DAYS, jobOf} = load();
const source = readFileSync(new URL('../src/store.js', import.meta.url), 'utf8');
const makeStore = new Function('globalThis', source + '\nreturn STORE;');
const key = 'ksg_save_v1', backup = 'ksg_save_backup';
let checks = 0;
function check(expectation) { expectation(); checks++; }
function eq(actual, expected) { check(() => assert.deepEqual(actual, expected)); }
function fixture(initial = [], blocked = {}) {
  const data = new Map(initial);
  const api = {
    getItem(k) { if (blocked.get) throw Error('read unavailable'); return data.get(k) ?? null; },
    setItem(k,v) { if (blocked.set) throw Error('quota'); data.set(k,v); },
    removeItem(k) { if (blocked.remove) throw Error('cannot clear'); data.delete(k); },
  };
  const store = makeStore({localStorage: api});
  store.configure(CAUSE_KIND);
  return {store, data};
}
function result(day, i, mark, causes = []) {
  const j = jobOf(day.jobs[i]);
  return {id: j.id, key: j.key, mark, causes};
}
function play(store, save, day, fullCount) {
  let s = store.begin(save, day);
  for (let i = 0; i < day.jobs.length; i++) {
    const mark = i < fullCount ? 'full' : 'half';
    s = store.record(s, day, i, result(day, i, mark, mark === 'full' ? [] : ['gap','count']));
  }
  return store.finish(s, day, s.active.results);
}

const {store, data} = fixture();
const first = store.read();
eq(first.available, true);
eq(first.save.settings, {volume: 2, speed: 1, gatePolicy: 'teach', koNames: false, motion: 'auto', openAll: false, seen: {choice:false,pots:false,plot:false,pick:false,staff:false}});
eq(first.save.cards, []);
eq(store.unlocked(first.save, 1), false);
eq(store.unlocked({...first.save, settings:{...first.save.settings, openAll:true}}, 7), true);
eq(first.save.days.d7.done, false);
const d = DAYS[0];
const r = result(d, 0, 'half', ['count','count']);
const middle = store.record(first.save, d, 0, r);
eq(first.save.active, null);
eq(middle.active.idx, 1);
eq(middle.jobs[r.id], 1);
eq(middle.causes.count, 2);
eq(store.record(middle, d, 0, r), middle);
eq(store.finish(middle, d), middle);
eq(store.write(middle), true);
eq(store.read().save, middle);
eq(Object.keys(JSON.parse(data.get(key))).sort(), Object.keys(first.save).sort());
let resumed = store.read().save;
for (let i = 1; i < d.jobs.length; i++) resumed = store.record(resumed, d, i, result(d,i,'full'));
eq(resumed.active.idx, 7);
eq(store.write(resumed), true);
const completed = store.finish(store.read().save, d);
eq(completed.days.d0, {done:true,stamp:true,runs:1,best:6});
eq(completed.active, null);
eq(store.finish(completed,d), completed);
eq(store.unlocked(completed,1), true);
eq(completed.stats.jobs, 7);
eq(completed.stats.full, 6);
const repeated = play(store, completed, d, 1);
eq(repeated.days.d0, {done:true,stamp:true,runs:2,best:6});
eq(repeated.jobs[r.id], 2);
eq(repeated.jobs[d.jobs[1].id], 2);

eq(play(store, store.defaults(), DAYS[1], 6).days.d1.stamp, false);
eq(play(store, store.defaults(), DAYS[1], 7).days.d1.stamp, true);
const noStamp = play(store, store.defaults(), d, 0);
eq(noStamp.days.d0.stamp,false);
eq(store.unlocked(noStamp,1),true);
let all = store.defaults();
for (const day of DAYS) all = play(store, all, day, 0);
eq(all.stats.jobs, 63);
eq(all.stats.half, 63);
eq(all.cards.slice().sort((a,b)=>a-b), Array.from({length:15}, (_, i)=>i-7));
eq(all.recent.length, 40);
eq(all.more.slice().sort(), ['M1','M2','M3','M4','M5']);
for (let i = 1; i <= 16; i++) all = store.scene(all, 'S'+i);
eq(store.scene(all,'S16'),all);
eq(store.scene(all,'S17'),all);

const archive = {gap: 5, oct: 3, bar: 2, fresh:1};
const prior = {...all, recent:['oct','gap','bar','count','fresh'], causes:archive};
const reviewed = store.review(prior, [
  {mark:'full',kind:'scope'}, {mark:'half',causes:['bar','oct']}, {mark:'full',kind:'gap'},
], 'scope');
eq(reviewed.recent, ['bar','count','fresh','bar','oct']);
eq(reviewed.causes, {gap:5,oct:4,bar:3,fresh:1});
eq(reviewed.jobs, prior.jobs);
eq(reviewed.days, prior.days);
eq(reviewed.stats, {...prior.stats,reviews:prior.stats.reviews+1});
eq(reviewed.cards, prior.cards);

const allCodes = Object.keys(CAUSE_KIND);
let capacity = store.begin({...all, causes:Object.fromEntries(allCodes.map(x=>[x,999999])), recent:Array(40).fill('lastflat')}, DAYS[6]);
for (let i=0;i<8;i++) capacity=store.record(capacity,DAYS[6],i,result(DAYS[6],i,'half',Array(6).fill('lastflat')));
eq(store.write(capacity), true);
const bytes = Buffer.byteLength(data.get(key));
check(() => assert.ok(bytes <= 4096, bytes+' bytes'));
for (const bad of ['{not json','null','{"version":0}']) {
  const f = fixture([[key,bad]]);
  eq(f.store.read(),{save:f.store.defaults(),available:true});
  eq(f.data.get(backup),bad);
  eq(f.data.get(key),bad);
}
const malformed = {...middle, settings:{volume:'3',speed:2,motion:'spin',openAll:true,seen:{plot:true}},
  jobs:{'d0-01':2,'d0-07':'1','d0-08':1}, recent:['count','madeUp','__proto__'], cards:[-7,7,8,7,'7'],
  scenes:['S1','S17','S01'], more:['M0','M2'], active:{day:'d0',idx:3,results:[r,{mark:'full',id:'wrong'}]}, name:'unsaved'};
const clean = fixture([[key,JSON.stringify(malformed)]]).store.read().save;
eq(clean.settings.volume,2); eq(clean.settings.speed,2); eq(clean.settings.motion,'auto'); eq(clean.settings.seen.plot,true);
eq(clean.jobs,{'d0-01':2}); eq(clean.recent,['count']); eq(clean.cards,[-7,7]); eq(clean.scenes,['S1']); eq(clean.more,['M2']);
eq(clean.active.idx,1); eq('name' in clean,false);
for (const blocked of [{get:true},{set:true}]) {
  const f = fixture([], blocked);
  eq(f.store.read().available, !blocked.get);
  eq(f.store.write(middle), false);
  eq(f.store.read(),{save:middle,available:false});
}
const failedBackup = fixture([[key,'broken']],{set:true});
eq(failedBackup.store.read().available,false);
eq(failedBackup.store.write(middle),false);
eq(failedBackup.data.get(key),'broken');
data.set('other-app','keep');
data.set(backup,'copy');
eq(store.clear(),true);
eq([...data],[['other-app','keep']]);
eq(store.read().save,store.defaults());
console.log('STORE',checks,'checks passed · filled history',bytes,'UTF-8 bytes');
