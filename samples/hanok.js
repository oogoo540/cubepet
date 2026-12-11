// 한옥 집 (초안 샘플용) — 마당 28×28, ㄱ자 한옥(안채 + 사랑채), 담장·대문, 장독대, 감나무, 평상, 우물.
// 본 앱 room.js와 같은 'space' 모양을 돌려줘서 behavior.js를 그대로 쓴다.
// 움직이지 않는 건 색(재질)별로 한 덩어리로 합쳐 그린다 — 폰·저사양 PC에서 그리기 횟수를 줄이려고.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, mat, canvasTex } from '../js/shapes.js';

export const H = 14;   // 마당 반 폭 (28×28)

const C = {
  dirt:'#E4D0A6', dirtDark:'#D9C394', grass:'#A9C98A', grassDark:'#97BB78',
  stone:'#C2B9A8', stoneLight:'#CEC6B6', stoneDark:'#ADA493', crawl:'#5C4632',
  wood:'#8A5A3B', floor:'#C99A62', floorLine:'#B78850', plaster:'#F1EADB',
  dancheong:'#3F7F6F', red:'#B5473A', soffit:'#C98F5C', rafter:'#DDB083',
  tile:'#56606F', tile2:'#4C5563', ridge:'#3A414D',
  wallBase:'#A79F92', wallBase2:'#9A9285', capTile:'#545D6B',
  jar:'#5B3A29', jarLid:'#47301F', trunk:'#7A5638', leaf1:'#7FAE5E', leaf2:'#6E9E52', leaf3:'#8DBB68', persimmon:'#F08A3C',
  hill1:'#8DB178', hill2:'#7FA56C', hill3:'#A3C28C',
};

export function buildHanok(scene) {
  const S = new THREE.Group();               // 합칠 것들 (정적)
  const b = (w, h, d, c, x, y, z) => box(w, h, d, c, x, y, z, S);
  const c_ = (r, h, c, x, y, z) => cyl(r, h, c, x, y, z, S);

  // ---- 창호(문살) 무늬 — 창호지 + 나무 살 + 아래 궁판 ----
  const doorMat = new THREE.MeshLambertMaterial({ map:canvasTex((g, s) => {
    g.fillStyle = '#F7F0E0'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#9A6A44';
    for (let i = 1; i < 4; i++) g.fillRect(i * s / 4 - 2, 0, 4, s * .78);
    for (let j = 1; j < 7; j++) g.fillRect(0, j * s * .78 / 7 - 2, s, 4);
    g.fillRect(0, s * .78, s, s * .22);
    g.fillStyle = '#7E5333'; g.fillRect(0, 0, s, 8); g.fillRect(0, 0, 8, s); g.fillRect(s - 8, 0, 8, s); g.fillRect(0, s - 8, s, 8); g.fillRect(0, s * .78 - 3, s, 6);
  }) });
  function door(w, h, x, y, z, alongX) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), doorMat);
    m.scale.set(alongX ? w : .07, h, alongX ? .07 : w); m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true; S.add(m);
  }

  // ---- 땅: 마당 흙 + 바깥 풀밭 + 뒷산 ----
  b(H * 2, .2, H * 2, C.dirt, 0, -.1, 0);
  [[-6, 10, 2.2, 2.4], [4, 9.5, 1.6, 1.8], [-11.5, 4, 1.4, 3], [10, -8, 1.2, 1.6]].forEach(([x, z, w, d]) => b(w, .03, d, C.grassDark, x, .015, z));
  // 바깥 풀밭·뒷산은 1인칭에서만 보이는 배경 — 따로 둔다
  const backdrop = new THREE.Group(); scene.add(backdrop);
  box(120, .2, 120, C.grass, 0, -.14, 0, backdrop);
  [[-11, -26, 22, 9, C.hill2], [6, -30, 30, 12, C.hill1], [-28, -10, 14, 6, C.hill3], [26, -14, 16, 7, C.hill3], [18, -28, 14, 9, C.hill2]]
    .forEach(([x, z, w, h, c]) => { box(w, h, w * .7, c, x, h / 2 - .2, z, backdrop); box(w * .6, h * .4, w * .45, c, x + w * .1, h + h * .2 - .2, z + 1, backdrop); });
  backdrop.traverse(o => { o.castShadow = false; });

  // ---- 담장: 돌 아랫단 + 흰 회벽 + 기와 지붕. 앞(+z) 가운데는 대문 ----
  function wallRun(x0, x1, z0, z1) {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = alongX ? x1 - x0 : z1 - z0;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const dims = (len, h, d) => alongX ? [len, h, d] : [d, h, len];
    const n = Math.round(L / .9);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n - .5, x = alongX ? cx + t * L : cx, z = alongX ? cz : cz + t * L;
      b(...dims(L / n - .02, .62, .52), i % 2 ? C.wallBase : C.wallBase2, x, .31, z);
    }
    b(...dims(L, .78, .44), C.plaster, cx, 1.0, cz);
    b(...dims(L + .2, .14, .82), C.capTile, cx, 1.46, cz);
    b(...dims(L + .2, .14, .34), C.ridge, cx, 1.6, cz);
  }
  wallRun(-H, H, -H, -H); wallRun(-H, -H, -H, H); wallRun(H, H, -H, H);
  wallRun(-H, -1.7, H, H); wallRun(1.7, H, H, H);
  // 대문: 기둥 둘 + 나무 문 + 작은 기와지붕
  [-1.6, 1.6].forEach(x => b(.34, 2.5, .34, C.wood, x, 1.25, H));
  [-.72, .72].forEach(x => { b(1.4, 2.0, .12, '#8B5A3C', x, 1.08, H); [.45, 1.1, 1.75].forEach(y => b(1.42, .06, .14, '#6E4630', x, y, H)); });
  b(.06, .06, .16, '#D9A441', -.12, 1.1, H + .02); b(.06, .06, .16, '#D9A441', .12, 1.1, H + .02);
  b(4.2, .16, 1.6, C.tile, 0, 2.62, H); b(3.6, .16, 1.1, C.tile2, 0, 2.78, H); b(3.4, .22, .4, C.ridge, 0, 2.95, H);
  [-1, 1].forEach(s => b(.5, .14, 1.6, C.tile, s * 2.05, 2.72, H));

  // ---- 지붕 (팔작지붕을 상자 계단으로) — 처마 끝은 살짝 들리고, 아래엔 서까래 끝이 보인다 ----
  function roof(cx, cz, L, D, alongX, y0) {
    const n = 8, th = .26;
    const put = (l, h, d, c, x, y, z) => alongX ? b(l, h, d, c, x, y, z) : b(d, h, l, c, z, y, x);
    const X = alongX ? cx : cz, Z = alongX ? cz : cx;       // put()은 (길이 방향, 깊이 방향)으로 받는다
    put(L - .25, .06, D - .25, C.soffit, X, y0 - .03, Z);
    for (let i = 0; i < n; i++) {
      const Li = L - i * .42, Di = D * (1 - (i + 1) / (n + 1.4));
      put(Li, th, Di, i % 2 ? C.tile2 : C.tile, X, y0 + i * th + th / 2, Z);
    }
    const top = y0 + n * th, rl = L - n * .42 + .3;
    put(rl, .36, .5, C.ridge, X, top + .18, Z);
    [-1, 1].forEach(s => { put(.5, .32, .56, C.ridge, X + s * rl / 2, top + .42, Z); });
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => {                       // 네 귀퉁이 처마 들림
      put(.9, .14, .9, C.tile, X + sx * (L / 2 - .2), y0 + .2, Z + sz * (D / 2 - .2));
      put(.5, .12, .5, C.tile, X + sx * (L / 2 + .05), y0 + .34, Z + sz * (D / 2 + .05));
    }));
    for (let a = -L / 2 + .4; a < L / 2 - .3; a += .45) [-1, 1].forEach(s => put(.11, .11, .5, C.rafter, X + a, y0 - .1, Z + s * (D / 2 - .35)));
  }

  // ---- 안채 (뒤쪽, 앞이 +z) : 안방 | 대청 | 건넌방 ----
  const A = { x0:-10, x1:6, z0:-12.6, z1:-7.4 };
  b(A.x1 - A.x0 + 1.4, .45, A.z1 - A.z0 + 1.5, C.stone, (A.x0 + A.x1) / 2, .225, (A.z0 + A.z1) / 2 + .05);   // 기단
  for (let x = A.x0 - .7, i = 0; x < A.x1 + .7; x += 1.1, i++) b(1.06, .4, .04, i % 2 ? C.stoneLight : C.stoneDark, x + .55, .22, A.z1 + .8);
  b(A.x1 - A.x0, .26, A.z1 - A.z0, C.crawl, (A.x0 + A.x1) / 2, .58, (A.z0 + A.z1) / 2);                         // 마루 밑 그늘
  b(A.x1 - A.x0 + .3, .12, A.z1 - A.z0 + .55, C.floor, (A.x0 + A.x1) / 2, .79, (A.z0 + A.z1) / 2 + .27);       // 마루 + 툇마루
  for (let x = -3.8; x < 2; x += .45) b(.03, .005, A.z1 - A.z0, C.floorLine, x, .853, (A.z0 + A.z1) / 2);
  for (let x = A.x0; x <= A.x1 + .01; x += 2) [A.z0, A.z1].forEach(z => b(.28, 1.95, .28, C.wood, x, .85 + .975, z));
  [A.z0, A.z1].forEach(z => { b(A.x1 - A.x0 + .5, .22, .32, C.dancheong, (A.x0 + A.x1) / 2, 2.9, z); b(A.x1 - A.x0 + .5, .06, .3, C.red, (A.x0 + A.x1) / 2, 2.76, z); });
  [A.x0, A.x1].forEach(x => b(.32, .22, A.z1 - A.z0 + .5, C.dancheong, x, 2.9, (A.z0 + A.z1) / 2));
  b(A.x1 - A.x0, 1.95, .14, C.plaster, (A.x0 + A.x1) / 2, 1.8, A.z0);                                              // 뒷벽
  [A.x0, A.x1].forEach(x => b(.14, 1.95, A.z1 - A.z0, C.plaster, x, 1.8, (A.z0 + A.z1) / 2));                    // 옆벽
  const frontRoom = (x0, x1) => {                                                                                    // 방 앞면: 창호 두 짝씩
    for (let x = x0; x < x1 - .01; x += 2) {
      door(.9, 1.55, x + .52, 1.65, A.z1, true); door(.9, 1.55, x + 1.48, 1.65, A.z1, true);
      b(2, .1, .16, C.wood, x + 1, .9, A.z1); b(2, .28, .14, C.plaster, x + 1, 2.57, A.z1);
    }
  };
  frontRoom(A.x0, -4); frontRoom(2, A.x1);
  [-4, 2].forEach(x => { b(.14, 1.95, A.z1 - A.z0, C.plaster, x, 1.8, (A.z0 + A.z1) / 2); door(1.2, 1.6, x + (x < 0 ? .08 : -.08), 1.65, (A.z0 + A.z1) / 2, false); });
  for (let x = -4; x < 2; x += 2) { door(.9, 1.55, x + .52, 1.65, A.z0 + .08, true); door(.9, 1.55, x + 1.48, 1.65, A.z0 + .08, true); }
  b(1.8, .7, .6, '#7A4A2E', -1, 1.2, A.z0 + .45); [[-1.5, 1.3], [-.5, 1.3], [-1, 1.05]].forEach(([x, y]) => b(.1, .1, .04, '#D9A441', x, y, A.z0 + .76));  // 반닫이
  b(1.0, .3, .7, '#9B6B45', -1, 1.0, -9.6); b(.85, .05, .55, '#B5835A', -1, 1.17, -9.6);                          // 소반
  roof((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2 + .2, A.x1 - A.x0 + 3.2, A.z1 - A.z0 + 4.2, true, 3.02);
  b(1.6, .3, .7, C.stoneLight, -1, .15, A.z1 + 1.15);                                                             // 섬돌

  // ---- 사랑채 (오른쪽, 앞이 -x) ----
  const B = { x0:8.4, x1:12.6, z0:-3.5, z1:6.5 };
  b(B.x1 - B.x0 + 1.5, .45, B.z1 - B.z0 + 1.4, C.stone, (B.x0 + B.x1) / 2 - .05, .225, (B.z0 + B.z1) / 2);
  for (let z = B.z0 - .7, i = 0; z < B.z1 + .7; z += 1.1, i++) b(.04, .4, 1.06, i % 2 ? C.stoneLight : C.stoneDark, B.x0 - .8, .22, z + .55);
  b(B.x1 - B.x0, .26, B.z1 - B.z0, C.crawl, (B.x0 + B.x1) / 2, .58, (B.z0 + B.z1) / 2);
  b(B.x1 - B.x0 + .55, .12, B.z1 - B.z0 + .3, C.floor, (B.x0 + B.x1) / 2 - .27, .79, (B.z0 + B.z1) / 2);
  for (let z = B.z0; z <= B.z1 + .01; z += 2) [B.x0, B.x1].forEach(x => b(.28, 1.95, .28, C.wood, x, 1.825, z));
  [B.x0, B.x1].forEach(x => { b(.32, .22, B.z1 - B.z0 + .5, C.dancheong, x, 2.9, (B.z0 + B.z1) / 2); b(.3, .06, B.z1 - B.z0 + .5, C.red, x, 2.76, (B.z0 + B.z1) / 2); });
  [B.z0, B.z1].forEach(z => b(B.x1 - B.x0 + .5, .22, .32, C.dancheong, (B.x0 + B.x1) / 2, 2.9, z));
  b(.14, 1.95, B.z1 - B.z0, C.plaster, B.x1, 1.8, (B.z0 + B.z1) / 2);
  [B.z0, B.z1].forEach(z => b(B.x1 - B.x0, 1.95, .14, C.plaster, (B.x0 + B.x1) / 2, 1.8, z));
  for (let z = B.z0; z < B.z1 - .01; z += 2) {
    door(.9, 1.55, B.x0, 1.65, z + .52, false); door(.9, 1.55, B.x0, 1.65, z + 1.48, false);
    b(.16, .1, 2, C.wood, B.x0, .9, z + 1); b(.14, .28, 2, C.plaster, B.x0, 2.57, z + 1);
  }
  roof((B.x0 + B.x1) / 2 - .2, (B.z0 + B.z1) / 2, B.z1 - B.z0 + 2.8, B.x1 - B.x0 + 3.6, false, 3.02);
  b(.7, .3, 1.4, C.stoneLight, B.x0 - 1.15, .15, 1.5);                                                             // 섬돌

  // ---- 장독대 (왼쪽) ----
  const J = { x0:-13.3, x1:-9.6, z0:-3.4, z1:.8 };
  b(J.x1 - J.x0, .35, J.z1 - J.z0, C.stone, (J.x0 + J.x1) / 2, .175, (J.z0 + J.z1) / 2);
  const jars = [[-12.5, -2.5, 1], [-11.3, -2.6, .9], [-10.3, -2.3, .8], [-12.5, -.9, .95], [-11.3, -.8, 1.1], [-10.3, -.6, .75], [-12.3, .2, .7], [-11.0, .3, .6]];
  jars.forEach(([x, z, k]) => {
    c_(.38 * k, .5 * k, C.jar, x, .35 + .25 * k, z); c_(.44 * k, .2 * k, C.jar, x, .35 + .6 * k, z);
    c_(.3 * k, .14 * k, C.jar, x, .35 + .77 * k, z); c_(.34 * k, .05 * k, C.jarLid, x, .35 + .86 * k, z);
  });

  // ---- 감나무 + 평상 + 멍석 (왼쪽 앞) ----
  const T = { x:-9, z:7.6 };
  b(.5, 2.3, .5, C.trunk, T.x, 1.15, T.z); b(.3, .9, .3, C.trunk, T.x + .4, 2.4, T.z - .1).rotation.z = -.6; b(.28, .8, .28, C.trunk, T.x - .4, 2.5, T.z + .2).rotation.z = .6;
  [[0, 3.2, 0, 1.9], [.9, 2.9, .6, 1.3], [-1, 2.8, -.4, 1.4], [.3, 3.9, -.3, 1.3], [-.6, 3.5, .8, 1.2], [1.1, 3.4, -.8, 1.1], [-1.2, 3.3, .9, 1]]
    .forEach(([x, y, z, s], i) => { const m = b(s, s * .8, s, [C.leaf1, C.leaf2, C.leaf3][i % 3], T.x + x, y, T.z + z); m.rotation.y = i * .5; });
  [[1, 2.5, .9], [-1.3, 2.4, .2], [.2, 2.3, 1.3], [1.6, 3.1, -.3], [-.7, 2.6, -1.2], [.6, 4.4, .3], [-1.5, 3.6, 1.1], [1.4, 2.7, .8]]
    .forEach(([x, y, z]) => b(.22, .22, .22, C.persimmon, T.x + x, y, T.z + z));
  const P = { x0:-6.6, x1:-3.6, z0:5, z1:7.2, h:.5 };
  b(P.x1 - P.x0, .1, P.z1 - P.z0, '#C49A68', (P.x0 + P.x1) / 2, P.h - .05, (P.z0 + P.z1) / 2);
  for (let x = P.x0 + .2; x < P.x1; x += .5) b(.03, .005, P.z1 - P.z0, '#AE8456', x, P.h + .003, (P.z0 + P.z1) / 2);
  [[P.x0 + .15, P.z0 + .15], [P.x1 - .15, P.z0 + .15], [P.x0 + .15, P.z1 - .15], [P.x1 - .15, P.z1 - .15]].forEach(([x, z]) => b(.14, P.h - .1, .14, C.wood, x, (P.h - .1) / 2, z));
  const bed = { x:-10.2, z:11.3, r:1.05, h:.06 };
  c_(1.1, .05, '#C7AB74', bed.x, .025, bed.z); c_(.95, .06, '#D9C38E', bed.x, .03, bed.z);

  // ---- 우물 (오른쪽 앞) ----
  const W = { x:7.6, z:10.6 };
  c_(.8, .75, '#A9A296', W.x, .375, W.z); c_(.58, .76, '#3D4A52', W.x, .38, W.z);
  [-1, 1].forEach(s => b(.14, 1.7, .14, C.wood, W.x + s * .7, .85, W.z)); b(1.6, .12, .14, C.wood, W.x, 1.7, W.z);
  b(1.9, .12, 1.0, C.tile, W.x, 1.95, W.z);
  c_(.17, .24, '#8B5A3C', W.x + .3, .95, W.z + .55);

  // ---- 화단 (앞 담장 왼쪽 안쪽) + 디딤돌 ----
  b(7, .16, .9, '#9C7A55', -8, .08, H - .75);
  for (let x = -11.2; x < -4.8; x += .45) {
    const i = Math.round(x * 7) & 3;
    b(.14, .3 + (i % 2) * .12, .14, '#6BA368', x, .3, H - .75 + (i - 1.5) * .12);
    b(.2, .14, .2, ['#F29BB0', '#F2C94C', '#FFFFFF', '#E86F5B'][i], x, .5 + (i % 2) * .12, H - .75 + (i - 1.5) * .12);
  }
  [[0, 12.4], [.3, 11.2], [-.1, 10], [.2, 8.8], [-.2, 7.6], [.1, 6.4], [-.3, 5.2], [-.5, 4], [-.7, 2.8], [-.9, 1.6], [-1, .4], [-1, -.8], [-1.1, -2], [-1, -3.2]]
    .forEach(([x, z], i) => { const m = b(.9, .06, .62, i % 2 ? '#CFC8BA' : '#C6BEAE', x, .03, z); m.rotation.y = (i % 3 - 1) * .2; });

  // ---- 사료 포대 (장독대 옆) — 여기서 사료를 퍼 간다 ----
  const SK = { x:-9.1, z:-2.4 };
  b(.5, .62, .36, '#D9C29A', SK.x, .31, SK.z); b(.52, .1, .38, '#C9AF82', SK.x, .58, SK.z);
  b(.02, .2, .28, '#E86F5B', SK.x + .26, .34, SK.z); b(.021, .08, .16, '#FFFFFF', SK.x + .262, .34, SK.z);   // 마당 쪽 라벨
  b(.38, .04, .26, '#B07A4A', SK.x, .64, SK.z);                                                       // 안에 사료
  b(.08, .05, .2, '#9AA3A8', SK.x + .14, .7, SK.z + .05); b(.12, .07, .12, '#B5BEC4', SK.x + .14, .68, SK.z - .1);   // 꽂힌 국자

  // ---- 밥그릇·물그릇 (대청 섬돌 옆) ----
  const bowlAt = { x:2.6, z:-4.6 };
  c_(.32, .16, '#E86F5B', bowlAt.x - .35, .08, bowlAt.z); c_(.24, .12, '#B9493D', bowlAt.x - .35, .07, bowlAt.z);
  c_(.32, .16, '#5F7FA6', bowlAt.x + .35, .08, bowlAt.z); c_(.24, .12, '#4E6C90', bowlAt.x + .35, .07, bowlAt.z);

  // ---- 한 덩어리로 굽기 ----
  S.updateMatrixWorld(true);
  const byMat = new Map();
  S.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    (byMat.get(o.material) || byMat.set(o.material, []).get(o.material)).push(g);
  });
  let drawCalls = 0;
  for (const [m, list] of byMat) {
    const mesh = new THREE.Mesh(mergeGeometries(list, false), m);
    mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); drawCalls++;
    list.forEach(g => g.dispose());
  }

  // ---- 걸어갈 수 없는 곳 ----
  const rect = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
  const common = [
    rect(J.x0, J.x1, J.z0, J.z1),                                    // 장독대
    rect(T.x - .35, T.x + .35, T.z - .35, T.z + .35),                // 감나무
    rect(P.x0, P.x1, P.z0, P.z1),                                    // 평상
    rect(W.x - .85, W.x + .85, W.z - .85, W.z + .85),                // 우물
    rect(-11.6, -4.4, H - 1.3, H),                                   // 화단
    rect(bowlAt.x - .7, bowlAt.x + .7, bowlAt.z - .35, bowlAt.z + .35),
    rect(SK.x - .3, SK.x + .3, SK.z - .25, SK.z + .25),                // 사료 포대
  ];
  const wallIn = H - .26;
  const outside = (x, z, m) => x < -wallIn + m || x > wallIn - m || z < -wallIn + m || z > wallIn - m;
  const hit = (list, x, z, m) => list.some(o => x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m);
  // 아이들: 집(기단)에는 못 올라간다 (고양이는 '높은 곳'으로 폴짝)
  const petObs = [...common,
    rect(A.x0 - .7, A.x1 + .7, -H, A.z1 + .8),                       // 안채 기단
    rect(-1.8, -.2, A.z1 + .8, A.z1 + 1.5),                          // 안채 섬돌
    rect(B.x0 - .8, H, B.z0 - .7, B.z1 + .7),                        // 사랑채 기단
    rect(B.x0 - 1.5, B.x0 - .8, .8, 2.2)];                           // 사랑채 섬돌
  const blocked = (x, z, m = 0) => outside(x, z, m) || hit(petObs, x, z, m);

  // 나(1인칭): 대청·툇마루·기단엔 올라갈 수 있고, 문 닫힌 방과 기둥은 못 지나간다
  const cols = [];
  for (let x = A.x0; x <= A.x1 + .01; x += 2) cols.push(rect(x - .14, x + .14, A.z1 - .14, A.z1 + .14));
  for (let z = B.z0; z <= B.z1 + .01; z += 2) cols.push(rect(B.x0 - .14, B.x0 + .14, z - .14, z + .14));
  const meObs = [...common, ...cols,
    rect(A.x0, -4, A.z0, A.z1), rect(2, A.x1, A.z0, A.z1),           // 안방·건넌방
    rect(-4, 2, -H, A.z0 + .3),                                       // 대청 뒷벽·반닫이
    rect(B.x0, H, B.z0, B.z1)];                                       // 사랑채 방
  const meBlocked = (x, z, m = 0) => outside(x, z, m) || hit(meObs, x, z, m);
  const inR = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
  function meHeight(x, z) {
    if (inR(x, z, rect(A.x0, A.x1, A.z0, A.z1 + .55)) || inR(x, z, rect(B.x0 - .55, B.x1, B.z0, B.z1))) return .85;   // 마루
    if (inR(x, z, rect(A.x0 - .7, A.x1 + .7, -H, A.z1 + .8)) || inR(x, z, rect(B.x0 - .8, H, B.z0 - .7, B.z1 + .7))) return .45; // 기단
    if (inR(x, z, rect(-1.8, -.2, A.z1 + .8, A.z1 + 1.5)) || inR(x, z, rect(B.x0 - 1.5, B.x0 - .8, .8, 2.2))) return .3;           // 섬돌
    if (Math.hypot(x - bed.x, z - bed.z) < bed.r) return bed.h;
    return 0;
  }
  const heightAt = (x, z) => Math.hypot(x - bed.x, z - bed.z) < bed.r ? bed.h : 0;

  // 높은 곳 (고양이) — at = 뛰어오를 마당 자리
  const perches = [
    { x:-8, z:-7.05, h:.85, at:{ x:-8, z:-5.6 } },                    // 안채 툇마루
    { x:4.6, z:-7.05, h:.85, at:{ x:4.6, z:-5.6 } },
    { x:8.05, z:-1, h:.85, at:{ x:6.6, z:-1 } },                       // 사랑채 툇마루
    { x:-H, z:5, h:1.68, at:{ x:-12.9, z:5 } },                        // 왼쪽 담장 위
    { x:5.5, z:H, h:1.68, at:{ x:5.5, z:12.9 } },                      // 앞 담장 위
    { x:-10.3, z:-.6, h:.35 + .86 * .75 + .05, at:{ x:-8.9, z:-.6 } }, // 장독 뚜껑
    { x:-5.1, z:6.1, h:.5, at:{ x:-5.1, z:7.9 } },                     // 평상
  ].map(p => ({ ...p, by:null }));

  // 처마 밑 숨는 자리 — 겁 많은 아이·아기 고양이가 그늘로 쏙. face = 마당 쪽을 보는 방향
  const hideSpots = [
    { x:-9.2, z:-6.05, face:0 }, { x:-6.6, z:-6.05, face:0 }, { x:4.0, z:-6.05, face:.2 }, { x:5.9, z:-6.05, face:-.2 },
    { x:6.95, z:-2.7, face:-Math.PI / 2 }, { x:6.95, z:4.9, face:-Math.PI / 2 },
  ].map(s => ({ ...s, by:null }));

  return {
    space:{ bounds:{ x0:-H + .6, x1:H - .6, z0:-H + .6, z1:H - .6 }, blocked, heightAt, bed, perches,
      bowl:{ x:bowlAt.x, z:bowlAt.z + .35 }, size:H },
    meBlocked, meHeight, hideSpots, drawCalls, backdrop,
    stations:{ food:{ x:SK.x, z:SK.z }, water:{ x:W.x, z:W.z } },
    bowls:{ food:{ x:bowlAt.x - .35, z:bowlAt.z }, water:{ x:bowlAt.x + .35, z:bowlAt.z } },
  };
}
