// 데이터.md를 코드로 옮긴 표 — 부품 값, 견종 31, 고양이 15, 성격 12.
// 견종은 '부품 기본값 묶음'일 뿐이다. breedSpec()으로 펼친 뒤 사용자가 하나씩 바꾼다.

export const PARTS = {
  kind:    ['dog', 'cat'],
  age:     ['baby', 'adult', 'senior'],
  size:    ['xs', 's', 'm', 'l'],
  legs:    ['short', 'normal', 'long'],
  bodyLen: ['normal', 'long'],
  ear:     ['up', 'big', 'fold', 'drop', 'bat', 'butterfly', 'cat', 'scottish'],
  tail:    ['curl', 'stub', 'plume', 'thin', 'long', 'bushy'],
  coat:    ['short', 'curly', 'long', 'fluffy'],
  face:    ['normal', 'flat', 'long'],
  marks:   ['mask', 'blaze', 'cheeks', 'socks', 'chest', 'saddle', 'spots', 'stripes', 'tuxedo', 'calico', 'pointed'],
  deco:    ['none', 'bow', 'scarf', 'collar'],
  eyes:    ['round', 'big', 'small', 'almond', 'sleepy'],
  eyeGap:  ['narrow', 'normal', 'wide'],
  blush:   ['none', 'pink', 'big', 'dot'],
  mouth:   ['none', 'smile', 'tongue', 'w'],
  brows:   ['none', 'dots'],
};

// 화면에 보일 이름
export const PART_NAMES = {
  kind:    { dog:'강아지', cat:'고양이' },
  age:     { baby:'아기', adult:'어른', senior:'노견·노묘' },
  size:    { xs:'아주 작게', s:'작게', m:'보통', l:'크게' },
  legs:    { short:'짧은 다리', normal:'보통 다리', long:'긴 다리' },
  bodyLen: { normal:'보통 몸', long:'긴 몸' },
  ear:     { up:'선 귀', big:'큰 선 귀', fold:'접힌 귀', drop:'늘어진 귀', bat:'박쥐 귀', butterfly:'나비 귀', cat:'고양이 귀', scottish:'접힌 고양이 귀' },
  tail:    { curl:'말린 꼬리', stub:'짧은 꼬리', plume:'복슬 꼬리', thin:'가는 꼬리', long:'긴 꼬리', bushy:'풍성한 꼬리' },
  coat:    { short:'매끈한 털', curly:'곱슬 털', long:'긴 털', fluffy:'보송한 털' },
  face:    { normal:'보통 얼굴', flat:'납작 얼굴', long:'긴 주둥이' },
  marks:   { mask:'마스크', blaze:'이마 줄', cheeks:'볼', socks:'양말', chest:'가슴', saddle:'등 덮개', spots:'점박이', stripes:'줄무늬', tuxedo:'턱시도', calico:'삼색', pointed:'포인트' },
  deco:    { none:'없음', bow:'리본', scarf:'스카프', collar:'목걸이' },
  eyes:    { round:'동글 눈', big:'큰 눈망울', small:'점눈', almond:'아몬드 눈', sleepy:'졸린 눈' },
  eyeGap:  { narrow:'눈 가깝게', normal:'눈 보통', wide:'눈 멀게' },
  blush:   { none:'볼 없음', pink:'연지', big:'큰 볼', dot:'점 볼' },
  mouth:   { none:'입 없음', smile:'웃는 입', tongue:'혀 메롱', w:'ω 입' },
  brows:   { none:'눈썹 없음', dots:'점 눈썹' },
};

// 성격 12가지 — walk/sit/sleep는 행동 빈도 배수, speed는 걷는 속도 배수 (A3에서 사용)
export const PERSONALITIES = {
  active:    { name:'활발함',     walk:2,   sit:0.5, sleep:0.5, speed:1.4 },
  sleepy:    { name:'잠꾸러기',   walk:0.5, sit:1,   sleep:3,   speed:0.8 },
  shy:       { name:'겁쟁이',     walk:0.8, sit:1,   sleep:1,   speed:1 },
  sweet:     { name:'애교쟁이',   walk:1,   sit:1,   sleep:1,   speed:1 },
  aloof:     { name:'새침함',     walk:1,   sit:1.5, sleep:1,   speed:1 },
  foodie:    { name:'먹보',       walk:1,   sit:1,   sleep:1,   speed:1 },
  curious:   { name:'호기심쟁이', walk:1.3, sit:1,   sleep:0.8, speed:1 },
  boss:      { name:'대장',       walk:1,   sit:1.5, sleep:1,   speed:1 },
  gentle:    { name:'다정함',     walk:1,   sit:1,   sleep:1,   speed:1 },
  prankster: { name:'장난꾸러기', walk:1.5, sit:0.7, sleep:0.7, speed:1.2 },
  mellow:    { name:'느긋함',     walk:0.6, sit:1.5, sleep:1.3, speed:0.7 },
  chatty:    { name:'수다쟁이',   walk:1,   sit:1,   sleep:1,   speed:1 },
  smart:     { name:'똑똑이',     walk:1,   sit:1,   sleep:1,   speed:1 },   // 배고프면 밥그릇 앞에서 짖어 알림
  stubborn:  { name:'고집쟁이',   walk:1,   sit:1.2, sleep:1,   speed:1 },   // 말 안 듣는 개: 눌러도 하트 없음
};

// 나이 — 행동 배수 (성격 배수에 곱함). jump는 점프력 배수 (F6에서 사용)
export const AGES = {
  baby:   { walk:1.2, sit:1, sleep:1.6, speed:.8, jump:.6 },
  adult:  { walk:1,   sit:1, sleep:1,   speed:1,  jump:1 },
  senior: { walk:.6,  sit:1.2, sleep:1.8, speed:.7, jump:.6 },
};

// 한 줄 = [id, 이름, 체형, 다리, 몸길이, 귀, 꼬리, 털, 얼굴, 무늬, [c1 주색, c2 보조색, c3 무늬색], 추천 성격, 추가 조정]
// 추가 조정(tweaks): earScale 귀 크기, tailThick 꼬리 굵기, beard 수염·눈썹, roundHead 동그란 머리,
//                   earTip 귀 끝 색, earTuft 귀 끝 털, chubby 통통한 볼, eye 눈 색
const D = (id, name, size, legs, bodyLen, ear, tail, coat, face, marks, colors, traits, tweaks = {}) =>
  ({ id, name, kind:'dog', size, legs, bodyLen, ear, tail, coat, face, marks, colors, traits, tweaks });
const C = (id, name, size, legs, ear, tail, coat, face, marks, colors, traits, tweaks = {}) =>
  ({ id, name, kind:'cat', size, legs, bodyLen:'normal', ear, tail, coat, face, marks, colors, traits, tweaks });

export const DOG_BREEDS = [
  D('mix', '믹스견', 's', 'normal', 'normal', 'fold', 'curl', 'short', 'normal', [], ['#C9965E', '#F1DDBF', '#7A5235'], []),
  D('maltese', '말티즈', 's', 'normal', 'normal', 'fold', 'plume', 'long', 'normal', [], ['#FBF8F3', '#FFFFFF', '#EFE5D7'], ['sweet', 'aloof']),
  D('poodle', '푸들', 'm', 'normal', 'normal', 'fold', 'plume', 'curly', 'long', [], ['#B9784A', '#D29A6B', '#8A5634'], ['smart', 'sweet']),
  D('pomeranian', '포메라니안', 'xs', 'short', 'normal', 'up', 'bushy', 'fluffy', 'normal', [], ['#EE9F4E', '#F8D5A6', '#C9782E'], ['active', 'chatty'], { fluff:2 }),
  D('bichon', '비숑 프리제', 's', 'normal', 'normal', 'fold', 'plume', 'fluffy', 'normal', [], ['#FBF9F4', '#FFFFFF', '#EDE4D6'], ['sweet', 'active'], { roundHead:true, fluff:2 }),
  D('shihtzu', '시추', 's', 'short', 'normal', 'fold', 'plume', 'long', 'flat', ['blaze'], ['#B9804F', '#F8F3EA', '#7A5235'], ['mellow', 'sleepy']),
  D('jindo', '진돗개', 'l', 'normal', 'normal', 'up', 'curl', 'short', 'normal', [], ['#F2E8D5', '#FFF9EE', '#D9B98A'], ['boss', 'aloof'], { scale:1.1 }),
  D('yorkie', '요크셔 테리어', 'xs', 'normal', 'normal', 'up', 'stub', 'long', 'normal', ['saddle'], ['#C98F55', '#E2B887', '#5E6C80'], ['boss', 'chatty'], { scale:0.9 }),
  D('chihuahua', '치와와', 'xs', 'normal', 'normal', 'big', 'thin', 'short', 'normal', [], ['#EBC79A', '#F7E6CC', '#A8774A'], ['shy', 'chatty'], { scale:0.85, headScale:1.15, earScale:1.2 }),
  D('toypoodle', '토이 푸들', 'xs', 'normal', 'normal', 'fold', 'plume', 'curly', 'long', [], ['#C68654', '#DFA57A', '#8A5634'], ['smart', 'sweet']),
  D('corgi', '웰시코기', 'm', 'short', 'long', 'big', 'stub', 'short', 'normal', ['blaze', 'socks', 'chest'], ['#E59A4E', '#FFF6EA', '#B8733F'], ['active', 'foodie'], { stretch:1.1 }),
  D('golden', '골든 리트리버', 'l', 'normal', 'normal', 'fold', 'plume', 'long', 'long', [], ['#E2AD5F', '#F0CB8C', '#B57E3B'], ['gentle', 'foodie'], { scale:1.3 }),
  D('shiba', '시바견', 'm', 'normal', 'normal', 'up', 'curl', 'short', 'normal', ['cheeks', 'chest'], ['#D98E48', '#F7E7CF', '#A8652F'], ['stubborn', 'aloof']),
  D('dachshund', '닥스훈트', 's', 'short', 'long', 'drop', 'thin', 'short', 'long', [], ['#9A5A32', '#B8784A', '#4A2E22'], ['curious', 'prankster'], { stretch:1.5 }),
  D('schnauzer', '미니어처 슈나우저', 's', 'normal', 'normal', 'fold', 'stub', 'short', 'long', [], ['#8E8E93', '#D8D8DA', '#5A5A60'], ['prankster', 'chatty'], { beard:true }),
  D('frenchie', '프렌치 불독', 's', 'short', 'normal', 'bat', 'stub', 'short', 'flat', [], ['#E9D2AE', '#F5E7CF', '#3A3236'], ['mellow', 'sleepy'], { bulk:1.2 }),
  D('beagle', '비글', 'm', 'normal', 'normal', 'drop', 'thin', 'short', 'long', ['saddle'], ['#C9874B', '#FAF5EC', '#2F2B32'], ['prankster', 'foodie']),
  D('spitz', '스피츠', 's', 'normal', 'normal', 'up', 'bushy', 'fluffy', 'normal', [], ['#FBF9F5', '#FFFFFF', '#E8E2D8'], ['active', 'chatty'], { fluff:1.5 }),
  D('labrador', '래브라도 리트리버', 'l', 'normal', 'normal', 'fold', 'thin', 'short', 'long', [], ['#E8C88E', '#F2DAAD', '#B48D52'], ['gentle', 'foodie'], { scale:1.2 }),
  D('coton', '꼬똥 드 툴레아', 's', 'normal', 'normal', 'fold', 'curl', 'fluffy', 'normal', [], ['#FDFBF7', '#FFFFFF', '#EBD9B8'], ['sweet', 'gentle'], { earTip:true, fluff:2 }),
  D('samoyed', '사모예드', 'l', 'normal', 'normal', 'up', 'bushy', 'fluffy', 'normal', [], ['#FCFBF8', '#FFFFFF', '#ECE6DC'], ['gentle', 'active'], { scale:1.25, fluff:2 }),
  D('bordercollie', '보더콜리', 'm', 'normal', 'normal', 'fold', 'plume', 'long', 'long', ['blaze', 'chest', 'socks'], ['#2E2C35', '#F7F5F0', '#2E2C35'], ['smart', 'active'], { scale:1.05 }),
  D('pekingese', '페키니즈', 's', 'short', 'normal', 'fold', 'plume', 'long', 'flat', ['mask'], ['#E3B47B', '#F4D9B0', '#4A3A36'], ['aloof', 'mellow']),
  D('pug', '퍼그', 's', 'normal', 'normal', 'fold', 'curl', 'short', 'flat', ['mask'], ['#E9D0A4', '#F2E0BE', '#2F2A30'], ['mellow', 'foodie'], { earScale:0.65, bulk:1.15 }),
  D('husky', '시베리안 허스키', 'l', 'normal', 'normal', 'up', 'bushy', 'short', 'long', ['mask'], ['#7D8590', '#F6F6F4', '#F6F6F4'], ['prankster', 'chatty'], { eye:'#7FB7E6', scale:1.15 }),
  D('cocker', '코카 스파니엘', 'm', 'normal', 'normal', 'drop', 'stub', 'long', 'long', [], ['#D9A45E', '#ECC386', '#A8743A'], ['prankster', 'gentle'], { earScale:1.25 }),
  D('papillon', '파피용', 'xs', 'normal', 'normal', 'butterfly', 'plume', 'long', 'normal', ['blaze'], ['#B8733F', '#FAF6EF', '#7A4A28'], ['curious', 'active']),
  D('greyhound', '이탈리안 그레이하운드', 's', 'long', 'normal', 'fold', 'thin', 'short', 'long', [], ['#A9A6AE', '#D4D1D6', '#7E7B84'], ['shy', 'sleepy'], { earScale:0.65, bulk:0.8 }),
  D('maltipoo', '말티푸', 's', 'normal', 'normal', 'fold', 'plume', 'curly', 'normal', [], ['#F1D3AE', '#F8E6CF', '#D9AE7E'], ['sweet', 'curious']),
  D('minpin', '미니어처 핀셔', 'xs', 'long', 'normal', 'up', 'stub', 'short', 'long', ['socks', 'cheeks'], ['#2E2A30', '#B86A3A', '#2E2A30'], ['boss', 'active']),
  D('jackrussell', '잭 러셀 테리어', 's', 'normal', 'normal', 'fold', 'stub', 'short', 'normal', ['spots'], ['#FAF6EE', '#FFFFFF', '#B8733F'], ['active', 'prankster'], { earScale:0.65 }),
];

export const CAT_BREEDS = [
  C('ksh_cheese', '코숏 치즈', 'm', 'normal', 'cat', 'long', 'short', 'normal', ['stripes'], ['#F2AA58', '#FFF2DE', '#D9822F'], ['foodie', 'gentle']),
  C('ksh_mackerel', '코숏 고등어', 'm', 'normal', 'cat', 'long', 'short', 'normal', ['stripes'], ['#9A8F7E', '#D8CFC0', '#3E3A36'], ['curious', 'aloof'], { eye:'#B9C95A' }),
  C('ksh_calico', '코숏 삼색', 'm', 'normal', 'cat', 'long', 'short', 'normal', ['calico'], ['#FAF6EF', '#E8964A', '#2E2A30'], ['aloof', 'boss']),
  C('ksh_tuxedo', '코숏 턱시도', 'm', 'normal', 'cat', 'long', 'short', 'normal', ['tuxedo', 'socks'], ['#2E2C35', '#F7F5F0', '#2E2C35'], ['prankster', 'curious'], { eye:'#E9D45A' }),
  C('ksh_black', '코숏 올블랙', 'm', 'normal', 'cat', 'long', 'short', 'normal', [], ['#2A2830', '#3A3740', '#2A2830'], ['aloof', 'mellow'], { eye:'#E9D45A' }),
  C('ksh_white', '코숏 흰냥', 'm', 'normal', 'cat', 'long', 'short', 'normal', [], ['#FBF9F5', '#FFFFFF', '#EDE6DA'], ['shy', 'sweet']),
  C('persian', '페르시안', 'l', 'short', 'cat', 'bushy', 'long', 'flat', [], ['#F7EFE2', '#FFFFFF', '#E6D8C2'], ['mellow', 'sleepy'], { earScale:0.7, eye:'#E8A64A' }),
  C('russianblue', '러시안 블루', 'm', 'normal', 'cat', 'long', 'short', 'normal', [], ['#8E99A8', '#A9B3C0', '#76808E'], ['shy', 'gentle'], { eye:'#7CC46A' }),
  C('british', '브리티시 숏헤어', 'l', 'normal', 'cat', 'long', 'short', 'normal', [], ['#8C96A4', '#A6AFBB', '#76808E'], ['mellow', 'aloof'], { earScale:0.7, tailThick:1.5, chubby:true, eye:'#E8A64A' }),
  C('scottish', '스코티시 폴드', 'm', 'normal', 'scottish', 'long', 'short', 'normal', [], ['#A7A4AA', '#C9C6CC', '#8A878E'], ['mellow', 'sweet'], { tailThick:1.5 }),
  C('munchkin', '먼치킨', 'm', 'short', 'cat', 'long', 'short', 'normal', [], ['#E9C9A0', '#F6E6D0', '#C9A274'], ['active', 'curious']),
  C('siamese', '샴', 'm', 'normal', 'cat', 'thin', 'short', 'long', ['pointed'], ['#F3E6D0', '#F9F0E2', '#5A4234'], ['chatty', 'sweet'], { earScale:1.2, eye:'#6FA8E0' }),
  C('ragdoll', '랙돌', 'l', 'normal', 'cat', 'bushy', 'long', 'normal', ['pointed'], ['#F4EBDD', '#FBF6EE', '#8A7766'], ['gentle', 'mellow'], { eye:'#6FA8E0' }),
  C('norwegian', '노르웨이 숲', 'l', 'normal', 'cat', 'bushy', 'long', 'normal', ['stripes'], ['#A87E55', '#E8D8C0', '#5E4430'], ['boss', 'mellow'], { earTuft:true }),
  C('bengal', '벵갈', 'm', 'normal', 'cat', 'long', 'short', 'normal', ['spots'], ['#D9A860', '#F2DDB6', '#3A2E26'], ['active', 'prankster']),
];

// 얼굴 기본값 — [눈 모양, 눈 사이, 볼, 입, 눈썹, 덤]. 모두 같은 얼굴·같은 연지가 되지 않게 견종마다 다르게.
const FACES = {
  mix:['round', 'normal', 'pink', 'smile'],          maltese:['big', 'normal', 'pink', 'none', 'none', 'tears'],
  poodle:['round', 'narrow', 'none', 'smile'],       pomeranian:['small', 'normal', 'pink', 'tongue'],
  bichon:['big', 'normal', 'big', 'smile'],          shihtzu:['big', 'wide', 'none', 'tongue'],
  jindo:['almond', 'normal', 'none', 'none'],        yorkie:['small', 'normal', 'none', 'smile'],
  chihuahua:['big', 'wide', 'dot', 'none'],          toypoodle:['round', 'narrow', 'pink', 'smile'],
  corgi:['round', 'normal', 'pink', 'smile'],        golden:['round', 'normal', 'none', 'tongue'],
  shiba:['almond', 'normal', 'none', 'smile'],       dachshund:['round', 'normal', 'none', 'none', 'dots'],
  schnauzer:['small', 'normal', 'none', 'none'],     frenchie:['big', 'wide', 'none', 'none'],
  beagle:['big', 'normal', 'none', 'tongue'],        spitz:['small', 'normal', 'pink', 'smile'],
  labrador:['round', 'normal', 'none', 'tongue'],    coton:['round', 'normal', 'pink', 'smile'],
  samoyed:['small', 'normal', 'pink', 'smile'],      bordercollie:['almond', 'normal', 'none', 'tongue'],
  pekingese:['big', 'wide', 'none', 'none'],         pug:['big', 'wide', 'none', 'tongue'],
  husky:['almond', 'normal', 'none', 'none'],        cocker:['big', 'normal', 'pink', 'none'],
  papillon:['round', 'normal', 'dot', 'smile'],      greyhound:['sleepy', 'normal', 'none', 'none'],
  maltipoo:['big', 'normal', 'pink', 'smile'],       minpin:['almond', 'normal', 'none', 'none', 'dots'],
  jackrussell:['round', 'normal', 'none', 'tongue'],
  ksh_cheese:['round', 'normal', 'pink', 'w'],       ksh_mackerel:['almond', 'normal', 'none', 'w'],
  ksh_calico:['almond', 'normal', 'dot', 'w'],       ksh_tuxedo:['round', 'normal', 'none', 'w'],
  ksh_black:['round', 'normal', 'none', 'none'],     ksh_white:['big', 'normal', 'pink', 'w'],
  persian:['sleepy', 'wide', 'none', 'none'],        russianblue:['almond', 'narrow', 'none', 'w'],
  british:['big', 'wide', 'none', 'w'],              scottish:['big', 'wide', 'pink', 'w'],
  munchkin:['big', 'normal', 'pink', 'w'],           siamese:['almond', 'narrow', 'none', 'none'],
  ragdoll:['big', 'normal', 'pink', 'w'],            norwegian:['almond', 'normal', 'none', 'none'],
  bengal:['almond', 'normal', 'none', 'w'],
};

export const ALL_BREEDS = [...DOG_BREEDS, ...CAT_BREEDS];
export const breedById = id => ALL_BREEDS.find(b => b.id === id);

// 견종 → 조립용 부품 값 하나로 펼친다. overrides로 사용자가 바꾼 값을 덮는다.
export function breedSpec(id, overrides = {}) {
  const b = breedById(id);
  if (!b) throw new Error(`모르는 견종: ${id}`);
  const [c1, c2, c3] = b.colors;
  const [eyes, eyeGap, blush, mouth, brows = 'none', extra] = FACES[b.id] || ['round', 'normal', 'pink', 'none'];
  return {
    breed:b.id, kind:b.kind, age:'adult', size:b.size, legs:b.legs, bodyLen:b.bodyLen, ear:b.ear, tail:b.tail,
    coat:b.coat, face:b.face, marks:[...b.marks], c1, c2, c3, eye:b.tweaks.eye || null, deco:'none',
    eyes, eyeGap, blush, mouth, brows,
    tweaks:{ ...b.tweaks, ...(extra ? { [extra]:true } : {}) }, traits:[...b.traits],
    ...overrides,
  };
}
