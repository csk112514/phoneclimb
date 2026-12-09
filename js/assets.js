// 3D 모델 불러오기 (Kenney·Quaternius CC0 에셋, CREDITS.md 참고)
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const BASE = 'assets/models/';
const FILES = {
  hero: 'quaternius/hoodie-character.glb',
  plat: 'platformer/platform.glb',
  platM: 'platformer/platform-medium.glb',
  platF: 'platformer/platform-falling.glb',
  bA: 'city/building-small-a.glb',
  bB: 'city/building-small-b.glb',
  bC: 'city/building-small-c.glb',
  bD: 'city/building-small-d.glb',
  bG: 'city/building-garage.glb',
  truckR: 'racing/vehicle-truck-red.glb',
  truckG: 'racing/vehicle-truck-green.glb',
  truckP: 'racing/vehicle-truck-purple.glb',
  truckY: 'racing/vehicle-truck-yellow.glb',
  sA: 'skyline/skyscraper-a.glb',
  sB: 'skyline/skyscraper-b.glb',
  sC: 'skyline/skyscraper-c.glb',
  sD: 'skyline/skyscraper-d.glb',
  sE: 'skyline/skyscraper-e.glb',
  sF: 'skyline/skyscraper-f.glb',
  sG: 'skyline/skyscraper-g.glb',
  ac: 'props/air-conditioner.glb',
};

export async function loadModels(onProgress) {
  const loader = new GLTFLoader();
  const keys = Object.keys(FILES);
  let done = 0;
  const out = {};
  await Promise.all(keys.map(async k => {
    out[k] = await loader.loadAsync(BASE + FILES[k]);
    done++;
    if (onProgress) onProgress(done / keys.length);
  }));
  return out;
}

// 정적인 모델 복제 (그림자 설정 포함)
export function cloneStatic(gltf, {cast = true, receive = true} = {}) {
  const o = gltf.scene.clone(true);
  o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } });
  return o;
}

export const cloneSkinned = gltf => SkeletonUtils.clone(gltf.scene);

// 모델의 모든 재질을 복제하면서 색을 곱함 (발판 구간별 색 구분용)
export function tint(obj, color, extra = {}) {
  const cache = new Map();
  obj.traverse(m => {
    if (!m.isMesh) return;
    const src = m.material;
    if (!cache.has(src)) {
      const c = src.clone();
      c.color.multiply(new THREE.Color(color));
      Object.assign(c, extra);
      cache.set(src, c);
    }
    m.material = cache.get(src);
  });
  return obj;
}

// 팔레트 텍스처의 한 칸(u0~u1, v0~v1, 0~1 비율)을 다른 색으로 칠한 새 텍스처를 모델에 입힘.
// 여러 모델이 같은 팔레트를 쓰면 같은 텍스처를 공유하도록 cache를 넘긴다.
export function repaintSwatch(gltfs, rects, cache = {}) {
  for (const gltf of gltfs) gltf.scene.traverse(m => {
    if (!m.isMesh || !m.material.map) return;
    const src = m.material.map;
    if (!cache.tex) {
      const img = src.image, cv = document.createElement('canvas');
      cv.width = img.width; cv.height = img.height;
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      for (const [u0, v0, u1, v1, col] of rects) { g.fillStyle = col; g.fillRect(u0 * cv.width, v0 * cv.height, (u1 - u0) * cv.width, (v1 - v0) * cv.height); }
      const t = new THREE.CanvasTexture(cv);
      t.flipY = src.flipY; t.colorSpace = src.colorSpace; t.magFilter = src.magFilter; t.minFilter = src.minFilter;
      cache.tex = t;
    }
    m.material = m.material.clone();
    m.material.map = cache.tex;
  });
  return cache.tex;
}
