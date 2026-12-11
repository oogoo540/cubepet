// 상태값 엔진 — 에너지·배고픔·목마름·심심함·마음 (데이터.md 5번).
// 화면에 숫자로 보여주지 않는다. behavior.js가 mods()를 읽어서 행동으로만 드러낸다.
const KEY = 'petsticker.needs.v1';
const HOUR = 3600e3, MAX_AWAY_H = 72;
const START = { energy:80, hunger:20, thirst:20, boredom:20, heart:70 };
const clamp = v => Math.max(0, Math.min(100, v));

// 배고프면 기운이 안 찬다 — 에너지 최대치
export const energyCap = n => n.hunger > 50 ? clamp(100 - (n.hunger - 50) * 2) : 100;

function loadStore() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}

export function createNeeds(pets, { skipHours = 0 } = {}) {
  const store = loadStore() || { lastSeen:Date.now(), pets:{} };
  for (const p of pets) {
    const id = p.spec.id || p.spec.name;
    p.needs = { ...START, ...(store.pets[id] || {}) };
    p.needsId = id;
    p.careAt = 0;
  }
  const bored = p => (p.spec.traits || []).some(t => t === 'active' || t === 'prankster') ? 1.5 : 1;

  // 자리 비운 시간을 한 번에 반영한다
  function applyAway(hours) {
    const h = Math.min(hours, MAX_AWAY_H);
    if (h <= 0) return;
    for (const p of pets) {
      const n = p.needs;
      // 배고픔·목마름이 60을 넘은 뒤의 시간만큼 마음이 줄어든다
      const to60 = Math.max(0, Math.min((60 - n.hunger) / 7, (60 - n.thirst) / 8));
      const overH = Math.max(0, h - to60);
      n.hunger = clamp(n.hunger + 7 * h);
      n.thirst = clamp(n.thirst + 8 * h);
      n.boredom = clamp(n.boredom + 5 * h * bored(p));
      n.heart = clamp(n.heart - 4 * overH - Math.max(0, h - 24));
      n.energy = Math.min(energyCap(n), clamp(n.energy + 30 * h));   // 비운 동안은 쉬었다고 본다
    }
  }

  let resetting = false;
  function save() {
    if (resetting) return;
    const out = { lastSeen:Date.now(), pets:{} };
    for (const p of pets) out.pets[p.needsId] = Object.fromEntries(Object.entries(p.needs).map(([k, v]) => [k, Math.round(v * 10) / 10]));
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* 저장 못 해도 화면은 그대로 */ }
  }

  // 처음 열 때 + 다른 탭에서 돌아올 때 지난 시간을 반영
  applyAway((Date.now() - store.lastSeen) / HOUR + skipHours);
  let hiddenAt = null;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); save(); }
    else if (hiddenAt) { applyAway((Date.now() - hiddenAt) / HOUR); hiddenAt = null; }
  });
  addEventListener('pagehide', save);
  setInterval(save, 10e3);

  // 매 프레임: 지금 하는 행동에 따라 에너지가 오르내리고, 배고픔 등은 실제 시간만큼 오른다
  function tick(p, dt) {
    const n = p.needs, m = dt / 60, h = dt / 3600;
    const run = p.mode === 'run', walk = p.mode === 'walk';   // 공 쫓기도 run
    const dE = run ? -6 : walk ? -2 : p.mode === 'sleep' ? 4 : (p.mode === 'sit' || p.mode === 'lie') ? 1 : .3;
    n.energy = Math.min(energyCap(n), clamp(n.energy + dE * m));
    n.hunger = clamp(n.hunger + 7 * h + (run ? .3 * m : 0));
    n.thirst = clamp(n.thirst + 8 * h + (run ? .4 * m : 0));
    n.boredom = clamp(n.boredom + 5 * h * bored(p));
    if (Math.max(n.hunger, n.thirst) > 60) n.heart = clamp(n.heart - 4 * h);
  }

  // 누르기·쓰다듬기 같은 돌봄 — 마음은 한 번에 많이 안 오른다 (같은 아이 5초에 한 번)
  function care(p) {
    const n = p.needs, now = performance.now();
    n.boredom = clamp(n.boredom - 8);
    if (now - p.careAt > 5e3) { n.heart = clamp(n.heart + 3); p.careAt = now; }
  }

  // 행동 배수 — behavior.js가 다음 행동을 고를 때 곱한다
  function mods(p) {
    const n = p.needs, e = n.energy;
    const tired = e < 30, low = e < 50;
    return {
      walk: tired ? .3 : 1,
      run: low ? .15 : 1,
      sleep: tired ? 2 : 1,
      lie: tired ? 3 : low ? 1 : .2,                         // 깬 채로 엎드려 있기
      waitBowl: Math.max(n.hunger, n.thirst) > 60 ? 3 : 0,    // 빈 밥그릇 앞에서 기다림
      speed: .5 + e / 200,
      wag: tired ? .15 : .4 + e / 170,
    };
  }

  // 개발 확인용: 콘솔에서 __needs.skip(24) 하면 24시간 지난 것처럼
  window.__needs = { skip:h => applyAway(h), save, reset:() => { resetting = true; try { localStorage.removeItem(KEY); } catch {} location.reload(); } };

  return { tick, care, mods, save };
}
