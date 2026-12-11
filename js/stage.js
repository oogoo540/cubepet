// 렌더러 / 카메라 / 조명 — 정사영(Orthographic) 카메라로 '디오라마' 느낌을 낸다
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createStage() {
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true });
  // 이 PC(내장그래픽) 기준으로 픽셀 비율 상한을 둔다 — 고해상도 화면에서 과부하 방지
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(16, 13, 16);
  function fitCamera() {
    const aspect = innerWidth / innerHeight;
    const view = Math.max(13, 21 / aspect); // 세로로 긴 창에서도 14×14 방 전체가 들어오게
    camera.left = -view * aspect / 2; camera.right = view * aspect / 2;
    camera.top = view / 2; camera.bottom = -view / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }
  fitCamera(); addEventListener('resize', fitCamera);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.9, 0);
  controls.enablePan = false; controls.enableDamping = true;
  // 열린 두 면 쪽에서만 보이게 회전 범위를 막는다 — 벽 뒤로 돌아가면 방이 안 보인다
  controls.minAzimuthAngle = 0.12; controls.maxAzimuthAngle = Math.PI / 2 - 0.12;
  controls.minPolarAngle = 0.55; controls.maxPolarAngle = 1.2;
  controls.minZoom = 0.8; controls.maxZoom = 2.4;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xfff4e6, 0xb7a48d, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.3);
  sun.position.set(8, 13, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left:-11, right:11, top:11, bottom:-11, near:1, far:40 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  return { renderer, scene, camera, controls };
}
