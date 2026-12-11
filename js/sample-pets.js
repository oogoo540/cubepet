// 샘플 아이들 7마리 — 저장 기능(C1)이 생기면 IndexedDB의 아이들로 바뀐다.
// 성격·나이를 골고루 넣어서 행동 차이가 눈에 보이게 했다.
import { breedSpec } from './data.js';

export const SAMPLE_PETS = [
  breedSpec('shiba',      { name:'콩이',   pos:[1.6, 1.8] }),                                          // 새침함·대장
  breedSpec('bordercollie', { name:'보리',   pos:[-2.6, -1.2] }),                                         // 똑똑이: 배고프면 밥그릇 앞에서 짖음
  breedSpec('corgi',      { name:'버터',   pos:[-1.4, 1.4], traits:['active', 'prankster'] }),          // 우다다 담당
  breedSpec('maltese',    { name:'솜이',   pos:[2.9, -1.0], deco:'bow' }),                              // 애교쟁이·새침함
  breedSpec('shihtzu',    { name:'몽이',   pos:[-3.0, 1.5], age:'senior', traits:['sleepy', 'mellow'] }), // 잠꾸러기 노견
  breedSpec('pomeranian', { name:'콩알',   pos:[0.8, 0.2], age:'baby', traits:['chatty', 'curious'] }),  // 수다쟁이 아기
  breedSpec('ksh_cheese', { name:'치즈',   pos:[-2.6, -1.6] }),                                         // 먹보·다정함
  breedSpec('ksh_tuxedo', { name:'오레오', pos:[0.3, -1.8] }),                                          // 장난꾸러기·호기심쟁이
];
