// 3D 모델 불러오기 (Kenney·Quaternius CC0 에셋, CREDITS.md 참고)
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const BASE = 'assets/models/';
const FILES = {
  hero: 'arena/character-soldier.glb',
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
    // 완전 무광 재질은 찰흙처럼 보여서 살짝 반질하게
    out[k].scene.traverse(m => { if (m.isMesh && m.material.roughness > .55) m.material.roughness = .55; });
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

// 캐릭터 재채색: 텍스처 팔레트 색을 정점 색으로 옮긴 뒤
// 뼈(부위)별로 후드티·바지·운동화·머리카락 색으로 바꾼다.
// 원본 투구의 깃털 장식은 지운다.
export function dressHero(root) {
  const lum = c => c.r * .3 + c.g * .59 + c.b * .11;
  const C = {
    hood: new THREE.Color(0xffa24d), hoodD: new THREE.Color(0xf08a3a),
    pants: new THREE.Color(0x4f66b0), shoe: new THREE.Color(0xffffff),
    hair: new THREE.Color(0x7a5238),
  };
  let tex = null;
  root.traverse(o => { if (o.isSkinnedMesh && o.material.map) tex = o.material.map; });
  if (!tex) return;
  const img = tex.image, cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, cv.width, cv.height).data;
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7, emissive: 0x3a2a1c});
  root.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const geo = o.geometry, uv = geo.attributes.uv, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight,
      pos = geo.attributes.position, n = pos.count, bones = o.skeleton.bones.map(b => b.name);
    const col = new Float32Array(n * 3), drop = new Uint8Array(n), c = new THREE.Color(), t = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let bi = 0, bw = -1;
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
      const u = Math.min(cv.width - 1, Math.max(0, uv.getX(i) * cv.width | 0));
      const v = Math.min(cv.height - 1, Math.max(0, uv.getY(i) * cv.height | 0));
      const j = (v * cv.width + u) * 4;
      c.setRGB(px[j] / 255, px[j + 1] / 255, px[j + 2] / 255, THREE.SRGBColorSpace);
      const bone = bones[bi], y = pos.getY(i), ux = uv.getX(i);
      const skin = ux < .2 || ux > .8, armor = ux > .55 && ux < .65, red = ux > .68 && ux < .76, dark = ux > .18 && ux < .26;
      const shade = k => t.copy(k).multiplyScalar(Math.min(1.2, .85 + lum(c) * .35));
      if (bone === 'head') {
        if (red || (armor && y > .68)) drop[i] = 1; // 투구 장식 제거
        else if (ux > .8 && ux < .9 && y > .49 && y < .52) c.copy(C.hair); // 눈썹
        else if (armor) c.copy(shade(C.hair));
      } else if (bone === 'torso') {
        if (red) c.copy(shade(C.pants));
        else if (!(skin && y > .25)) c.copy(shade(C.hood));
      } else if (bone.startsWith('arm')) {
        if (armor && y < .25) c.copy(C.hoodD);
        else if (!(skin && y < .235)) c.copy(shade(C.hood));
      } else if (bone.startsWith('leg')) {
        c.copy(y < .045 ? C.shoe : shade(C.pants));
      }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (geo.index) {
      const idx = geo.index.array;
      for (let f = 0; f < idx.length; f += 3)
        if (drop[idx[f]] || drop[idx[f + 1]] || drop[idx[f + 2]]) idx[f] = idx[f + 1] = idx[f + 2] = 0;
      geo.index.needsUpdate = true;
    }
    o.material = mat;
    o.castShadow = true;
  });
}

// 애니메이션 클립에서 특정 뼈 트랙만 남김 (하체는 걷기, 팔은 폰 들기)
export function pickTracks(clip, bones, name) {
  const tracks = clip.tracks.filter(t => bones.some(b => t.name.startsWith(b + '.')));
  return new THREE.AnimationClip(name || clip.name, clip.duration, tracks);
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
