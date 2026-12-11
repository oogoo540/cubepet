// 행동 엔진 — 행동은 '가중치 표'에서 고른다. 성격(1~2개)과 나이 배수를 곱해서 아이마다 빈도가 달라진다.
// 새 행동(F 작업: 밥 먹기, 공 쫓기…)은 ACTIONS에 한 줄 + start/update 처리만 붙이면 된다.
import { rand } from './shapes.js';
import { PERSONALITIES, AGES } from './data.js';

function angleDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

// 기본 가중치. key = 어느 배수를 받는지 (walk/sit/sleep), run은 walk 배수를 두 번 받는다 (활발한 아이일수록 훨씬 자주 뜀)
// need = 상태값(needs.js mods)에서 받는 배수 이름
const ACTIONS = [
  { mode:'walk',     w:.42, key:'walk', need:'walk' },
  { mode:'run',      w:.05, key:'walk', twice:true, need:'run' },
  { mode:'idle',     w:.18 },
  { mode:'sit',      w:.2,  key:'sit' },
  { mode:'sleep',    w:.12, key:'sleep', need:'sleep' },
  { mode:'lie',      w:.06, need:'lie' },       // 깬 채로 엎드려 있기 (기운 없을 때 많아짐)
  { mode:'waitBowl', w:.1,  need:'waitBowl' },  // 배고프면 빈 밥그릇 앞에서 기다림 (평소엔 0)
];

// 누르면 나오는 반응 — 성격표의 '누르면' 칸. 첫 번째로 맞는 성격을 쓴다.
const REACT = { stubborn:'stubborn', active:'bigHappy', sleepy:'yawn', shy:'flinch', sweet:'love', aloof:'snub', curious:'tilt', prankster:'spin', mellow:'slowLook', chatty:'bark' };

// 성격 + 나이 배수를 하나로 곱한다
export function petMultipliers(spec) {
  const m = { walk:1, sit:1, sleep:1, speed:1 };
  for (const id of spec.traits || []) { const P = PERSONALITIES[id]; if (P) for (const k in m) m[k] *= P[k]; }
  const A = AGES[spec.age] || AGES.adult;
  for (const k in m) m[k] *= A[k];
  return m;
}

export function createBehavior(space, camera, needs) {
  const { bounds, blocked, heightAt, bed, bowl, perches = [] } = space;
  let allPets = [];
  const releasePerch = p => perches.forEach(s => { if (s.by === p) s.by = null; });
  // 방석 자리 3개 — 꽉 차면 바닥에 엎드린다 (여럿이 한 자리에 파묻히지 않게)
  const BED_SLOTS = [[-.38, -.22], [.38, -.12], [0, .4]].map(([x, z]) => ({ x:bed.x + x, z:bed.z + z, by:null }));
  const freeSlot = p => BED_SLOTS.find(s => !s.by || s.by === p);
  const releaseSlot = p => BED_SLOTS.forEach(s => { if (s.by === p) s.by = null; });
  const NO_MODS = { walk:1, run:1, sleep:1, lie:.2, waitBowl:0, speed:1, wag:1 };
  const modsOf = p => (needs && p.needs ? needs.mods(p) : NO_MODS);

  // 몸 크기(반지름 m)만큼 넓혀서, 0.1 간격으로 길이 막혔는지 본다
  function clearPath(ax, az, bx, bz, m) {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / .1));
    for (let i = 1; i <= n; i++) { const t = i / n; if (blocked(ax + (bx - ax) * t, az + (bz - az) * t, m)) return false; }
    return true;
  }
  // 목표까지 길 찾기: 바로 갈 수 있으면 [목표], 아니면 돌아갈 중간 지점 하나를 찾아 [중간, 목표]. 못 가면 null
  function route(p, goal) {
    const from = p.root.position, m = p.rad;
    if (blocked(goal.x, goal.z, m)) return null;
    if (clearPath(from.x, from.z, goal.x, goal.z, m)) return [goal];
    for (let i = 0; i < 40; i++) {
      const w = { x:rand(bounds.x0, bounds.x1), z:rand(bounds.z0, bounds.z1) };
      if (!blocked(w.x, w.z, m) && clearPath(from.x, from.z, w.x, w.z, m) && clearPath(w.x, w.z, goal.x, goal.z, m)) return [w, goal];
    }
    return null;
  }
  function goTo(p, mode, goal, after = null) {
    const path = route(p, goal);
    if (!path) return false;
    p.mode = mode; p.path = path; p.target = path[0]; p.after = after;
    return true;
  }
  // 개인 공간: 다른 아이 바로 옆은 목적지로 잘 안 고른다 (애교쟁이·장난꾸러기는 상관없이 붙음)
  function roomy(p, x, z) {
    const t = p.spec.traits || [];
    if (t.includes('sweet') || t.includes('prankster')) return true;
    return allPets.every(q => q === p || Math.hypot(q.root.position.x - x, q.root.position.z - z) > 1.6);
  }
  function pickTarget(p, minD) {
    const from = p.root.position;
    for (let i = 0; i < 40; i++) {
      const x = rand(bounds.x0, bounds.x1), z = rand(bounds.z0, bounds.z1);
      if (Math.hypot(x - from.x, z - from.z) > minD && !blocked(x, z, p.rad) && (i > 30 || roomy(p, x, z)) && clearPath(from.x, from.z, x, z, p.rad)) return { x, z };
    }
    return null;
  }
  // 화면(보호자) 반대쪽으로 종종 달아나기
  function flee(p) {
    const from = p.root.position, ax = from.x - camera.position.x, az = from.z - camera.position.z, L = Math.hypot(ax, az) || 1;
    for (let i = 0; i < 20; i++) {
      const d = rand(1.5, 3), a = rand(-.8, .8), c = Math.cos(a), s = Math.sin(a);
      const t = { x:from.x + (ax * c - az * s) / L * d, z:from.z + (ax * s + az * c) / L * d };
      if (!blocked(t.x, t.z, p.rad) && clearPath(from.x, from.z, t.x, t.z, p.rad)) { p.mode = 'run'; p.path = [t]; p.target = t; p.after = 'fled'; return; }
    }
    wander(p, 'run');
  }
  function wander(p, mode) {
    const t = pickTarget(p, mode === 'run' ? 2.5 : 1.2);
    if (!t) { p.mode = 'idle'; p.dur = rand(1, 2); return; }
    p.mode = mode; p.path = [t]; p.target = t;
  }

  // 처음 한 번: 아이마다 배수·가중치·반응을 정해 둔다
  function setup(p) {
    p.mult = petMultipliers(p.spec);
    p.speed *= p.mult.speed;
    p.weights = ACTIONS.map(a => a.w * (a.key ? p.mult[a.key] ** (a.twice ? 2 : 1) : 1));
    p.reaction = (p.spec.traits || []).map(t => REACT[t]).find(Boolean) || 'happy';
    p.snubs = 0;
    p.rad = Math.max(p.dim.w / 2, p.dim.l / 2 + p.dim.hs * .55) * .9;   // 몸 반지름 (머리까지)
  }

  function next(p) {
    if (p.play) return;                                                   // 공놀이 중엔 play.js가 정한다
    p.t = 0; p.after = null;
    releaseSlot(p); if (p.airY == null) { releasePerch(p); p.perchSpot = null; }
    // 고양이: 높은 곳이 좋다 — 빈 자리가 있으면 절반쯤은 올라가러 간다 (나머지는 바닥에서 평소처럼)
    if (p.spec.kind === 'cat' && Math.random() < .5) {
      const free = perches.filter(s => !s.by);
      const s = free[Math.floor(Math.random() * free.length)];
      if (s && goTo(p, 'walk', s.at, 'climb')) { s.by = p; p.perchSpot = s; return; }
    }
    // 성격·나이 배수(고정) × 상태값 배수(지금 기분)
    const M = modsOf(p);
    const w = p.weights.map((v, j) => v * (ACTIONS[j].need ? M[ACTIONS[j].need] : 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (r > w[i] && i < w.length - 1) r -= w[i++];
    const mode = ACTIONS[i].mode;
    if (mode === 'walk' || mode === 'run') wander(p, mode);
    else if (mode === 'sleep' && freeSlot(p) && goTo(p, 'walk', freeSlot(p), 'sleep')) { freeSlot(p).by = p; }   // 빈 방석 자리로
    else if (mode === 'waitBowl' && goTo(p, 'walk', { x:bowl.x + rand(-.5, .5), z:bowl.z + p.rad + rand(.05, .2) }, 'wait')) { /* 밥그릇 앞으로 */ }
    else if (mode === 'sleep' || mode === 'waitBowl') { p.mode = 'lie'; p.dur = rand(3, 6); }
    else { p.mode = mode; p.dur = mode === 'sit' ? rand(3, 7) : mode === 'lie' ? rand(5, 10) : rand(2, 5); }
  }
  function arrive(p) {
    if (p.play) return;                                                                  // 공놀이 중엔 play.js가 정한다
    if (p.path && p.path.length > 1) { p.path.shift(); p.target = p.path[0]; return; }   // 중간 지점이면 다음 지점으로
    p.t = 0;
    if (p.after === 'climb') { hop(p, p.perchSpot, 'perch'); p.after = null; return; }
    if (p.after === 'sleep') { p.mode = 'sleep'; p.dur = rand(6, 12) * Math.min(p.mult.sleep, 3); }
    else if (p.after === 'fled') { p.mode = 'sit'; p.dur = rand(3, 6); }   // 달아난 뒤엔 등 돌리고 앉아 있음
    else if (p.after === 'wait') { p.mode = 'wait'; p.dur = rand(6, 12); }
    else if (p.mode === 'run' && Math.random() < .6) { wander(p, 'run'); if (p.mode === 'run') return; } // 우다다는 몇 바퀴 이어서
    else { p.mode = Math.random() < .5 ? 'idle' : 'sit'; p.dur = rand(2, 5); }
    p.after = null;
  }

  // 폴짝 뛰어오르기/내려오기 — 포물선으로 0.55초
  function hop(p, spot, then) {
    const P = p.root.position, up = then === 'perch';
    const to = up ? { x:spot.x, z:spot.z, y:spot.h } : { x:spot.at.x, z:spot.at.z, y:heightAt(spot.at.x, spot.at.z) };
    p.hop = { fx:P.x, fz:P.z, fy:P.y, tx:to.x, tz:to.z, ty:to.y, then };
    p.mode = 'hop'; p.t = 0;
  }
  // 지금 걷거나 뛰는 강아지 중 가장 가까운 아이
  function nearestMovingDog(p) {
    let best = null, bd = 6;
    for (const q of allPets) {
      if (q === p || q.spec.kind === 'cat' || (q.mode !== 'walk' && q.mode !== 'run')) continue;
      const d = Math.hypot(q.root.position.x - p.root.position.x, q.root.position.z - p.root.position.z);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  function faceCamera(p, dt, rate) {
    const want = Math.atan2(camera.position.x - p.root.position.x, camera.position.z - p.root.position.z);
    p.root.rotation.y += angleDiff(p.root.rotation.y, want) * (1 - Math.exp(-dt * rate));
  }

  function update(p, dt, time) {
    if (!p.mult) setup(p);
    p.t += dt;
    const s = p.dim, D = { y:0, pitch:0, fl:0, bl:0, hy:0, hp:0, eye:1, turn:Math.sin(time * .7 + p.seed) * .35, tilt:0 };
    const M = modsOf(p);
    let say = null, swing = 0, bob = 0, wag = Math.sin(time * 5 + p.seed) * .25;

    if (p.mode === 'walk' || p.mode === 'run') {
      const run = p.mode === 'run';
      const dx = p.target.x - p.root.position.x, dz = p.target.z - p.root.position.z, d = Math.hypot(dx, dz);
      if (d < .08) arrive(p);
      else {
        const want = Math.atan2(dx, dz), diff = angleDiff(p.root.rotation.y, want);
        p.root.rotation.y += diff * (1 - Math.exp(-dt * (run ? 9 : 6)));
        const step = Math.min(p.speed * M.speed * (run ? 2.3 : 1) * dt * (Math.abs(diff) < .6 ? 1 : .25), d);
        const nx = p.root.position.x + dx / d * step, nz = p.root.position.z + dz / d * step;
        if (blocked(nx, nz, p.rad * .9) && !blocked(p.root.position.x, p.root.position.z, p.rad * .9)) { p.mode = 'idle'; p.t = 0; p.dur = rand(.3, .8); p.after = null; }  // 가구에 닿기 직전이면 멈추고 다시 고름
        else { p.root.position.x = nx; p.root.position.z = nz; }
        p.ph += dt * (s.legH < .22 ? 17 : 11) * (run ? 1.6 : 1) * (.6 + M.speed * .4);
        swing = Math.sin(p.ph) * (run ? .85 : .55); bob = Math.abs(Math.sin(p.ph)) * (run ? .09 : .035);
        D.turn = 0; D.pitch = run ? Math.sin(p.ph) * .08 : 0; wag = Math.sin(time * (run ? 16 : 9)) * .35;
      }
    } else if (p.mode === 'hop') {     // 폴짝 — 몸을 쭉 펴고 포물선
      const h = p.hop, T = Math.min(p.t / .55, 1), e = T * T * (3 - 2 * T);
      p.root.position.x = h.fx + (h.tx - h.fx) * e; p.root.position.z = h.fz + (h.tz - h.fz) * e;
      p.airY = h.fy + (h.ty - h.fy) * e + Math.sin(T * Math.PI) * .7;
      const want = Math.atan2(h.tx - h.fx, h.tz - h.fz);
      p.root.rotation.y += angleDiff(p.root.rotation.y, want) * (1 - Math.exp(-dt * 12));
      Object.assign(D, { fl:T < .5 ? -.9 : .4, bl:T < .5 ? .9 : -.3, pitch:T < .5 ? -.25 : .2, turn:0 });
      if (T >= 1) {
        if (h.then === 'perch') { p.mode = 'perch'; p.t = 0; p.dur = rand(12, 28); p.airY = h.ty; }
        else { p.airY = null; releasePerch(p); p.perchSpot = null; p.mode = 'idle'; p.t = 0; p.dur = rand(.5, 1.5); }
      }
    } else if (p.mode === 'perch') {   // 높은 곳에 웅크리고(식빵 자세) 지나가는 강아지를 눈으로 따라감
      const P = p.root.position, dog = nearestMovingDog(p);
      p.root.rotation.y += angleDiff(p.root.rotation.y, Math.atan2(-P.x, -P.z)) * (1 - Math.exp(-dt * 1.5));  // 방 가운데를 내려다봄
      let look = Math.sin(time * .25 + p.seed) * .4;
      if (dog) look = Math.max(-1.1, Math.min(1.1, angleDiff(p.root.rotation.y, Math.atan2(dog.root.position.x - P.x, dog.root.position.z - P.z))));
      Object.assign(D, { y:-s.legH + .03, fl:-1.45, bl:1.45, hy:-s.hs * .15, hp:dog ? .3 : .15, eye:dog ? .9 : .55, turn:look });
      wag = Math.sin(time * 1.2 + p.seed) * (dog ? .35 : .12);       // 꼬리 끝만 살랑
      if (p.t > p.dur) hop(p, p.perchSpot, 'floor');                    // 한참 있다가 내려온다
    } else if (p.mode === 'sit') {
      Object.assign(D, { pitch:-.38, fl:.38, bl:-1.25, y:-.02, hp:-.1 });
      if (Math.sin(time * .9 + p.seed) > .75) D.tilt = .3;
      if (p.t > p.dur) next(p);
    } else if (p.mode === 'lie') {       // 깬 채로 엎드려 있기 — 눈은 반쯤, 고개는 앞발 위
      Object.assign(D, { y:-s.legH + .02, fl:-1.45, bl:1.45, hy:-s.hs * .3, hp:.12, eye:.75, turn:Math.sin(time * .3 + p.seed) * .3 });
      wag *= .3;
      if (p.t > p.dur) next(p);
    } else if (p.mode === 'wait') {      // 빈 밥그릇을 보고 앉아 기다림, 가끔 화면 쪽을 돌아봄
      p.root.rotation.y += angleDiff(p.root.rotation.y, Math.PI) * (1 - Math.exp(-dt * 4));
      Object.assign(D, { pitch:-.38, fl:.38, bl:-1.25, y:-.02, hp:.2, turn:Math.sin(time * .5 + p.seed) > .8 ? 1 : 0 });
      wag *= .4;
      if (p.spec.traits.includes('smart')) {      // 똑똑이: 화면 쪽을 돌아보며 "멍!" — 밥 달라고 알려 줌
        p.barkT = (p.barkT ?? rand(.5, 1.5)) - dt;
        if (p.barkT < .35) { Object.assign(D, { turn:1.2, hp:-.35 }); bob = Math.abs(Math.sin(p.barkT * 18)) * .1; }
        if (p.barkT < 0) { p.barkT = rand(2.5, 4.5); say = '멍!'; }
      }
      if (p.t > p.dur) next(p);
    } else if (p.mode === 'sleep') {
      Object.assign(D, { y:-s.legH + .02, fl:-1.45, bl:1.45, hy:-s.hs * .35, hp:.25, eye:.12, turn:.25 });
      wag = 0;
      if (p.t > p.dur) next(p);
    } else if (p.mode === 'react') {
      const k = p.reactKind, T = p.t;
      if (k === 'happy' || k === 'bigHappy' || k === 'love' || k === 'bark') {
        faceCamera(p, dt, 10);
        bob = Math.abs(Math.sin(T * 9)) * (k === 'bigHappy' ? .45 : .28); wag = Math.sin(time * 22) * .6; D.hp = -.2; D.turn = 0;
      } else if (k === 'yawn') {        // 잠꾸러기: 졸린 눈으로 고개를 젖혀 하품
        Object.assign(D, { pitch:-.38, fl:.38, bl:-1.25, hp:-.55 * Math.sin(Math.min(T / 1.4, 1) * Math.PI), eye:.3 });
      } else if (k === 'flinch') {      // 겁쟁이: 움찔하고 한 걸음 물러남
        faceCamera(p, dt, 8);
        if (T < .5) {
          const back = dt * .8, bx = p.root.position.x - Math.sin(p.root.rotation.y) * back, bz = p.root.position.z - Math.cos(p.root.rotation.y) * back;
          if (!blocked(bx, bz, p.rad * .9)) { p.root.position.x = bx; p.root.position.z = bz; }
        }
        Object.assign(D, { y:-.05, hp:.25, eye:.7 }); wag = 0;
      } else if (k === 'snub') {        // 새침함: 고개를 휙 돌림
        Object.assign(D, { turn:(p.seed % 2 ? 1 : -1) * 1.1, hp:-.15 }); wag = 0;
      } else if (k === 'tilt') {        // 호기심쟁이: 고개 갸웃
        faceCamera(p, dt, 8);
        Object.assign(D, { tilt:.5 * Math.sin(Math.min(T, 1.4) * 4.4), turn:0 });
      } else if (k === 'spin') {        // 장난꾸러기: 빙글 돌기
        p.root.rotation.y += dt * 9 * (T < .75 ? 1 : 0);
        bob = Math.abs(Math.sin(T * 9)) * .15;
      } else if (k === 'stare') {       // 고집쟁이: 뚱하게 쳐다봄 — 반쯤 감은 눈, 고개 살짝 숙임, 꼬리 멈춤
        faceCamera(p, dt, 3);
        Object.assign(D, { hp:.18, eye:.45, turn:0, tilt:0 }); wag = 0;
      } else if (k === 'slowLook') {    // 느긋함: 천천히 돌아봄
        faceCamera(p, dt, 1.6);
        Object.assign(D, { pitch:-.38, fl:.38, bl:-1.25, turn:0 }); wag = Math.sin(time * 2) * .2;
      }
      if (T > (k === 'slowLook' || k === 'yawn' ? 2 : 1.4)) { p.mode = 'sit'; p.t = 0; p.dur = rand(2, 4); }
    } else if (p.t > p.dur) next(p);

    const k = 1 - Math.exp(-dt * 7), P = p.pose;
    for (const key in D) P[key] += (D[key] - P[key]) * k;
    p.blink -= dt;
    let blink = 1;
    if (p.blink < 0) { blink = .1; if (p.blink < -.12) p.blink = rand(2, 5); }
    const breathe = p.mode === 'sleep' ? 1 + Math.sin(time * 2 + p.seed) * .025 : 1;

    if (p.airY != null) p.root.position.y = p.airY;          // 높은 곳·뛰는 중
    else {
      const floorY = heightAt(p.root.position.x, p.root.position.z);
      p.root.position.y += (floorY - p.root.position.y) * Math.min(1, dt * 12);
    }
    p.rig.position.y = P.y + bob; p.rig.rotation.x = P.pitch; p.rig.scale.y = breathe;
    p.legs[0].rotation.x = P.fl + swing; p.legs[1].rotation.x = P.fl - swing;
    p.legs[2].rotation.x = P.bl - swing; p.legs[3].rotation.x = P.bl + swing;
    p.head.position.y = p.headY + P.hy; p.head.rotation.set(P.hp, P.turn, P.tilt);
    p.eyes.forEach(e => e.scale.y = e.userData.sy * P.eye * blink);
    wag *= M.wag;
    if (p.tailSway) { p.tail.rotation.y = wag * .6; p.tail.rotation.x = p.tailBase + Math.sin(time * 1.3 + p.seed) * .12; }
    else p.tail.rotation.y = wag;

    if (say) return { bubble:say };
    // 수다쟁이는 가끔 혼자 말풍선
    if (p.reaction === 'bark' && p.mode === 'idle' && Math.random() < dt * .08) return { bubble:p.spec.kind === 'cat' ? '냥~' : '멍!' };
    return null;
  }

  // 누르면: 성격에 따라 반응이 다르다. 화면 효과(하트 수, 말풍선)를 돌려준다.
  function cheer(p) {
    if (!p.mult) setup(p);
    let kind = p.reaction;
    if (kind === 'yawn' && p.mode !== 'sleep') kind = 'happy';        // 깨어 있을 땐 그냥 반가워함
    if (kind === 'snub') { p.snubs++; if (p.snubs >= 3) { p.snubs = 0; kind = 'happy'; } } // 새침함은 3번째에 반응
    if (p.mode === 'perch' || p.mode === 'hop') {          // 높은 곳: 내려오지 않고 눈만 맞춤
      if (needs && p.needs) needs.care(p);
      return { hearts:p.reaction === 'snub' ? 0 : 1, bubble:p.reaction === 'bark' ? '냥~' : null };
    }
    if (needs && p.needs) needs.care(p);   // 겉으론 모른 척해도 마음엔 조금씩 쌓인다
    if (kind === 'stubborn') {              // 말 안 듣는 개: 무시 / 뚱하게 쳐다봄 / 도망 — 하트는 없다
      const r = Math.random();
      if (r < .35) return { hearts:0, bubble:Math.random() < .3 ? '…' : null };             // 무시: 하던 거 계속
      if (r < .7) { p.mode = 'react'; p.reactKind = 'stare'; p.t = 0; return { hearts:0, bubble:'…' }; }
      flee(p); return { hearts:0, bubble:null };                                              // 도망
    }
    p.mode = 'react'; p.reactKind = kind; p.t = 0;
    const fx = { hearts:0, bubble:null };
    if (kind === 'happy' || kind === 'bigHappy' || kind === 'tilt' || kind === 'slowLook' || kind === 'spin') fx.hearts = 1;
    if (kind === 'love') fx.hearts = 3;
    if (kind === 'bark') { fx.hearts = 1; fx.bubble = p.spec.kind === 'cat' ? '냥~' : '멍!'; }
    if (kind === 'yawn') fx.bubble = '하암…';
    return fx;
  }

  // 아이들끼리 겹치지 않게 서로 살짝 밀어낸다. 움직이는 아이가 더 많이 비켜 가고, 자거나 앉은 아이는 거의 안 밀린다.
  const STILL = new Set(['sleep', 'sit', 'lie', 'wait', 'react']);
  function separate(pets) {
    allPets = pets;
    for (let i = 0; i < pets.length; i++) for (let j = i + 1; j < pets.length; j++) {
      const a = pets[i], b = pets[j];
      if (!a.rad || !b.rad || a.held || b.held || a.airY != null || b.airY != null) continue;   // 높은 곳에 있는 아이는 빼고
      const A = a.root.position, B = b.root.position;
      let dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz);
      const min = (a.rad + b.rad) * .72;
      if (d >= min) continue;
      if (d < 1e-4) { dx = 1; dz = 0; d = 1e-4; }
      const wa = STILL.has(a.mode) ? .15 : 1, wb = STILL.has(b.mode) ? .15 : 1, push = (min - d) / (wa + wb);
      const ux = dx / d, uz = dz / d;
      const ax = A.x - ux * push * wa, az = A.z - uz * push * wa, bx = B.x + ux * push * wb, bz = B.z + uz * push * wb;
      if (!blocked(ax, az, a.rad * .9)) { A.x = ax; A.z = az; }
      if (!blocked(bx, bz, b.rad * .9)) { B.x = bx; B.z = bz; }
    }
  }

  return { update, cheer, separate, next, wander, faceCamera, blocked };
}
