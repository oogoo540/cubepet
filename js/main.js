// 시작점 — 무대·방·아이들을 만들고, 누르기·이름표·매 프레임 갱신을 묶는다.
import * as THREE from 'three';
import { createStage } from './stage.js';
import { buildRoom } from './room.js';
import { makePet } from './pet-builder.js';
import { createBehavior } from './behavior.js';
import { createNeeds } from './needs.js';
import { createPlay } from './play.js';
import { canvasTex } from './shapes.js';
import { SAMPLE_PETS } from './sample-pets.js';
import { breedById, PERSONALITIES } from './data.js';

window.__started = true;

const { renderer, scene, camera, controls } = createStage();
const space = buildRoom(scene);
const pets = SAMPLE_PETS.map((s, i) => { const p = makePet(s, i * 1.7); p.root.position.set(s.pos[0], 0, s.pos[1]); return p; });
// 상태값 — 주소에 ?skip=24 를 붙이면 24시간 비운 것처럼 (개발 확인용)
const params = new URLSearchParams(location.search);
const needs = createNeeds(pets, { skipHours:Number(params.get('skip')) || 0 });
const behavior = createBehavior(space, camera, needs);
if (params.has('debug')) window.__pets = pets;   // 개발 확인용
const petMeshes = [];
pets.forEach(p => { scene.add(p.root); petMeshes.push(...p.meshes); });

// ---- 하트 ----
const heartTex = canvasTex(g => {
  g.fillStyle = '#F2627A'; g.strokeStyle = '#3A3340'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(64, 104); g.bezierCurveTo(10, 66, 18, 18, 64, 40); g.bezierCurveTo(110, 18, 118, 66, 64, 104); g.fill(); g.stroke();
});
// 머리 위에 떠오르는 효과(하트·말풍선). delay로 하트 여러 개를 차례로 띄운다.
const floaters = [];
function float(p, map, size, delay = 0, life = 1.2) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent:true, depthTest:false, opacity:0 }));
  spr.scale.set(size[0], size[1], 1);
  spr.position.copy(p.root.position).add(new THREE.Vector3((Math.random() - .5) * .3, p.dim.legH + p.dim.h + p.dim.hs * 1.5, 0));
  scene.add(spr); floaters.push({ spr, t:-delay, life });
}
const bubbleTex = {};
function bubble(text) {
  return bubbleTex[text] || (bubbleTex[text] = canvasTex((g, s) => {
    g.fillStyle = "#FFFFFF"; g.strokeStyle = "#3A3340"; g.lineWidth = 5;
    g.beginPath(); g.roundRect(14, 40, s - 28, 120, 40); g.moveTo(110, 158); g.lineTo(128, 196); g.lineTo(146, 158); g.fill(); g.stroke();
    g.fillStyle = "#FFFFFF"; g.fillRect(108, 150, 40, 12);
    g.fillStyle = "#3A3340"; g.font = "700 56px Pretendard, sans-serif"; g.textAlign = "center"; g.fillText(text, s / 2, 118);
  }, 256));
}
function showFx(p, fx) {
  if (!fx) return;
  for (let i = 0; i < fx.hearts; i++) float(p, heartTex, [.5, .5], i * .25);
  if (fx.bubble) float(p, bubble(fx.bubble), [1.25, 1.25], 0, 1.8);
}
function cheer(p) { showFx(p, behavior.cheer(p)); }

// ---- 클릭 / 이름표 ----
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function petAt(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(petMeshes, false)[0];
  return hit ? hit.object.userData.pet : null;
}
let down = null;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', e => { down = { x:e.clientX, y:e.clientY }; });
canvas.addEventListener('pointerup', e => {
  // 드래그(방 돌리기)와 클릭을 구분 — 6px 넘게 움직였으면 클릭으로 안 본다
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) { const p = petAt(e); if (p) cheer(p); }
  down = null;
});
canvas.addEventListener('pointermove', e => { if (!down) canvas.style.cursor = petAt(e) ? 'pointer' : 'grab'; });

// 공놀이 — 공을 끌어서 던지면 강아지들이 물어 온다
const play = createPlay({ space, scene, camera, canvas, controls, pets, behavior, needs, showFx });
if (params.has('debug')) window.__play = play;

const chips = document.getElementById('chips');
pets.forEach(p => {
  const b = document.createElement('button');
  const dot = document.createElement('i'); dot.style.background = p.spec.c1;
  const small = document.createElement('small'); small.textContent = breedById(p.spec.breed).name;
  b.append(dot, `${p.spec.name} `, small);
  b.onclick = () => cheer(p);
  chips.appendChild(b);
});

// ---- ⋯ 메뉴: 성격·나이는 여기서만 보인다 (화면엔 행동으로만 드러나게) ----
const AGE_NAME = { baby:'아기', adult:'', senior:'노견' };
const moreBtn = document.getElementById('more'), panel = document.getElementById('panel');
const list = panel.querySelector('ul');
pets.forEach(p => {
  const li = document.createElement('li');
  const name = document.createElement('b'); name.textContent = p.spec.name;
  const age = AGE_NAME[p.spec.age] ? (p.spec.kind === 'cat' && p.spec.age === 'senior' ? '노묘' : AGE_NAME[p.spec.age]) : '';
  const info = document.createElement('span');
  info.textContent = [breedById(p.spec.breed).name, age].filter(Boolean).join(' · ');
  const traits = document.createElement('small');
  traits.textContent = p.spec.traits.map(t => PERSONALITIES[t].name).join(' · ') || '성격 없음';
  li.append(name, info, traits);
  if (params.has('debug')) { const d = document.createElement('code'); d.className = 'dbg'; li.append(d); p.dbg = d; } // 개발용 숫자 (사용자 화면엔 없음)
  list.appendChild(li);
});
function setPanel(open) {
  panel.hidden = !open; moreBtn.setAttribute('aria-expanded', String(open));
}
moreBtn.onclick = e => { e.stopPropagation(); setPanel(panel.hidden); };
document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== moreBtn) setPanel(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { setPanel(false); moreBtn.focus(); } });

// ---- 매 프레임 ----
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime;
  play.update(dt);
  pets.forEach(p => { needs.tick(p, dt); showFx(p, behavior.update(p, dt, time)); });
  behavior.separate(pets);
  if (!panel.hidden && params.has('debug') && Math.floor(time * 2) !== Math.floor((time - dt) * 2)) pets.forEach(p => {
    const n = p.needs;
    p.dbg.textContent = `기운 ${n.energy | 0} 배고픔 ${n.hunger | 0} 목마름 ${n.thirst | 0} 심심 ${n.boredom | 0} 마음 ${n.heart | 0} · ${p.mode}`;
  });
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.t += dt;
    if (f.t < 0) continue;
    f.spr.position.y += dt * .8; f.spr.material.opacity = 1 - f.t / f.life;
    if (f.t > f.life) { scene.remove(f.spr); f.spr.material.dispose(); floaters.splice(i, 1); }
  }
  controls.update();
  renderer.render(scene, camera);
});
