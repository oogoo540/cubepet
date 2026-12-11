// 도형 헬퍼 — 단위 상자 하나를 scale로 늘려 재사용하고, 재질은 색별로 캐시한다 (메모리 절약)
import * as THREE from 'three';

const mats = {};
export const mat = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color:c }));
const unit = new THREE.BoxGeometry(1, 1, 1);

export function box(w, h, d, c, x, y, z, parent) {
  const m = new THREE.Mesh(unit, mat(c));
  m.scale.set(w, h, d); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}

export function cyl(r, h, c, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), mat(c));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}

export function canvasTex(draw, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const rand = (a, b) => a + Math.random() * (b - a);
