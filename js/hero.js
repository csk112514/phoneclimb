// 주인공: Quaternius "Hoodie Character"(CC0, Ultimate Modular Men 팩).
// 하체·몸통은 걷기/달리기 애니메이션을 쓰고, 팔은 매 프레임 양손으로 폰을 든 자세로 맞춘다.
import * as THREE from 'three';
import {cloneSkinned} from './assets.js';

export const HERO_SCALE = .9; // 원본 키 약 1.8 → 게임 속 약 1.6

// 옷 색: 밤 배경에서도 눈에 띄게 주황 후드티, 청바지색 반바지
const PAINT = {
  Purple: [0xff8a3d, 0x2a1406], LightBlue: [0x3d5aa8, 0x060a18], White: [0xf2f2f2, 0x141414],
  Skin: [0xe0a878, 0x1c1008], Hair: [0x5a3420, 0x0a0503], Shoe: [0xd8dae2, 0x101012],
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _t = new THREE.Vector3(),
  _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion();
// bone을 돌려서 child 뼈가 target(월드 좌표) 쪽을 향하게 함
function aimBone(bone, child, target) {
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  _q.setFromUnitVectors(_b.sub(_a).normalize(), _t.copy(target).sub(_a).normalize());
  bone.getWorldQuaternion(_wq).premultiply(_q);
  bone.parent.getWorldQuaternion(_pq);
  bone.quaternion.copy(_pq.invert().multiply(_wq));
  bone.updateMatrixWorld(true);
}

export function makeHero(gltf, phoneMats) {
  const root = new THREE.Group();
  const model = cloneSkinned(gltf);
  const mats = new Map();
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.frustumCulled = false;
    const src = o.material, key = (o.name.includes('Feet') && src.name === 'Purple') ? 'Shoe' : src.name;
    if (!mats.has(key)) {
      const m = src.clone(), p = PAINT[key];
      if (p) { m.color.setHex(p[0]); m.emissive.setHex(p[1]); }
      m.roughness = .75; m.metalness = 0;
      mats.set(key, m);
    }
    o.material = mats.get(key);
  });
  model.scale.setScalar(HERO_SCALE);
  root.add(model);

  const bone = n => model.getObjectByName(n);
  const B = {neck: bone('Neck'), head: bone('Head')};
  const arms = ['L', 'R'].map(s => ({s: s === 'L' ? 1 : -1, up: bone('UpperArm' + s), lo: bone('LowerArm' + s), wr: bone('Wrist' + s)}));
  // 애니메이션에 트랙이 없는 뼈는 손으로 돌린 값이 쌓이므로 매 프레임 처음 자세로 되돌린다
  const posed = [B.neck, B.head, ...arms.flatMap(a => [a.up, a.lo, a.wr])], rest = posed.map(b => b.quaternion.clone());

  const mixer = new THREE.AnimationMixer(model);
  const clip = n => THREE.AnimationClip.findByName(gltf.animations, 'CharacterArmature|' + n);
  const act = (n, still) => {
    const a = mixer.clipAction(clip(n).clone(), model); a.play(); a.weight = 0;
    if (still != null) { a.time = still * a.getClip().duration; a.timeScale = 0; }
    return a;
  };
  // 점프·낙하 전용 동작이 없어서 달리기의 한 장면을 멈춰서 쓴다
  const A = {idle: act('Idle'), walk: act('Walk'), run: act('Run'), jump: act('Run', .12), fall: act('Run', .62)};
  A.idle.weight = 1;

  // 양손 사이에 든 폰 (화면은 폰 미니게임 캔버스)
  const phone = new THREE.Mesh(new THREE.BoxGeometry(.095, .175, .013), phoneMats);
  phone.castShadow = true;
  const holder = new THREE.Group();
  holder.add(phone);
  model.add(holder);
  holder.position.set(0, 1.17, .31);
  phone.rotation.x = -1.2;

  const T = {elb: [.19, 1.2, .1], hand: [.065, 1.12, .29], roll: -1.1}; // 팔꿈치·손 목표점(모델 좌표), 손목 비틀기
  let wasG = true, squash = 0;
  const lp = (a, b, k) => a + (b - a) * k;
  function update(dt, sp, ground, vy) {
    const k = Math.min(1, sp / 6.5), f = 1 - Math.exp(-12 * dt);
    if (ground && !wasG && vy < -4) squash = Math.min(1, -vy / 16);
    wasG = ground;
    squash = Math.max(0, squash - dt * 5);
    const tw = {idle: 0, walk: 0, run: 0, jump: 0, fall: 0};
    if (ground) {
      tw.idle = Math.max(0, 1 - k * 2.2);
      tw.walk = Math.max(0, 1 - tw.idle - Math.max(0, k - .6) * 2.5);
      tw.run = 1 - tw.idle - tw.walk;
    } else if (vy > 0) tw.jump = 1; else tw.fall = 1;
    for (const n in A) A[n].weight = lp(A[n].weight, tw[n], f);
    A.walk.timeScale = .8 + k * .7;
    A.run.timeScale = .75 + k * .35;
    posed.forEach((b, i) => b.quaternion.copy(rest[i]));
    mixer.update(dt);
    model.scale.set(HERO_SCALE * (1 + squash * .07), HERO_SCALE * (1 - squash * .1), HERO_SCALE * (1 + squash * .07));
    // 고개를 숙여 폰을 내려다봄
    B.neck.rotateX(.22); B.head.rotateX(.38);
    // 팔: 팔꿈치는 옆구리, 두 손은 가슴 앞 폰으로
    model.updateMatrixWorld(true);
    for (const a of arms) {
      aimBone(a.up, a.lo, model.localToWorld(_t.set(a.s * T.elb[0], T.elb[1], T.elb[2])));
      aimBone(a.lo, a.wr, model.localToWorld(_t.set(a.s * T.hand[0], T.hand[1], T.hand[2])));
      a.wr.rotateY(a.s * T.roll);
    }
  }
  return {root, update, phone, T, holder};
}
