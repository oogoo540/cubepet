// 큐브 펫 조립기 — 부품 값(데이터.md)으로 상자를 조립한다.
// spec 예: breedSpec('shiba', { c1:'#..', deco:'scarf' })  →  makePet(spec, seed)
import * as THREE from 'three';
import { box, rand } from './shapes.js';

// 체형별 기본 치수 (디자인.md 3번 표 범위 안). hs = 머리 크기, lw = 다리 굵기
const SIZE = {
  dog: { xs:{ w:.42, h:.38, l:.60, hs:.52, lw:.11 }, s:{ w:.46, h:.42, l:.68, hs:.55, lw:.12 },
         m:{ w:.52, h:.46, l:.82, hs:.58, lw:.14 },  l:{ w:.58, h:.50, l:.92, hs:.62, lw:.15 } },
  cat: { xs:{ w:.36, h:.32, l:.62, hs:.42, lw:.09 }, s:{ w:.40, h:.36, l:.70, hs:.44, lw:.10 },
         m:{ w:.42, h:.38, l:.76, hs:.46, lw:.11 },  l:{ w:.48, h:.42, l:.84, hs:.50, lw:.12 } },
};
const LEG = { short:.17, long:.42, normal:{ xs:.24, s:.27, m:.31, l:.35 } };
const NOSE = { dog:'#2B2530', cat:'#E58C9A' };
// 눈 모양: 폭·높이(머리 대비), 눈꼬리 기울기, 하이라이트 크기(0이면 없음)
const EYE = {
  round:  { w:.13, h:.17, tilt:0,   hl:.045 },
  big:    { w:.18, h:.21, tilt:0,   hl:.06 },
  small:  { w:.09, h:.10, tilt:0,   hl:.03 },
  almond: { w:.16, h:.09, tilt:.22, hl:.03 },
  sleepy: { w:.15, h:.04, tilt:0,   hl:0 },
};
const GAP = { narrow:.2, normal:.25, wide:.31 };
const BLUSH = { pink:[.15, .07], big:[.21, .1], dot:[.08, .07] };   // 폭·높이 (none이면 없음)
const mix = (a, b, k) => { const p = h => [16, 8, 0].map(i => parseInt(h.slice(1), 16) >> i & 255), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const lum = hex => { const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };

// 부품 값 → 실제 치수
export function petDims(spec) {
  const base = SIZE[spec.kind][spec.size] || SIZE[spec.kind].m;
  const t = spec.tweaks || {};
  const d = { ...base };
  d.legH = spec.legs === 'normal' ? LEG.normal[spec.size] : LEG[spec.legs];
  if (spec.kind === 'cat' && spec.legs === 'normal') d.legH = .3;
  if (spec.bodyLen === 'long') d.l *= 1.35;
  d.l *= t.stretch || 1;                                                  // 닥스훈트: 아주 긴 허리
  d.w *= t.bulk || 1;                                                     // 땅땅 / 날씬
  d.fluff = spec.coat === 'fluffy' ? (t.fluff ?? 1) : 0;
  if (d.fluff) {                                                          // 보송: 한 단계(또는 두 단계) 커짐
    const f = d.fluff - 1;
    d.w += .06 + .04 * f; d.h += .05 + .04 * f; d.hs += .04 + .02 * f; d.lw += .025 * f;
  }
  if (t.roundHead) d.hs *= 1.1;
  d.hs *= t.headScale || 1;
  if (spec.age === 'baby') {                                              // 아기: 몸은 작게, 머리는 덜 줄여서 머리가 커 보이게
    for (const key of ['w', 'h', 'l', 'lw']) d[key] *= .75;
    d.legH *= .8; d.hs *= .9;
  }
  const k = t.scale || 1;                                                 // 전체 크기
  for (const key of ['w', 'h', 'l', 'hs', 'lw', 'legH']) d[key] *= k;
  d.headW = d.hs * (t.chubby ? 1.22 : 1.05);
  return d;
}

// 걷는 속도: 다리 길이와 체형으로 정한다 (성격 배수는 behavior에서 곱함)
function baseSpeed(spec) {
  const k = { short:.9, normal:1.1, long:1.35 }[spec.legs] || 1;
  return k * ({ xs:.85, s:.95, m:1, l:1.05 }[spec.size] || 1);
}

export function makePet(spec, seed = 0) {
  const s = spec, t = s.tweaks || {}, marks = new Set(s.marks || []);
  const { w, h, l, hs, lw, legH, headW, fluff } = petDims(s);
  const c1 = s.c1, c2 = s.c2 || s.c1, c3 = s.c3 || c2;
  const isCat = s.kind === 'cat';
  const pointed = marks.has('pointed'), calico = marks.has('calico');
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);

  // ---------- 몸통 ----------
  const bodyY = legH + h / 2;
  box(w, h, l, c1, 0, bodyY, 0, rig);
  if (marks.has('chest') || marks.has('tuxedo')) box(w * .72, h * .72, .04, c2, 0, legH + h * .42, l / 2 + .02, rig);
  if (marks.has('saddle')) box(w + .02, h * .4, l * .72, c3, 0, legH + h * .82, -l * .06, rig);
  if (marks.has('stripes')) for (let i = 0; i < 3; i++) box(w + .02, h * .45, .07, c3, 0, legH + h * .68, -l / 2 + l * (.22 + i * .22), rig);
  if (marks.has('spots')) {
    box(w * .32, .02, l * .2, c3, -w * .15, legH + h + .01, l * .15, rig);
    box(w * .28, .02, l * .18, c3, w * .18, legH + h + .01, -l * .22, rig);
    box(.02, h * .3, l * .18, c3, -w / 2 - .01, bodyY, l * .08, rig);
    box(.02, h * .28, l * .16, c3, w / 2 + .01, bodyY + h * .1, -l * .18, rig);
  }
  if (calico) {
    box(w * .6, h * .5, l * .45, c2, -w * .21, legH + h * .76, -l * .22, rig);
    box(w * .5, h * .45, l * .3, c3, w * .26, legH + h * .79, l * .2, rig);
  }
  if (fluff) box(w + .1 * fluff, h * (.65 + .15 * fluff), .2 + .06 * fluff, c1, 0, legH + h * .62, l / 2 - .04, rig); // 목 둘레 털
  if (fluff >= 2) [-.3, .05, .32].forEach((z, i) =>                                                  // 구름 같은 몸
    box(w + .08, h * (.55 + (i % 2) * .12), l * .3, c1, 0, legH + h * (.52 + (i % 2) * .08), z * l, rig));
  if (s.coat === 'long') { const sh = legH * .55; box(w + .06, sh, l * .86, c1, 0, legH - sh / 2 + .05, 0, rig); } // 아래로 처진 털
  if (s.coat === 'curly') [[-.12, .2], [.12, -.05], [-.08, -.28], [.1, .3]].forEach(([x, z]) =>
    box(w * .34, .07, l * .22, c1, x * w * 2, legH + h + .03, z * l, rig));                             // 울퉁불퉁

  // ---------- 머리 ----------
  const head = new THREE.Group(), headY = legH + h + hs * .22;
  head.position.set(0, headY, l / 2 + hs * .12); rig.add(head);
  box(headW, hs, hs, c1, 0, 0, 0, head);
  const F = hs * .51; // 얼굴 앞면
  if (fluff >= 2) {   // 머리 둘레 갈기 — 얼굴 뒤에 한 겹 더 큰 상자를 둬서 테두리만 보송하게 보인다
    box(headW * 1.2, hs * 1.14, hs * .62, c1, 0, hs * .02, -hs * .2, head);
    box(headW * 1.05, hs * .5, hs * .5, c1, 0, -hs * .42, -hs * .12, head);
  }
  if (s.coat === 'curly' || t.roundHead) box(headW * .7, hs * .16, hs * .7, c1, 0, hs * .55, -hs * .05, head); // 정수리 털
  if (calico) box(headW * .5, hs * .32, hs * 1.02, c2, -headW * .26, hs * .35, 0, head);
  if (marks.has('stripes')) [-1, 0, 1].forEach(i => box(hs * .07, hs * .2, .02, c3, i * hs * .12, hs * .34, F, head));
  if (marks.has('mask')) box(headW * .9, hs * .5, .02, c3, 0, -hs * .02, hs * .505, head);
  if (pointed) box(headW * .66, hs * .62, .02, c3, 0, -hs * .1, hs * .505, head);
  if (marks.has('blaze') || marks.has('tuxedo')) box(hs * .26, hs * .55, .02, c2, 0, -hs * .1, F, head);
  if (marks.has('cheeks')) [-1, 1].forEach(sx => box(hs * .22, hs * .24, .02, c2, sx * hs * .36, -hs * .2, F, head));

  // 주둥이: 얼굴 종류에 따라 길이(md)와 크기가 달라진다
  const baby = s.age === 'baby', senior = s.age === 'senior';
  let muzC = pointed || marks.has('mask') ? c3 : calico ? c1 : c2;
  if (senior) muzC = mix(muzC, '#E6E3DE', .55);                     // 노견: 주둥이가 하얗게 셈
  const M0 = isCat
    ? { flat:{ w:.46, h:.22, d:.04 }, normal:{ w:.46, h:.24, d:.1 }, long:{ w:.4, h:.24, d:.18 } }[s.face]
    : { flat:{ w:.6, h:.34, d:.1 }, normal:{ w:.56, h:.36, d:.3 }, long:{ w:.48, h:.32, d:.48 } }[s.face];
  const M = baby ? { ...M0, d:M0.d * .7 } : M0;                        // 아기: 짧은 주둥이
  const my = -hs * .24, mz = hs * (.5 + M.d / 2);
  box(hs * M.w, hs * M.h, hs * M.d, muzC, 0, my, mz, head);
  const noseY = my + hs * M.h / 2 - hs * .04, noseZ = hs * (.5 + M.d) + hs * .01;
  if (isCat) box(hs * .13, hs * .09, hs * .06, NOSE.cat, 0, noseY, noseZ, head);
  else box(hs * .2, hs * .13, hs * .08, NOSE.dog, 0, noseY, noseZ, head);
  if (t.beard) {
    box(hs * M.w * 1.05, hs * .22, hs * M.d * .9, c2, 0, my - hs * M.h / 2 - hs * .08, mz, head);   // 수염
    [-1, 1].forEach(sx => box(hs * .22, hs * .06, .04, c2, sx * hs * .25, hs * .2, F + .01, head)); // 눈썹
  }

  // ---------- 얼굴 표정: 눈 모양·눈 사이·볼·입·눈썹 (견종마다 다르게) ----------
  const eyes = [], deco = [];
  const ES = EYE[s.eyes] || EYE.round;
  const ew = hs * ES.w * (baby ? 1.2 : 1), eh = hs * ES.h * (baby ? 1.2 : senior ? .75 : 1), ey = hs * .06;
  const tilt = ES.tilt - (senior ? .1 : 0);                              // 노견: 눈꼬리가 살짝 처짐
  const gap = Math.min(hs * (GAP[s.eyeGap] || GAP.normal), headW / 2 - ew / 2 - hs * .06);
  [-1, 1].forEach(sx => {
    const ex = sx * gap;
    const eye = box(ew, eh, .03, s.eye || '#241F2B', ex, ey, F, head); eye.rotation.z = sx * tilt; eyes.push(eye);
    if (s.eye && s.eyes !== 'sleepy') { const pu = box(ew * .38, eh * .82, .03, '#241F2B', ex, ey, hs * .525, head); pu.rotation.z = sx * tilt; eyes.push(pu); }
    if (ES.hl) {
      eyes.push(box(hs * ES.hl, hs * ES.hl, .03, '#FFFFFF', ex + ew * .22, ey + eh * .22, hs * .535, head));
      if (s.eyes === 'big') eyes.push(box(hs * .03, hs * .03, .03, '#FFFFFF', ex - ew * .2, ey - eh * .22, hs * .535, head)); // 반짝이 2개
    }
    if (senior) deco.push(box(ew * 1.1, hs * .07, .02, mix(c1, '#E6E3DE', .6), ex, ey + eh / 2 + hs * .09, F + .004, head)); // 하얀 눈썹
    if (s.brows === 'dots') deco.push(box(hs * .09, hs * .06, .02, c2, ex, ey + eh / 2 + hs * .08, F + .005, head));
    if (t.tears) deco.push(box(hs * .04, hs * .13, .02, '#C99A78', ex - sx * ew * .3, ey - eh / 2 - hs * .07, F, head));
    const B = BLUSH[s.blush];
    if (B) deco.push(box(hs * B[0], hs * B[1], .02, '#F2A0A8', sx * Math.min(gap + hs * .14, headW / 2 - hs * B[0] / 2), -hs * .1, hs * .525, head));
  });
  eyes.forEach(e => { e.userData.sy = e.scale.y; e.castShadow = false; });

  // 입 — 주둥이 앞면에 붙인다
  const zf = hs * (.5 + M.d) + .012, mouthY = noseY - hs * .13, LINE = '#3A2E34';
  const vee = (cx, len) => [-1, 1].forEach(sx => {
    const b = box(hs * len, hs * .028, .02, LINE, cx + sx * hs * len * .42, mouthY, zf, head); b.rotation.z = sx * .55; deco.push(b);
  });
  if (s.mouth === 'smile') vee(0, .09);
  else if (s.mouth === 'w') { vee(-hs * .045, .05); vee(hs * .045, .05); }
  else if (s.mouth === 'tongue') deco.push(box(hs * .13, hs * .15, hs * .05, '#F07C8C', 0, my - hs * M.h / 2 - hs * .05, zf - hs * .05, head));
  if (isCat) {  // 고양이 수염 — 털색과 대비되는 색
    const wc = lum(c1) > .55 ? '#8A8290' : '#F4F0EA';
    [-1, 1].forEach(sx => [0, 1].forEach(i => {
      const b = box(hs * .3, .012, .012, wc, sx * (hs * M.w / 2 + hs * .1), noseY - hs * (.05 + i * .07), zf - hs * .03, head);
      b.rotation.z = sx * (i ? -.14 : .12); deco.push(b);
    }));
  }
  deco.forEach(d => { d.castShadow = false; });

  // ---------- 귀 ----------
  const es = (t.earScale || 1) * (baby ? .85 : 1);
  const earLong = s.coat === 'long' ? 1.25 : 1;
  [-1, 1].forEach(sx => {
    const ec = pointed ? c3 : calico ? (sx < 0 ? c2 : c3) : c1;
    const inner = s.kind === 'cat' ? '#F3B6B8' : c2;
    const e = new THREE.Group(); head.add(e);
    const hx = headW / 2;
    if (s.ear === 'fold') {
      e.position.set(sx * (hx + hs * .035), hs * .32, -hs * .05);
      const eh = hs * .62 * es * earLong;
      box(hs * .14, eh, hs * .42 * es, ec, 0, -eh * .45, 0, e);
      if (t.earTip) box(hs * .15, eh * .3, hs * .43 * es, c3, 0, -eh * .82, 0, e);
    } else if (s.ear === 'drop') {
      e.position.set(sx * (hx + hs * .02), hs * .3, -hs * .02); e.rotation.z = sx * .08;
      const eh = hs * .85 * es * earLong;
      box(hs * .14, eh, hs * .38, ec, sx * hs * .04, -eh * .45, 0, e);
    } else if (s.ear === 'scottish') {
      e.position.set(sx * hs * .26 * es, hs * .5, hs * .05); e.rotation.x = .5;
      box(hs * .26 * es, hs * .1, hs * .24 * es, ec, 0, hs * .03, 0, e);
    } else {
      // up / big / cat / bat / butterfly — 선 귀 계열: 크기(k)·폭(kw)·벌어짐(rot)만 다르다
      const P = { up:[1, 1, .12], big:[1.35, 1, .28], cat:[.85, 1, .12], bat:[1.2, 1.3, .3], butterfly:[1.3, 1, .55] }[s.ear] || [1, 1, .12];
      const k = P[0] * es, kw = P[1];
      e.position.set(sx * Math.min(hs * .3 * kw, hx - hs * .12), hs * .5, -hs * .08);
      e.rotation.z = -sx * P[2];
      box(hs * .27 * k * kw, hs * .3 * k, hs * .12, ec, 0, hs * .15 * k, 0, e);
      box(hs * .13 * k * kw, hs * .18 * k, .02, pointed ? c3 : inner, 0, hs * .13 * k, hs * .07, e);
      if (t.earTuft) box(hs * .06, hs * .12, hs * .06, c2, 0, hs * .34 * k, 0, e);
    }
  });

  // ---------- 장식 ----------
  const neckY = legH + h - hs * .3, neckZ = l / 2 + hs * .05;
  if (s.deco === 'bow') { box(hs * .34, hs * .14, hs * .1, '#F07A9A', 0, hs * .57, 0, head); box(hs * .1, hs * .16, hs * .12, '#E25B7E', 0, hs * .57, 0, head); }
  if (s.deco === 'scarf') { box(headW * .85, .08, hs * .62, '#E86F5B', 0, neckY, neckZ, rig); box(.1, .16, .04, '#E86F5B', headW * .2, neckY - .08, neckZ + hs * .3, rig); }
  if (s.deco === 'collar') { box(headW * .8, .06, hs * .58, '#5F7FA6', 0, neckY, neckZ, rig); box(.07, .07, .03, '#E8B64C', 0, neckY - .06, neckZ + hs * .3, rig); }

  // ---------- 다리 — 엉덩이/어깨 높이에 축을 둔 그룹 → rotation.x 하나로 걷기·앉기·엎드리기 ----------
  const legs = [], lx = w / 2 - lw / 2 - .02, lz = l / 2 - lw / 2 - .04;
  const sockC = pointed ? c3 : c2;
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
    const p = new THREE.Group(); p.position.set(sx * lx, legH, sz * lz); rig.add(p);
    box(lw, legH, lw, c1, 0, -legH / 2, 0, p);
    if (marks.has('socks') || pointed) box(lw + .012, legH * (pointed ? .5 : .32), lw + .012, sockC, 0, -legH * (pointed ? .75 : .84), 0, p);
    legs.push(p);
  });

  // ---------- 꼬리 — 꼬리 시작점 그룹. 자식은 -z(뒤)로 뻗고, rotation.x가 클수록 위로 선다 ----------
  const tail = new THREE.Group(); tail.position.set(0, legH + h * .78, -l / 2); rig.add(tail);
  const tc = pointed ? c3 : c1, th = t.tailThick || 1;
  let sway = false;
  if (s.tail === 'curl') { box(.15 * th, .3, .15 * th, tc, 0, .13, -.04, tail); box(.15 * th, .15, .28, tc, 0, .3, .05, tail); box(.155 * th, .1, .1, c2, 0, .27, .16, tail); tail.rotation.x = -.15; }
  else if (s.tail === 'stub') box(.16, .14, .12, tc, 0, 0, -.05, tail);
  else if (s.tail === 'thin') { box(.07 * th, .07 * th, .44, tc, 0, 0, -.21, tail); tail.rotation.x = isCat ? .9 : .55; sway = isCat; }
  else if (s.tail === 'long') {
    box(.09 * th, .09 * th, .75, tc, 0, 0, -.37, tail);
    if (marks.has('stripes') || calico) box(.095 * th, .095 * th, .15, c3, 0, 0, -.68, tail);
    tail.rotation.x = .9; sway = true;
  }
  else if (s.tail === 'bushy') {
    if (isCat) { box(.17, .17, .62, tc, 0, 0, -.3, tail); tail.rotation.x = .8; sway = true; }
    else { box(.26, .26, .46, tc, 0, .04, -.2, tail); box(.2, .2, .14, c2, 0, .04, -.46, tail); tail.rotation.x = 1.95; } // 등 위로 말려 올라감
  }
  else { box(.24, .24, .42, tc, 0, .05, -.18, tail); tail.rotation.x = .7; } // plume

  tail.scale.setScalar((t.scale || 1) * (fluff >= 2 ? 1.35 : 1) * (baby ? .75 : 1));      // 꼬리도 몸 크기·털 풍성함을 따라감

  root.rotation.y = rand(0, Math.PI * 2);
  const meshes = [];
  const pet = { spec:s, root, rig, head, headY, legs, tail, tailBase:tail.rotation.x, tailSway:sway, eyes, seed, meshes,
    dim:{ w, h, l, hs, legH }, speed:baseSpeed(s),
    mode:'idle', t:0, dur:rand(.5, 2.5), ph:0, target:null, after:null, blink:rand(1, 4),
    pose:{ y:0, pitch:0, fl:0, bl:0, hy:0, hp:0, eye:1, turn:0, tilt:0 } };
  root.traverse(o => { if (o.isMesh) { o.userData.pet = pet; meshes.push(o); } });
  return pet;
}
