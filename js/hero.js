// 주인공: Kenney Mini Arena 캐릭터(CC0)를 후드티 차림으로 재채색하고
// 하체는 걷기/점프, 팔은 양손으로 폰을 든 동작을 섞어서 쓴다.
import * as THREE from 'three';
import {cloneSkinned, dressHero, pickTracks} from './assets.js';

const LOWER = ['root', 'leg-left', 'leg-right', 'torso', 'head'];
const ARMS = ['arm-left', 'arm-right'];
export const HERO_SCALE = 1.9;

export function makeHero(gltf, phoneMats) {
  const root = new THREE.Group();
  const model = cloneSkinned(gltf);
  dressHero(model);
  model.scale.setScalar(HERO_SCALE);
  root.add(model);

  const bone = n => { let b = null; model.traverse(o => { if (o.isBone && o.name === n && !b) b = o; }); return b; };
  const headB = bone('head'), torsoB = bone('torso');
  const headRest = headB.quaternion.clone();

  const mixer = new THREE.AnimationMixer(model);
  const clip = n => THREE.AnimationClip.findByName(gltf.animations, n);
  const act = n => { const a = mixer.clipAction(pickTracks(clip(n), LOWER, n + '-lower')); a.play(); a.weight = 0; return a; };
  const A = {idle: act('idle'), walk: act('walk'), jump: act('jump'), fall: act('fall')};
  A.idle.weight = 1;
  A.jump.setLoop(THREE.LoopOnce);
  A.jump.clampWhenFinished = true;
  mixer.clipAction(pickTracks(clip('holding-both'), ARMS, 'hold-arms')).play();

  // 양손 사이에 든 폰 (화면은 폰 미니게임 캔버스)
  const phone = new THREE.Mesh(new THREE.BoxGeometry(.17, .28, .03), phoneMats);
  phone.castShadow = true;
  const holder = new THREE.Group();
  holder.scale.setScalar(1 / HERO_SCALE);
  holder.position.set(0, .1, .23);
  phone.rotation.x = -.9;
  holder.add(phone);
  torsoB.add(holder);

  let wasG = true, squash = 0;
  const lp = (a, b, k) => a + (b - a) * k;
  function update(dt, sp, ground, vy) {
    const k = Math.min(1, sp / 6.5), f = 1 - Math.exp(-12 * dt);
    if (ground && !wasG && vy < -4) squash = Math.min(1, -vy / 16);
    if (!ground && wasG && vy > 0) A.jump.reset().play();
    wasG = ground;
    squash = Math.max(0, squash - dt * 5);
    const tw = {idle: 0, walk: 0, jump: 0, fall: 0};
    if (ground) { tw.idle = 1 - k; tw.walk = k; } else if (vy > 0) tw.jump = 1; else tw.fall = 1;
    for (const n in A) A[n].weight = lp(A[n].weight, tw[n], f);
    A.walk.timeScale = .7 + k * .6;
    headB.quaternion.copy(headRest);
    mixer.update(dt);
    headB.rotateX(.4); // 폰을 내려다보는 고개
    model.scale.set(HERO_SCALE * (1 + squash * .07), HERO_SCALE * (1 - squash * .1), HERO_SCALE * (1 + squash * .07));
  }
  return {root, update, phone};
}
