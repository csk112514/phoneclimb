// Heads Down - 게임 본체
import * as THREE from 'three';
import {loadModels,cloneStatic,tint,repaintSwatch} from './assets.js';
import {makeHero} from './hero.js';
import {drawCard,cardBlob} from './card.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
let MD;
try{MD=await loadModels(k=>{const m=document.getElementById('lmsg');if(m)m.textContent='Loading... '+Math.round(k*100)+'%'})}
catch(e){document.getElementById('lmsg').textContent='Could not load the game files. Please refresh.';throw e}
const $=id=>document.getElementById(id);
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let R=rng(20261208);const RV=rng(777); // R: 먼 도시는 고정 시드, 발판은 buildPlats()가 판마다 다시 시드를 준다
// 데일리: 플레이어 현지 날짜(YYYYMMDD)가 시드. 같은 날이면 모두 같은 탑
const todayKey=()=>{const d=new Date,p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const dayLabel=k=>new Date(k+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
const isTouch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);
const SET={snd:true,vol:.7,bgm:true,fp:false,sens:1,shake:true};
try{Object.assign(SET,JSON.parse(localStorage.getItem('smombie-set')||'{}'))}catch(e){}
const saveSet=()=>{try{localStorage.setItem('smombie-set',JSON.stringify(SET))}catch(e){}};
const ADS=true; // PC 넓은 화면(가로 1280 이상)에서 양옆 광고 자리를 비우고 게임 화면을 가운데로 좁힘

// ---------- 렌더러 / 씬 / 화질 ----------
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
// 톤매핑을 끄고(ACES는 색을 빼서 뿌옇게 보임) 안개를 옅게 해서 또렷한 색감으로
renderer.toneMapping=THREE.NoToneMapping;
renderer.shadowMap.type=THREE.PCFShadowMap;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const FOGC=new THREE.Color(0x2c1f58);scene.fog=new THREE.FogExp2(FOGC,.006);
const cam=new THREE.PerspectiveCamera(62,1,.1,600);
let hq=!isTouch;try{const q=localStorage.getItem('smombie-q2');if(q)hq=q!=='low'}catch(e){}
// 렌더 해상도 상한: 큰 화면에서 픽셀 수가 렉의 주원인이었다 (내장 그래픽).
// 고화질은 약 100만, 저화질은 약 60만 픽셀까지만 그리고, 플레이 중 느리면 resK로 더 낮춘다.
let resK=1;
// PC 넓은 화면 배치: [광고] [16:9 게임 화면] [광고]
// 광고 칸은 표준 크기 160px(160×600), 1920px 이상은 300px(300×600).
// 게임 화면은 16:9로 고정하고, 폰은 전체화면 16:9(1536×864)일 때와 같은 자리·비율이 되도록 게임 화면 크기에 맞춰 줄인다.
function resize(){const side=ADS&&innerWidth>=1280?(innerWidth>=1920?300:160):0,boxed=side>0&&!isTouch,R=document.documentElement.style;
  R.setProperty('--side',side+'px');for(const id of['adL','adR'])$(id).classList.toggle('on',side>0);
  let w=innerWidth-side*2,h=innerHeight;document.body.classList.toggle('boxed',boxed);
  if(boxed){const mid=w;w=Math.floor(Math.min(mid,(innerHeight-40)*16/9));h=Math.round(w*9/16);
    const gx=side+Math.floor((mid-w)/2),gy=Math.floor((innerHeight-h)/2),k=Math.min(1,h/864);
    for(const[n,v]of[['gx',gx],['gy',gy],['gw',w],['gh',h],['pr',innerWidth-gx-w+Math.round(36*k)],['pb',innerHeight-gy-h+Math.round(32*k)]])R.setProperty('--'+n,v+'px');R.setProperty('--pk',k)}
  // 폰은 화면(CSS 픽셀)이 작아서 픽셀 비율을 올려도 그릴 픽셀 수가 적다. 그래서 저화질도 90만 픽셀·1.75배까지 허용하고,
  // 느려져도 화면 1픽셀=1픽셀(배율 1) 아래로는 내리지 않는다. 예전엔 0.77배까지 내려가서 폰에서 많이 흐릿했다.
  // 바닥값: 폰처럼 작은 화면은 1.25배(예전 최대값)까지는 지킨다. 큰 PC 화면은 1배.
  const floor=Math.min(devicePixelRatio,Math.max(1,Math.min(1.25,Math.sqrt(6e5/(w*h)))));
  const pr=Math.max(floor,Math.min(devicePixelRatio,hq?2:1.75,Math.sqrt((hq?1.2e6:9e5)/(w*h)))*resK);
  renderer.setPixelRatio(pr);renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();const o=$('orient');if(o&&state==='menu')o.hidden=!(isTouch&&innerHeight>innerWidth)}
addEventListener('resize',resize);
scene.add(new THREE.HemisphereLight(0x8f9cff,0x2a1530,.7));
const moon=new THREE.DirectionalLight(0xd8dcff,2);moon.position.set(25,40,15);scene.add(moon,moon.target);
moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:90});moon.shadow.bias=-.0006;moon.shadow.normalBias=.03;
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.5,...o});
const CT=(c,rep)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t};
// 한 번만 그려 두는 캔버스는 CPU 캔버스로 만든다(willReadFrequently). 안드로이드 크롬·삼성 인터넷은 앱을 잠깐 내렸다 오면
// GPU 캔버스 내용을 지워 버려서, 타워·발판 텍스처와 폰 게임 하늘이 까맣게 나오던 버그가 있었다.
const ctx2d=c=>c.getContext('2d',{willReadFrequently:true});
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=ctx2d(c);g.scale(2,2);return[c,g]};

// ---------- 하늘 ----------
const sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{t:{value:0}},
  vertexShader:`varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 vP;uniform float t;float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
  void main(){float y=vP.y;vec3 top=vec3(.02,.02,.09),mid=vec3(.09,.06,.26),hor=vec3(.36,.16,.42);
  vec3 c=mix(hor,mid,smoothstep(-.02,.25,y));c=mix(c,top,smoothstep(.25,.85,y));
  vec3 q=floor(vP*260.);float s=h(q);float st=step(.9965,s)*smoothstep(.05,.4,y)*(.6+.4*sin(t*2.+s*90.));c+=vec3(st);
  float m=distance(vP,normalize(vec3(-.55,.42,-.7)));c+=vec3(1.,.95,.85)*(smoothstep(.045,.04,m)*2.2+exp(-m*9.)*.25);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));
scene.add(sky);


// 타워 벽: 플레이어 바로 뒤라서 창문을 적고 어둡게 (발판이 잘 보이도록)
function calmWinTex(seed){const r=rng(seed),[c,g]=cv(128,256);
  g.fillStyle='#1c1f30';g.fillRect(0,0,128,256);g.fillStyle='#23273a';for(let y=0;y<16;y++)g.fillRect(0,y*16,128,2);
  for(let y=0;y<16;y++)for(let x=0;x<8;x++){g.fillStyle=r()<.14?'#8a7752':'#252a40';g.fillRect(x*16+3,y*16+4,10,9)}
  return CT(c,1)}

// ---------- 지면 / 도로 / 가로등 / 도시 ----------
const ground=new THREE.Mesh(new THREE.CircleGeometry(180,48),M(0x1a1828,{roughness:.55}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
// 물에 완전히 잠긴 물체는 그리지 않는다 (물은 불투명이라 안 보이는데 GPU는 계속 그리고 있었음)
const SUB=[];const sub=(o,far)=>{o.updateMatrixWorld(true);SUB.push({o,top:new THREE.Box3().setFromObject(o).max.y,far})};
sub(ground);
const road=new THREE.Mesh(new THREE.RingGeometry(14,17.5,72),M(0x0d0d16,{roughness:.35,metalness:.2}));road.rotation.x=-Math.PI/2;road.position.y=.01;road.receiveShadow=true;scene.add(road);
const dashM=M(0xffe28a,{emissive:0xffcc55,emissiveIntensity:.5});
for(let i=0;i<40;i++){const a=i/40*Math.PI*2,d=new THREE.Mesh(new THREE.PlaneGeometry(.25,1.2),dashM);d.rotation.x=-Math.PI/2;d.rotation.z=-a;d.position.set(Math.cos(a)*15.75,.02,Math.sin(a)*15.75);scene.add(d);sub(d)}
const poleM=M(0x3a3d4c,{metalness:.6,roughness:.4}),lampM=M(0xffe7b0,{emissive:0xffd890,emissiveIntensity:1});
for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.2,g=new THREE.Group(),p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.11,5,8),poleM);p.position.y=2.5;
  const arm=new THREE.Mesh(new THREE.BoxGeometry(1.2,.08,.08),poleM);arm.position.set(-.55,4.95,0);const l=new THREE.Mesh(new THREE.BoxGeometry(.5,.12,.25),lampM);l.position.set(-1.05,4.88,0);
  g.add(p,arm,l);g.position.set(Math.cos(a)*18.2,0,Math.sin(a)*18.2);g.rotation.y=-a;scene.add(g);sub(g)}
const SIGNS=['KARAOKE','PC CAFE','CHICKEN','24H','MART','CAFE','COMICS','NOODLES','LAUNDRY','PHARMACY','PUB','BILLIARDS'];
function neonTex(txt,col,w=256,h=96){const[c,g]=cv(w,h);g.fillStyle='#120a22';g.fillRect(0,0,w,h);g.strokeStyle=col;g.lineWidth=5;g.strokeRect(6,6,w-12,h-12);
  g.font=`900 ${h*.52}px "Black Han Sans","Noto Sans KR",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.shadowColor=col;g.shadowBlur=14;g.fillStyle='#fff';g.fillText(txt,w/2,h/2+2,w-28);
  g.shadowBlur=0;g.globalCompositeOperation='multiply';g.fillStyle=col;g.fillRect(0,0,w,h);return CT(c)}
const NEONC=['#ff4fd8','#4fe3ff','#ffd23f','#7dffb0','#ff6a4f','#b88cff'];
const blinkM=M(0xff2030,{emissive:0xff2030,emissiveIntensity:1});
let farCity=[];
// 정적인 모델 여러 개를 재질별로 한 덩어리로 합쳐서 드로우콜을 줄이는 도구
function batcher(){const parts=new Map(),mt=new THREE.Matrix4();
  return{add(root,holder,keyOf,makeMat){root.updateMatrixWorld(true);holder.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh)return;const key=keyOf(o.material.name);
      const g=o.geometry.clone();for(const at of Object.keys(g.attributes))if(at!=='position'&&at!=='normal')g.deleteAttribute(at);
      if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);
      g.applyMatrix4(mt.multiplyMatrices(holder.matrixWorld,o.matrixWorld));
      if(!parts.has(key))parts.set(key,{mat:makeMat(o.material),geos:[]});parts.get(key).geos.push(g)})},
    flush(cast=false){const out=[];for(const{mat,geos}of parts.values()){const m=new THREE.Mesh(mergeGeometries(geos),mat);m.matrixAutoUpdate=false;m.castShadow=cast;m.receiveShadow=cast;scene.add(m);out.push(m);geos.forEach(g=>g.dispose())}parts.clear();return out}}}
// 먼 도시: Kenney City Kit (Commercial) 고층빌딩. 같은 재질끼리 한 덩어리로 합쳐서 드로우콜을 10개 안쪽으로 줄인다.
{const kinds=[MD.sA,MD.sB,MD.sC,MD.sD,MD.sE,MD.sF,MD.sG].map(g=>{g.scene.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(g.scene),sz=bb.getSize(new THREE.Vector3());let tri=0;g.scene.traverse(o=>{if(o.isMesh)tri+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3});return{g,bb,sz,tri,asp:sz.y/Math.max(sz.x,sz.z)}});
  const WIN=[[0xffcf73,.95],[0x9fd8ff,.8],[0x2a2f48,.25]];
  const PAL={_defaultMat:[0x3b4160,0x0b0d18,0],border:[0x23263a,0,0],door:[0x161824,0x080a14,0],roof:[0x2b5e52,0x061410,0],trim:[0x7d5cff,0x5a3cff,.9]};
  const B=batcher();
  // 최적화: 70채(46~146m) → 47채(40~100m). R() 호출 수는 그대로 둬서 발판 배치(같은 시드)는 바뀌지 않는다.
  // 남은 빌딩의 네온 간판 자리는 나중에 광고판으로 쓸 수 있다.
  for(let i=0;i<70;i++){const a=R()*Math.PI*2,r=40+R()*60,h=10+R()*70,w=6+R()*10,ry=R()*3;if(i%3===2)continue;
    // 멀리 있는 빌딩은 삼각형이 적은 모델만 (모바일 부담 줄이기)
    const pool=r>80?kinds.filter(c=>c.tri<800):kinds;let k=pool[0];for(const c of pool)if(Math.abs(c.asp-h/w)<Math.abs(k.asp-h/w))k=c;
    const s=w/Math.max(k.sz.x,k.sz.z),sy=s*THREE.MathUtils.clamp(h/(k.sz.y*s),.85,1.5),H=k.sz.y*sy;
    const holder=new THREE.Group();holder.position.set(Math.cos(a)*r,-k.bb.min.y*sy,Math.sin(a)*r);holder.rotation.y=ry;holder.scale.set(s,sy,s);holder.updateMatrixWorld(true);
    const wv=WIN[i%3];
    B.add(k.g.scene,holder,n=>n==='window'?'window'+(i%3):n,src=>{const n=src.name;if(n==='window')return M(wv[0],{emissive:wv[0],emissiveIntensity:wv[1],roughness:.3});
      const p=PAL[n]||PAL._defaultMat;return M(p[0],{emissive:p[1],emissiveIntensity:p[2]||1,roughness:.7})});
    const top=new THREE.Group();top.position.set(holder.position.x,0,holder.position.z);top.rotation.y=ry;scene.add(top);
    if(RV()<.45){const bl=new THREE.Mesh(new THREE.SphereGeometry(.35,8,6),blinkM);bl.position.y=H+.4;top.add(bl)}
    if(RV()<.4&&r<90){const sn=SIGNS[i%SIGNS.length],col=NEONC[i%NEONC.length],tx=neonTex(sn,col),sm=M(0xffffff,{map:tx,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.35});
      const sg=new THREE.Mesh(new THREE.PlaneGeometry(w*.8,w*.3),sm);sg.position.set(0,Math.max(w*.3,H*(.2+RV()*.25)),k.bb.max.z*s+.08);top.add(sg)}}
  farCity=B.flush();farCity.forEach(m=>sub(m,true))}
// 도로변 상가 (Kenney City Kit)
{const kinds=[MD.bA,MD.bB,MD.bC,MD.bD,MD.bG],mats=new Map();
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2+.07,r=22.5+(i%2)*1.2,src=kinds[(i*7+3)%kinds.length],b=cloneStatic(src),s=6.2;
    b.traverse(m=>{if(!m.isMesh)return;if(!mats.has(m.material)){const c=m.material.clone();c.emissive=new THREE.Color(0xffffff);c.emissiveMap=c.map;c.emissiveIntensity=.1;mats.set(m.material,c)}m.material=mats.get(m.material)});
    b.scale.setScalar(s);b.position.set(Math.cos(a)*r,0,Math.sin(a)*r);b.rotation.y=Math.atan2(-Math.cos(a),-Math.sin(a));scene.add(b);sub(b)}}

// ---------- 옥상 바닥 텍스처 ----------
function tPlate(base,line){const[c,g]=cv(128,128);g.fillStyle=base;g.fillRect(0,0,128,128);g.fillStyle=line;
  for(let y=0;y<128;y+=16)for(let x=(y/16%2)*8;x<128;x+=16){g.save();g.translate(x+4,y+4);g.rotate(.7);g.fillRect(-4,-1.2,8,2.4);g.restore()}return CT(c,1)}
const TX={steel:tPlate('#3b4658','#55627a')};
// ---------- 플랫폼 생성 ----------
// 발판 윗면(팔레트의 어두운 칸)을 밝게 칠해서 어두운 배경과 구분
repaintSwatch([MD.plat,MD.platM,MD.platF],[[0,.75,.125,1,'#e6e2ee']]);
const BANDS=[[0xcfd6de,0x7fe3ff,0xffffff],[0x3a2d5c,0xff4fd8,0xffc4e6],[0xf2b705,0xfff3a0,0xfff0b0],[0x2f3b48,0x7dffb0,0xc8f0ff]];
const plats=[],N=56;
function addPlat(o){
  // 발판 모델 (Kenney Platformer Kit): 상자 크기에 맞춰 늘리고 구간별로 색을 입힘
  const src=o.kind==='crumble'?MD.platF:(o.cp||o.kind==='sweep'?MD.platM:MD.plat),inner=cloneStatic(src),m=new THREE.Group();
  const bb=new THREE.Box3().setFromObject(inner),sz=bb.getSize(new THREE.Vector3());
  inner.scale.set(o.hx*2/sz.x,o.hy*2/sz.y,o.hz*2/sz.z);inner.position.y=-o.hy-bb.min.y*o.hy*2/sz.y;
  tint(inner,o.tint);m.add(inner);o.own=[];inner.traverse(q=>{if(q.isMesh)o.own.push(q.material)});
  m.position.copy(o.c);m.rotation.y=o.rot;scene.add(m);o.mesh=m;o.base=o.c.clone();o.cs=Math.cos(o.rot);o.sn=Math.sin(o.rot);o.d=new THREE.Vector3();o.ct=0;o.gone=false;o.fy=0;
  if(o.kind==='sweep'){o.bar=new THREE.Group();const bm=new THREE.Mesh(new THREE.BoxGeometry(o.L*2,.24,.24),M(0xff3b3b,{emissive:0xff1010,emissiveIntensity:.6}));bm.castShadow=true;
    for(let k=-2;k<=2;k++){const s=new THREE.Mesh(new THREE.BoxGeometry(.3,.26,.26),M(0xffffff,{emissive:0x666666}));s.position.x=k*o.L/2.5;bm.add(s)}
    for(const e of[-1,1]){const tl=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),M(0xffb020,{emissive:0xffa000,emissiveIntensity:1}));tl.position.set(e*o.L,.15,0);bm.add(tl)}
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,.5,12),M(0x333344,{metalness:.6,roughness:.4}));post.position.y=-.2;o.bar.add(bm,post);
    o.bar.position.set(o.c.x,o.c.y+o.hy+.35,o.c.z);scene.add(o.bar);o.ba=R()*6;own(o,o.bar)}
  if(o.cp){const p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,2.2,8),poleM);p.position.set(o.hx-.3,1.3,0);p.castShadow=true;
    const l=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),M(0x2bd48b,{emissive:0x2bd48b,emissiveIntensity:1.5}));l.position.y=1.15;p.add(l);m.add(p);
    own(o,p,poleM);if(!o.noLight){const pl=new THREE.PointLight(0x2bd48b,4,6);pl.position.set(0,1.5,0);m.add(pl)}o.lamp=l}
  plats.push(o)}
// 발판은 판마다 새 시드로 만든다. 간격 합은 고정이라 탑 높이와 옥상 패드 자리는 늘 같다.
// 회전봉(sweep)은 두 개 연달아 나오지 않는다.
const Y_SUM=65.05,A_SUM=25.745; // 예전 고정 탑과 같은 높이(67m)·각도
function deal(n,lo,hi,total){const a=[];for(let i=0;i<n;i++)a.push(lo+R()*(hi-lo));
  for(let k=0;k<40;k++){const d=(total-a.reduce((t,v)=>t+v,0))/n;if(Math.abs(d)<1e-7)break;for(let i=0;i<n;i++)a[i]=Math.min(hi,Math.max(lo,a[i]+d))}return a}
// 이 발판만 쓰는 지오메트리·재질을 모아 두었다가 다시 지을 때 정리
function own(o,root,keep){root.traverse(q=>{if(!q.isMesh)return;o.own.push(q.geometry);if(q.material!==keep)o.own.push(q.material)})}
function dropPlats(from){for(const o of plats.splice(from)){scene.remove(o.mesh);if(o.bar)scene.remove(o.bar);for(const d of o.own)d.dispose()}}
function buildPlats(seed){dropPlats(0);R=rng(seed);RE=rng(seed^0x4242);
  const dA=deal(N-1,.4,.52,A_SUM),dY=deal(N-1,1,1.4,Y_SUM);let ang=0,y=.6,prev='';
  for(let i=0;i<N;i++){
  const cp=i>0&&i%14===0,last=i===N-1;
  if(i){ang+=dA[i-1];y+=dY[i-1]}if(last){ang=A_SUM;y=.6+Y_SUM}
  const r=last?8.6:9.2+R()*1;
  let kind='box';if(!cp&&!last&&i>3){const q=R();if(q<.2)kind='move';else if(q<.38&&i>=28)kind=prev==='sweep'?'box':'sweep';else if(q<.52&&i>=21)kind='crumble'}prev=kind;
  const big=cp||kind==='sweep',band=BANDS[Math.min(3,i/14|0)];
  const c=new THREE.Vector3(Math.cos(ang)*r,y,-Math.sin(ang)*r),tx=-Math.sin(ang),tz=-Math.cos(ang);
  addPlat({i,c,kind,cp,rot:Math.atan2(-tz,tx),tx,tz,hx:big?1.7:1.15+R()*.35,hy:.25,hz:big?1.6:1+R()*.3,L:1.55,
    tint:cp?0x9af5c4:kind==='move'?0x8fe9ff:kind==='crumble'?0xffffff:band[2],col:cp?0x2bd48b:kind==='move'?0x1f6f8b:band[0],edge:cp?0x7dffb0:kind==='move'?0x5cf7ff:kind==='crumble'?0xff8a2a:band[1],amp:1.3,spd:1+R()*.5,ph:R()*6})}
  eAng=A_SUM+1.6;eY=topY;eI=N;ePrev='';ensurePlats(topY+30)}
const TR=6,topY=.6+Y_SUM+1;
const towerTex=calmWinTex(99);towerTex.repeat.set(5,topY/14);
const tower=new THREE.Mesh(new THREE.CylinderGeometry(TR,TR,topY,48,1),M(0xffffff,{map:towerTex,emissive:0xffffff,emissiveMap:towerTex,emissiveIntensity:.35,roughness:.6,metalness:.1}));tower.position.y=topY/2;tower.receiveShadow=true;scene.add(tower);
const ledgeM=M(0x4a4766,{roughness:.6});
for(let yy=3.5;yy<topY-1;yy+=3.5){const l=new THREE.Mesh(new THREE.CylinderGeometry(TR+.14,TR+.14,.16,48,1,true),ledgeM);l.position.y=yy;l.receiveShadow=true;scene.add(l)}
const roof=new THREE.Mesh(new THREE.CylinderGeometry(TR+.15,TR+.15,.3,48),M(0x3a3550,{map:TX.steel}));roof.position.y=topY-.15;roof.receiveShadow=true;scene.add(roof);
const para=new THREE.Mesh(new THREE.TorusGeometry(TR+.05,.08,6,64),M(0x7dffb0,{emissive:0x7dffb0,emissiveIntensity:.6}));para.rotation.x=Math.PI/2;para.position.y=topY+.05;scene.add(para);
// 타워 외벽 실외기 (Quaternius Air Conditioner, CC0). 층마다 두 개씩, 재질별로 합쳐서 그린다
{const src=MD.ac.scene;src.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(src),B=batcher(),h=new THREE.Object3D(),RA=rng(9191),sc=1.05;
  for(let yy=3.5;yy<topY-2;yy+=3.5)for(let k=0;k<2;k++){const a=(k+RA())*Math.PI+yy*.37;
    h.position.set(Math.cos(a)*(TR-bb.min.z*sc-.05),yy-.25-bb.max.y*sc,Math.sin(a)*(TR-bb.min.z*sc-.05));h.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));h.scale.setScalar(sc);
    B.add(src,h,n=>n,m=>{const c=m.clone();c.emissive=new THREE.Color(0x0a0c14);return c})}
  B.flush()}
// ---------- 무한 모드: 옥상 위로 끝없이 이어지는 좁은 탑과 발판 ----------
// 67m 옥상 가운데에서 반지름 TR2짜리 탑이 위로 계속 이어지고, 발판도 그 둘레를 나선형으로 계속 생성된다.
const TR2=3.6,CHK=21;let RE=rng(4242);
const upTex=calmWinTex(123);upTex.repeat.set(3,CHK/14);
const upM=M(0xffffff,{map:upTex,emissive:0xffffff,emissiveMap:upTex,emissiveIntensity:.35,roughness:.6,metalness:.1}),upG=new THREE.CylinderGeometry(TR2,TR2,CHK,40,1,true),upLedgeG=new THREE.CylinderGeometry(TR2+.12,TR2+.12,.16,40,1,true);
let towerTop=topY;
function ensureTower(yNeed){while(towerTop<yNeed){const t=new THREE.Mesh(upG,upM);t.position.y=towerTop+CHK/2;t.receiveShadow=true;scene.add(t);
  for(let k=1;k<=CHK/3.5;k++){const l=new THREE.Mesh(upLedgeG,ledgeM);l.position.y=towerTop+k*3.5;scene.add(l)}towerTop+=CHK}}
const PADA=A_SUM+.75,PADP=new THREE.Vector3(Math.cos(PADA)*4.8,topY,-Math.sin(PADA)*4.8);
let eAng=A_SUM+1.6,eY=topY,eI=N,ePrev='';
function genPlat(){const i=eI++,k=i-N; // 무한 모드에는 체크포인트가 없다
  if(k){eY+=1+RE()*.4}else eY+=1.1;
  const r=TR2+3.4+RE()*.7;if(k)eAng+=(3.9+RE()*1.1)/r;
  let kind='box';if(k>1){const q=RE();if(q<.2)kind='move';else if(q<.37)kind=ePrev==='sweep'?'box':'sweep';else if(q<.54)kind='crumble'}ePrev=kind;
  const big=kind==='sweep',band=BANDS[(k/14|0)%4];
  const c=new THREE.Vector3(Math.cos(eAng)*r,eY,-Math.sin(eAng)*r),tx=-Math.sin(eAng),tz=-Math.cos(eAng);
  addPlat({i,c,kind,cp:false,noLight:true,rot:Math.atan2(-tz,tx),tx,tz,hx:big?1.6:1.15+RE()*.3,hy:.25,hz:big?1.4:1+RE()*.25,L:1.45,
    tint:kind==='move'?0x8fe9ff:kind==='crumble'?0xffffff:band[2],amp:1.1,spd:1+RE()*.6,ph:RE()*6})}
function ensurePlats(yNeed){while(eY<yNeed)genPlat()}
ensureTower(topY+90);buildPlats(1+Math.random()*2e9|0);
// 충전소
const pad=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.12,40),M(0x2bd48b,{emissive:0x2bd48b,emissiveIntensity:1.2}));pad.position.set(PADP.x,topY+.06,PADP.z);scene.add(pad);
const padRing=new THREE.Mesh(new THREE.TorusGeometry(1.25,.05,6,48),M(0x7dffb0,{emissive:0x7dffb0,emissiveIntensity:.8}));padRing.rotation.x=Math.PI/2;padRing.position.set(PADP.x,topY+.2,PADP.z);scene.add(padRing);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.05,12,32,1,true),new THREE.MeshBasicMaterial({color:0x7dffb0,transparent:true,opacity:.05,side:THREE.DoubleSide,depthWrite:false,fog:false}));beam.position.set(PADP.x,topY+6,PADP.z);scene.add(beam);
const boltShape=new THREE.Shape([[.1,.9],[-.45,-.05],[-.05,-.05],[-.2,-.9],[.45,.1],[.05,.1]].map(p=>new THREE.Vector2(...p)));
const bolt=new THREE.Mesh(new THREE.ExtrudeGeometry(boltShape,{depth:.2,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1}),M(0xffe14f,{emissive:0xffd000,emissiveIntensity:.8}));bolt.position.set(PADP.x,topY+2,PADP.z);scene.add(bolt);
const padLight=new THREE.PointLight(0x7dffb0,12,12);padLight.position.set(PADP.x,topY+2,PADP.z);scene.add(padLight);
$('goal').textContent=Math.round(topY);

// ---------- 자동차 ----------
// 도로의 차는 뺐다 (요청). 배열만 남겨 두면 아래 이동·충돌 코드는 그대로 돈다.
const cars=[];

// ---------- 캐릭터 ----------
// Kenney 캐릭터 + 손에 든 폰 (js/hero.js)
const screenTex=new THREE.CanvasTexture($('pc'));screenTex.colorSpace=THREE.SRGBColorSpace;
const phoneMats=[0,1,2,3,4,5].map(k=>k===4?new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:screenTex,emissiveIntensity:.45}):M(0xff5fa2,{metalness:.2,roughness:.4}));
const HERO=makeHero(MD.hero,phoneMats),hero=HERO.root;scene.add(hero);
const blob=new THREE.Mesh(new THREE.CircleGeometry(.42,20),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.45,depthWrite:false}));blob.rotation.x=-Math.PI/2;scene.add(blob);
const animHero=(dt,sp,ground,vyy)=>HERO.update(dt,sp,ground,vyy);
// 플레이어 주변 조명: 캐릭터와 가까운 발판을 배경보다 밝게
const heroLight=new THREE.PointLight(0xfff1e0,14,11,1.6);scene.add(heroLight);

// (비는 뺐다)
// 그림자 맵은 쓰지 않는다 (요청): 캐릭터는 발밑 원형 그림자만, 다른 물체는 그림자 없음. 렉에도 도움.
function setQ(v,silent){hq=v;renderer.shadowMap.enabled=false;moon.castShadow=false;resize();
  scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});
  if(!silent)try{localStorage.setItem('smombie-q2',v?'high':'low')}catch(e){}
  const qb=$('qbtn');if(qb)qb.textContent='Quality: '+(v?'High':'Low');if(!silent)toast(v?'High quality':'Low quality (faster)')}

// ---------- 상태 ----------
const PR=.3,PH=1.6,G=24,JV=9.2,SPD=6.5,FALL=9;
// 조작감: 발판 끝에서 늦게 눌러도 되는 시간(코요테), 착지 직전 입력을 기억하는 시간(버퍼),
// 점프 버튼을 누르고 있으면 정점 근처에서 중력을 줄여 살짝 더 오래 떠 있게(짧게 눌러도 높이는 그대로)
const COYOTE=.12,JBUF=.15,HANG_V=3,HANG_G=.55;
const P=new THREE.Vector3(),hv=new THREE.Vector2(),kn=new THREE.Vector2();
let tHeld=false,vy=0,onG=false,gr=null,airTop=0,coyote=0,jbuf=0,face=0,walk=0,knockCd=0;
const canCp=()=>cpIdx>=0&&!cleared; // 무한 모드(충전 뒤)에는 체크포인트에서 다시 하기 없음
let fp=SET.fp,fpPitch=-.3,state='menu',cd=0,runT=0,cpIdx=-1,yaw=0,camH=3.4,lastManual=-9,clock=0,diff=1,deaths=0,maxH=0,cleared=false,endT=0,clearT=0;
const keys={},joy={x:0,y:0},gp={x:0,y:0,cx:0,a:false,b:false,st:false};let tut=null,tutDone=false,crumbleSeen=false;
try{tutDone=localStorage.getItem('smombie-tut')==='1'}catch(e){}
const DIFF=[{sp:98,gap:190,var:120,acc:.8,max:25,end:70,endRate:1.2,cap:210},{sp:120,gap:160,var:110,acc:1.5,max:45,end:80,endRate:1.5,cap:250},{sp:120,gap:160,var:110,acc:1.5,max:45,end:80,endRate:1.5,cap:250}]; // 어려움: 폰 게임은 보통과 같고 물만 빠름
// 폰 게임 공정성: 점프 한 번 체공이 약 0.7초라서, 장애물 시작~다음 장애물 시작이 속도×0.71 이상이면
// 착지하자마자 다시 뛰어 항상 넘을 수 있다. 생성 위치(+20px)까지 더해 속도×0.8 이상 띄운다. 최고 속도는 DIFF.cap으로 제한.
const phoneGap=sp=>sp*.8;

// ---------- 오디오 ----------
let ac=null,mg=null;
function ensureAudio(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();mg.connect(ac.destination)}catch(e){ac=null}}if(ac&&ac.state==='suspended')ac.resume();loadSplash();applyVol()}
// 오디오 준비(컨텍스트·배경음악 노이즈·물소리 버퍼)를 시작 버튼보다 먼저, 메뉴에서 첫 클릭·키 입력 때 해 둔다
for(const ev of['pointerup','keydown'])addEventListener(ev,()=>{ensureAudio();if(ac){if(!bgmOut)bgmInit();initRumble()}},{once:true});
function applyVol(){if(mg)mg.gain.value=SET.snd?SET.vol:0}
function beep(f,d,type='square',v=.05){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(g).connect(mg);o.start();o.stop(ac.currentTime+d)}
// 위로 휘는 짧은 음(점프용). beep보다 귀에 잘 띄도록 음높이를 끌어올린다.
function sweep(f0,f1,d,type,v){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d*.7);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(mg);o.start(t);o.stop(t+d+.02)}
// ---------- 배경음악 (Web Audio 시퀀서, 150BPM 장조 댄스 비트) ----------
// 구성: 처음 4마디 인트로(드럼+베이스+아르페지오) → 멜로디 A 4마디 → B 4마디 → A(한 옥타브 겹침) 4마디, 이후 A·B·A' 12마디 반복.
// 4마디마다 끝에서 스네어 롤 필인. 파일 없이 코드로 만들어서 라이선스 걱정이 없다.
let bgmOut=null,drumBus=null,musBus=null,noiseB=null,bgmNext=0,bgmI=0;const BPM=150,S16=60/BPM/4;
// 코드 진행 C - G - Am - F (I-V-vi-IV)
const CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],BR=[36,31,33,29],mf=n=>440*2**((n-69)/12);
const _=-1,MEL_A=[[76,_,76,_,79,_,76,_,74,_,72,_,74,_,76,_],[74,_,74,_,79,_,74,_,71,_,74,_,79,_,_,_],
  [72,_,72,_,76,_,72,_,76,_,79,_,81,_,79,_],[77,_,76,_,74,_,72,_,74,_,_,_,72,74,76,79]],
 MEL_B=[[84,_,79,_,76,_,79,_,84,_,83,_,81,_,79,_],[83,_,79,_,74,_,79,_,83,_,84,_,86,_,83,_],
  [81,_,76,_,72,_,76,_,81,_,83,_,84,_,81,_],[77,_,81,_,84,_,81,_,79,_,77,_,76,_,74,_]],
 ARP=[0,1,2,1,0,1,2,3,0,1,2,1,0,2,1,3];
// 물에 빠지는 소리 "풍덩": 짧은 물 튀는 소리 + 낮고 둥근 "풍"(음이 아래에서 위로 휘는 저음) + 가라앉으며 올라오는 보글보글 거품.
// "첨벙": 실제 물 튀는 녹음(CC0, assets/sfx/splash.wav)을 작게 튼다. 파일을 못 불러오면 아래 합성음으로 대신한다.
let splashBuf=null,splashReq=false;
function loadSplash(){if(splashReq||!ac)return;splashReq=true;fetch('assets/sfx/splash.wav').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>splashBuf=b).catch(()=>{})}
function splash(){if(!ac)return;if(!splashBuf)return splashSynth();const s=ac.createBufferSource(),g=ac.createGain();s.buffer=splashBuf;g.gain.value=.25;s.connect(g).connect(mg);s.start()}
function splashSynth(){const t=ac.currentTime+.01,R=ac.sampleRate;
  const tone=(at,f0,f1,dur,v,type='sine')=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+dur*.6);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+dur);o.connect(g).connect(mg);o.start(at);o.stop(at+dur+.02)};
  // 물 튀는 짧은 소리 (첫 순간)
  const L=R*.35|0,b=ac.createBuffer(1,L,R),d=b.getChannelData(0);for(let i=0;i<L;i++){const x=i/R;d[i]=(Math.random()*2-1)*(x<.01?x/.01:Math.exp(-(x-.01)*14))}
  const n=ac.createBufferSource();n.buffer=b;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(2500,t);lp.frequency.exponentialRampToValueAtTime(400,t+.3);
  const ng=ac.createGain();ng.gain.value=.07;n.connect(lp).connect(ng).connect(mg);n.start(t);
  // "풍": 몸이 물을 가르며 생기는 큰 공기 주머니 소리, 낮은 음에서 위로 휜다
  tone(t+.02,90,240,.32,.12);tone(t+.02,180,480,.22,.03,'triangle');
  // "덩" 뒤 보글보글: 크고 낮은 거품부터 작은 거품으로
  for(let i=0;i<7;i++){const bt=t+.2+i*.07+Math.random()*.04,f0=260+i*60+Math.random()*80;tone(bt,f0,f0*1.9,.06,.05*(1-i/8))}}
function bgmInit(){bgmOut=ac.createGain();bgmOut.gain.value=.12;bgmOut.connect(mg);drumBus=ac.createGain();drumBus.connect(bgmOut);musBus=ac.createGain();musBus.gain.value=1;musBus.connect(bgmOut);
  const L=ac.sampleRate*.6|0,b=ac.createBuffer(1,L,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=Math.random()*2-1;noiseB=b}
function vo(t,f,d,type,v,cut,bus=musBus){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;let n=o;
  if(cut){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.Q.value=4;fl.frequency.setValueAtTime(cut,t);fl.frequency.exponentialRampToValueAtTime(cut*.35,t+d);o.connect(fl);n=fl}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(g).connect(bus);o.start(t);o.stop(t+d+.03)}
function nz(t,d,v,type,f){const s=ac.createBufferSource();s.buffer=noiseB;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=ac.createGain();
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(g).connect(drumBus);s.start(t,Math.random()*.4);s.stop(t+d+.03)}
function kick(t){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(48,t+.09);
  g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.0001,t+.26);o.connect(g).connect(drumBus);o.start(t);o.stop(t+.28);
  const m=musBus.gain;m.cancelScheduledValues(t);m.setValueAtTime(.5,t);m.linearRampToValueAtTime(1,t+.16)}
function bgmStep(s,t){const ab=s>>4,intro=ab<4,bar=intro?ab:(ab-4)%12,st=s%16,ch=bar%4,c=CH[ch],fill=ch===3&&st>=12;
  const sec=intro?0:bar<4?1:bar<8?2:3; // 0 인트로, 1 A, 2 B, 3 A'
  // 드럼: 4박 킥, 2·4박 클랩, 엇박 오픈하이햇, 16분 클로즈드 하이햇
  if(st%4===0&&!(fill&&sec))kick(t);
  if(st===4||st===12){nz(t,.14,.5,'bandpass',1800);nz(t,.05,.28,'highpass',3200)}
  if(st%4===2)nz(t,.11,.22,'highpass',7000);else nz(t,.03,st%2?.16:.09,'highpass',9000);
  if(st===0&&ch===0&&sec)nz(t,1.1,.2,'highpass',5000);
  if(fill)nz(t,.07,.18+(st-12)*.08,'bandpass',1500+(st-12)*300);
  // 베이스: 8분음표 옥타브 통통
  if(st%2===0)vo(t,mf(BR[ch]+(st%4===2?12:0)),S16*1.6,'sawtooth',.36,1300);
  // 16분 아르페지오 (가볍게 삼각파)
  const ar=ARP[st];vo(t,mf((ar===3?c[0]+12:c[ar])+12),S16*.9,'triangle',sec?.05:.07);
  // 엇박 코드 스탭
  if(st%4===2&&sec)for(const n of c)vo(t,mf(n),S16*1.3,'square',.045,2400);
  // 멜로디
  if(sec){const n=(sec===2?MEL_B:MEL_A)[ch][st];if(n>=0){vo(t,mf(n),S16*1.8,'square',.09,4500);if(sec===3)vo(t,mf(n+12),S16*1.4,'triangle',.05)}}}
setInterval(()=>{if(!ac||!SET.bgm||!(state==='play'||state==='count')){bgmNext=0;return}if(!bgmOut)bgmInit();
  if(bgmNext<ac.currentTime)bgmNext=ac.currentTime+.06;while(bgmNext<ac.currentTime+.15){bgmStep(bgmI,bgmNext);bgmI++;bgmNext+=S16}},25);

// ---------- 폰 미니게임: 장애물 뛰어넘기 ----------
// 폰 화면: 항상 2배로 그려 선명하게. 폰은 기울어져(-3도) 있고 화면에 따라 축소되므로, 일반(1배) 모니터에서도 2배로 그려야 글자가 뭉개지지 않는다.
// 3D 손에 든 폰 텍스처는 예전 크기(200×360) 사본을 써서 GPU 업로드량은 그대로.
const pc=$('pc'),pg=pc.getContext('2d'),W=200,H=360,BX=48,GY=268,PS=2;
pc.width=W*PS;pc.height=H*PS;
const tcg=PS>1?Object.assign(document.createElement('canvas'),{width:W,height:H}).getContext('2d'):null;
if(tcg){screenTex.image=tcg.canvas;screenTex.needsUpdate=true}
const INK='#2b2050';
// 배경(하늘·해·먼 빌딩)은 한 번만 그려 두고 매 프레임 복사만 한다
const mkLayer=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w*PS;c.height=h*PS;const x=ctx2d(c);x.scale(PS,PS);fn(x);return c};
const SKY=mkLayer(W,GY,x=>{const gr=x.createLinearGradient(0,0,0,GY);gr.addColorStop(0,'#6cc4ff');gr.addColorStop(1,'#d4f0ff');x.fillStyle=gr;x.fillRect(0,0,W,GY);
  x.fillStyle='#fff6c9';x.beginPath();x.arc(150,92,22,0,7);x.fill();x.fillStyle='#ffe27a';x.beginPath();x.arc(150,92,16,0,7);x.fill()});
const SKYL=mkLayer(240,90,x=>{let px=0;const hs=[46,70,38,58,84,50,64,40,76,54];
  for(let i=0;px<240;i++){const w=[22,28,18,26][i%4],h=hs[i%hs.length];x.fillStyle=i%2?'#a6c8f2':'#b5d3f6';x.beginPath();x.roundRect(px,90-h,w,h+4,[4,4,0,0]);x.fill();
    x.fillStyle='#d6e8fb';for(let wy=90-h+8;wy<84;wy+=10)for(let wx=px+5;wx<px+w-5;wx+=7)x.fillRect(wx,wy,3,4);px+=w+2}});
const CLOUDS=[[30,84,1],[120,150,.8],[190,120,.65]];
function cloud(g,x,y,k){g.beginPath();g.arc(x,y,9*k,0,7);g.arc(x+11*k,y-5*k,12*k,0,7);g.arc(x+24*k,y,9*k,0,7);g.roundRect(x-9*k,y-2*k,42*k,11*k,6*k);g.fill()}
const OBS=[{w:14,h:22,c:'#ff7a2f',k:'cone'},{w:18,h:26,c:'#5b6b8c',k:'bin'},{w:30,h:20,c:'#ff7a2f',k:'cones'}];
let run,obs,pscore,jb=0,pcrash=null,dieT=0,PRN=Math.random;
function phoneReset(){run={y:GY,vy:0,g:true,t:0,d:0,land:0};obs=[{x:W+140,...OBS[0]}];pscore=0;jb=0;pcrash=null;$('phone').classList.remove('crashed');clearTimeout(dieT)}
// 폰 게임 충돌: 화면을 멈추고 부딪힌 장애물과 화면을 빨갛게 강조한 뒤 결과 화면을 띄운다 (물에 빠진 죽음과 구분되게)
function phoneCrash(o){pcrash={at:performance.now(),o};$('phone').classList.add('crashed')}
function crashSfx(){beep(260,.09,'square',.09);setTimeout(()=>beep(120,.45,'sawtooth',.08),70)}
function flap(){if(state==='play'){jb=.22;if(tut&&tut.step===2)tutNext()}}
function phoneUpdate(dt){const D=DIFF[diff];
  jb-=dt;if(jb>0&&run.g){run.vy=-400;run.g=false;jb=0;sweep(600,1100,.09,'triangle',.12)}
  run.vy+=1150*dt;run.y+=run.vy*dt;if(run.y>=GY){if(!run.g)run.land=.14;run.y=GY;run.vy=0;run.g=true}run.land=Math.max(0,run.land-dt);run.t+=dt;
  if(tut&&tut.step<2)return;
  const sp=Math.min(D.cap,D.sp+Math.min(pscore*D.acc,D.max)+Math.min(Math.max(0,P.y),topY)/topY*15+(cleared?Math.min(D.end,endT*D.endRate):0));
  for(const o of obs)o.x-=sp*dt;run.d+=sp*dt;
  const lastO=obs[obs.length-1];
  if(!lastO||lastO.x<W-Math.max(D.gap+PRN()*D.var,phoneGap(sp)+PRN()*40)){const t=OBS[PRN()<(diff?.45:.3)?(diff&&PRN()<.4?2:1):0];obs.push({x:W+20+PRN()*30,...t})}
  if(obs.length&&obs[0].x<-40)obs.shift();
  for(const o of obs){
    if(!o.pass&&o.x+o.w<BX-7){o.pass=true;pscore++;beep(1320,.06,'sine',.07)}
    if(BX+5>o.x+5&&BX-5<o.x+o.w-5&&run.y>GY-o.h+8){phoneCrash(o);return die('The kid in your phone tripped over an obstacle.',crashSfx,900)}}}
function drawObs(g,o){const b=GY;g.lineWidth=2;g.strokeStyle=INK;g.lineJoin='round';
  if(o.k==='bin'){const x=o.x,t=b-o.h;g.fillStyle='#6c7cf0';g.beginPath();g.roundRect(x,t+4,o.w,o.h-4,[2,2,5,5]);g.fill();g.stroke();
    g.fillStyle='#9aa6ff';g.beginPath();g.roundRect(x-2,t,o.w+4,6,3);g.fill();g.stroke();
    g.strokeStyle='#4b58c9';g.lineWidth=1.5;g.beginPath();g.moveTo(x+o.w*.35,t+10);g.lineTo(x+o.w*.35,b-4);g.moveTo(x+o.w*.65,t+10);g.lineTo(x+o.w*.65,b-4);g.stroke();return}
  const n=o.k==='cones'?2:1,cw=o.w/n;
  for(let i=0;i<n;i++){const x=o.x+i*cw,m=x+cw/2;
    g.fillStyle='#ff8a3d';g.beginPath();g.moveTo(m-2,b-o.h);g.lineTo(m+2,b-o.h);g.lineTo(x+cw-2,b-3);g.lineTo(x+2,b-3);g.closePath();g.fill();g.stroke();
    g.fillStyle='#fff';const sy=b-o.h*.55;g.fillRect(m-cw*.26,sy,cw*.52,3.5);
    g.fillStyle='#ff6b2b';g.beginPath();g.roundRect(x,b-4,cw,4,2);g.fill();g.stroke()}}
// 폰 게임 오버: 글자·상자 없이 화면 전체를 강한 빨강으로 (예전 그대로)
function drawCrash(g,t){const pul=.5+.5*Math.sin(t*16);
  g.fillStyle=`rgba(255,10,30,${.5+.15*pul})`;g.fillRect(0,0,W,H);
  const v=g.createRadialGradient(W/2,H/2,H*.2,W/2,H/2,H*.62);v.addColorStop(0,'rgba(200,0,20,0)');v.addColorStop(1,`rgba(170,0,15,${.75+.2*pul})`);g.fillStyle=v;g.fillRect(0,0,W,H)}
function drawKid(g,y){const air=!run.g,sq=run.land>0?run.land/.14:0,bob=pcrash?0:run.g?Math.abs(Math.sin(run.t*14))*1.5:0;
  const sx=1+sq*.14-(air?.06:0),sy=1-sq*.12+(air?.06:0);
  g.fillStyle='rgba(43,32,80,.22)';g.beginPath();g.ellipse(BX,GY+1,9*Math.max(.35,1-(GY-y)/120),2.5,0,0,7);g.fill();
  g.save();g.translate(BX,y);g.scale(sx,sy);g.lineWidth=2;g.strokeStyle=INK;g.lineJoin='round';g.lineCap='round';
  // 다리
  const lp=run.g&&!pcrash?Math.sin(run.t*14)*3:air?2:0;g.strokeStyle=INK;g.lineWidth=3.5;g.beginPath();g.moveTo(-3,-7);g.lineTo(-3+lp,-1);g.moveTo(3,-7);g.lineTo(3-lp,-1);g.stroke();
  g.lineWidth=2;const by=-bob;
  // 가방
  g.fillStyle='#4fb0ff';g.beginPath();g.roundRect(-12,by-20,7,11,3);g.fill();g.stroke();
  // 몸(후디)
  g.fillStyle='#ff8a3d';g.beginPath();g.roundRect(-8,by-21,16,15,6);g.fill();g.stroke();
  // 폰 든 팔 + 빛나는 폰
  g.fillStyle='#ff8a3d';g.beginPath();g.roundRect(2,by-16,9,5,2.5);g.fill();g.stroke();
  g.fillStyle='#22263b';g.beginPath();g.roundRect(9,by-21,5,8,1.5);g.fill();g.fillStyle='#7ff3ff';g.fillRect(10,by-20,3,5);
  // 머리
  g.fillStyle='#ffd9b8';g.beginPath();g.arc(1,by-29,9,0,7);g.fill();g.stroke();
  g.fillStyle='#3a2a5c';g.beginPath();g.arc(1,by-30,9.2,Math.PI*1.02,Math.PI*1.98);g.closePath();g.fill();g.stroke();
  g.beginPath();g.roundRect(-2,by-33,12,4,2);g.fill();
  // 아래를 보는 눈 + 볼터치
  g.fillStyle=INK;g.beginPath();g.arc(6,by-26,1.4,0,7);g.fill();
  g.fillStyle='#ff9ab8';g.beginPath();g.ellipse(3,by-23,2.2,1.4,0,0,7);g.fill();
  g.restore()}
function phoneDraw(){const g=pg;g.setTransform(PS,0,0,PS,0,0);const d=run.d;
  g.drawImage(SKY,0,0,W,GY);
  g.fillStyle='#fff';for(const [cx,cy,k] of CLOUDS){const x=((cx-d*.06*k)%(W+60)+W+60)%(W+60)-40;cloud(g,x,cy,k)}
  const sxo=-((d*.25)%240);g.drawImage(SKYL,sxo,GY-90,240,90);g.drawImage(SKYL,sxo+240,GY-90,240,90);
  // 땅: 밝은 잔디 띠 + 보도블록
  g.fillStyle='#5fd068';g.fillRect(0,GY,W,H-GY);g.fillStyle='#8af08f';g.fillRect(0,GY,W,4);g.fillStyle=INK;g.fillRect(0,GY+4,W,1.5);
  g.fillStyle='#4cbb58';const go=-(d%32);for(let x=go;x<W;x+=32){g.beginPath();g.roundRect(x,GY+18,18,4,2);g.fill();g.beginPath();g.roundRect(x+14,GY+40,12,4,2);g.fill()}
  for(const o of obs)drawObs(g,o);
  drawKid(g,run.y);
  // 상단 상태 표시줄: 점수 + 배터리(= 올라간 높이)
  g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.roundRect(W/2-28,28,56,28,14);g.fill();
  g.fillStyle=INK;g.font='400 20px "Black Han Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(pscore,W/2,43);
  const bt=Math.min(1,Math.max(0,P.y)/topY);g.strokeStyle=INK;g.lineWidth=1.5;g.beginPath();g.roundRect(W-38,9,22,11,3);g.stroke();g.fillStyle=INK;g.fillRect(W-15.5,12.5,2,4);
  g.fillStyle=bt>.25?'#2bd48b':'#ff4f6d';g.beginPath();g.roundRect(W-36,11,Math.max(2,18*bt),7,1.5);g.fill();
  g.fillStyle=INK;for(let i=0;i<3;i++)g.fillRect(16+i*5,17-i*3,3,3+i*3);
  // 홈 인디케이터
  g.fillStyle='rgba(43,32,80,.55)';g.beginPath();g.roundRect(W/2-34,H-9,68,4,2);g.fill();
  if(pcrash)drawCrash(g,(performance.now()-pcrash.at)/1000);
  g.textAlign='left';g.textBaseline='alphabetic';
  if(tcg)tcg.drawImage(pc,0,0,W,H)}

// ---------- 입력 ----------
addEventListener('keydown',e=>{keys[e.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&state!=='menu')e.preventDefault();
  if((e.code==='ArrowUp'||e.code==='KeyJ')&&!e.repeat)flap();
  if(e.code==='Space'&&!e.repeat&&state==='play')jbuf=JBUF;
  if(e.code==='KeyV'&&!e.repeat)setView(!fp);
  if(e.code==='KeyG'&&!e.repeat)setQ(!hq);
  if(e.code==='KeyM'&&!e.repeat){SET.snd=!SET.snd;saveSet();applyVol();toast(SET.snd?'Sound on':'Sound off')}
  if(e.code==='KeyR'&&!e.repeat&&state==='over')start(canCp());
  if(e.code==='KeyP'||e.code==='Escape'){if(state==='play'||state==='count')pause();else if(state==='pause')resume()}});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='play'||state==='count'))pause()});
function setView(v){fp=v;hero.visible=!fp;if(fp)yaw-=Math.PI/2;SET.fp=fp;saveSet();toast(fp?'First-person view':'Third-person view')}
$('phone').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();flap()});
let drag=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY}});
const dragEnd=e=>{if(drag&&e.pointerId===drag.id)drag=null};addEventListener('pointerup',dragEnd);addEventListener('pointercancel',dragEnd);
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const k=SET.sens;yaw-=(e.clientX-drag.x)*.006*k;if(fp)fpPitch=Math.max(-1.3,Math.min(.8,fpPitch-(e.clientY-drag.y)*.005*k));else camH=Math.max(1.2,Math.min(8,camH+(e.clientY-drag.y)*.02*k));drag.x=e.clientX;drag.y=e.clientY;lastManual=clock});
// 터치 조이스틱
const stick=$('stick'),knob=stick.firstElementChild;let joyId=null;
function moveJoy(e){const r=stick.getBoundingClientRect();let dx=(e.clientX-r.left-r.width/2)/40,dy=(e.clientY-r.top-r.height/2)/40;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}joy.x=dx;joy.y=dy;knob.style.transform=`translate(${dx*42}px,${dy*42}px)`}
stick.addEventListener('pointerdown',e=>{e.preventDefault();joyId=e.pointerId;stick.setPointerCapture(e.pointerId);moveJoy(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)moveJoy(e)});
const joyEnd=e=>{if(e.pointerId!==joyId)return;joyId=null;joy.x=joy.y=0;knob.style.transform=''};stick.addEventListener('pointerup',joyEnd);stick.addEventListener('pointercancel',joyEnd);
// 점프 버튼 두 개: 누른 채 다른 점프 버튼으로 슬라이드하면 그 버튼도 발동.
// 오발동 방지: 목표 버튼 중심부(반지름 60%)까지 들어가야 하고, 출발 버튼 원 밖으로 완전히 나간 뒤여야 하며, 한 번 들어갈 때 한 번만.
const JBTN={jump:$('tjump'),phone:$('tphone')},jPtr=new Map();
function jFire(k){JBTN[k].classList.add('on');if(k==='jump'){tHeld=true;if(state==='play')jbuf=JBUF}else flap()}
function jOff(k){JBTN[k].classList.remove('on');if(k==='jump')tHeld=[...jPtr.values()].some(p=>p.on==='jump')}
function jDist(k,x,y){const r=JBTN[k].getBoundingClientRect();return Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)/(r.width/2)}
for(const k in JBTN){const b=JBTN[k];
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch(_){}jPtr.set(e.pointerId,{on:k,armed:false});jFire(k)});
  b.addEventListener('pointermove',e=>{const p=jPtr.get(e.pointerId);if(!p)return;
    if(p.on&&jDist(p.on,e.clientX,e.clientY)>1.05){const was=p.on;p.on=null;p.armed=was;jOff(was)}
    if(!p.on&&p.armed){for(const o in JBTN)if(o!==p.armed&&jDist(o,e.clientX,e.clientY)<.6){p.on=o;p.armed=false;jFire(o);break}
      if(p.armed&&jDist(p.armed,e.clientX,e.clientY)<.6){p.on=p.armed;p.armed=false;JBTN[p.on].classList.add('on');if(p.on==='jump')tHeld=true}}});
  const end=e=>{const p=jPtr.get(e.pointerId);if(!p)return;jPtr.delete(e.pointerId);if(p.on)jOff(p.on)};
  b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);b.addEventListener('lostpointercapture',end)}
$('pbtn').addEventListener('click',e=>{e.preventDefault();e.currentTarget.blur();if(state==='play'||state==='count')pause()});
$('tpause').addEventListener('pointerdown',e=>{e.preventDefault();if(state==='play'||state==='count')pause()});
document.body.classList.toggle('touch',isTouch);
// 게임패드
function pollPad(){const list=navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[];const p=list[0];if(!p){gp.x=gp.y=gp.cx=0;return}
  const dz=v=>Math.abs(v||0)<.18?0:v;gp.x=dz(p.axes[0]);gp.y=dz(p.axes[1]);gp.cx=dz(p.axes[2]);
  const a=!!p.buttons[0]?.pressed,b=!!(p.buttons[1]?.pressed||p.buttons[5]?.pressed||p.buttons[7]?.pressed),st=!!p.buttons[9]?.pressed;
  if(a&&!gp.a){if(state==='play')jbuf=JBUF;else if(!ov.hidden&&document.activeElement&&document.activeElement.tagName==='BUTTON')document.activeElement.click()}
  if(b&&!gp.b)flap();if(st&&!gp.st){if(state==='play')pause();else if(state==='pause')resume()}
  gp.a=a;gp.b=b;gp.st=st}

// ---------- 화면 전환 ----------
// 메뉴는 JS가 직접 그린다: 브라우저가 예전 index.html을 캐시해 두어도 새 메뉴가 깨지지 않게
const ov=$('ov'),card=$('card'),MENU='<h1>Heads Down</h1><div class="btns col"><button id="m_start">Start</button><button class="alt" id="m_daily">Daily</button><button class="alt" id="m_rec">Records</button><button class="alt" id="m_set">Settings</button></div><button class="qbtn" id="m_help" aria-label="Help">?</button><a class="qbtn hbtn" id="m_home" href="../" aria-label="Home"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h4.5v-6h4v6h4.5V9.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg></a>';card.innerHTML=MENU;
const fmt=t=>(t/60|0)+':'+String(t%60|0).padStart(2,'0');
let rec=[{h:0,t:0},{h:0,t:0},{h:0,t:0}];
try{const r=JSON.parse(localStorage.getItem('smombie-rec'));if(Array.isArray(r))r.slice(0,3).forEach((x,i)=>{if(x&&typeof x.h==='number')rec[i]=x});const old=JSON.parse(localStorage.getItem('smombie-best'));if(old&&old.t&&!rec[1].t){rec[1].t=old.t;rec[1].h=Math.max(rec[1].h,67)}}catch(e){}
const saveRec=()=>{try{localStorage.setItem('smombie-rec',JSON.stringify(rec))}catch(e){}};
const MODE=['Easy','Normal','Hard'];
let daily=false,dkey='',drec={d:'',h:0,t:0,n:0};
try{const o=JSON.parse(localStorage.getItem('smombie-daily'));if(o&&typeof o.h==='number')drec=o}catch(e){}
const saveDaily=()=>{try{localStorage.setItem('smombie-daily',JSON.stringify(drec))}catch(e){}};
const todayRec=k=>{if(drec.d!==k)drec={d:k,h:0,t:0,n:0};return drec};
const curRec=()=>daily?todayRec(dkey):rec[diff];
// 내 기록: 난이도별 판 수. 이 브라우저(localStorage)에만 저장하고 어디에도 보내지 않는다
let runs=[0,0,0];
try{const o=JSON.parse(localStorage.getItem('smombie-runs'));if(Array.isArray(o))o.slice(0,3).forEach((x,i)=>{if(typeof x==='number')runs[i]=x})}catch(e){}
const saveRuns=()=>{try{localStorage.setItem('smombie-runs',JSON.stringify(runs))}catch(e){}};
function records(){
  const st=(l,v)=>`<div><small>${l}</small><b>${v}</b></div>`;
  const dr=todayRec(todayKey());
  const rows=MODE.map((m,i)=>`<div class="rrow rd${i}"><span class="rn">${m}</span>${st('Best',rec[i].h?rec[i].h+'m':'-')}${st('Clear',rec[i].t?fmt(rec[i].t):'-')}${st('Runs',runs[i])}</div>`).join('')
    +`<div class="rrow rd1"><span class="rn">Today</span>${st('Best',dr.h?dr.h+'m':'-')}${st('Clear',dr.t?fmt(dr.t):'-')}${st('Runs',dr.n)}</div>`;
  card.innerHTML=`<h2>Records</h2><div class="rbox">${rows}</div>
  <div class="btns"><button id="b9">Back</button><button class="ghost" id="b7">Reset</button></div>`;
  $('b9').onclick=menu;$('b7').onclick=()=>{const b=$('b7');if(b.dataset.ok){rec=[{h:0,t:0},{h:0,t:0},{h:0,t:0}];runs=[0,0,0];drec={d:'',h:0,t:0,n:0};saveRec();saveRuns();saveDaily();try{localStorage.removeItem('smombie-best')}catch(e){}records()}else{b.dataset.ok=1;b.textContent='Tap again to reset'}};$('b9').focus()}
const K=k=>`<kbd>${k}</kbd>`;
const CTL_K=[[`<div class="wasd">${K('W')}<br>${K('A')}${K('S')}${K('D')}</div>`,'Walk'],[`<kbd class="wide">Space</kbd>`,'Jump'],[K('↑')+K('J'),'Phone jump'],[K('←')+K('→'),'Camera'],[K('V'),'View'],[K('M'),'Sound']];
const CTL_T=[['<i class="t-stick"><i></i></i>','Walk'],['<i class="t-btn t-jump">Jump</i>','Jump'],['<i class="t-btn t-phone"><svg viewBox="0 0 24 24" width="26" height="26"><rect x="6" y="1.5" width="12" height="21" rx="2.6" fill="none" stroke="currentColor" stroke-width="2"/><rect x="8.2" y="4.6" width="7.6" height="12.6" rx=".8" fill="currentColor" opacity=".35"/><circle cx="12" cy="19.6" r="1.1" fill="currentColor"/></svg></i>','Phone jump'],['<i class="t-drag">⟷</i>','Camera']];
function bindMenu(){$('m_start').onclick=pickDiff;$('m_daily').onclick=()=>{daily=true;diff=1;start(false)};$('m_rec').onclick=records;$('m_set').onclick=()=>settings(menu);$('m_help').onclick=help;$('m_start').focus()}
// 시작 → 난이도 선택
function pickDiff(){card.innerHTML=`<h2>Difficulty</h2><div class="btns col"><button class="alt" data-diff="0">Easy</button>
  <button data-diff="1">Normal</button><button class="hard" data-diff="2">Hard</button></div>
  <div class="btns" style="margin-top:20px"><button class="ghost" id="b9">Back</button></div>`;
  card.querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{daily=false;diff=+b.dataset.diff;start(false)});$('b9').onclick=menu;card.querySelector(`[data-diff="${diff}"]`).focus()}
// 도움말: 조작법만 (터치 기기면 터치, 아니면 키보드)
function help(){const L=isTouch?CTL_T:CTL_K;
  card.innerHTML=`<h2>Controls</h2><div class="keys${isTouch?' t':''}">${L.map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
  <div class="btns"><button id="b9">Back</button></div>`;$('b9').onclick=menu;$('b9').focus()}
function toast(t){const el=$('toast');el.textContent=t;el.style.opacity=1;clearTimeout(toast.h);toast.h=setTimeout(()=>el.style.opacity=0,1400)}
function resetCrumble(){for(const b of plats)if(b.kind==='crumble'){b.gone=false;b.ct=0;b.fy=0;b.mesh.visible=true;b.mesh.position.copy(b.base)}}
const TUT_K=[['Walk with W A S D','Movement follows the camera'],['Press Space to jump!','Hop up to the next platform'],['Press ↑ or J to make the kid in your phone jump','You can also click the phone'],['The water is rising. Climb!','Keep an eye on the phone game too']];
const TUT_T=[['Drag the left circle to walk',''],['Tap the jump button',''],['Tap the blue phone button','The kid in your phone jumps'],['The water is rising. Climb!','Keep an eye on the phone game too']];
function tutShow(){const el=$('tut');if(!tut||state==='menu'){el.hidden=true;return}const L=(isTouch?TUT_T:TUT_K)[tut.step];el.hidden=false;el.innerHTML=L[0]+(L[1]?`<small>${L[1]}</small>`:'')}
function tutNext(){tut.step++;tut.t=0;beep(880,.08,'triangle',.07);tutShow()}
function tutTick(dt){if(!tut)return;tut.t+=dt;
  if(tut.step===0){if(Math.hypot(hv.x,hv.y)>2.5)tut.m=(tut.m||0)+dt;if(tut.m>.6)tutNext()}
  else if(tut.step===3&&tut.t>3.5){tut=null;tutDone=true;try{localStorage.setItem('smombie-tut','1')}catch(e){}tutShow()}}
function start(fromCp){bgmI=0;
  ensureAudio();
  if(!fromCp){cpIdx=-1;runT=0;deaths=0;maxH=0;cleared=false;endT=0;clearT=0;
    // 새 판: 새 탑. 데일리는 오늘 날짜 시드라 다시 해도 같은 탑
    if(daily)dkey=todayKey();const seed=daily?+dkey.replace(/-/g,''):1+Math.random()*2e9|0;buildPlats(seed);PRN=rng(seed^777)}else cleared=false;
  tut=!fromCp&&!tutDone?{step:0,t:0}:null;if(tut){tutDone=true;try{localStorage.setItem('smombie-tut','1')}catch(e){}}crumbleSeen=false;
  const s=cpIdx>=0?plats[cpIdx]:null;
  if(s)P.set(s.c.x,s.c.y+s.hy,s.c.z);else{const b=plats[0];P.set(b.c.x,b.c.y+b.hy,b.c.z)}
  vy=0;hv.set(0,0);kn.set(0,0);airTop=P.y;gr=null;onG=true;lastManual=-9;yaw=autoYaw()-(fp?Math.PI/2:0);
  waterReset();resetCrumble();$('boom').textContent='';$('warn').style.opacity=0;
  phoneReset();ov.hidden=true;state='count';cd=3;fpsHold=1;tutShow()}
function pause(){state='pause';ov.hidden=false;
  card.innerHTML=`<h2>Paused</h2><div class="btns" style="flex-direction:column;align-items:center"><button id="b1">Resume</button>${canCp()?'<button class="alt" id="b5">From checkpoint</button>':''}<button class="alt" id="b2">Restart</button><button class="alt" id="b6">Settings</button><button class="alt" id="b3">Menu</button></div>`;
  $('b1').onclick=resume;if($('b5'))$('b5').onclick=()=>start(true);$('b2').onclick=()=>start(false);$('b6').onclick=()=>settings(pause);$('b3').onclick=menu;$('b1').focus()}
function resume(){ov.hidden=true;state='count';cd=1.5;fpsHold=1}
function settings(back){
  const row=(l,id,v)=>`<span>${l}</span><button class="alt" id="${id}">${v}</button>`,onoff=v=>v?'On':'Off';
  const draw=()=>{card.innerHTML=`<h2>Settings</h2><div class="set">${row('Quality','s_q',hq?'High':'Low')}${row('Sound','s_snd',onoff(SET.snd))}
    <span>Volume</span><input type="range" id="s_vol" min="0" max="1" step=".05" value="${SET.vol}" aria-label="Volume">
    ${row('Music','s_bgm',onoff(SET.bgm))}${row('View','s_fp',fp?'1st person':'3rd person')}
    <span>Camera speed</span><input type="range" id="s_sens" min=".4" max="2" step=".1" value="${SET.sens}" aria-label="Camera speed">
    ${row('Screen shake','s_sh',onoff(SET.shake))}</div><div class="btns"><button id="s_back">Back</button></div>`;
    $('s_q').onclick=()=>{setQ(!hq,true);try{localStorage.setItem('smombie-q2',hq?'high':'low')}catch(e){}draw()};$('s_snd').onclick=()=>{SET.snd=!SET.snd;saveSet();applyVol();draw()};
    $('s_vol').oninput=e=>{SET.vol=+e.target.value;saveSet();applyVol()};$('s_bgm').onclick=()=>{SET.bgm=!SET.bgm;saveSet();draw()};
    $('s_fp').onclick=()=>{setView(!fp);draw()};$('s_sens').oninput=e=>{SET.sens=+e.target.value;saveSet()};
    $('s_sh').onclick=()=>{SET.shake=!SET.shake;saveSet();draw()};
    $('s_back').onclick=back;$('s_back').focus()};
  ov.hidden=false;draw()}
// ---------- 결과 공유: 난이도·기록을 그린 카드 이미지 + 사이트 링크 ----------
const SITE=new URL('..',location.href).href; // 사이트 첫 화면 (도메인이 바뀌어도 그대로 맞음)
async function shareImage(info){return cardBlob(await drawCard(info))}
async function shareResult(info,text,back){const blob=await shareImage(info),file=new File([blob],'heads-down.png',{type:'image/png'});
  // 폰처럼 이미지 공유가 되는 곳은 바로 공유 창을 띄운다
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:text+' '+SITE});return}catch(e){if(e.name==='AbortError')return}}
  // 안 되면 카드 이미지와 링크를 보여 주고 복사/저장 버튼을 준다
  const url=URL.createObjectURL(blob);card.innerHTML=`<h2>Share</h2><img src="${url}" alt="Result card" style="display:block;max-width:100%;max-height:46vh;margin:0 auto 12px;border-radius:12px">
  <input id="slink" readonly value="${SITE}" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #ffffff33;background:#0c0a24;color:#fff;font:15px monospace;margin:0 0 16px">
  <div class="btns"><button id="s1">Copy link</button><button class="alt" id="s2">Save image</button><button class="alt" id="s3">Back</button></div>`;
  $('s1').onclick=()=>{navigator.clipboard?.writeText(text+' '+SITE).then(()=>toast('Link copied'),()=>{$('slink').select();toast('Press Ctrl+C to copy')})};
  $('s2').onclick=()=>{const l=document.createElement('a');l.href=url;l.download='heads-down.png';l.click()};
  $('s3').onclick=()=>{URL.revokeObjectURL(url);back()};$('s1').focus()}
function result(why){
  const h=Math.max(0,Math.round(Math.max(maxH,P.y))),r=curRec();let nb=false; // h: 이번 판에서 올라간 최대 높이
  if(h>r.h){r.h=h;nb=true}if(daily){r.n++;saveDaily()}else{saveRec();runs[diff]++;saveRuns()}
  const tag=daily?`Daily ${dayLabel(dkey)}`:MODE[diff];
  const share=`Heads Down (${tag}) ${cleared?`Charged up and climbed ${h}m in ${fmt(runT)}`:`Climbed ${h}m and lasted ${fmt(runT)}`}`;
  ov.hidden=false;card.innerHTML=`<h2>Game over</h2>${daily?`<div style="margin:-6px 0 10px;font-weight:700;opacity:.75;letter-spacing:.04em">Daily · ${dayLabel(dkey)}</div>`:''}${nb?'<span class="newrec">New best!</span>':''}
  <div class="big"><div><b>${h}<i>m</i></b></div><div><b>${fmt(runT)}</b></div></div>
  <div class="btns">${canCp()?'<button id="b1">From checkpoint</button>':''}<button${canCp()?' class="alt"':''} id="b2">Restart</button><button class="alt" id="b4">Share</button><button class="alt" id="b3">Menu</button></div>`;
  if($('b1')){$('b1').onclick=()=>start(true);$('b1').focus()}else $('b2').focus();
  $('b2').onclick=()=>start(false);$('b3').onclick=menu;
  const info={mode:tag,diff,h,time:fmt(runT),cleared,clearTime:fmt(clearT||r.t||runT),best:r.h,newBest:nb,top:Math.round(topY)};$('b4').onclick=()=>shareResult(info,share,()=>result(why))}
function die(why,sfx,delay=0){if(state!=='play')return;state='over';deaths++;if(sfx)sfx();else beep(140,.5,'sawtooth',.08);$('warn').style.opacity=0;$('boom').textContent='';tut=null;tutShow();
  clearTimeout(dieT);if(delay)dieT=setTimeout(()=>{if(state==='over')result(why)},delay);else result(why)}
function menu(){state='menu';tut=null;tutShow();ov.hidden=false;card.innerHTML=MENU;bindMenu();P.set(11.5,0,-1.5);cpIdx=-1;runT=0;maxH=0;cleared=false;endT=0;wY=-3;wOn=false;wShow=false;hv.set(0,0);vy=0;phoneReset();$('warn').style.opacity=0;resetCrumble()}
// 옥상 충전 패드: 클리어 시간을 기록하고 무한 모드로 이어 간다
function charge(){cleared=true;clearT=runT;endT=0;const r=curRec();if(!r.t||runT<r.t)r.t=runT;if(daily)saveDaily();else saveRec();
  beep(660,.15,'triangle',.08);setTimeout(()=>beep(990,.3,'triangle',.08),150);toast(`Fully charged in ${fmt(runT)}! Keep climbing`)}

// ---------- 차오르는 물 ----------
// 가벼운 물: 불투명(뒤에 잠긴 물체를 덮어 그리기·섞기 비용이 없음), 물결 cos 5번 → 2번,
// atan 넣은 출렁이는 테두리는 빼고(거품 링 메시가 이미 있음) 반사광은 거듭제곱 몇 번으로 싸게.
const water=new THREE.Mesh(new THREE.PlaneGeometry(600,600,1,1),new THREE.ShaderMaterial({
  uniforms:{t:{value:0},camP:{value:new THREE.Vector3()}},
  vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float t;uniform vec3 camP;varying vec3 vW;
  void main(){vec2 p=vW.xz;float a=cos((p.x+p.y)*.9+t*2.1),b=cos((p.x-p.y)*1.7-t*2.7);
  vec3 n=normalize(vec3(-(a+b)*.03,.22,-(a-b)*.03));
  vec3 d=camP-vW;float dl=length(d);vec3 v=d/dl;float f=1.-max(dot(n,v),0.);
  vec3 c=mix(vec3(.01,.06,.16),vec3(.03,.3,.55),.45+.3*n.x)+vec3(.45,.28,.75)*(f*f*f*.45);
  float s=max(dot(reflect(-v,n),vec3(-.6,.46,-.65)),0.);s*=s;s*=s;s*=s;s*=s;s*=s;s*=s;c+=vec3(1.,.95,.85)*s*.6;
  c=mix(c,vec3(.17,.12,.34),1.-exp(-dl*.0085));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));
water.rotation.x=-Math.PI/2;scene.add(water);
const foam=new THREE.Mesh(new THREE.RingGeometry(TR,TR+.5,48),new THREE.MeshBasicMaterial({color:0xcff6ff,transparent:true,opacity:.7,side:THREE.DoubleSide}));foam.rotation.x=-Math.PI/2;scene.add(foam);
let wY=-3,wDelay=0,wT=0,wOn=false,wShow=false; // wShow: 아직 안 올라와도 그려 둠 (체크포인트 시작)
// 물은 플레이어와 상관없이 정해진 속도 곡선대로 올라간다 (m/s).
// 처음 10초는 천천히 출발, 이후 W0에서 매초 WACC씩 빨라져 WCAP에서 멈춤. 충전 뒤(무한 모드)는 아래 참고.
// 무한 모드는 WCAP에서 매초 WEACC씩 빨라져 WEND에서 멈춘다 (보통 약 1분). 실수 없이 오르면 약 1.47m/s라서 WEND보다 빠르다: 잘 오르면 잡히지 않고 실수하면 따라잡힌다.
// 어려움: 출발 지연 1초, 처음부터 거의 최고 속도(WR0)로 올라와 쉬지 않고 계속 뛰어야 한다.
const W0=[.5,.66,1.1],WACC=[.004,.005,.005],WCAP=[.8,.95,1.25],WEND=[1.05,1.2,1.35],WR0=[.3,.3,.75],WDLY=[2,2,1],WEACC=[.004,.004,.002];let shake=0,rumble=null,rg=null;
// 물방울: 메시 40개(드로우콜 40번) 대신 인스턴스 메시 하나로 한 번에 그린다
const bubG=new THREE.SphereGeometry(.12,6,4),bubM=new THREE.MeshBasicMaterial({color:0xdff8ff}),BUBN=24,bubI=new THREE.InstancedMesh(bubG,bubM,BUBN),bubs=[],bubMx=new THREE.Matrix4();
bubI.count=0;bubI.frustumCulled=false;scene.add(bubI);
function initRumble(){if(!ac||rumble)return;const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  rumble=ac.createBufferSource();rumble.buffer=n;rumble.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=180;rg=ac.createGain();rg.gain.value=0;rumble.connect(f).connect(rg).connect(mg);rumble.start()}
// 물은 시작(카운트다운)부터 길바닥을 얕게 덮고 보이게 둔다. 예전엔 출발 2초 뒤 땅 높이(0.04m)에서 갑자기 나타났고,
// 물결(±0.08m)이 땅·도로 높이를 오르내리며 바닥과 겹쳐 깜빡이고, 화면 아래를 덮는 물 그리기 비용이 한순간에 늘어 끊겨 보였다.
// 0.15m에서 시작하면 물결이 내려가도 도로(0.01~0.02m)보다 위라서 겹치지 않는다.
function waterReset(){wY=cpIdx>=0?plats[cpIdx].c.y-7:.15;wDelay=WDLY[diff];wT=0;wOn=false;wShow=true;initRumble()}
function updateWater(dt){
  if(state==='play'&&!(tut&&tut.step<3)){if(wDelay>0)wDelay-=dt;else{wOn=true;wT+=dt;const base=Math.min(WCAP[diff],W0[diff]*Math.min(1,WR0[diff]+wT/10*(1-WR0[diff]))+WACC[diff]*wT);wY+=(cleared?Math.min(WEND[diff],WCAP[diff]+WEACC[diff]*endT):base)*dt}}
  if(state==='play'&&cleared)endT+=dt;
  const gpw=P.y-wY,near=state==='play'&&wOn?Math.max(0,Math.min(1,(6-gpw)/6)):0;
  shake=near>.5&&SET.shake?(near-.5)*.5:0;
  if(rg)rg.gain.setTargetAtTime(state==='play'?.03+near*.35:0,ac.currentTime,.1);
  if(state==='play'&&near>0&&Math.random()<near*.6&&bubs.length<BUBN){const a=Math.random()*6.28,r=.5+Math.random()*3;
    bubs.push({x:P.x+Math.cos(a)*r,y:wY,z:P.z+Math.sin(a)*r,v:2+Math.random()*3,l:.6+Math.random()*.4})}
  for(let i=bubs.length-1;i>=0;i--){const u=bubs[i];u.v-=9*dt;u.y+=u.v*dt;u.l-=dt;if(u.l<=0)bubs.splice(i,1)}
  for(let i=0;i<bubs.length;i++)bubI.setMatrixAt(i,bubMx.makeTranslation(bubs[i].x,bubs[i].y,bubs[i].z));bubI.count=bubs.length;bubI.instanceMatrix.needsUpdate=true;
  const wv=wY+Math.sin(clock*1.3)*.08;water.position.y=wv;water.visible=wOn||wShow;
  {const wet=wOn||wShow;for(const u of SUB)u.o.visible=!(wet&&u.top<wv-.05)&&!(u.far&&lite>0)}
  foam.position.y=wv+.02;foam.visible=wOn||wShow;foam.scale.setScalar((wv<topY?1:TR2/TR)*(1+Math.sin(clock*2)*.03));}

// ---------- 물리 ----------
function boxHit(b,prevY){
  const dx=P.x-b.c.x,dz=P.z-b.c.z;let lx=dx*b.cs-dz*b.sn,lz=dx*b.sn+dz*b.cs;
  const ox=b.hx+PR-Math.abs(lx),oz=b.hz+PR-Math.abs(lz);if(ox<=0||oz<=0)return;
  if(b.gone)return;const top=b.c.y+b.hy,bot=b.c.y-b.hy;if(P.y>=top||P.y+PH<=bot)return;
  if((prevY>=top-.06&&vy<=0)||(top-P.y<.3&&vy<=.1)){P.y=top;vy=0;onG=true;gr=b;return}
  if(prevY+PH<=bot+.06&&vy>0){P.y=bot-PH;vy=0;return}
  if(ox<oz)lx+=Math.sign(lx)*ox;else lz+=Math.sign(lz)*oz;
  P.x=b.c.x+lx*b.cs+lz*b.sn;P.z=b.c.z-lx*b.sn+lz*b.cs}
function updateWorld(dt){
  for(const b of plats){
    if(b.kind==='move'){const nx=b.base.x+b.tx*Math.sin(clock*b.spd+b.ph)*b.amp,nz=b.base.z+b.tz*Math.sin(clock*b.spd+b.ph)*b.amp;b.d.set(nx-b.c.x,0,nz-b.c.z);b.c.x=nx;b.c.z=nz;b.mesh.position.copy(b.c)}
    if(b.kind==='sweep'){b.ba+=1.9*dt;b.bar.rotation.y=b.ba}
    if(b.lamp)b.lamp.material.emissiveIntensity=b.i<=(cpIdx>=0?plats[cpIdx].i:-1)?1.2:.4}
  for(const b of plats){if(b.kind!=='crumble')continue;
    if(b.gone){b.fy+=dt;b.mesh.position.set(b.base.x,b.base.y-b.fy*b.fy*7,b.base.z);b.mesh.visible=b.fy<1.4;if(b.fy>4){b.gone=false;b.ct=0;b.mesh.visible=true;b.mesh.position.copy(b.base)}}
    else{if(state==='play'&&onG&&gr===b)b.ct+=dt;else b.ct=Math.max(0,b.ct-dt*.5);const sh=b.ct*.08;b.mesh.position.set(b.base.x+(Math.random()-.5)*sh,b.base.y,b.base.z+(Math.random()-.5)*sh);
      if(b.ct>.8){b.gone=true;b.fy=0;if(gr===b){onG=false;gr=null}beep(150,.25,'square',.06)}}}
  const carsOn=wY<.6;
  for(const c of cars){c.g.visible=carsOn;c.a+=c.s*dt/ (c.r/18);c.g.position.set(Math.cos(c.a)*c.r,0,Math.sin(c.a)*c.r);c.g.rotation.y=-c.a+(c.s>0?Math.PI:0)}
  bolt.rotation.y+=dt*1.5;bolt.position.y=topY+2+Math.sin(clock*2)*.2;bolt.visible=beam.visible=!cleared}
function updatePlayer(dt){
  if(onG&&gr&&gr.kind==='move'){P.x+=gr.d.x;P.z+=gr.d.z}
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ix=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x+gp.x,iz=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y-gp.y;
  const mag=Math.min(1,Math.hypot(ix,iz));let mx=fx*iz-fz*ix,mz=fz*iz+fx*ix;const ml=Math.hypot(mx,mz);if(ml>.05){mx/=ml;mz/=ml;face=Math.atan2(mx,mz)}else{mx=mz=0}
  const tx=mx*SPD*mag,tz=mz*SPD*mag,k=Math.min(1,(onG?(tx*hv.x+tz*hv.y>=hv.x*hv.x+hv.y*hv.y-.01&&mag>0?36:16):6)*dt);hv.x+=(tx-hv.x)*k;hv.y+=(tz-hv.y)*k;
  kn.multiplyScalar(Math.max(0,1-2.5*dt));knockCd-=dt;
  coyote=onG?COYOTE:coyote-dt;jbuf-=dt;
  if(jbuf>0&&coyote>0){vy=JV;onG=false;coyote=0;jbuf=0;gr=null;sweep(380,760,.12,'square',.09);if(tut&&tut.step===1)tutNext()}
  const wasG=onG;const S=4,h=dt/S,held=keys.Space||tHeld||gp.a;
  for(let s=0;s<S;s++){
    const prevY=P.y;vy=Math.max(vy-G*(held&&Math.abs(vy)<HANG_V?HANG_G:1)*h,-40);
    P.x+=(hv.x+kn.x)*h;P.z+=(hv.y+kn.y)*h;P.y+=vy*h;onG=false;
    if(P.y<=0){P.y=0;vy=0;onG=true;gr=null}
    for(const b of plats)if(Math.abs(b.c.y-P.y)<3)boxHit(b,prevY);
    const d=Math.hypot(P.x,P.z);
    if(d<TR+PR&&P.y<topY&&P.y+PH>0){if(prevY>=topY-.06&&d<TR+.15){P.y=topY;vy=0;onG=true;gr='roof'}else{const q=(TR+PR)/(d||1);P.x*=q;P.z*=q}}
    // 옥상 위 좁은 탑: 옥상에 내려앉은 스텝에도 밀어낸다 (예전엔 else라서 옥상에서 탑 안으로 걸어 들어갈 수 있었다)
    const d2=Math.hypot(P.x,P.z);if(P.y+PH>topY&&d2<TR2+PR){const q=(TR2+PR)/(d2||1);P.x*=q;P.z*=q}}
  if(!onG)airTop=Math.max(airTop,P.y);
  else{if(!wasG&&airTop-P.y>FALL)return die(`Fell ${Math.round(airTop-P.y)}m. The screen is cracked too.`);if(!wasG&&airTop-P.y>.8)beep(110,.07,'sine',.06);airTop=P.y}
  $('warn').style.opacity=!onG&&airTop-P.y>FALL*.55?Math.min(1,(airTop-P.y)/FALL):0;
  // 회전 차단봉
  for(const b of plats){if(b.kind!=='sweep'||knockCd>0)continue;const by=b.c.y+b.hy+.35;if(P.y>by+.12||P.y+PH<by-.12)continue;
    const ux=Math.cos(b.ba),uz=-Math.sin(b.ba),rx=P.x-b.c.x,rz=P.z-b.c.z,al=Math.max(-b.L,Math.min(b.L,rx*ux+rz*uz));
    if(Math.hypot(rx-ux*al,rz-uz*al)<PR+.14){const sg=Math.sign(al)||1;kn.set(-Math.sin(b.ba)*sg*9,-Math.cos(b.ba)*sg*9);vy=6.5;onG=false;gr=null;knockCd=.5;beep(220,.15,'sawtooth',.06);toast('Bonk!')}}
  // 자동차
  if(P.y<1.4&&wY<.6)for(const c of cars){const dx=P.x-c.g.position.x,dz=P.z-c.g.position.z,cs=Math.cos(c.g.rotation.y),sn=Math.sin(c.g.rotation.y);
    const lx=dx*cs-dz*sn,lz=dx*sn+dz*cs;if(Math.abs(lx)<.9+PR&&Math.abs(lz)<1.9+PR)return die('Hit by a car while staring at the phone. Look up on the street.')}
  // 물
  const gapW=P.y-wY;
  if(wOn&&gapW<-.25)return die('Fell in the water. The phone is soaked.',splash);
  if(onG&&gr&&gr.kind==='crumble'&&!crumbleSeen){crumbleSeen=true;toast('Crumbling platform! Keep moving')}
  // 체크포인트 / 골
  if(onG&&gr&&gr.cp&&gr.i>(cpIdx>=0?plats[cpIdx].i:-1)){cpIdx=plats.indexOf(gr);toast('Checkpoint saved');beep(780,.2,'triangle',.06)}
  if(!cleared&&((onG&&gr==='roof'&&Math.hypot(P.x-PADP.x,P.z-PADP.z)<1.3)||P.y>topY+2))charge();
  // 애니메이션
  const sp=Math.hypot(hv.x,hv.y);walk+=sp*dt*2.2;
  let df=face-hero.rotation.y;df=Math.atan2(Math.sin(df),Math.cos(df));hero.rotation.y+=df*Math.min(1,(onG?20:12)*dt)}
function shadowY(){let best=0;for(const b of plats){if(b.gone)continue;const top=b.c.y+b.hy;if(top>P.y+.05||top<best)continue;const dx=P.x-b.c.x,dz=P.z-b.c.z;
  if(Math.abs(dx*b.cs-dz*b.sn)<b.hx&&Math.abs(dx*b.sn+dz*b.cs)<b.hz)best=top}
  if(Math.hypot(P.x,P.z)<TR&&P.y>=topY-.05)best=Math.max(best,topY);return best}
function autoYaw(){const a=Math.atan2(P.z,P.x);return Math.atan2(Math.cos(a),Math.sin(a))}
const camPos=new THREE.Vector3(),look=new THREE.Vector3();
function updateCam(dt,snap){
  const rot=(keys.ArrowLeft||keys.KeyQ?1:0)-(keys.ArrowRight||keys.KeyE?1:0)-gp.cx;if(rot){yaw+=rot*2.2*dt*SET.sens;lastManual=clock}
  if(fp){cam.position.set(P.x,P.y+1.55,P.z);const cp=Math.cos(fpPitch);look.set(P.x-Math.sin(yaw)*cp,P.y+1.55+Math.sin(fpPitch),P.z-Math.cos(yaw)*cp);cam.lookAt(look);camPos.copy(cam.position);return}
  if(clock-lastManual>1.6&&state==='play'){let d=autoYaw()-yaw;d=Math.atan2(Math.sin(d),Math.cos(d));yaw+=d*Math.min(1,1.6*dt)}
  const dist=7.5;let vx=Math.sin(yaw)*dist,vz=Math.cos(yaw)*dist,t=1;
  const up=P.y>topY-.2,a=vx*vx+vz*vz,b=2*(P.x*vx+P.z*vz),c=P.x*P.x+P.z*P.z-((up?TR2:TR)+.4)**2,disc=b*b-4*a*c;
  const clip=up||P.y+camH<topY+.5;let cx=P.x+vx,cz=P.z+vz,ch=1;
  // 탑에 가리면 카메라를 당겨 온다. 단, 탑에 바짝 붙은 상태(탑 반지름+0.4 안쪽이거나 2m 안에서 가림)에서는
  // 예전엔 카메라가 탑 안으로 들어가 탑 너머로 물에 잠긴 것처럼 보였다 → 이때는 탑 벽을 따라 옆으로 비켜 선다.
  if(clip&&disc>0){const t1=(-b-Math.sqrt(disc))/(2*a);
    if(c>=0&&t1>0&&t1<1&&t1*dist>=2.2){t=t1*.95;cx=P.x+vx*t;cz=P.z+vz*t;ch=.5+t*.5}
    else if((c<0&&b<0)||(t1>0&&t1<1)){const d=Math.hypot(P.x,P.z)||1,nx=P.x/d,nz=P.z/d,dot=vx*nx+vz*nz;
      let ox=vx-nx*dot,oz=vz-nz*dot,L=Math.hypot(ox,oz);if(L<.01){ox=-nz;oz=nx;L=1}
      cx=P.x+ox/L*dist*.5+nx*.6;cz=P.z+oz/L*dist*.5+nz*.6;ch=.75}}
  if(clip){const R=(up?TR2:TR)+.4,cr=Math.hypot(cx,cz);if(cr<R){const q=R/(cr||1);cx*=q;cz*=q}}
  const tgt=new THREE.Vector3(cx,P.y+camH*ch,cz);
  if(snap)camPos.copy(tgt);else camPos.lerp(tgt,Math.min(1,10*dt));
  cam.position.copy(camPos);if(shake)cam.position.add(new THREE.Vector3((Math.random()-.5)*shake,(Math.random()-.5)*shake,(Math.random()-.5)*shake));look.set(P.x,P.y+1.2,P.z);cam.lookAt(look)}

// ---------- 루프 ----------
let last=performance.now(),autoQ=false,fpsN=0,fpsT=0,fpsGood=0,fpsHold=0;const STEP=1/60;
setQ(hq,true);hero.visible=!fp;P.set(11.5,0,-1.5);yaw=autoYaw();phoneReset();bindMenu();resize();
// 렉 방지: 플레이 중 자동 화질 낮춤은 해상도와 비만 줄임. 그림자를 끄면 모든 셰이더를 다시 컴파일해서 한동안 멈추기 때문
// 느린 기기: 해상도보다 눈에 덜 띄는 것부터 줄인다. 1단계 먼 고층빌딩 숨김(삼각형·드로우콜 절약),
// 2단계 손에 든 3D 폰 화면 텍스처를 한 프레임 걸러 갱신. 그래도 느리면 그때 해상도를 낮춘다(바닥값 아래로는 안 감).
let lite=0;
function liteStep(){lite++;if(lite===1){farCity.forEach(m=>m.visible=false)}}
function lowerResolution(){hq=false;resK=1;resize();const qb=$('qbtn');if(qb)qb.textContent='Quality: Low'}
// 렉 방지: 로딩 중에 장면 전체를 한 번 미리 그린다.
// three.js는 텍스처(네온 간판 등)와 모델 데이터를 화면에 처음 들어오는 순간 GPU로 올리는데,
// 시작 직후 카메라가 돌면서 처음 보는 것들이 하나씩 올라가며 살짝살짝 멈췄다.
// 화면 밖 물체도 빠짐없이 그리도록 잘라내기를 잠깐 끄고, 물·거품·물방울도 잠깐 보이게 해서 셰이더까지 함께 준비한다.
{const warm=[water,foam],was=warm.map(o=>o.visible),hid=[],fc=[];bubI.count=1;warm.forEach(o=>o.visible=true);
  scene.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}if(o.frustumCulled){fc.push(o);o.frustumCulled=false}});
  renderer.compile(scene,cam);renderer.render(scene,cam);
  hid.forEach(o=>o.visible=false);fc.forEach(o=>o.frustumCulled=true);warm.forEach((o,i)=>o.visible=was[i]);bubI.count=0}
function step(dt){pollPad();
  if(state==='menu'){clock+=dt;yaw+=dt*.15;updateWorld(dt)}
  if(state==='count'){cd-=dt*2.5;if(cd<=0)state='play'} // 3-2-1을 2.5배 빠르게 (숫자 하나에 0.4초)
  if(state==='play'){clock+=dt;runT+=dt;if(P.y>topY-20){ensureTower(P.y+90);ensurePlats(P.y+35)}updateWorld(dt);updatePlayer(dt);if(state==='play')maxH=Math.max(maxH,P.y);if(state==='play'){phoneUpdate(dt);tutTick(dt)}}
  updateWater(dt);animHero(dt,Math.hypot(hv.x,hv.y),onG||state!=='play',vy);updateCam(dt,state==='count'&&cd>2.9)}
// 성능 확인용 표시: 주소 뒤에 ?perf 를 붙이면 왼쪽 아래에 fps·프레임 시간·그리기 횟수가 나온다.
// 숫자 키 1~5로 그림자/비/먼 도시/폰 화면 갱신/해상도를 켜고 끄며 원인을 좁힐 수 있다.
const PERF=/[?&]perf/.test(location.search)?{ft:[],js:[],el:null,off:{}}:null;
if(PERF){PERF.el=document.createElement('pre');PERF.el.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99;margin:0;padding:8px 10px;background:#000c;color:#7dffb0;font:12px/1.35 monospace;pointer-events:none;white-space:pre';document.body.appendChild(PERF.el);
  const gl=renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');PERF.gpu=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'?';
  const city=scene.children.filter(o=>o.isMesh&&!o.matrixAutoUpdate);
  addEventListener('keydown',e=>{const k=e.key,o=PERF.off;if(!'12345'.includes(k)||k==='')return;o[k]=!o[k];

    if(k==='3')city.forEach(m=>m.visible=!o[3]);
    if(k==='5'){renderer.setPixelRatio(o[5]?.6:Math.min(devicePixelRatio,hq?2:1.25));renderer.setSize(renderer.domElement.clientWidth,renderer.domElement.clientHeight,false)}})}
function perfTick(dt,js){if(!PERF)return;PERF.ft.push(dt*1000);PERF.js.push(js);if(PERF.ft.reduce((a,b)=>a+b,0)<1000)return;
  const f=[...PERF.ft].sort((a,b)=>a-b),avg=f.reduce((a,b)=>a+b)/f.length,j=PERF.js.reduce((a,b)=>a+b)/PERF.js.length,i=renderer.info.render,c=renderer.domElement,o=PERF.off;
  PERF.el.textContent=`fps ${(1000/avg).toFixed(0)}  frame p50 ${f[f.length>>1].toFixed(1)} / worst ${f[f.length-1].toFixed(1)} ms
js+render ${j.toFixed(1)} ms   draws ${i.calls}  tris ${(i.triangles/1000).toFixed(0)}k
canvas ${c.width}x${c.height}  quality ${hq?'High':'Low'}
${PERF.gpu}
[3] far city ${o[3]?'OFF':'on'}
[4] phone screen ${o[4]?'OFF':'on'}  [5] low res ${o[5]?'ON':'off'}`;PERF.ft.length=0;PERF.js.length=0}
// 글자가 바뀔 때만 DOM에 쓴다 (매 프레임 같은 글자를 다시 넣어도 브라우저가 레이아웃을 다시 계산함)
const txtC={};function setTxt(id,v){v=String(v);if(txtC[id]!==v){txtC[id]=v;$(id).textContent=v}}
function loop(t){requestAnimationFrame(loop);const t0=performance.now();const real=Math.min(.25,(t-last)/1000);last=t;
  // 매 프레임 실제로 흐른 시간만큼 진행한다 (1/60 이하 조각으로 나눠서).
  // 예전처럼 1/60초 고정 스텝만 쓰면 120·144Hz 모니터에서 움직이지 않는 프레임이 끼어 끊겨 보였다.
  const n=Math.max(1,Math.ceil(real/STEP-1e-6)),sdt=real/n;for(let i=0;i<n;i++)step(sdt);
  setTxt('count',state==='count'?Math.ceil(cd):'');
  hero.position.copy(P);heroLight.position.set(P.x+(cam.position.x-P.x)*.35,P.y+3.2,P.z+(cam.position.z-P.z)*.35);blob.position.set(P.x,shadowY()+.02,P.z);blob.material.opacity=Math.max(.1,.45-(P.y-blob.position.y)*.03);
  if(!(PERF&&PERF.off[4])&&(lite<2||(fpsN&1)))screenTex.needsUpdate=true;sky.material.uniforms.t.value=t/1000;water.material.uniforms.t.value=t/1000;
  blinkM.emissiveIntensity=Math.sin(t*.004)>.3?1:.15;padRing.scale.setScalar(1+Math.sin(t*.003)*.08);
  if(hq){moon.position.set(P.x+18,P.y+30,P.z+10);moon.target.position.copy(P);}
  // 동적 해상도: 플레이 중 2초마다 fps를 보고, 48 아래면 해상도를 15%씩 낮춘다(더 낮출 수 없으면 저화질로).
  // 여유가 있으면(57 이상이 6초 이어지면) 다시 10%씩 올려서, 잠깐 버벅인 뒤에도 계속 흐릿하게 남지 않게 한다.
  // 시작·재개 직후 1초는 재지 않는다: 첫 프레임들의 짧은 끊김 때문에 화질이 괜히 내려가고 화면 크기를 다시 잡으며 또 끊기던 것 방지
  if(state==='play'){fpsN++;if(fpsHold>0){fpsHold-=real;if(fpsHold<=0){fpsN=0;fpsT=0}}else{fpsT+=real;if(fpsT>2){const fps=fpsN/fpsT;fpsN=0;fpsT=0;
    if(fps<48){fpsGood=0;if(autoQ){}else if(lite<2){liteStep()}else if(resK>.6){resK*=.85;resize()}else if(hq){lowerResolution();toast('Low quality on for smoother play')}else autoQ=true}
    else if(fps>57&&resK<1&&++fpsGood>=3){fpsGood=0;autoQ=false;resK=Math.min(1,resK*1.1);resize()}}}}
  phoneDraw();water.material.uniforms.camP.value.copy(cam.position);
  $('touch').hidden=!(isTouch&&(state==='play'||state==='count'));$('pbtn').hidden=isTouch||!(state==='play'||state==='count');
  setTxt('hgt',Math.max(0,Math.round(P.y)));setTxt('tm',fmt(runT));
  const MS=cleared?Math.max(topY,P.y+25):topY;$('goal').parentElement.style.visibility=cleared?'hidden':'';
  $('mfill').style.height=Math.min(100,P.y/MS*100)+'%';$('mw').style.height=wOn||wShow?Math.max(0,Math.min(100,wY/MS*100))+'%':'0%';
  if(canCp()){$('mcp').hidden=false;$('mcp').style.bottom=Math.min(100,plats[cpIdx].c.y/MS*100)+'%'}else $('mcp').hidden=true;
  renderer.render(scene,cam);perfTick(real,performance.now()-t0)}
// 자동 테스트용 읽기 전용 상태
window.__headsDown={plats:()=>plats.map(b=>({i:b.i,kind:b.kind,y:+b.c.y.toFixed(3),x:+b.c.x.toFixed(3)})),state:()=>({state,daily,dkey,diff,drec})};
window.__ready=true;$('load').remove();
requestAnimationFrame(loop);
