// 나 = 여자 캐릭터 (레고 같은 큐브 비율: 짧은 다리, 넓은 몸통, 큰 머리). 키 약 1.42 기준으로 조립 → 쓰는 쪽에서 scale.
// 낮게 묶은 갈색 머리, 흰 티 + 머스터드 카디건, 청바지, 흰 운동화, 데님 크로스백 — 너무 꾸미지 않은 수수한 차림.
// 팔·다리는 관절(그룹)로 나눠서 걷기·눈 깜빡임을 넣는다.
import * as THREE from 'three';
import { box } from '../js/shapes.js';

export const GIRL_HEIGHT = 1.42;

const C = {
  skin:'#F6D7BE', skinShade:'#EBC4A6', hair:'#5A3E33', hairHi:'#6E4E40', ribbon:'#E8B64C',
  blouse:'#FBF8F2', cardigan:'#E8B64C', cardiganDark:'#D9A53E', skirt:'#F2B5A0', skirtDark:'#E6A48F',
  jeans:'#5F7FA6', jeansDark:'#536F94', shoe:'#FFFFFF', sole:'#D9D2C8', bag:'#5F7FA6', strap:'#4E6C90', eye:'#241F2B', cheek:'#F2A0A8', mouth:'#C46A6A',
};

export function makeGirl() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  // 다리 — 짧고 통통하게 (엉덩이 관절에서 흔들림)
  const legs = [-1, 1].map(s => {
    const g = joint(body, s * .11, .36, 0);
    box(.17, .3, .19, C.jeans, 0, -.15, 0, g);            // 청바지
    box(.18, .06, .23, C.shoe, 0, -.31, .025, g);         // 흰 운동화
    box(.185, .025, .235, C.sole, 0, -.345, .025, g);     // 밑창
    return g;
  });
  // 청바지 윗부분 (엉덩이)
  box(.42, .2, .27, C.jeans, 0, .45, 0, body);
  box(.43, .04, .275, C.jeansDark, 0, .54, 0, body);       // 허리띠 자리
  // 몸통: 블라우스 + 카디건(옆·뒤·앞섶)
  box(.44, .3, .26, C.cardigan, 0, .71, 0, body);
  box(.14, .3, .02, C.blouse, 0, .71, .131, body);         // 앞섶 사이로 보이는 흰 티
  [0, 1, 2].forEach(i => box(.025, .025, .01, C.cardiganDark, -.085, .8 - i * .08, .135, body));   // 단추
  // 크로스백
  const strap = box(.035, .44, .02, C.strap, .02, .72, .14, body); strap.rotation.z = .7;
  box(.16, .13, .07, C.bag, -.2, .52, .1, body); box(.16, .035, .075, C.strap, -.2, .575, .1, body);
  box(.035, .035, .01, C.ribbon, -.2, .55, .14, body);

  // 팔 (어깨 관절)
  const arms = [-1, 1].map(s => {
    const g = joint(body, s * .29, .84, 0);
    box(.13, .28, .15, C.cardigan, 0, -.14, 0, g);
    box(.135, .04, .155, C.cardiganDark, 0, -.3, 0, g);    // 소맷부리
    box(.11, .09, .13, C.skin, 0, -.36, 0, g);             // 손
    return g;
  });

  // 머리 — 크게
  const head = joint(body, 0, .86, 0);
  box(.52, .46, .46, C.skin, 0, .24, 0, head);
  [-1, 1].forEach(s => box(.03, .1, .08, C.skinShade, s * .27, .22, 0, head));       // 귀
  box(.55, .12, .5, C.hair, 0, .49, -.01, head);                                       // 정수리
  box(.4, .02, .3, C.hairHi, .03, .555, 0, head);                                      // 머리 윤기
  box(.55, .42, .1, C.hair, 0, .27, -.23, head);                                       // 뒷머리
  box(.08, .06, .08, '#3A2A23', 0, .1, -.29, head);                                     // 머리 끈
  box(.14, .26, .1, C.hair, 0, -.06, -.29, head);                                      // 낮게 묶은 꽁지머리
  [-1, 1].forEach(s => box(.06, .44, .4, C.hair, s * .275, .26, -.03, head));          // 옆머리
  [-1, 1].forEach(s => box(.06, .18, .06, C.hair, s * .255, .05, .19, head));          // 얼굴 옆 잔머리
  box(.3, .1, .04, C.hair, -.1, .43, .235, head);                                      // 앞머리 (왼쪽이 길게)
  box(.2, .07, .04, C.hair, .15, .45, .235, head);
  // 얼굴
  const eyes = [-1, 1].map(s => {
    const e = box(.065, .095, .01, C.eye, s * .12, .25, .232, head);
    box(.022, .022, .005, '#FFFFFF', s * .12 - .015, .28, .238, head);   // 눈 반짝
    box(.07, .016, .008, C.hair, s * .12, .325, .233, head);              // 눈썹
    return e;
  });
  [-1, 1].forEach(s => box(.05, .025, .008, C.cheek, s * .18, .17, .232, head));
  box(.05, .02, .008, C.mouth, 0, .14, .232, head);

  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, body, legs, arms, head, eyes, phase:0, blink:2 };
}

// 매 프레임: speed = 걷는 빠르기(0이면 서 있음)
export function animateGirl(g, dt, speed, time) {
  const moving = speed > .05;
  g.phase += dt * (moving ? 8 + speed * 2 : 0);
  const sw = moving ? Math.sin(g.phase) * .7 : 0, k = Math.min(1, dt * 12);
  g.legs[0].rotation.x += (sw - g.legs[0].rotation.x) * k;
  g.legs[1].rotation.x += (-sw - g.legs[1].rotation.x) * k;
  g.arms[0].rotation.x += (-sw * .8 - g.arms[0].rotation.x) * k;
  g.arms[1].rotation.x += (sw * .8 - g.arms[1].rotation.x) * k;
  g.body.position.y = moving ? Math.abs(Math.sin(g.phase)) * .04 : Math.sin(time * 1.8) * .005;
  g.head.rotation.z = moving ? 0 : Math.sin(time * .6) * .04;    // 서 있을 땐 고개를 살짝 갸웃
  g.blink -= dt;
  const shut = g.blink < 0;
  g.eyes.forEach(e => { e.scale.y = shut ? .095 * .15 : .095; });
  if (g.blink < -.12) g.blink = 2 + Math.random() * 3;
}
