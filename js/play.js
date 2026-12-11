// 공놀이 (F8) — 공을 끌어서 던지면 강아지들이 경쟁해서 물어 온다.
// 출발 순서 = 에너지 + 활발함·장난꾸러기 보너스. 고집쟁이는 모른 척, 고양이는 안 쫓음, 노견은 몇 걸음 가다 포기.
import * as THREE from 'three';
import { rand } from './shapes.js';

const R = .17;                       // 공 반지름
const has = (p, t) => (p.spec.traits || []).includes(t);

export function createPlay({ space, scene, camera, canvas, controls, pets, behavior, needs, showFx }) {
  const { ball, heightAt, bed } = space;
  const { blocked } = behavior;
  let state = 'rest';                // rest(가만히) / held(손에 듦) / rolling(굴러감) / mouth(입에 묾)
  const vel = new THREE.Vector2();
  let carrier = null, chasers = [], dragTrail = [];

  // ---------- 던지기: 공을 꾹 눌러 끌다가 놓기 (그냥 톡 누르면 방 안쪽으로 던짐) ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -R);
  const hit = new THREE.Vector3();
  const toNdc = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); };
  const floorPoint = e => { toNdc(e); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null; };

  canvas.addEventListener('pointerdown', e => {
    if (state === 'mouth') return;
    toNdc(e);
    if (!ray.intersectObject(ball, false).length) return;
    e.stopImmediatePropagation();      // 방 돌리기(OrbitControls)보다 먼저 가로챈다
    controls.enabled = false;
    canvas.setPointerCapture(e.pointerId);
    state = 'held'; vel.set(0, 0); dragTrail = [];
    stopChase();
  }, { capture:true });

  canvas.addEventListener('pointermove', e => {
    if (state !== 'held') return;
    const f = floorPoint(e); if (!f) return;
    const L = space.size - .3; f.x = Math.max(-L, Math.min(L, f.x)); f.z = Math.max(-L, Math.min(L, f.z));
    if (!blocked(f.x, f.z, R)) ball.position.set(f.x, R + .35, f.z);
    dragTrail.push({ x:ball.position.x, z:ball.position.z, t:performance.now() });
    if (dragTrail.length > 8) dragTrail.shift();
  });

  canvas.addEventListener('pointerup', e => {
    if (state !== 'held') return;
    controls.enabled = true;
    const now = performance.now(), old = dragTrail.find(d => now - d.t < 120) || dragTrail[0];
    if (old && now - old.t > 10) vel.set((ball.position.x - old.x) / ((now - old.t) / 1000), (ball.position.z - old.z) / ((now - old.t) / 1000));
    if (vel.length() < 1.5) {           // 톡 눌렀거나 살짝 끌었으면: 방 가운데 쪽으로 던짐
      const a = Math.atan2(-ball.position.x, -ball.position.z) + rand(-.7, .7);
      vel.set(Math.sin(a), Math.cos(a)).multiplyScalar(rand(4, 6));
    }
    vel.clampLength(0, 9);
    state = 'rolling';
    startChase();
  });

  // ---------- 경쟁: 누가 먼저 뛰쳐나가나 ----------
  function startChase() {
    chasers = [];
    for (const p of pets) {
      if (!p.mult || p.spec.kind === 'cat' || has(p, 'stubborn') || p.mode === 'sleep') continue;
      if (has(p, 'mellow')) continue;                                   // 느긋함: 안 뛴다
      const energy = p.needs ? p.needs.energy : 70;
      if (energy < 15) continue;                                           // 기운 없으면 못 뜀
      const far = Math.hypot(ball.position.x - p.root.position.x, ball.position.z - p.root.position.z);
      if (far > (has(p, 'active') || has(p, 'prankster') ? 8 : 6)) continue;   // 너무 멀면 안 쫓음 (활발·장난꾸러기는 조금 더 멀리까지)
      const score = energy / 100 * .6 + (has(p, 'active') || has(p, 'prankster') ? .4 : 0) + Math.random() * .15;
      if (score < .3) continue;
      p.play = 'ready'; p.playDelay = .15 + (1 - Math.min(score, 1)) * 1.2; p.playT = 0;
      p.giveUp = p.spec.age === 'senior' ? rand(1.2, 2) : has(p, 'shy') ? rand(1.5, 3) : 99;
      chasers.push(p);
    }
  }
  function stopChase(except = null) {
    for (const p of chasers) {
      if (p === except) continue;
      if (has(p, 'prankster') && except) { p.play = 'tease'; p.playT = 0; continue; }   // 장난꾸러기는 공 문 애를 쫓아다님
      p.play = null; p.mode = 'idle'; p.t = 0; p.dur = rand(.5, 1.5);
    }
    chasers = chasers.filter(p => p.play === 'tease');
  }

  function grab(p) {
    state = 'mouth'; carrier = p;
    p.head.attach(ball);                                                   // 입에 문다
    ball.position.set(0, -p.dim.hs * .3, p.dim.hs * .82); ball.scale.setScalar(.75);
    stopChase(p);
    // 새침함·대장은 가끔 공을 안 돌려주고 방석으로 가져간다
    const hoard = (has(p, 'aloof') || has(p, 'boss')) && Math.random() < .35;
    const goal = hoard ? { x:bed.x, z:bed.z } : dropSpot(p);
    p.play = hoard ? 'hoard' : 'fetch';
    p.mode = 'walk'; p.path = [goal]; p.target = goal; p.after = null;
  }
  // 보호자(카메라) 쪽 방 앞부분
  function dropSpot(p) {
    for (let i = 0; i < 20; i++) {
      const g = { x:rand(.3, .65) * space.size, z:rand(.3, .65) * space.size };
      if (!blocked(g.x, g.z, p.rad)) return g;
    }
    return { x:space.size * .4, z:space.size * .4 };
  }
  function drop(p, happy) {
    scene.attach(ball); ball.scale.setScalar(1);
    ball.position.y = heightAt(ball.position.x, ball.position.z) + R;
    state = 'rest'; carrier = null; p.play = null;
    if (happy) {
      p.mode = 'react'; p.reactKind = 'happy'; p.t = 0;
      if (needs && p.needs) { needs.care(p); p.needs.boredom = Math.max(0, p.needs.boredom - 15); }
      showFx(p, { hearts:1, bubble:null });
    } else { p.mode = 'lie'; p.t = 0; p.dur = rand(5, 9); }                // 공 깔고 엎드림
    chasers.forEach(q => { q.play = null; });
    chasers = [];
  }

  // ---------- 매 프레임 ----------
  function update(dt) {
    // 공 굴러가기
    if (state === 'rolling') {
      const nx = ball.position.x + vel.x * dt, nz = ball.position.z + vel.y * dt;
      if (blocked(nx, nz, R)) {          // 벽·가구에 튕김
        if (blocked(nx, ball.position.z, R)) vel.x *= -.6;
        if (blocked(ball.position.x, nz, R)) vel.y *= -.6;
      } else { ball.position.x = nx; ball.position.z = nz; }
      vel.multiplyScalar(Math.exp(-dt * 1.1));
      ball.rotation.x += vel.y * dt / R; ball.rotation.z -= vel.x * dt / R;
      ball.position.y += (heightAt(ball.position.x, ball.position.z) + R - ball.position.y) * Math.min(1, dt * 10);
      if (vel.length() < .08) state = 'rest';
    } else if (state === 'rest' && ball.parent === scene) {
      ball.position.y += (heightAt(ball.position.x, ball.position.z) + R - ball.position.y) * Math.min(1, dt * 10);
    }

    for (const p of pets) {
      if (!p.play) continue;
      p.playT += dt;
      const P = p.root.position;
      if (p.play === 'ready') {                                         // 출발 전 잠깐 (반응이 빠를수록 짧음)
        if (p.playT > p.playDelay) { p.play = 'chase'; p.playT = 0; }
        continue;
      }
      if (p.play === 'chase') {
        if (state === 'mouth' || state === 'held') { p.play = null; continue; }
        if (p.playT > p.giveUp) { p.play = null; p.mode = 'sit'; p.t = 0; p.dur = rand(2, 4); continue; } // 포기
        const d = Math.hypot(ball.position.x - P.x, ball.position.z - P.z);
        if (d < p.rad * .75 + R) { grab(p); continue; }
        p.mode = 'run'; p.target = { x:ball.position.x, z:ball.position.z }; p.path = [p.target];
      } else if (p.play === 'fetch' || p.play === 'hoard') {
        const g = p.path[p.path.length - 1];
        if (Math.hypot(g.x - P.x, g.z - P.z) < .2 || p.playT > 12) {
          if (p.play === 'fetch') { p.root.rotation.y = Math.atan2(camera.position.x - P.x, camera.position.z - P.z); drop(p, true); }
          else drop(p, false);
          continue;
        }
        if (p.mode !== 'walk' && p.mode !== 'run') p.mode = 'walk';
        p.target = g; p.path = [g];
      } else if (p.play === 'tease') {                                  // 공 문 아이 뒤를 졸졸
        if (!carrier || p.playT > 3.5) { p.play = null; p.mode = 'idle'; p.t = 0; p.dur = 1; continue; }
        const C = carrier.root.position;
        p.mode = 'run'; p.target = { x:C.x - Math.sin(carrier.root.rotation.y) * .6, z:C.z - Math.cos(carrier.root.rotation.y) * .6 }; p.path = [p.target];
      }
    }
  }

  // 개발 확인용: 방향·세기로 바로 던지기
  function throwBall(vx, vz) {
    if (state === 'mouth') return false;
    vel.set(vx, vz); state = 'rolling'; startChase(); return true;
  }

  return { update, throwBall, get carrier() { return carrier; }, get state() { return state; } };
}
