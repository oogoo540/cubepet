// 내 방 — 바닥 (H×2)×(H×2), 벽 두 면(뒤·왼쪽). 가구 배치와 '걸어갈 수 없는 곳', '높은 곳'을 함께 돌려준다.
// 방 크기는 H 하나로 조절한다. 가구는 벽 기준으로 놓여서 H를 바꿔도 벽에 붙어 있다.
import * as THREE from 'three';
import { box, cyl, mat, canvasTex } from './shapes.js';

export const H = 7;              // 방 반 폭 (14×14)

export function buildRoom(scene) {
  const W = H * 2, back = -H, left = -H;
  for (let i = 0; i < W; i++) box(1, 0.2, W, i % 2 ? '#C49465' : '#CC9D6E', -H + .5 + i, -0.1, 0, scene);
  box(W + .2, 4.6, 0.2, '#DCE8E4', 0, 2.3, back - .1, scene);
  box(0.2, 4.6, W + .2, '#D2E1DC', left - .1, 2.3, 0, scene);
  box(W, 0.22, 0.06, '#F5F2EC', 0, 0.11, back + .02, scene);
  box(0.06, 0.22, W, '#F5F2EC', left + .02, 0.11, 0, scene);

  // 창문 + 커튼 (뒤 벽 오른쪽)
  const wx = 3.6;
  box(2.5, 1.9, 0.1, '#FFFFFF', wx, 2.7, back + .03, scene);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 1.55),
    new THREE.MeshBasicMaterial({ map:canvasTex((g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#9FD3F2'); gr.addColorStop(1, '#DDF1FA');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      g.fillStyle = '#fff'; [[30, 40, 26], [48, 36, 20], [90, 70, 18], [104, 66, 14]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r / 2, 0, 7); g.fill(); });
    }) }));
  glass.position.set(wx, 2.7, back + .09); scene.add(glass);
  box(0.08, 1.55, 0.06, '#FFFFFF', wx, 2.7, back + .12, scene); box(2.15, 0.08, 0.06, '#FFFFFF', wx, 2.7, back + .12, scene);
  box(0.45, 2.3, 0.12, '#E8B64C', wx - 1.45, 2.55, back + .14, scene); box(0.45, 2.3, 0.12, '#E8B64C', wx + 1.45, 2.55, back + .14, scene);

  // 선반 + 책 (뒤 벽 왼쪽)
  const sx = -3.6;
  box(2.2, 0.12, 0.5, '#A87A50', sx, 2.3, back + .25, scene);
  ['#E86F5B', '#5F7FA6', '#E8B64C', '#6BA368'].forEach((c, i) => box(0.16, 0.5 - (i % 2) * 0.1, 0.38, c, sx - .9 + i * 0.2, 2.6 - (i % 2) * 0.05, back + .25, scene));
  cyl(0.15, 0.25, '#C8734F', sx + .6, 2.48, back + .25, scene); box(0.3, 0.3, 0.3, '#6BA368', sx + .6, 2.75, back + .25, scene).rotation.y = 0.6;

  // 왼쪽 벽 사진 액자 — D1에서 사용자가 찍은 사진으로 바뀔 자리 (지금은 그림으로 대신)
  function photo(bg, fur, z, y) {
    box(0.08, 1.1, 0.92, '#FFFFFF', left + .04, y, z, scene);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), new THREE.MeshLambertMaterial({ map:canvasTex((g, s) => {
      g.fillStyle = bg; g.fillRect(0, 0, s, s);
      g.fillStyle = fur; g.fillRect(34, 46, 60, 50); g.fillRect(36, 30, 16, 18); g.fillRect(76, 30, 16, 18);
      g.fillStyle = '#241F2B'; g.fillRect(50, 62, 6, 9); g.fillRect(72, 62, 6, 9); g.fillRect(60, 77, 8, 5);
    }) }));
    p.position.set(left + .09, y, z); p.rotation.y = Math.PI / 2; scene.add(p);
  }
  photo('#F7D9D2', '#D98E48', -3.4, 2.7); photo('#D7E9F6', '#2E2C35', -2.1, 2.35); photo('#FBF0C9', '#F2AA58', -0.8, 2.75);

  // 소파 (뒤 벽에 붙임)
  const fz = back + .7;          // 소파 앉는 곳 가운데
  box(3.4, 0.45, 1.2, '#5F7FA6', 0.2, 0.42, fz, scene);
  box(1.6, 0.22, 1.0, '#7393BA', -0.62, 0.75, fz + .1, scene); box(1.6, 0.22, 1.0, '#7393BA', 1.02, 0.75, fz + .1, scene);
  box(3.4, 1.0, 0.35, '#5F7FA6', 0.2, 1.05, fz - .48, scene);
  box(0.35, 0.75, 1.2, '#56739A', -1.55, 0.6, fz, scene); box(0.35, 0.75, 1.2, '#56739A', 1.95, 0.6, fz, scene);
  [[-1.5, .5], [1.9, .5], [-1.5, -.5], [1.9, -.5]].forEach(([x, z]) => box(0.12, 0.2, 0.12, '#6E4E36', x, 0.1, fz + z, scene));
  box(0.5, 0.5, 0.18, '#E8B64C', 1.5, 1.05, fz - .2, scene).rotation.z = 0.2;

  // 캣타워 (뒤 오른쪽 구석) — 기둥 + 중간 판 + 꼭대기 판
  const tx = H - 1.0, tz = back + 1.0;
  box(1.2, 0.1, 1.2, '#D9C3A0', tx, 0.05, tz, scene);
  cyl(0.13, 1.7, '#C8A77A', tx, 0.85, tz, scene);
  cyl(0.11, 0.9, '#C8A77A', tx - .5, 0.45, tz + .5, scene);
  box(0.9, 0.08, 0.9, '#E3CFAE', tx - .5, 0.92, tz + .5, scene);
  box(1.05, 0.1, 1.05, '#E3CFAE', tx, 1.72, tz, scene);
  box(0.5, 0.06, 0.5, '#F2B5A0', tx, 1.8, tz, scene);           // 꼭대기 방석

  // 러그, 화분, 밥그릇, 공, 방석
  box(5.6, 0.03, 4.4, '#F2B5A0', 0.6, 0.015, 1.2, scene); box(5.0, 0.035, 3.8, '#F6CBBD', 0.6, 0.02, 1.2, scene);
  const px = left + .7, pz = back + .7;
  cyl(0.36, 0.62, '#C8734F', px, 0.31, pz, scene);
  [[0, 0.95, 0, 0.5], [-0.2, 0.8, 0.15, 0.4], [0.2, 0.85, -0.15, 0.42], [0, 1.25, 0, 0.3]].forEach(([x, y, z, s], i) => {
    const b = box(s, s, s, i % 2 ? '#5C9A5B' : '#6BA368', px + x, y, pz + z, scene); b.rotation.set(0.3 * i, 0.7 * i, 0.2);
  });
  const bx = H - 1.8, bz = back + 3.2;   // 밥그릇·물그릇
  cyl(0.32, 0.16, '#E86F5B', bx - .35, 0.08, bz, scene); cyl(0.24, 0.17, '#8A5A3B', bx - .35, 0.09, bz, scene);
  cyl(0.32, 0.16, '#5F7FA6', bx + .35, 0.08, bz, scene); cyl(0.24, 0.17, '#BFE6F2', bx + .35, 0.09, bz, scene);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), mat('#E25B4E'));
  ball.position.set(2.5, 0.17, 2.4); ball.castShadow = true; scene.add(ball);
  const bed = { x:left + 2.4, z:H - 3.0, r:.95, h:.36 };   // 방석: 반지름·높이 (아이들은 방석 위에 올라선다)
  cyl(1.0, 0.34, '#E8B64C', bed.x, 0.17, bed.z, scene); cyl(0.8, 0.36, '#F6E3B5', bed.x, 0.2, bed.z, scene);

  // 걸어갈 수 없는 곳 = 가구의 실제 바닥 자리. 아이 몸 크기만큼은 blocked(x, z, 반지름)에서 넓혀서 본다.
  const obstacles = [
    { x0:-1.75, x1:2.15, z0:back, z1:fz + .65 },                    // 소파
    { x0:px - .5, x1:px + .5, z0:pz - .5, z1:pz + .5 },              // 화분
    { x0:bx - .7, x1:bx + .7, z0:bz - .35, z1:bz + .35 },            // 밥그릇·물그릇
    { x0:tx - .65, x1:tx + .65, z0:tz - .65, z1:tz + .65 },          // 캣타워 기둥
    { x0:tx - .95, x1:tx - .05, z0:tz + .05, z1:tz + .95 }];         // 캣타워 중간 판 기둥
  const blocked = (x, z, m = 0) =>
    x < -H + m || x > H - m || z < -H + m || z > H - m ||
    obstacles.some(o => x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m);

  // 높은 곳 — 고양이가 올라가는 자리. at = 뛰어오를 바닥 자리, face = 바라보는 방향(라디안)
  const perches = [
    { x:tx, z:tz, h:1.83, at:{ x:tx - 1.3, z:tz + 1.4 }, face:.8 },                 // 캣타워 꼭대기
    { x:tx - .5, z:tz + .5, h:.96, at:{ x:tx - 1.5, z:tz + 1.6 }, face:.6 },        // 캣타워 중간
    { x:-.6, z:fz - .48, h:1.55, at:{ x:-.6, z:fz + 1.3 }, face:Math.PI / 2 },      // 소파 등받이 왼쪽
    { x:1.0, z:fz - .48, h:1.55, at:{ x:1.0, z:fz + 1.3 }, face:-Math.PI / 2 },     // 소파 등받이 오른쪽
    { x:.2, z:fz + .15, h:.86, at:{ x:.2, z:fz + 1.3 }, face:0 },                   // 소파 방석
  ].map(p => ({ ...p, by:null }));

  // 바닥 높이: 방석 위면 방석 높이 (다리가 방석에 파묻히지 않게)
  const heightAt = (x, z) => Math.hypot(x - bed.x, z - bed.z) < bed.r ? bed.h : 0;
  return { bounds:{ x0:-H + .4, x1:H - .4, z0:-H + .4, z1:H - .4 }, blocked, heightAt, bed, perches,
    bowl:{ x:bx, z:bz + .35 }, ball, size:H };
}
