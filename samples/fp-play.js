// 1인칭 놀이·돌봄 (한옥 샘플용) — 도구 칸: 손 · 사료 · 물 · 공 · 원반 · 터그
// 아이를 움직일 땐 p.play 를 세운다 (behavior.js는 p.play 가 있으면 다음 행동을 고르지 않는다).
// 수치(배고픔 등)는 화면에 안 보인다 — 먹는 속도·달려오는 순서 같은 행동으로만 드러난다.
import * as THREE from 'three';
import { box, cyl, rand } from '../js/shapes.js';

const has = (p, t) => (p.spec.traits || []).includes(t);
export const TOOLS = [
  { id:'hand',  name:'손' },
  { id:'ball',  name:'공' },
  { id:'disc',  name:'원반' },
  { id:'tug',   name:'터그' },
];

export function createFpPlay({ scene, fp, me, pets, space, hanok, behavior, needs, showFx, M, topOf, getNear }) {
  const G = 9.8 * M;
  const clampV = THREE.MathUtils.clamp;
  let tool = 'hand', carry = null, busy = null;   // carry: 손에 든 사료·물 / busy: 담는 중·붓는 중 동작

  // ---------- 손에 드는 것 (화면 오른쪽 아래) ----------
  const holder = new THREE.Group(); holder.position.set(.36, -.2, -.8); holder.scale.setScalar(.55); fp.add(holder);
  const noDepth = o => o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.depthTest = false; m.renderOrder = 11; m.castShadow = false; } });
  const handMesh = new THREE.Group();
  box(.1, .09, .12, '#F6D7BE', 0, -.06, .02, handMesh); box(.11, .1, .2, '#E8B64C', 0, -.08, .16, handMesh);
  noDepth(handMesh); holder.add(handMesh);
  const bag = new THREE.Group(); box(.16, .06, .12, '#B5BEC4', 0, 0, -.02, bag); box(.13, .03, .1, '#B07A4A', 0, .035, -.02, bag); box(.03, .03, .16, '#9AA3A8', 0, 0, .1, bag); noDepth(bag);   // 사료 담은 국자
  const bottle = new THREE.Group(); cyl(.11, .07, '#8B5A3C', 0, 0, -.02, bottle); cyl(.09, .072, '#8FD0EA', 0, .005, -.02, bottle); box(.04, .03, .12, '#8B5A3C', .12, 0, -.02, bottle); noDepth(bottle);   // 물 담은 바가지
  holder.add(bag, bottle);

  // ---------- 장난감 (월드) ----------
  function makeBall() { const m = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshLambertMaterial({ color:'#D8E04A' })); m.castShadow = true; return m; }
  function makeDisc() {
    const g = new THREE.Group();
    cyl(.17, .025, '#E86F5B', 0, 0, 0, g); cyl(.12, .03, '#F29080', 0, 0, 0, g);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
  }
  function makeRope() {
    const g = new THREE.Group();
    for (let i = 0; i < 7; i++) box(.055, .055, .07, i % 2 ? '#5F7FA6' : '#F6E3B5', 0, 0, -i * .065, g);
    box(.09, .09, .09, '#E86F5B', 0, 0, .04, g); box(.09, .09, .09, '#E86F5B', 0, 0, -.45, g);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
  }
  const toys = {
    ball:{ obj:makeBall(), r:.1, state:'hand', vel:new THREE.Vector3() },
    disc:{ obj:makeDisc(), r:.04, state:'hand', vel:new THREE.Vector3() },
    tug:{ obj:makeRope(), r:.05, state:'hand', vel:new THREE.Vector3() },
  };
  // 손에 들었을 때 보이는 모양 (화면용 복제)
  const handToy = { ball:makeBall(), disc:makeDisc(), tug:makeRope() };
  Object.values(handToy).forEach(o => { noDepth(o); holder.add(o); });
  handToy.disc.rotation.x = .5; handToy.tug.rotation.y = .4; handToy.tug.position.z = .1;
  Object.values(toys).forEach(t => { t.obj.visible = false; scene.add(t.obj); });

  // ---------- 밥그릇·물그릇 채우기 ----------
  const B = hanok.bowls;
  const kibble = cyl(.22, .05, '#B07A4A', B.food.x, .15, B.food.z, scene);
  const water = cyl(.22, .05, '#8FD0EA', B.water.x, .15, B.water.z, scene);
  kibble.visible = water.visible = false;
  const bowl = { food:{ ...B.food, fill:0, mesh:kibble, need:'hunger' }, water:{ ...B.water, fill:0, mesh:water, need:'thirst' } };

  // ---------- 공통 ----------
  const fwd = new THREE.Vector3(), tmp = new THREE.Vector3();
  const dist2 = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const free = p => p.rad && !p.play && p.airY == null && !p.hide && !p.perchSpot;
  function setGoal(p, x, z, run) { p.mode = run ? 'run' : 'walk'; p.target = { x, z }; p.path = [p.target]; }
  function endPlay(p, mode = 'idle', dur = rand(.8, 1.6)) { p.play = null; p.mode = mode; p.t = 0; p.dur = dur; p.after = null; }
  function happy(p, hearts = 1) {
    p.play = null; p.mode = 'react'; p.reactKind = 'happy'; p.t = 0;
    if (needs && p.needs) { needs.care(p); p.needs.boredom = Math.max(0, p.needs.boredom - 15); }
    showFx(p, { hearts, bubble:null });
  }
  function faceTo(p, x, z) { p.root.rotation.y = Math.atan2(x - p.root.position.x, z - p.root.position.z); }
  const myFront = d => ({ x:me.x - Math.sin(me.yaw) * d, z:me.z - Math.cos(me.yaw) * d });
  function mouth(p, obj) {                       // 입에 물기
    p.head.attach(obj);
    obj.position.set(0, -p.dim.hs * .3, p.dim.hs * .85); obj.rotation.set(0, 0, 0);
  }
  function dropToGround(t) {
    scene.attach(t.obj); t.obj.rotation.set(0, t.obj.rotation.y, 0);
    t.obj.position.y = t.r; t.state = 'ground'; t.vel.set(0, 0, 0);
  }

  // ---------- 밥·물 붓기 → 배고픈(목마른) 아이들이 모여서 먹는다 ----------
  function pour(kind) {
    const b = bowl[kind];
    b.fill = 1; b.mesh.visible = true;
    const slots = [];
    for (const a of [0, .7, -.7, 1.5, -1.5]) {
      const p0 = { x:b.x + Math.sin(a) * .8, z:b.z + Math.cos(a) * .8 };
      if (!space.blocked(p0.x, p0.z, .3)) slots.push({ ...p0, by:null });
    }
    b.slots = slots;
    // 많이 필요한 아이부터 (먹보는 덤으로 앞)
    const want = pets.filter(p => (free(p) || p.play === 'demand') && p.mode !== 'sleep' && p.needs && p.needs[b.need] > 15)
      .sort((x, y) => (y.needs[b.need] + (has(y, 'glutton') ? 30 : 0)) - (x.needs[b.need] + (has(x, 'glutton') ? 30 : 0)));
    for (const p of want) {
      const s = slots.find(s => !s.by); if (!s) break;
      s.by = p; p.atBowl = false; p.play = kind === 'food' ? 'eat' : 'drink'; p.slot = s; p.bowl = b; p.playT = 0;
      setGoal(p, s.x, s.z, p.needs[b.need] > 50);     // 많이 배고프면 뛰어옴
    }
    return true;
  }

  // ---------- 던지기 ----------
  function throwToy(kind) {
    const t = toys[kind];
    if (t.state !== 'hand') return false;
    fp.getWorldDirection(fwd);
    tmp.set(.15, -.15, -.5); fp.localToWorld(tmp);
    t.obj.position.copy(tmp); t.obj.visible = true; scene.attach(t.obj);
    if (kind === 'ball') t.vel.copy(fwd).multiplyScalar(7.5).add(new THREE.Vector3(0, 1.6, 0));
    else {                                              // 원반: 수평으로 멀리, 살짝 위로
      const h = Math.hypot(fwd.x, fwd.z) || 1;
      t.vel.set(fwd.x / h * 8.5, 1.1 + fwd.y * 3, fwd.z / h * 8.5);
      t.obj.rotation.set(0, 0, 0);
    }
    t.state = 'air'; t.bounces = 0;
    startChase(kind);
    return true;
  }
  let chasers = [];
  function startChase(kind) {
    chasers = [];
    const t = toys[kind];
    for (const p of pets) {
      if (!free(p) || p.spec.kind === 'cat' || has(p, 'stubborn') || has(p, 'mellow') || p.mode === 'sleep') continue;
      const energy = p.needs ? p.needs.energy : 70;
      if (energy < 15) continue;
      const far = dist2(p.root.position, t.obj.position.x, t.obj.position.z), keen = has(p, 'active') || has(p, 'prankster');
      if (far > (keen ? 16 : 11)) continue;                          // 너무 멀면 안 쫓음
      if (kind === 'disc' && !keen && !has(p, 'smart') && energy < 60) continue;  // 원반은 잘 뛰는 아이들만
      const score = energy / 100 * .6 + (keen ? .4 : 0) + (has(p, 'smart') ? .2 : 0) + Math.random() * .15;
      if (score < .3) continue;
      p.play = 'ready'; p.toy = kind; p.playT = 0; p.playDelay = .15 + (1 - Math.min(score, 1)) * 1.2;
      p.giveUp = p.spec.age === 'senior' ? rand(1.2, 2) : has(p, 'shy') ? rand(1.5, 3) : 99;
      chasers.push(p);
    }
  }
  function stopChase(except) {
    for (const p of chasers) if (p !== except && p.play) endPlay(p, 'idle');
    chasers = [];
  }
  function grab(p, kind) {
    const t = toys[kind];
    t.state = 'mouth'; t.by = p; mouth(p, t.obj);
    stopChase(p);
    p.play = 'fetch'; p.toy = kind; p.playT = 0;
  }

  // ---------- 터그 ----------
  const tug = { p:null, grip:0, pulling:false, pullT:0 };
  const ropeLine = box(1, 1, 1, '#F6E3B5', 0, 0, 0, scene); ropeLine.visible = false; ropeLine.castShadow = false;
  function strength(p) {
    if (has(p, 'stubborn')) return Infinity;           // 시바: 절대 안 놓는다
    let s = .6 + p.k * 1.2;                            // 몸집
    if (has(p, 'active')) s *= 1.4; if (has(p, 'boss')) s *= 1.3;
    if (p.spec.age === 'baby' || p.spec.age === 'senior') s *= .5;
    if (has(p, 'shy')) s *= .6;
    return s;
  }
  function offerTug() {
    if (toys.tug.state !== 'hand') return false;
    const p = getNear();
    if (!p || p.spec.kind === 'cat' || p.mode === 'sleep' || p.play) return false;
    if (has(p, 'mellow') && Math.random() < .5) { showFx(p, { hearts:0, bubble:'…' }); return true; }   // 느긋함: 시큰둥
    tug.p = p; tug.grip = 1; p.play = 'tug'; p.playT = 0;
    toys.tug.state = 'tug'; toys.tug.obj.visible = true; mouth(p, toys.tug.obj);
    toys.tug.obj.position.z += .2;
    p.mode = 'idle'; p.dur = 999; p.t = 0;
    return true;
  }
  function endTug(iWon) {
    const p = tug.p; if (!p) return;
    ropeLine.visible = false;
    if (iWon) {                                        // 아이가 놓아줌 → 다시 내 손으로, 신나서 꼬리
      scene.attach(toys.tug.obj); toys.tug.obj.visible = false; toys.tug.state = 'hand';
      happy(p, 1);
    } else {                                           // 내가 놓아줌 → 아이가 이겼다! 물고 신나게 뛰어다님
      p.play = 'victory'; p.playT = 0; p.victoryLaps = 0;
      toys.tug.state = 'mouth'; toys.tug.by = p;
      if (needs && p.needs) { needs.care(p); p.needs.boredom = Math.max(0, p.needs.boredom - 25); }
      showFx(p, { hearts:2, bubble:null });
    }
    tug.p = null; tug.pulling = false;
  }

  // ---------- 버튼 하나로 하는 일 (오른쪽 아래) ----------
  const ST = hanok.stations;
  // 지금 이 자리에서 할 수 있는 일 — 사료 포대·우물·밥그릇 옆이면 그 일이 먼저
  function placeAction() {
    if (busy) return { label:busy.kind === 'pour' ? '붓는 중' : '담는 중', sub:'', busy:true };
    if (carry) {
      const b = bowl[carry];
      if (dist2(me, b.x, b.z) < 1.7) return { label:carry === 'food' ? '사료 붓기' : '물 붓기', sub:'', place:'pour' };
      return null;
    }
    if (dist2(me, ST.food.x, ST.food.z) < 1.4) return { label:'사료 담기', sub:'', place:'food' };
    if (dist2(me, ST.water.x, ST.water.z) < 1.9) return { label:'물 긷기', sub:'', place:'water' };
    return null;
  }
  function actionState() {
    const near = getNear(), pl = placeAction();
    if (pl) return pl;
    if (tool === 'hand') return near ? { label:'쓰다듬기', sub:'' } : null;
    if (carry && tool !== 'hand') return null;     // 사료·물을 든 동안엔 던지기·터그 안 함
    if (tool === 'ball' || tool === 'disc') return toys[tool].state === 'hand' ? { label:'던지기', sub:'' } : null;
    if (tool === 'tug') {
      if (tug.p) return { label:'당기기', sub:'', second:'놓아주기' };
      return toys.tug.state === 'hand' && near && near.spec.kind !== 'cat' ? { label:'내밀기', sub:'' } : null;
    }
    return null;
  }
  function act(down, pat) {
    if (tool === 'tug' && tug.p) { tug.pulling = down; return; }
    if (!down) return;
    const pl = placeAction();
    if (pl) {
      if (pl.busy) return;
      if (pl.place === 'pour') busy = { kind:'pour', t:0, what:carry };
      else busy = { kind:'scoop', t:0, what:pl.place };
      return;
    }
    if (tool === 'hand') { const p = getNear(); if (p) pat(p); }
    else if (carry) return;                          // 사료·물을 든 동안엔 던지기·터그 안 함
    else if (tool === 'ball' || tool === 'disc') throwToy(tool);
    else if (tool === 'tug') offerTug();
  }
  function letGo() { if (tug.p) endTug(false); }
  function pullImpulse() { if (tug.p) tug.pullT = .18; }   // 화면을 아래로 끌어도 당기기
  function setTool(id) {
    if (tug.p && id !== 'tug') endTug(false);
    tool = id;
  }

  // ---------- 매 프레임 (behavior.update 다음에 부름: 자세 덮어쓰기 포함) ----------
  function update(dt, time) {
    // 손에 든 것 보이기
    // 담기·붓기 동작
    holder.rotation.set(0, 0, 0);
    if (busy) {
      busy.t += dt;
      if (busy.kind === 'scoop') {                     // 몸을 숙여 퍼 담는 느낌: 아래로 갔다가 올라옴
        holder.position.y = -.2 - Math.sin(Math.min(1, busy.t / .8) * Math.PI) * .12;
        if (busy.t > .8) { carry = busy.what; busy = null; }
      } else {                                          // 기울여 붓기
        holder.rotation.z = Math.sin(Math.min(1, busy.t / 1.2) * Math.PI) * 1.3;
        if (busy.t > .5 && !busy.done) { busy.done = true; pour(busy.what); }
        if (busy.t > 1.2) { carry = null; busy = null; }
      }
    }
    const show = carry || (busy && busy.kind === 'scoop' && busy.t > .4 ? busy.what : null);
    bag.visible = show === 'food'; bottle.visible = show === 'water';
    for (const k of ['ball', 'disc', 'tug']) handToy[k].visible = !show && tool === k && toys[k].state === 'hand';
    handMesh.visible = false;   // 팔은 안 보이게 — 들고 있는 것만
    if (!busy) holder.position.y = -.2 + Math.sin(me.bob) * .012;

    // 그릇 줄어들기
    for (const b of Object.values(bowl)) {
      b.mesh.visible = b.fill > .01;
      b.mesh.scale.y = Math.max(.05, b.fill); b.mesh.position.y = .13 + .025 * b.fill;
    }

    // 장난감 날아가기·구르기
    for (const [kind, t] of Object.entries(toys)) {
      if (t.state !== 'air' && t.state !== 'roll') continue;
      const o = t.obj, v = t.vel;
      if (kind === 'disc' && t.state === 'air') {       // 원반: 빠를 땐 떠 있고, 느려지면 내려앉음
        const sp = Math.hypot(v.x, v.z);
        v.y -= G * (1 - Math.min(1, sp / 8.5) * .85) * dt;
        v.x *= Math.exp(-dt * .3); v.z *= Math.exp(-dt * .3);
        o.rotation.y += dt * 14; o.rotation.z = .12;
      } else {
        v.y -= G * dt;
        if (t.state === 'roll') { v.x *= Math.exp(-dt * 1.6); v.z *= Math.exp(-dt * 1.6); }
      }
      const nx = o.position.x + v.x * dt, nz = o.position.z + v.z * dt;
      if (space.blocked(nx, nz, t.r)) {                  // 담장·기단에 튕김
        if (space.blocked(nx, o.position.z, t.r)) v.x *= -.5;
        if (space.blocked(o.position.x, nz, t.r)) v.z *= -.5;
      } else { o.position.x = nx; o.position.z = nz; }
      o.position.y += v.y * dt;
      if (kind === 'ball') { o.rotation.x += v.z * dt / t.r; o.rotation.z -= v.x * dt / t.r; }
      if (o.position.y <= t.r) {
        o.position.y = t.r;
        if (kind === 'ball' && Math.abs(v.y) > 1.2 && t.bounces < 4) { v.y *= -.5; t.bounces++; t.state = 'air'; }
        else { v.y = 0; t.state = 'roll'; if (kind !== 'ball') { v.x *= .3; v.z *= .3; o.rotation.z = 0; } }
      }
      if (t.state === 'roll' && Math.hypot(v.x, v.z) < .08) { t.state = 'ground'; v.set(0, 0, 0); }
    }
    // 바닥에 있는 장난감은 가까이 가면 저절로 줍기 (그 도구를 들고 있을 때)
    for (const [kind, t] of Object.entries(toys)) {
      if (t.state === 'ground' && tool === kind && dist2(me, t.obj.position.x, t.obj.position.z) < .8) {
        t.obj.visible = false; t.state = 'hand'; t.by = null;
      }
    }

    // 고집쟁이(시바)는 배고픈데 밥그릇이 비면: 그릇 앞에 버티고 앉아 나를 째려보며 앞발로 그릇을 달그락달그락
    for (const p of pets) {
      if (!has(p, 'stubborn') || p.spec.kind !== 'dog' || !p.needs) continue;
      if (free(p) && p.mode !== 'sleep' && p.needs.hunger > 60 && bowl.food.fill <= .01 && Math.random() < dt * .5) {
        const g = { x:bowl.food.x - .47 - p.rad, z:bowl.food.z };   // 밥그릇 바로 옆
        p.play = 'demand'; p.playT = 0; p.atBowl = false; p.slot = g; setGoal(p, g.x, g.z, false);
      }
    }
    // 아이들
    for (const p of pets) {
      if (!p.play) continue;
      p.playT += dt;
      const P = p.root.position;
      if (p.play === 'eat' || p.play === 'drink') {
        const b = p.bowl, s = p.slot;
        if (b.fill <= 0 || p.needs[b.need] <= 2) { s.by = null; p.slot = null; endPlay(p, 'sit', rand(2, 4)); if (p.needs[b.need] <= 2) happy(p, 1); continue; }
        const walking = p.mode === 'walk' || p.mode === 'run';
        if (!p.atBowl && dist2(P, s.x, s.z) > (walking ? .3 : .7)) { if (p.mode !== 'walk' && p.mode !== 'run') setGoal(p, s.x, s.z, false); if (p.playT > 15) { s.by = null; endPlay(p); } continue; }
        p.atBowl = true;
        // 그릇에 고개 박고 냠냠 / 할짝할짝
        p.mode = 'idle'; p.dur = 999; faceTo(p, b.x, b.z);
        const rate = (p.play === 'eat' ? 5 : 7) * (has(p, 'glutton') ? 1.6 : 1) * dt;
        p.needs[b.need] = Math.max(0, p.needs[b.need] - rate);
        b.fill = Math.max(0, b.fill - rate / 150);
        if (p.play === 'eat' && p.needs.energy != null) p.needs.energy = Math.min(100, p.needs.energy + dt * 2);
        p.head.rotation.set(.75 + Math.sin(time * (p.play === 'eat' ? 9 : 16)) * .08, 0, 0);
        p.tail.rotation.y = Math.sin(time * 8) * .35;
        continue;
      }
      if (p.play === 'demand') {
        const g = p.slot;
        if (bowl.food.fill > .01 || p.needs.hunger < 40) { p.atBowl = false; if (p.play === 'demand') endPlay(p); continue; }
        const walking = p.mode === 'walk' || p.mode === 'run';
        if (!p.atBowl && dist2(P, g.x, g.z) > (walking ? .3 : .8)) { if (!walking) setGoal(p, g.x, g.z, false); if (p.playT > 20) endPlay(p); continue; }
        p.atBowl = true;
        p.mode = 'idle'; p.dur = 999; faceTo(p, bowl.food.x, bowl.food.z);   // 몸은 그릇 쪽, 고개만 나를 째려봄
        let look = Math.atan2(me.x - P.x, me.z - P.z) - p.root.rotation.y;
        look = Math.atan2(Math.sin(look), Math.cos(look));
        const tap = (time * 2.2) % 1 < .5;                        // 반 박자마다 앞발로 그릇을 톡톡
        p.legs[0].rotation.x = tap ? -1.1 + Math.sin(time * 26) * .25 : 0;
        p.legs[1].rotation.x = 0;
        p.head.rotation.set(.12, clampV(look, -1.3, 1.3), 0);     // 고개 살짝 숙이고 치켜뜬 눈
        p.eyes.forEach(e => e.scale.y = e.userData.sy * .45);
        p.tail.rotation.y = 0;                                     // 꼬리는 안 흔듦 — 화났으니까
        if (tap && !p.tapped) { p.tapped = true; p.tapCount = (p.tapCount || 0) + 1; if (p.tapCount % 4 === 1) showFx(p, { hearts:0, bubble:'달그락' }); }
        if (!tap) p.tapped = false;
        if (dist2(me, P.x, P.z) < 3 && p.playT % 6 < dt) showFx(p, { hearts:0, bubble:'밥!' });
        continue;
      }
      if (p.play === 'ready') { if (p.playT > p.playDelay) { p.play = 'chase'; p.playT = 0; } continue; }
      if (p.play === 'chase') {
        const t = toys[p.toy], o = t.obj;
        if (t.state === 'mouth' || t.state === 'hand') { endPlay(p); continue; }
        if (p.playT > p.giveUp) { endPlay(p, 'sit', rand(2, 4)); continue; }
        const d = dist2(P, o.position.x, o.position.z);
        const reachY = topOf(p) + .45;
        if (d < p.rad + .25 && o.position.y < reachY) {
          if (t.state === 'air' && o.position.y > topOf(p) * .7) p.leap = 0;   // 공중에서 폴짝 잡기
          grab(p, p.toy); continue;
        }
        setGoal(p, o.position.x, o.position.z, true);
        continue;
      }
      if (p.play === 'fetch') {                          // 내 발 앞에 가져다 놓기
        const g = myFront(p.rad + .65);
        if (dist2(P, g.x, g.z) < .45 || dist2(P, me.x, me.z) < p.rad + .7 || p.playT > 14) {
          faceTo(p, me.x, me.z);
          const t = toys[p.toy]; dropToGround(t);
          happy(p, 1); continue;
        }
        setGoal(p, g.x, g.z, false);
        continue;
      }
      if (p.play === 'tug') {
        const T = tug;
        const pulling = T.pulling || T.pullT > 0; T.pullT = Math.max(0, T.pullT - dt);
        const S = strength(p), want = myFront(.95);
        faceTo(p, me.x, me.z);
        // 당기면 끌려오고 힘이 빠진다, 안 당기면 뒤로 버티며 힘을 되찾는다
        const dx = P.x - me.x, dz = P.z - me.z, L = Math.hypot(dx, dz) || 1;
        const step = (pulling ? -.55 : .35) * dt / Math.max(.6, Math.min(S, 3));
        const nx = P.x + dx / L * step, nz = P.z + dz / L * step;
        const nd = Math.hypot(nx - me.x, nz - me.z);
        if (nd > p.rad + .75 && nd < 1.6 && !space.blocked(nx, nz, p.rad * .9)) { P.x = nx; P.z = nz; }
        else if (nd >= 1.6) { P.x += (want.x - P.x) * dt * 2; P.z += (want.z - P.z) * dt * 2; }
        T.grip += (pulling ? -.35 / S : .12) * dt; T.grip = Math.min(1, T.grip);
        p.mode = 'idle'; p.dur = 999;
        p.head.rotation.set(-.1, Math.sin(time * (pulling ? 18 : 11)) * (pulling ? .45 : .25), 0);   // 도리도리
        p.rig.rotation.x = pulling ? .12 : -.15;                          // 버틸 땐 엉덩이를 뒤로
        p.tail.rotation.y = Math.sin(time * 20) * .6;
        if (T.grip <= 0) endTug(true);
        // 줄: 내 손 → 아이 입
        tmp.set(.15, -.2, -.45); fp.localToWorld(tmp);
        const m = new THREE.Vector3(); p.head.getWorldPosition(m); m.y -= .03;
        ropeLine.visible = true; ropeLine.position.copy(tmp).add(m).multiplyScalar(.5);
        ropeLine.scale.set(.04, .04, tmp.distanceTo(m)); ropeLine.lookAt(m);
        continue;
      }
      if (p.play === 'victory') {                         // 이긴 아이: 줄을 물고 우다다 → 잠시 뒤 내려놓음
        if (p.playT > 5) { dropToGround(toys.tug); endPlay(p, 'lie', rand(4, 7)); continue; }
        if (p.mode !== 'run' || dist2(P, p.target.x, p.target.z) < .3) {
          for (let i = 0; i < 10; i++) {
            const a = rand(0, Math.PI * 2), r = rand(1.5, 3), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
            if (!space.blocked(x, z, p.rad)) { setGoal(p, x, z, true); break; }
          }
        }
        p.tail.rotation.y = Math.sin(time * 22) * .7;
        continue;
      }
    }
    // 공중 잡기 폴짝
    for (const p of pets) {
      if (p.leap == null) continue;
      p.leap += dt;
      const T = Math.min(1, p.leap / .45);
      p.airY = Math.sin(T * Math.PI) * .45;
      if (T >= 1) { p.leap = null; p.airY = null; }
    }
  }

  return {
    update, act, letGo, setTool, pullImpulse, actionState,
    get tool() { return tool; }, get carry() { return carry; }, get tugging() { return !!tug.p; },
    debug:{ toys, bowl, tug, pour, throwToy, offerTug, endTug },
  };
}
