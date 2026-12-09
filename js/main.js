// 스몸비 클라임 - 게임 본체
import * as THREE from 'three';
const $=id=>document.getElementById(id);
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const R=rng(20261208),RV=rng(777);
const isTouch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);
const SET={snd:true,vol:.7,bgm:true,fp:false,sens:1,shake:true,rain:true};
try{Object.assign(SET,JSON.parse(localStorage.getItem('smombie-set')||'{}'))}catch(e){}
const saveSet=()=>{try{localStorage.setItem('smombie-set',JSON.stringify(SET))}catch(e){}};
const ADS=false; // 광고 코드를 붙일 때 true로 바꾸면 PC 넓은 화면에서 양옆 광고 자리가 생김

// ---------- 렌더러 / 씬 / 화질 ----------
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const FOGC=new THREE.Color(0x2c1f58);scene.fog=new THREE.FogExp2(FOGC,.0055);
const cam=new THREE.PerspectiveCamera(62,1,.1,600);
let hq=!isTouch;try{const q=localStorage.getItem('smombie-q2');if(q)hq=q!=='low'}catch(e){}
function resize(){const side=ADS&&innerWidth>=1280?Math.min(300,(innerWidth-960)/2|0):0;
  document.documentElement.style.setProperty('--side',side+'px');for(const id of['adL','adR'])$(id).classList.toggle('on',side>0);
  const w=innerWidth-side*2,h=innerHeight,pr=hq?Math.min(devicePixelRatio,2):Math.min(devicePixelRatio,1.25);
  renderer.setPixelRatio(pr);renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();const o=$('orient');if(o&&state==='menu')o.hidden=!(isTouch&&innerHeight>innerWidth)}
addEventListener('resize',resize);
scene.add(new THREE.HemisphereLight(0x8f9cff,0x2a1530,.9));
const moon=new THREE.DirectionalLight(0xd8dcff,1.6);moon.position.set(25,40,15);scene.add(moon,moon.target);
moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:90});moon.shadow.bias=-.0006;moon.shadow.normalBias=.03;
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});
const CT=(c,rep)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t};
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.scale(2,2);return[c,g]};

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

function winTex(seed){const r=rng(seed),[c,g]=cv(128,256);
  g.fillStyle='#22253b';g.fillRect(0,0,128,256);g.fillStyle='#2c3050';for(let y=0;y<16;y++)g.fillRect(0,y*16,128,2);
  for(let y=0;y<16;y++)for(let x=0;x<8;x++){const q=r();g.fillStyle=q<.26?'#ffcf73':q<.38?'#9fd8ff':q<.41?'#ff7ac8':'#11131f';g.fillRect(x*16+3,y*16+4,10,9);
    if(q<.41){g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x*16+3,y*16+4,10,2)}}
  return CT(c,1)}

// ---------- 지면 / 도로 / 가로등 / 도시 ----------
const ground=new THREE.Mesh(new THREE.CircleGeometry(260,48),M(0x1a1828,{roughness:.55}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const road=new THREE.Mesh(new THREE.RingGeometry(16,20.5,72),M(0x0d0d16,{roughness:.35,metalness:.2}));road.rotation.x=-Math.PI/2;road.position.y=.01;road.receiveShadow=true;scene.add(road);
const dashM=M(0xffe28a,{emissive:0xffcc55,emissiveIntensity:.5});
for(let i=0;i<40;i++){const a=i/40*Math.PI*2,d=new THREE.Mesh(new THREE.PlaneGeometry(.25,1.2),dashM);d.rotation.x=-Math.PI/2;d.rotation.z=-a;d.position.set(Math.cos(a)*18.25,.02,Math.sin(a)*18.25);scene.add(d)}
const poleM=M(0x3a3d4c,{metalness:.6,roughness:.4}),lampM=M(0xffe7b0,{emissive:0xffd890,emissiveIntensity:1});
for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.2,g=new THREE.Group(),p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.11,5,8),poleM);p.position.y=2.5;
  const arm=new THREE.Mesh(new THREE.BoxGeometry(1.2,.08,.08),poleM);arm.position.set(-.55,4.95,0);const l=new THREE.Mesh(new THREE.BoxGeometry(.5,.12,.25),lampM);l.position.set(-1.05,4.88,0);
  g.add(p,arm,l);g.position.set(Math.cos(a)*21.2,0,Math.sin(a)*21.2);g.rotation.y=-a;scene.add(g)}
const SIGNS=['노래방','PC방','치킨','24시','편의점','카페','만화방','분식','코인빨래','약국','호프','당구장'];
function neonTex(txt,col,w=256,h=96){const[c,g]=cv(w,h);g.fillStyle='#120a22';g.fillRect(0,0,w,h);g.strokeStyle=col;g.lineWidth=5;g.strokeRect(6,6,w-12,h-12);
  g.font=`900 ${h*.52}px "Black Han Sans","Noto Sans KR",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.shadowColor=col;g.shadowBlur=14;g.fillStyle='#fff';g.fillText(txt,w/2,h/2+2);
  g.shadowBlur=0;g.globalCompositeOperation='multiply';g.fillStyle=col;g.fillRect(0,0,w,h);return CT(c)}
const NEONC=['#ff4fd8','#4fe3ff','#ffd23f','#7dffb0','#ff6a4f','#b88cff'];
const blinkM=M(0xff2030,{emissive:0xff2030,emissiveIntensity:1});
for(let i=0;i<70;i++){const a=R()*Math.PI*2,r=34+R()*110,h=10+R()*70,w=6+R()*10,t=winTex(i+1);t.repeat.set(w/8,h/14);
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),M(0xffffff,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.5,roughness:.6}));b.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);b.rotation.y=R()*3;scene.add(b);
  if(RV()<.45){const bl=new THREE.Mesh(new THREE.SphereGeometry(.35,8,6),blinkM);bl.position.y=h/2+.4;b.add(bl)}
  if(RV()<.4&&r<90){const s=SIGNS[i%SIGNS.length],col=NEONC[i%NEONC.length],sm=M(0xffffff,{map:neonTex(s,col),emissive:0xffffff,emissiveMap:neonTex(s,col),emissiveIntensity:.7});
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(w*.8,w*.3),sm);sg.position.set(0,h*(.2+RV()*.25),w/2+.05);b.add(sg)}}

// ---------- 발판 텍스처 ----------
function tAC(){const[c,g]=cv(256,64);g.fillStyle='#c9ced6';g.fillRect(0,0,256,64);g.fillStyle='#aeb4bf';for(let y=6;y<58;y+=6)g.fillRect(8,y,150,3);
  g.fillStyle='#596070';g.beginPath();g.arc(206,32,26,0,7);g.fill();g.strokeStyle='#c9ced6';g.lineWidth=3;for(let k=0;k<6;k++){g.beginPath();g.moveTo(206,32);g.lineTo(206+Math.cos(k)*24,32+Math.sin(k)*24);g.stroke()}
  g.strokeStyle='#8a909c';g.lineWidth=4;g.strokeRect(2,2,252,60);return CT(c)}
function tPlate(base,line){const[c,g]=cv(128,128);g.fillStyle=base;g.fillRect(0,0,128,128);g.fillStyle=line;
  for(let y=0;y<128;y+=16)for(let x=(y/16%2)*8;x<128;x+=16){g.save();g.translate(x+4,y+4);g.rotate(.7);g.fillRect(-4,-1.2,8,2.4);g.restore()}return CT(c,1)}
function tHaz(){const[c,g]=cv(256,64);g.fillStyle='#f2b705';g.fillRect(0,0,256,64);g.fillStyle='#1d1d24';for(let x=-64;x<256;x+=32){g.beginPath();g.moveTo(x,64);g.lineTo(x+16,64);g.lineTo(x+80,0);g.lineTo(x+64,0);g.fill()}return CT(c)}
function tWood(){const[c,g]=cv(128,128);for(let y=0;y<128;y+=16){g.fillStyle=y%32?'#8a5a34':'#7a4e2c';g.fillRect(0,y,128,15);g.fillStyle='#3a2414';g.fillRect(0,y+15,128,1)}return CT(c,1)}
function tGlass(){const[c,g]=cv(256,64);const gr=g.createLinearGradient(0,0,256,64);gr.addColorStop(0,'#1a2c44');gr.addColorStop(1,'#2e4a6e');g.fillStyle=gr;g.fillRect(0,0,256,64);
  g.strokeStyle='#7dffb0';g.lineWidth=2;for(let x=0;x<256;x+=42)g.strokeRect(x+3,4,36,56);return CT(c)}
function tMove(){const[c,g]=cv(256,64);g.fillStyle='#0f4c63';g.fillRect(0,0,256,64);g.fillStyle='#5cf7ff';g.font='900 40px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('◀  ◀   ▶  ▶',128,34);return CT(c)}
function tSave(){const[c,g]=cv(256,64);g.fillStyle='#1d9c66';g.fillRect(0,0,256,64);g.fillStyle='#eafff4';g.font='900 34px "Black Han Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('체크포인트',128,34);return CT(c)}
function tCrack(){const[c,g]=cv(128,128);g.strokeStyle='rgba(255,140,40,.9)';g.lineWidth=3;g.lineCap='round';
  for(const pts of[[[64,64],[30,40],[10,44]],[[64,64],[90,30],[100,6]],[[64,64],[96,88],[124,96]],[[64,64],[50,100],[56,124]]]){g.beginPath();g.moveTo(...pts[0]);for(const q of pts.slice(1))g.lineTo(...q);g.stroke()}return CT(c)}
const TX={crack:tCrack(),ac:tAC(),acTop:tPlate('#9aa1ad','#b8bec9'),haz:tHaz(),wood:tWood(),glass:tGlass(),steel:tPlate('#3b4658','#55627a'),move:tMove(),save:tSave(),moveTop:tPlate('#14637f','#1e86a8'),saveTop:tPlate('#22b377','#3ed492'),dark:tPlate('#24203a','#332d52')};
const signCache={};
function platMats(o){const band=Math.min(3,o.i/14|0),bot=M(0x1a1a24);let side,top;
  if(o.cp){side=M(0xffffff,{map:TX.save,emissive:0xffffff,emissiveMap:TX.save,emissiveIntensity:.5});top=M(0xffffff,{map:TX.saveTop})}
  else if(o.kind==='move'){side=M(0xffffff,{map:TX.move,emissive:0xffffff,emissiveMap:TX.move,emissiveIntensity:.45});top=M(0xffffff,{map:TX.moveTop,emissive:0x0a3a4a})}
  else if(band===0){side=M(0xffffff,{map:TX.ac,roughness:.5,metalness:.3});top=M(0xffffff,{map:TX.acTop,roughness:.5,metalness:.3})}
  else if(band===1){const s=SIGNS[o.i%SIGNS.length],col=NEONC[o.i%NEONC.length],k=s+col;const t=signCache[k]||(signCache[k]=neonTex(s,col,256,64));
    side=M(0xffffff,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.7});top=M(0xffffff,{map:TX.dark})}
  else if(band===2){side=M(0xffffff,{map:TX.haz});top=M(0xffffff,{map:TX.wood})}
  else{side=M(0xffffff,{map:TX.glass,emissive:0xffffff,emissiveMap:TX.glass,emissiveIntensity:.5,roughness:.2,metalness:.4});top=M(0xffffff,{map:TX.steel,metalness:.5,roughness:.4})}
  return[side,side,top,bot,side,side]}

// ---------- 플랫폼 생성 ----------
const BANDS=[[0xcfd6de,0x7fe3ff],[0x3a2d5c,0xff4fd8],[0xf2b705,0xfff3a0],[0x2f3b48,0x7dffb0]];
const plats=[],N=56;
let ang=0,y=.6;
function addPlat(o){
  const g=new THREE.BoxGeometry(o.hx*2,o.hy*2,o.hz*2),m=new THREE.Mesh(g,platMats(o));m.castShadow=m.receiveShadow=true;
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:new THREE.Color(o.edge).multiplyScalar(.8)})));
  m.position.copy(o.c);m.rotation.y=o.rot;scene.add(m);o.mesh=m;o.base=o.c.clone();o.cs=Math.cos(o.rot);o.sn=Math.sin(o.rot);o.d=new THREE.Vector3();o.ct=0;o.gone=false;o.fy=0;
  if(o.kind==='crumble'){const cr=new THREE.Mesh(new THREE.PlaneGeometry(o.hx*1.6,o.hz*1.6),new THREE.MeshBasicMaterial({map:TX.crack,transparent:true,depthWrite:false}));cr.rotation.x=-Math.PI/2;cr.position.y=o.hy+.01;m.add(cr)}
  if(o.kind==='sweep'){o.bar=new THREE.Group();const bm=new THREE.Mesh(new THREE.BoxGeometry(o.L*2,.24,.24),M(0xff3b3b,{emissive:0xff1010,emissiveIntensity:.6}));bm.castShadow=true;
    for(let k=-2;k<=2;k++){const s=new THREE.Mesh(new THREE.BoxGeometry(.3,.26,.26),M(0xffffff,{emissive:0x666666}));s.position.x=k*o.L/2.5;bm.add(s)}
    for(const e of[-1,1]){const tl=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),M(0xffb020,{emissive:0xffa000,emissiveIntensity:1}));tl.position.set(e*o.L,.15,0);bm.add(tl)}
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,.5,12),M(0x333344,{metalness:.6,roughness:.4}));post.position.y=-.2;o.bar.add(bm,post);
    o.bar.position.set(o.c.x,o.c.y+o.hy+.35,o.c.z);scene.add(o.bar);o.ba=R()*6}
  if(o.cp){const p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,2.2,8),poleM);p.position.set(o.hx-.3,1.3,0);p.castShadow=true;
    const l=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),M(0x2bd48b,{emissive:0x2bd48b,emissiveIntensity:1.5}));l.position.y=1.15;p.add(l);m.add(p);
    const pl=new THREE.PointLight(0x2bd48b,4,6);pl.position.set(0,1.5,0);m.add(pl);o.lamp=l}
  plats.push(o)}
for(let i=0;i<N;i++){
  const cp=i>0&&i%14===0,last=i===N-1;
  if(i){ang+=.4+R()*.12;y+=1+R()*.4}
  const r=last?8.6:9.2+R()*1;
  let kind='box';if(!cp&&!last&&i>3){const q=R();if(q<.2)kind='move';else if(q<.38&&i>=28)kind='sweep';else if(q<.52&&i>=21)kind='crumble'}
  const big=cp||kind==='sweep',band=BANDS[Math.min(3,i/14|0)];
  const c=new THREE.Vector3(Math.cos(ang)*r,y,-Math.sin(ang)*r),tx=-Math.sin(ang),tz=-Math.cos(ang);
  addPlat({i,c,kind,cp,rot:Math.atan2(-tz,tx),tx,tz,hx:big?1.7:1.15+R()*.35,hy:.25,hz:big?1.6:1+R()*.3,L:1.55,
    col:cp?0x2bd48b:kind==='move'?0x1f6f8b:band[0],edge:cp?0x7dffb0:kind==='move'?0x5cf7ff:kind==='crumble'?0xff8a2a:band[1],amp:1.3,spd:1+R()*.5,ph:R()*6})}
const TR=6,topY=plats[N-1].c.y+1;
const towerTex=winTex(99);towerTex.repeat.set(5,topY/14);
const tower=new THREE.Mesh(new THREE.CylinderGeometry(TR,TR,topY,48,1),M(0xffffff,{map:towerTex,emissive:0xffffff,emissiveMap:towerTex,emissiveIntensity:.55,roughness:.45,metalness:.2}));tower.position.y=topY/2;tower.receiveShadow=true;scene.add(tower);
const ledgeM=M(0x4a4766,{roughness:.6});
for(let yy=3.5;yy<topY-1;yy+=3.5){const l=new THREE.Mesh(new THREE.CylinderGeometry(TR+.14,TR+.14,.16,48,1,true),ledgeM);l.position.y=yy;l.receiveShadow=true;scene.add(l)}
for(let k=0;k<4;k++){const a=k*Math.PI/2+.4,col=[0xff4fd8,0x4fe3ff,0xffd23f,0x7dffb0][k];const s=new THREE.Mesh(new THREE.BoxGeometry(.1,topY*.8,.1),M(col,{emissive:col,emissiveIntensity:.5}));
  s.position.set(Math.cos(a)*(TR+.1),topY*.45,Math.sin(a)*(TR+.1));scene.add(s)}
const roof=new THREE.Mesh(new THREE.CylinderGeometry(TR+.15,TR+.15,.3,48),M(0x3a3550,{map:TX.steel}));roof.position.y=topY-.15;roof.receiveShadow=true;scene.add(roof);
const para=new THREE.Mesh(new THREE.TorusGeometry(TR+.05,.08,6,64),M(0x7dffb0,{emissive:0x7dffb0,emissiveIntensity:.6}));para.rotation.x=Math.PI/2;para.position.y=topY+.05;scene.add(para);
const mast=new THREE.Mesh(new THREE.CylinderGeometry(.06,.12,6,8),poleM);mast.position.set(-3.5,topY+3,-2);scene.add(mast);
const mastL=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),blinkM);mastL.position.set(-3.5,topY+6.1,-2);scene.add(mastL);
// 충전소
const pad=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.7,.12,40),M(0x2bd48b,{emissive:0x2bd48b,emissiveIntensity:1.2}));pad.position.y=topY+.06;scene.add(pad);
const padRing=new THREE.Mesh(new THREE.TorusGeometry(2,.05,6,48),M(0x7dffb0,{emissive:0x7dffb0,emissiveIntensity:.8}));padRing.rotation.x=Math.PI/2;padRing.position.y=topY+.2;scene.add(padRing);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.7,40,32,1,true),new THREE.MeshBasicMaterial({color:0x7dffb0,transparent:true,opacity:.04,side:THREE.DoubleSide,depthWrite:false,fog:false}));beam.position.y=topY+20;scene.add(beam);
const boltShape=new THREE.Shape([[.1,.9],[-.45,-.05],[-.05,-.05],[-.2,-.9],[.45,.1],[.05,.1]].map(p=>new THREE.Vector2(...p)));
const bolt=new THREE.Mesh(new THREE.ExtrudeGeometry(boltShape,{depth:.2,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1}),M(0xffe14f,{emissive:0xffd000,emissiveIntensity:.8}));bolt.position.set(0,topY+2,0);scene.add(bolt);
const padLight=new THREE.PointLight(0x7dffb0,12,12);padLight.position.set(0,topY+2,0);scene.add(padLight);
$('goal').textContent=Math.round(topY);

// ---------- 자동차 ----------
const cars=[];const tireG=new THREE.CylinderGeometry(.36,.36,.28,14),tireM=M(0x111114,{roughness:.9}),glassM=M(0x1a2238,{roughness:.1,metalness:.6}),tailM=M(0xff2030,{emissive:0xff1020,emissiveIntensity:1});
for(let i=0;i<4;i++){const g=new THREE.Group(),col=[0xff4f6d,0x4fe3ff,0xffd23f,0xf4f1ff][i];
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.8,.7,3.9),M(col,{roughness:.3,metalness:.4}));body.position.y=.62;
  const top=new THREE.Mesh(new THREE.BoxGeometry(1.56,.55,2),glassM);top.position.set(0,1.22,-.2);
  const hl=new THREE.Mesh(new THREE.BoxGeometry(1.5,.16,.05),M(0xffffcc,{emissive:0xffffaa,emissiveIntensity:1.2}));hl.position.set(0,.72,1.96);
  const tl=new THREE.Mesh(new THREE.BoxGeometry(1.5,.12,.05),tailM);tl.position.set(0,.74,-1.96);
  g.add(body,top,hl,tl);for(const[x,z]of[[-.9,1.2],[.9,1.2],[-.9,-1.2],[.9,-1.2]]){const t=new THREE.Mesh(tireG,tireM);t.rotation.z=Math.PI/2;t.position.set(x,.36,z);g.add(t)}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);cars.push({g,a:i*Math.PI/2+.8,r:i%2?17.2:19.3,s:(i%2?.27:-.22)})}

// ---------- 캐릭터 ----------
const hero=new THREE.Group();scene.add(hero);
const hoodM=M(0xff8a3d,{roughness:.85}),hoodD=M(0xe0702c,{roughness:.85}),pants=M(0x34406a,{roughness:.85}),pantsD=M(0x27304f,{roughness:.85}),skin=M(0xffd3ad,{roughness:.6}),hairM=M(0x2a1d3a,{roughness:.55}),shoeM=M(0xf6f3ff,{roughness:.5}),soleM=M(0x4fe3ff,{roughness:.5}),bagM=M(0x2f4580,{roughness:.7}),bagD=M(0x23335f,{roughness:.7}),whiteM=M(0xffffff,{roughness:.3}),eyeM=M(0x1a1426,{roughness:.2});
const olM=new THREE.MeshBasicMaterial({color:0x1b1035,side:THREE.BackSide}),outlines=[];
function mk(geo,mat,par,x=0,y=0,z=0,ol=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);par.add(m);m.castShadow=true;
  if(ol){const o=new THREE.Mesh(geo,olM);o.scale.setScalar(1+ol);m.add(o);outlines.push(o)}return m}
const lathe=(pts,seg=18)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg);
const body=new THREE.Group();hero.add(body);
const hips=new THREE.Group();hips.position.y=.86;body.add(hips);
const chest=new THREE.Group();chest.position.y=.86;body.add(chest);
// 후드티 몸통
const torso=mk(lathe([[.001,-.1],[.17,-.1],[.2,-.04],[.215,.12],[.23,.3],[.22,.42],[.17,.5],[.08,.55],[.001,.56]]),hoodM,chest,0,0,0,.05);torso.scale.set(1.2,1,.82);
const hem=mk(new THREE.TorusGeometry(.19,.035,8,20),hoodD,chest,0,-.07,0);hem.rotation.x=Math.PI/2;hem.scale.set(1.22,.84,1);
const pocket=mk(new THREE.CylinderGeometry(.13,.15,.13,14,1,false,-1.1,2.2),hoodD,chest,0,.07,0);pocket.scale.set(1.25,1,.88);
const hood=mk(new THREE.TorusGeometry(.13,.06,8,16,Math.PI*1.25),hoodD,chest,0,.5,-.02,.06);hood.rotation.set(Math.PI/2+.35,0,-Math.PI*.125+Math.PI);
const hoodBack=mk(new THREE.SphereGeometry(.15,14,10),hoodD,chest,0,.44,-.15,.06);hoodBack.scale.set(1.1,.8,.6);
for(const x of[-.05,.05]){const s=mk(new THREE.CylinderGeometry(.01,.01,.16,5),whiteM,chest,x,.38,.17);s.rotation.x=-.15;mk(new THREE.CylinderGeometry(.016,.016,.03,6),whiteM,chest,x,.3,.18)}
// 가방
const bag=mk(new THREE.CapsuleGeometry(.15,.16,4,10),bagM,chest,0,.26,-.25,.05);bag.scale.set(1.25,1,.55);
mk(new THREE.CapsuleGeometry(.08,.08,4,8),bagD,chest,0,.15,-.33).scale.set(1.5,1,.4);
for(const x of[-.14,.14]){const st=mk(new THREE.BoxGeometry(.045,.42,.02),bagD,chest,x,.3,.155);st.rotation.x=-.1}
// 목·머리
mk(new THREE.CylinderGeometry(.065,.075,.12,10),skin,chest,0,.56,0);
const headP=new THREE.Group();headP.position.set(0,.6,.01);headP.rotation.x=.5;chest.add(headP);
const head=mk(new THREE.SphereGeometry(.2,24,18),skin,headP,0,.17,0,.04);head.scale.set(1,1.04,.98);
const hairCap=mk(new THREE.SphereGeometry(.215,24,16,0,Math.PI*2,0,Math.PI*.56),hairM,headP,0,.19,-.01,.04);hairCap.rotation.x=-.3;
for(const[x,y,z,s]of[[-.1,.3,.15,.075],[0,.32,.16,.08],[.1,.3,.15,.075],[-.17,.22,.07,.07],[.17,.22,.07,.07],[0,.36,-.04,.09],[-.12,.3,-.12,.08],[.12,.3,-.12,.08]]){const t=mk(new THREE.SphereGeometry(s,10,8),hairM,headP,x,y,z);t.scale.set(1,.75,1)}
const ahoge=mk(new THREE.TorusGeometry(.05,.012,5,10,Math.PI*1.2),hairM,headP,.02,.42,.02);ahoge.rotation.set(0,Math.PI/2,.6);
for(const x of[-.2,.2]){mk(new THREE.SphereGeometry(.045,8,6),skin,headP,x,.15,0).scale.set(.6,1,1);mk(new THREE.SphereGeometry(.032,8,6),whiteM,headP,x*1.1,.14,.025)}
const eyes=[];for(const x of[-.075,.075]){const e=mk(new THREE.SphereGeometry(.03,10,8),eyeM,headP,x,.15,.175);e.scale.set(.85,1.15,.5);eyes.push(e);mk(new THREE.SphereGeometry(.009,6,4),whiteM,headP,x+.01,.165,.19)}
for(const x of[-.075,.075]){const b=mk(new THREE.BoxGeometry(.06,.012,.01),hairM,headP,x,.205,.18);b.rotation.z=x>0?-.15:.15}
const blushM=new THREE.MeshBasicMaterial({color:0xff8f8f,transparent:true,opacity:.45});for(const x of[-.115,.115]){const b=new THREE.Mesh(new THREE.CircleGeometry(.03,12),blushM);b.position.set(x,.1,.183);headP.add(b)}
const mouth=mk(new THREE.TorusGeometry(.022,.006,4,10,Math.PI),eyeM,headP,0,.085,.19);mouth.rotation.z=Math.PI;
// 다리
const legs=[];
for(const x of[-.1,.1]){const p=new THREE.Group();p.position.set(x,0,0);hips.add(p);
  mk(new THREE.CapsuleGeometry(.09,.24,4,10),pants,p,0,-.18,0,.06);
  const knee=new THREE.Group();knee.position.y=-.38;p.add(knee);
  mk(new THREE.CapsuleGeometry(.078,.22,4,10),pants,knee,0,-.16,0,.06);
  const cuff=mk(new THREE.TorusGeometry(.078,.022,6,12),pantsD,knee,0,-.3,0);cuff.rotation.x=Math.PI/2;
  const ank=new THREE.Group();ank.position.y=-.36;knee.add(ank);
  const shoe=mk(new THREE.CapsuleGeometry(.078,.15,4,10),shoeM,ank,0,-.03,.05,.07);shoe.rotation.x=Math.PI/2;shoe.scale.set(1.15,1,.85);
  const sole=mk(new THREE.BoxGeometry(.18,.035,.32),soleM,ank,0,-.095,.05);
  p.userData={knee,ank};legs.push(p)}
// 팔 (양손으로 폰을 든 자세)
const arms=[];
for(const sx of[-1,1]){const p=new THREE.Group();p.position.set(.25*sx,.47,-.01);p.rotation.set(-.2,0,-.55*sx);chest.add(p);
  mk(new THREE.SphereGeometry(.085,10,8),hoodM,p,0,0,0);
  mk(new THREE.CapsuleGeometry(.07,.17,4,8),hoodM,p,0,-.13,0,.06);
  const el=new THREE.Group();el.position.y=-.27;el.rotation.set(-1.3,.3*sx,0);p.add(el);
  mk(new THREE.CapsuleGeometry(.062,.15,4,8),hoodM,el,0,-.1,0,.06);
  const cf=mk(new THREE.TorusGeometry(.06,.02,6,10),hoodD,el,0,-.2,0);cf.rotation.x=Math.PI/2;
  mk(new THREE.SphereGeometry(.058,10,8),skin,el,0,-.27,0,.06).scale.set(.9,1.1,.8);
  p.userData={el};arms.push(p)}
// 손에 든 폰
const screenTex=new THREE.CanvasTexture($('pc'));screenTex.colorSpace=THREE.SRGBColorSpace;
const phoneMats=[0,1,2,3,4,5].map(k=>k===4?new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:screenTex,emissiveIntensity:.45}):M(0xff5fa2,{metalness:.2,roughness:.4}));
const phone3=new THREE.Mesh(new THREE.BoxGeometry(.15,.26,.025),phoneMats);phone3.position.set(0,.24,.31);phone3.rotation.x=-2.07;phone3.castShadow=true;
const glow=new THREE.PointLight(0x9fe6ff,.25,1.2);glow.position.set(0,.5,.2);
chest.add(phone3,glow);
const blob=new THREE.Mesh(new THREE.CircleGeometry(.42,20),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.45,depthWrite:false}));blob.rotation.x=-Math.PI/2;scene.add(blob);
// 애니메이션: 목표 자세로 부드럽게 보간
let animT=0,wasG=true,squash=0,blinkT=2,olHq=null;
const lp=(a,b,k)=>a+(b-a)*k;
function animHero(dt,sp,ground,vyy){animT+=dt;const k=Math.min(1,sp/6.5),f=1-Math.exp(-14*dt);
  if(olHq!==hq){olHq=hq;outlines.forEach(o=>o.visible=hq)}
  if(ground&&!wasG&&vyy<-4)squash=Math.min(1,-vyy/16);wasG=ground;squash=Math.max(0,squash-dt*5);
  const ph=walk;
  legs.forEach((l,i)=>{const o=i?Math.PI:0,u=l.userData;let hx,kx,ax;
    if(ground){const s=Math.sin(ph+o),c=Math.cos(ph+o);hx=s*.8*k-squash*.5;kx=Math.max(0,-c)*1.2*k+.05+squash*.9;ax=-Math.max(0,c)*.3*k-squash*.4}
    else if(vyy>0){hx=i?-1.1:.25;kx=i?1.5:.35;ax=i?.3:-.2}
    else{hx=i?-.45:.15;kx=i?.6:.25;ax=-.1}
    l.rotation.x=lp(l.rotation.x,hx,f);u.knee.rotation.x=lp(u.knee.rotation.x,kx,f);u.ank.rotation.x=lp(u.ank.rotation.x,ax,f)});
  const bob=ground?Math.abs(Math.cos(ph))*.055*k+Math.sin(animT*2.2)*.006*(1-k):0;
  body.position.y=lp(body.position.y,bob-squash*.1,f*1.5);
  body.scale.set(1+squash*.07,1-squash*.1,1+squash*.07);
  hips.rotation.y=ground?Math.sin(ph)*.12*k:0;
  chest.rotation.y=lp(chest.rotation.y,ground?-Math.sin(ph)*.08*k:0,f);
  chest.rotation.x=lp(chest.rotation.x,ground?.1*k+squash*.2:Math.max(-.18,Math.min(.2,-vyy*.02)),f);
  chest.rotation.z=lp(chest.rotation.z,ground?Math.cos(ph)*.03*k:0,f);
  chest.scale.y=1+Math.sin(animT*2.4)*.012*(1-k);
  arms.forEach((a,i)=>{const sx=i?1:-1;a.rotation.x=lp(a.rotation.x,ground?-.2+Math.sin(ph*2)*.03*k:-.35,f);a.rotation.z=-.55*sx+(ground?0:.12*sx)});
  phone3.position.y=.24+(ground?0:-.02);
  headP.rotation.x=.5+Math.sin(animT*1.7)*.03+(ground?Math.cos(ph*2)*.03*k:0);headP.rotation.y=Math.sin(animT*.6)*.06*(1-k);
  blinkT-=dt;const bl=blinkT<.12;eyes.forEach(e=>e.scale.y=bl?.15:1.15);if(blinkT<0)blinkT=2+Math.random()*3}

// ---------- 비 ----------
const RN=1400,rp=new Float32Array(RN*6),re=new Float32Array(RN*2);
for(let i=0;i<RN;i++){const x=Math.random(),y=Math.random(),z=Math.random();rp.set([x,y,z,x,y,z],i*6);re[i*2]=0;re[i*2+1]=1}
const rgeo=new THREE.BufferGeometry();rgeo.setAttribute('position',new THREE.BufferAttribute(rp,3));rgeo.setAttribute('e',new THREE.BufferAttribute(re,1));
const rain=new THREE.LineSegments(rgeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},c:{value:new THREE.Vector3()}},
  vertexShader:`attribute float e;uniform float t;uniform vec3 c;void main(){vec3 b=fract(position-vec3(t*.03,t*.9,t*.015)-c/vec3(44.,30.,44.));vec3 p=(b-.5)*vec3(44.,30.,44.)+c;
  p.y-=e*.7;p.x-=e*.025;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`void main(){gl_FragColor=vec4(.7,.8,1.,.28);}`}));rain.frustumCulled=false;scene.add(rain);
function setQ(v,silent){hq=v;renderer.shadowMap.enabled=v;moon.castShadow=v;rain.visible=v&&SET.rain;resize();
  scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});
  if(!silent)try{localStorage.setItem('smombie-q2',v?'high':'low')}catch(e){}
  const qb=$('qbtn');if(qb)qb.textContent='화질: '+(v?'높음':'낮음');if(!silent)toast(v?'고화질':'저화질 (빠름)')}

// ---------- 상태 ----------
const PR=.3,PH=1.6,G=24,JV=9.2,SPD=6.5,FALL=9;
const P=new THREE.Vector3(),hv=new THREE.Vector2(),kn=new THREE.Vector2();
let vy=0,onG=false,gr=null,airTop=0,coyote=0,jbuf=0,face=0,walk=0,knockCd=0;
let fp=SET.fp,fpPitch=-.3,state='menu',cd=0,runT=0,cpIdx=-1,yaw=0,camH=3.4,lastManual=-9,clock=0,diff=1,deaths=0;
const keys={},joy={x:0,y:0},gp={x:0,y:0,cx:0,a:false,b:false,st:false};let tut=null,tutDone=false,crumbleSeen=false;
try{tutDone=localStorage.getItem('smombie-tut')==='1'}catch(e){}
const DIFF=[{sp:98,gap:190,var:120,acc:.8,max:25},{sp:120,gap:160,var:110,acc:1.5,max:45}];

// ---------- 오디오 ----------
let ac=null,mg=null;
function ensureAudio(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();mg.connect(ac.destination)}catch(e){ac=null}}if(ac&&ac.state==='suspended')ac.resume();applyVol()}
function applyVol(){if(mg)mg.gain.value=SET.snd?SET.vol:0}
function beep(f,d,type='square',v=.05){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(g).connect(mg);o.start();o.stop(ac.currentTime+d)}
// ---------- 배경음악 (Web Audio 시퀀서, 128BPM, 8마디 루프) ----------
let bgmOut=null,drumBus=null,musBus=null,noiseB=null,bgmNext=0,bgmI=0;const BPM=128,S16=60/BPM/4;
const CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],BR=[45,41,36,43],mf=n=>440*2**((n-69)/12);
const LEADP=[0,-1,1,2,-1,1,0,-1,2,-1,1,-1,3,2,1,-1],LEADP2=[3,-1,2,-1,1,2,-1,0,1,-1,2,-1,3,-1,2,1];
function splash(){if(!ac)return;const t=ac.currentTime+.01,L=ac.sampleRate*.9|0,b=ac.createBuffer(1,L,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=Math.random()*2-1;
  const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.Q.value=2;f.frequency.setValueAtTime(5000,t);f.frequency.exponentialRampToValueAtTime(300,t+.7);
  const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.85);s.connect(f).connect(g).connect(mg);s.start(t);s.stop(t+.9);
  const o=ac.createOscillator(),og=ac.createGain();o.type='sine';o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(55,t+.25);og.gain.setValueAtTime(.45,t);og.gain.exponentialRampToValueAtTime(.0001,t+.35);o.connect(og).connect(mg);o.start(t);o.stop(t+.4);
  for(let i=0;i<7;i++){const bt=t+.25+i*.07+Math.random()*.05,bo=ac.createOscillator(),bg=ac.createGain(),f0=300+Math.random()*500;bo.type='sine';bo.frequency.setValueAtTime(f0,bt);bo.frequency.exponentialRampToValueAtTime(f0*2.2,bt+.06);
    bg.gain.setValueAtTime(.08*(1-i/8),bt);bg.gain.exponentialRampToValueAtTime(.0001,bt+.07);bo.connect(bg).connect(mg);bo.start(bt);bo.stop(bt+.08)}}
function bgmInit(){bgmOut=ac.createGain();bgmOut.gain.value=.16;bgmOut.connect(mg);drumBus=ac.createGain();drumBus.connect(bgmOut);musBus=ac.createGain();musBus.gain.value=1;musBus.connect(bgmOut);
  const L=ac.sampleRate*.6|0,b=ac.createBuffer(1,L,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=Math.random()*2-1;noiseB=b}
function vo(t,f,d,type,v,cut,bus=musBus){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;let n=o;
  if(cut){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.Q.value=4;fl.frequency.setValueAtTime(cut,t);fl.frequency.exponentialRampToValueAtTime(cut*.35,t+d);o.connect(fl);n=fl}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(g).connect(bus);o.start(t);o.stop(t+d+.03)}
function nz(t,d,v,type,f){const s=ac.createBufferSource();s.buffer=noiseB;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=ac.createGain();
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(g).connect(drumBus);s.start(t,Math.random()*.4);s.stop(t+d+.03)}
function kick(t){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(45,t+.11);
  g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.0001,t+.32);o.connect(g).connect(drumBus);o.start(t);o.stop(t+.34);
  const m=musBus.gain;m.cancelScheduledValues(t);m.setValueAtTime(.45,t);m.linearRampToValueAtTime(1,t+.2)}
function bgmStep(s,t){const bar=(s>>4)%8,st=s%16,ch=bar%4,B=bar>=4,c=CH[ch];
  if(st%4===0&&!(bar===7&&st>=12))kick(t);
  if(st===4||st===12){nz(t,.16,.55,'bandpass',1700);nz(t,.05,.3,'highpass',3000)}
  if(st%2===1)nz(t,.045,.3,'highpass',7500);else if(B)nz(t,.03,.1,'highpass',9000);
  if(st===0&&(bar===0||bar===4))nz(t,1.3,.22,'highpass',5000);
  if(bar===7&&st>=8)nz(t,.08,.2+(st-8)*.06,'bandpass',1500+st*80);
  if(st%2===0)vo(t,mf(BR[ch]+(st%4===2?12:0)),S16*1.7,'sawtooth',.38,1100);
  if(st%4===2||(B&&st===15))for(const n of c)vo(t,mf(n+12),S16*1.6,'square',.07,2600);
  if(B){const p=(bar%2?LEADP2:LEADP)[st];if(p>=0){const n=(p===3?c[0]+12:c[p])+12;vo(t,mf(n),S16*1.9,'square',.1,4200);vo(t,mf(n+12),S16*1.2,'triangle',.05)}}
  else if(st===0||st===6||st===10)vo(t,mf(c[2]+12),S16*3,'triangle',.08)}
setInterval(()=>{if(!ac||!SET.bgm||!(state==='play'||state==='count')){bgmNext=0;return}if(!bgmOut)bgmInit();
  if(bgmNext<ac.currentTime)bgmNext=ac.currentTime+.06;while(bgmNext<ac.currentTime+.15){bgmStep(bgmI,bgmNext);bgmI++;bgmNext+=S16}},25);

// ---------- 폰 미니게임: 장애물 뛰어넘기 ----------
const pc=$('pc'),pg=pc.getContext('2d'),W=200,H=360,BX=48,TOPB=22,GY=268;
const OBS=[{w:14,h:22,c:'#ff7a2f',k:'cone'},{w:18,h:26,c:'#5b6b8c',k:'bin'},{w:30,h:20,c:'#ff7a2f',k:'cones'}];
let run,obs,pscore,jb=0;
function phoneReset(){run={y:GY,vy:0,g:true,t:0};obs=[{x:W+140,...OBS[0]}];pscore=0;jb=0}
function flap(){if(state==='play'){jb=.22;if(tut&&tut.step===2)tutNext()}}
function phoneUpdate(dt){const D=DIFF[diff];
  jb-=dt;if(jb>0&&run.g){run.vy=-400;run.g=false;jb=0;beep(700,.07,'triangle',.04)}
  run.vy+=1150*dt;run.y+=run.vy*dt;if(run.y>=GY){run.y=GY;run.vy=0;run.g=true}run.t+=dt;
  if(tut&&tut.step<2)return;
  const sp=D.sp+Math.min(pscore*D.acc,D.max)+Math.max(0,P.y)/topY*15;
  for(const o of obs)o.x-=sp*dt;
  const lastO=obs[obs.length-1];
  if(!lastO||lastO.x<W-(D.gap+Math.random()*D.var)){const t=OBS[Math.random()<(diff?.45:.3)?(diff&&Math.random()<.4?2:1):0];obs.push({x:W+20+Math.random()*30,...t})}
  if(obs.length&&obs[0].x<-40)obs.shift();
  for(const o of obs){
    if(!o.pass&&o.x+o.w<BX-7){o.pass=true;pscore++;beep(1320,.06,'sine',.04)}
    if(BX+5>o.x+5&&BX-5<o.x+o.w-5&&run.y>GY-o.h+8)return die('폰 게임 속 꼬마가 장애물에 걸려 넘어졌다')}}
function drawObs(g,o){const b=GY;
  if(o.k==='bin'){g.fillStyle=o.c;g.beginPath();g.roundRect(o.x,b-o.h,o.w,o.h,3);g.fill();g.fillStyle='#8fa0c4';g.fillRect(o.x-2,b-o.h,o.w+4,5);return}
  const n=o.k==='cones'?2:1,cw=o.w/n;
  for(let i=0;i<n;i++){const x=o.x+i*cw;g.fillStyle=o.c;g.beginPath();g.moveTo(x+cw/2,b-o.h);g.lineTo(x+cw-1,b);g.lineTo(x+1,b);g.closePath();g.fill();
    g.fillStyle='#fff';g.fillRect(x+cw*.3,b-o.h*.55,cw*.4,3);g.fillStyle='#2b2050';g.fillRect(x-1,b-3,cw+2,3)}}
function phoneDraw(){const g=pg;
  g.fillStyle='#8fd3ff';g.fillRect(0,0,W,GY);
  g.fillStyle='#5cc96b';g.fillRect(0,GY,W,H-GY);g.fillStyle='#43a853';for(let x=-(clock*DIFF[diff].sp%40);x<W;x+=40)g.fillRect(x,GY+24,20,3);
  for(const o of obs)drawObs(g,o);
  // 꼬마
  const y=run.y,bob=run.g?Math.abs(Math.sin(run.t*14))*2:0;
  g.fillStyle='rgba(20,10,40,.35)';g.beginPath();g.ellipse(BX,GY+1,8*(1-(GY-y)/120),2.5,0,0,7);g.fill();
  g.fillStyle='#2b2050';const lp=run.g?Math.sin(run.t*14)*3:2;g.fillRect(BX-5+lp,y-6,3,6);g.fillRect(BX+2-lp,y-6,3,6);
  g.fillStyle='#ff8a3d';g.beginPath();g.roundRect(BX-8,y-22-bob,16,17,6);g.fill();g.fillStyle='#2b3a6b';g.beginPath();g.roundRect(BX-12,y-21-bob,6,12,2);g.fill();g.fillStyle='#d9692a';g.fillRect(BX-5,y-13-bob,10,3);
  g.fillStyle='#ffd0a8';g.beginPath();g.arc(BX+1,y-28-bob,7,0,7);g.fill();
  g.fillStyle='#22182e';g.beginPath();g.arc(BX+1,y-30-bob,7.3,Math.PI*1.05,Math.PI*1.95);g.fill();
  g.fillStyle='#111';g.fillRect(BX+4,y-28-bob,2,2);
  g.fillStyle='#2b2f4a';g.fillRect(BX+6,y-19-bob,4,6);
  g.fillStyle='#101018';g.fillRect(0,0,W,TOPB);g.fillStyle='#fff';g.font='700 11px "Noto Sans KR",sans-serif';
  const d=new Date();g.fillText(String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),10,15);
  const bt=Math.min(1,P.y/topY);g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(W-34,6,22,10);g.fillStyle=bt>.25?'#7dffb0':'#ff4f6d';g.fillRect(W-32,8,Math.max(2,18*bt),6);
  g.font='400 40px "Black Han Sans",sans-serif';g.textAlign='center';g.fillStyle='#fff';g.fillText(pscore,W/2,80);
  if(state==='count'||(state==='play'&&pscore===0&&obs[0].x>BX+20)){g.font='700 13px "Noto Sans KR",sans-serif';g.fillText(isTouch?'폰 점프 버튼으로 점프':'↑ 또는 J 로 점프',W/2,320)}
  g.textAlign='left'}

// ---------- 입력 ----------
addEventListener('keydown',e=>{keys[e.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&state!=='menu')e.preventDefault();
  if((e.code==='ArrowUp'||e.code==='KeyJ')&&!e.repeat)flap();
  if(e.code==='Space'&&!e.repeat&&state==='play')jbuf=.13;
  if(e.code==='KeyV'&&!e.repeat)setView(!fp);
  if(e.code==='KeyG'&&!e.repeat)setQ(!hq);
  if(e.code==='KeyM'&&!e.repeat){SET.snd=!SET.snd;saveSet();applyVol();toast(SET.snd?'소리 켬':'소리 끔')}
  if(e.code==='KeyR'&&!e.repeat&&(state==='over'||state==='won'))start(state==='over'&&cpIdx>=0);
  if(e.code==='KeyP'||e.code==='Escape'){if(state==='play'||state==='count')pause();else if(state==='pause')resume()}});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(state==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='play'||state==='count'))pause()});
function setView(v){fp=v;hero.visible=!fp;if(fp)yaw-=Math.PI/2;SET.fp=fp;saveSet();toast(fp?'1인칭 시점':'3인칭 시점')}
$('phone').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();flap()});
let drag=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY}});
const dragEnd=e=>{if(drag&&e.pointerId===drag.id)drag=null};addEventListener('pointerup',dragEnd);addEventListener('pointercancel',dragEnd);
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const k=SET.sens;yaw-=(e.clientX-drag.x)*.006*k;if(fp)fpPitch=Math.max(-1.3,Math.min(.8,fpPitch-(e.clientY-drag.y)*.005*k));else camH=Math.max(1.2,Math.min(8,camH+(e.clientY-drag.y)*.02*k));drag.x=e.clientX;drag.y=e.clientY;lastManual=clock});
// 터치 조이스틱
const stick=$('stick'),knob=stick.firstElementChild;let joyId=null;
function moveJoy(e){const r=stick.getBoundingClientRect();let dx=(e.clientX-r.left-r.width/2)/50,dy=(e.clientY-r.top-r.height/2)/50;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}joy.x=dx;joy.y=dy;knob.style.transform=`translate(${dx*42}px,${dy*42}px)`}
stick.addEventListener('pointerdown',e=>{e.preventDefault();joyId=e.pointerId;stick.setPointerCapture(e.pointerId);moveJoy(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)moveJoy(e)});
const joyEnd=e=>{if(e.pointerId!==joyId)return;joyId=null;joy.x=joy.y=0;knob.style.transform=''};stick.addEventListener('pointerup',joyEnd);stick.addEventListener('pointercancel',joyEnd);
$('tjump').addEventListener('pointerdown',e=>{e.preventDefault();if(state==='play')jbuf=.13});
$('tphone').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();flap()});
$('tpause').addEventListener('pointerdown',e=>{e.preventDefault();if(state==='play'||state==='count')pause()});
document.body.classList.toggle('touch',isTouch);
// 게임패드
function pollPad(){const list=navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[];const p=list[0];if(!p){gp.x=gp.y=gp.cx=0;return}
  const dz=v=>Math.abs(v||0)<.18?0:v;gp.x=dz(p.axes[0]);gp.y=dz(p.axes[1]);gp.cx=dz(p.axes[2]);
  const a=!!p.buttons[0]?.pressed,b=!!(p.buttons[1]?.pressed||p.buttons[5]?.pressed||p.buttons[7]?.pressed),st=!!p.buttons[9]?.pressed;
  if(a&&!gp.a){if(state==='play')jbuf=.13;else if(!ov.hidden&&document.activeElement&&document.activeElement.tagName==='BUTTON')document.activeElement.click()}
  if(b&&!gp.b)flap();if(st&&!gp.st){if(state==='play')pause();else if(state==='pause')resume()}
  gp.a=a;gp.b=b;gp.st=st}

// ---------- 화면 전환 ----------
const ov=$('ov'),card=$('card'),MENU=card.innerHTML;
const fmt=t=>(t/60|0)+':'+String(t%60|0).padStart(2,'0');
let rec=[{h:0,t:0},{h:0,t:0}];
try{const r=JSON.parse(localStorage.getItem('smombie-rec'));if(Array.isArray(r)&&r.length===2)rec=r;const old=JSON.parse(localStorage.getItem('smombie-best'));if(old&&old.t&&!rec[1].t){rec[1].t=old.t;rec[1].h=Math.max(rec[1].h,67)}}catch(e){}
const saveRec=()=>{try{localStorage.setItem('smombie-rec',JSON.stringify(rec))}catch(e){}};
const MODE=['산책','스몸비'];
function showBest(){const t=rec.map((r,i)=>r.h?`${MODE[i]} 최고 ${r.h}m${r.t?` · 클리어 ${fmt(r.t)}`:''}`:'').filter(Boolean);$('best').textContent=t.length?t.join('  |  '):'첫 도전을 시작해 보세요.'}
const CTL_K=[['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>','걷기 (카메라 기준)'],['<kbd>Space</kbd>','점프'],['<kbd>↑</kbd> <kbd>J</kbd>','폰 속 꼬마 점프 (폰 클릭도 OK)'],['<kbd>←</kbd><kbd>→</kbd>','카메라 회전 (마우스 드래그도 OK)'],['<kbd>V</kbd> <kbd>M</kbd>','시점 전환 · 소리 켜고 끄기'],['<kbd>패드</kbd>','게임패드: 왼쪽 스틱 이동, A 점프, B·RB 폰 점프']];
const CTL_T=[['왼쪽 원','끌어서 걷기'],['점프 버튼','점프'],['폰 점프 버튼','폰 속 꼬마 점프 (폰 화면 탭도 가능)'],['빈 화면','끌어서 카메라 회전']];
const CTL_W=[['⚠','아래에서 물이 계속 차오른다. 물에 닿으면 게임 오버'],['⚠','9m 넘게 떨어지거나, 차에 치이거나, 폰 게임에서 지면 게임 오버'],['⚠','주황색 금이 간 발판은 밟으면 곧 무너진다']];
function bindMenu(){card.querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{diff=+b.dataset.diff;start(false)})}
function toast(t){const el=$('toast');el.textContent=t;el.style.opacity=1;clearTimeout(toast.h);toast.h=setTimeout(()=>el.style.opacity=0,1400)}
function resetCrumble(){for(const b of plats)if(b.kind==='crumble'){b.gone=false;b.ct=0;b.fy=0;b.mesh.visible=true;b.mesh.position.copy(b.base)}}
const TUT_K=[['W A S D로 걸어 보세요','카메라 기준으로 움직여요'],['Space로 점프!','다음 발판으로 올라가요'],['↑ 또는 J로 폰 속 꼬마를 점프시키세요','폰 화면을 클릭해도 돼요'],['이제 물이 차오릅니다. 위로!','폰 게임도 계속 신경 쓰세요']];
const TUT_T=[['왼쪽 원을 끌어서 걸어 보세요',''],['점프 버튼을 눌러 보세요',''],['파란 폰 점프 버튼을 눌러 보세요','폰 속 꼬마가 점프해요'],['이제 물이 차오릅니다. 위로!','폰 게임도 계속 신경 쓰세요']];
function tutShow(){const el=$('tut');if(!tut||state==='menu'){el.hidden=true;return}const L=(isTouch?TUT_T:TUT_K)[tut.step];el.hidden=false;el.innerHTML=L[0]+(L[1]?`<small>${L[1]}</small>`:'')}
function tutNext(){tut.step++;tut.t=0;beep(880,.08,'triangle',.04);tutShow()}
function tutTick(dt){if(!tut)return;tut.t+=dt;
  if(tut.step===0){if(Math.hypot(hv.x,hv.y)>2.5)tut.m=(tut.m||0)+dt;if(tut.m>.6)tutNext()}
  else if(tut.step===3&&tut.t>3.5){tut=null;tutDone=true;try{localStorage.setItem('smombie-tut','1')}catch(e){}tutShow()}}
function start(fromCp){bgmI=0;
  ensureAudio();
  if(!fromCp){cpIdx=-1;runT=0;deaths=0}
  tut=!fromCp&&!tutDone?{step:0,t:0}:null;if(tut){tutDone=true;try{localStorage.setItem('smombie-tut','1')}catch(e){}}crumbleSeen=false;
  const s=cpIdx>=0?plats[cpIdx]:null;
  if(s)P.set(s.c.x,s.c.y+s.hy,s.c.z);else{const b=plats[0];P.set(b.c.x,b.c.y+b.hy,b.c.z)}
  vy=0;hv.set(0,0);kn.set(0,0);airTop=P.y;gr=null;onG=true;lastManual=-9;yaw=autoYaw()-(fp?Math.PI/2:0);
  waterReset();resetCrumble();$('boom').textContent='';$('warn').style.opacity=0;
  phoneReset();ov.hidden=true;state='count';cd=3;tutShow()}
function pause(){state='pause';ov.hidden=false;
  card.innerHTML=`<h2>일시정지</h2><p class="sub">잠깐 폰 내려놓기.</p><div class="btns" style="flex-direction:column;align-items:center"><button id="b1">계속하기</button>${cpIdx>=0?'<button class="alt" id="b5">체크포인트에서 다시</button>':''}<button class="alt" id="b2">처음부터</button><button class="alt" id="b6">설정</button><button class="alt" id="b3">메뉴로</button></div>`;
  $('b1').onclick=resume;if($('b5'))$('b5').onclick=()=>start(true);$('b2').onclick=()=>start(false);$('b6').onclick=()=>settings(pause);$('b3').onclick=menu;$('b1').focus()}
function resume(){ov.hidden=true;state='count';cd=1.5}
function settings(back){
  const row=(l,id,v)=>`<span>${l}</span><button class="alt" id="${id}">${v}</button>`,onoff=v=>v?'켜짐':'꺼짐';
  const draw=()=>{card.innerHTML=`<h2>설정</h2><div class="set">${row('화질','s_q',hq?'높음':'낮음 (빠름)')}${row('소리','s_snd',onoff(SET.snd))}
    <span>음량</span><input type="range" id="s_vol" min="0" max="1" step=".05" value="${SET.vol}" aria-label="음량">
    ${row('배경음악','s_bgm',onoff(SET.bgm))}${row('시점','s_fp',fp?'1인칭':'3인칭')}
    <span>카메라 감도</span><input type="range" id="s_sens" min=".4" max="2" step=".1" value="${SET.sens}" aria-label="카메라 감도">
    ${row('화면 흔들림','s_sh',onoff(SET.shake))}${row('비 효과','s_rain',onoff(SET.rain))}</div><div class="btns"><button id="s_back">돌아가기</button></div>`;
    $('s_q').onclick=()=>{setQ(!hq,true);try{localStorage.setItem('smombie-q2',hq?'high':'low')}catch(e){}draw()};$('s_snd').onclick=()=>{SET.snd=!SET.snd;saveSet();applyVol();draw()};
    $('s_vol').oninput=e=>{SET.vol=+e.target.value;saveSet();applyVol()};$('s_bgm').onclick=()=>{SET.bgm=!SET.bgm;saveSet();draw()};
    $('s_fp').onclick=()=>{setView(!fp);draw()};$('s_sens').oninput=e=>{SET.sens=+e.target.value;saveSet()};
    $('s_sh').onclick=()=>{SET.shake=!SET.shake;saveSet();draw()};$('s_rain').onclick=()=>{SET.rain=!SET.rain;saveSet();rain.visible=hq&&SET.rain;draw()};
    $('s_back').onclick=back;$('s_back').focus()};
  ov.hidden=false;draw()}
function credits(){card.innerHTML=`<h2>정보</h2><div class="cred"><b>스몸비 클라임</b> · 오리지널 웹게임<br>
  게임 엔진: <a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> r160 (MIT License, Copyright 2010-2023 three.js authors)<br>
  글꼴: Black Han Sans, Noto Sans KR (SIL Open Font License 1.1, Google Fonts 제공)<br>
  기록과 설정은 이 기기의 브라우저에만 저장되고 다른 곳으로 보내지 않아요.</div><div class="btns"><button id="b9">돌아가기</button></div>`;$('b9').onclick=menu;$('b9').focus()}
function result(won,why){
  const h=won?Math.round(topY):Math.max(0,Math.round(P.y)),r=rec[diff];let nb=false;
  if(h>r.h){r.h=h;nb=true}if(won&&(!r.t||runT<r.t)){r.t=runT;nb=true}saveRec();
  const share=`스몸비 클라임 (${MODE[diff]} 모드) ${won?`옥상 충전소 도착! 기록 ${fmt(runT)}`:`${h}m까지 올라감, ${fmt(runT)} 버팀`}`;
  ov.hidden=false;card.innerHTML=`<h2${won?' style="color:#7dffb0"':''}>${won?'완충!':'게임 오버'}</h2>${nb?'<span class="newrec">최고 기록!</span>':''}<p class="sub">${why}</p>
  <div class="big"><div><b>${h}<i>m</i></b><span>올라간 높이 (목표 ${Math.round(topY)}m)</span></div><div><b>${fmt(runT)}</b><span>${won?'클리어 시간':'버틴 시간'}</span></div></div>
  <div class="btns">${!won&&cpIdx>=0?'<button id="b1">체크포인트에서 다시</button>':''}<button${!won&&cpIdx>=0?' class="alt"':''} id="b2">처음부터</button><button class="alt" id="b4">결과 복사</button><button class="alt" id="b3">메뉴</button></div>
  <p class="note">${isTouch?'':'R 키로 바로 다시 시작'}</p>`;
  if($('b1')){$('b1').onclick=()=>start(true);$('b1').focus()}else $('b2').focus();
  $('b2').onclick=()=>start(false);$('b3').onclick=menu;
  $('b4').onclick=()=>{navigator.clipboard?.writeText(share).then(()=>toast('결과를 복사했어요'),()=>toast('복사하지 못했어요'))}}
function die(why,sfx){if(state!=='play')return;state='over';deaths++;if(sfx)sfx();else beep(140,.5,'sawtooth',.08);$('warn').style.opacity=0;$('boom').textContent='';tut=null;tutShow();result(false,why)}
function menu(){state='menu';tut=null;tutShow();ov.hidden=false;card.innerHTML=MENU;bindMenu();P.set(11.5,0,-1.5);cpIdx=-1;runT=0;wY=-3;wOn=false;hv.set(0,0);vy=0;phoneReset();$('warn').style.opacity=0;resetCrumble()}
function win(){state='won';tut=null;tutShow();beep(660,.15,'triangle',.08);setTimeout(()=>beep(990,.3,'triangle',.08),150);result(true,'폰에서 눈 한 번 안 떼고 옥상 충전소 도착.')}

// ---------- 차오르는 물 ----------
const water=new THREE.Mesh(new THREE.PlaneGeometry(600,600,1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{t:{value:0},camP:{value:new THREE.Vector3()}},
  vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float t;uniform vec3 camP;varying vec3 vW;
  float h(vec2 p){return sin(p.x*.35+t*1.3)*.5+sin(p.y*.42-t*1.1)*.5+sin((p.x+p.y)*.9+t*2.1)*.25+sin((p.x-p.y)*1.7-t*2.7)*.12+sin(p.x*3.1+p.y*2.3+t*3.3)*.05;}
  void main(){vec2 p=vW.xz;float e=.06;vec3 n=normalize(vec3(h(p-vec2(e,0.))-h(p+vec2(e,0.)),.22,h(p-vec2(0.,e))-h(p+vec2(0.,e))));
  vec3 v=normalize(camP-vW);float fr=pow(1.-max(dot(n,v),0.),3.);
  vec3 c=mix(vec3(.01,.06,.16),vec3(.03,.3,.55),.45+.3*n.x)+vec3(.45,.28,.75)*fr*.45;
  float sp=pow(max(dot(reflect(-v,n),normalize(vec3(-.55,.42,-.7))),0.),80.);c+=vec3(1.,.95,.85)*sp*.6;
  float r=length(p);c+=vec3(.8,.95,1.)*smoothstep(.5,0.,abs(r-6.3-sin(t*2.+atan(p.y,p.x)*6.)*.15))*.6;
  float d=length(camP-vW);c=mix(c,vec3(.17,.12,.34),1.-exp(-d*.0085));
  gl_FragColor=vec4(c,.86);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));
water.rotation.x=-Math.PI/2;scene.add(water);
const foam=new THREE.Mesh(new THREE.RingGeometry(TR,TR+.5,48),new THREE.MeshBasicMaterial({color:0xcff6ff,transparent:true,opacity:.7,side:THREE.DoubleSide}));foam.rotation.x=-Math.PI/2;scene.add(foam);
let wY=-3,wDelay=0,wT=0,wOn=false;
const WRATE=[.42,.58],LEAD=[11,8];let shake=0,rumble=null,rg=null;
const bubG=new THREE.SphereGeometry(.12,8,6),bubM=new THREE.MeshBasicMaterial({color:0xdff8ff,transparent:true,opacity:.8}),bubs=[];
function initRumble(){if(!ac||rumble)return;const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  rumble=ac.createBufferSource();rumble.buffer=n;rumble.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=180;rg=ac.createGain();rg.gain.value=0;rumble.connect(f).connect(rg).connect(mg);rumble.start()}
function waterReset(){wY=cpIdx>=0?plats[cpIdx].c.y-7:.04;wDelay=2;wT=0;wOn=false;initRumble()}
function updateWater(dt){
  if(state==='play'&&!(tut&&tut.step<3)){if(wDelay>0)wDelay-=dt;else{wOn=true;const lag=Math.max(0,P.y-wY-LEAD[diff]);wT+=dt;wY+=(WRATE[diff]*Math.min(1,.3+wT/10*.7)+lag*.3)*dt}}
  const gpw=P.y-wY,near=state==='play'&&wOn?Math.max(0,Math.min(1,(6-gpw)/6)):0;
  shake=near>.5&&SET.shake?(near-.5)*.5:0;
  if(rg)rg.gain.setTargetAtTime(state==='play'?.03+near*.35:0,ac.currentTime,.1);
  if(state==='play'&&near>0&&Math.random()<near*.6&&bubs.length<40){const b=new THREE.Mesh(bubG,bubM);const a=Math.random()*6.28,r=.5+Math.random()*3;
    b.position.set(P.x+Math.cos(a)*r,wY,P.z+Math.sin(a)*r);b.userData={v:2+Math.random()*3,l:.6+Math.random()*.4};scene.add(b);bubs.push(b)}
  for(let i=bubs.length-1;i>=0;i--){const b=bubs[i],u=b.userData;u.v-=9*dt;b.position.y+=u.v*dt;u.l-=dt;if(u.l<=0){scene.remove(b);bubs.splice(i,1)}}
  const wv=wY+Math.sin(clock*1.3)*.08;water.position.y=wv;water.visible=wOn;foam.position.y=wv+.02;foam.visible=wOn&&wv<topY;foam.scale.setScalar(1+Math.sin(clock*2)*.03)}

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
      if(b.ct>.8){b.gone=true;b.fy=0;if(gr===b){onG=false;gr=null}beep(150,.25,'square',.04)}}}
  const carsOn=wY<.6;
  for(const c of cars){c.g.visible=carsOn;c.a+=c.s*dt/ (c.r/18);c.g.position.set(Math.cos(c.a)*c.r,0,Math.sin(c.a)*c.r);c.g.rotation.y=-c.a+(c.s>0?Math.PI:0)}
  bolt.rotation.y+=dt*1.5;bolt.position.y=topY+2+Math.sin(clock*2)*.2}
function updatePlayer(dt){
  if(onG&&gr&&gr.kind==='move'){P.x+=gr.d.x;P.z+=gr.d.z}
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ix=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x+gp.x,iz=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y-gp.y;
  const mag=Math.min(1,Math.hypot(ix,iz));let mx=fx*iz-fz*ix,mz=fz*iz+fx*ix;const ml=Math.hypot(mx,mz);if(ml>.05){mx/=ml;mz/=ml;face=Math.atan2(mx,mz)}else{mx=mz=0}
  const k=Math.min(1,(onG?16:6)*dt);hv.x+=(mx*SPD*mag-hv.x)*k;hv.y+=(mz*SPD*mag-hv.y)*k;
  kn.multiplyScalar(Math.max(0,1-2.5*dt));knockCd-=dt;
  coyote=onG?.1:coyote-dt;jbuf-=dt;
  if(jbuf>0&&coyote>0){vy=JV;onG=false;coyote=0;jbuf=0;gr=null;beep(520,.08,'square',.03);if(tut&&tut.step===1)tutNext()}
  const wasG=onG;const S=4,h=dt/S;
  for(let s=0;s<S;s++){
    const prevY=P.y;vy=Math.max(vy-G*h,-40);
    P.x+=(hv.x+kn.x)*h;P.z+=(hv.y+kn.y)*h;P.y+=vy*h;onG=false;
    if(P.y<=0){P.y=0;vy=0;onG=true;gr=null}
    for(const b of plats)if(Math.abs(b.c.y-P.y)<3)boxHit(b,prevY);
    const d=Math.hypot(P.x,P.z);
    if(d<TR+PR&&P.y<topY&&P.y+PH>0){if(prevY>=topY-.06&&d<TR+.15){P.y=topY;vy=0;onG=true;gr='roof'}else{const q=(TR+PR)/(d||1);P.x*=q;P.z*=q}}}
  if(!onG)airTop=Math.max(airTop,P.y);
  else{if(!wasG&&airTop-P.y>FALL)return die(`${Math.round(airTop-P.y)}m 아래로 추락했다. 액정도 박살.`);if(!wasG&&airTop-P.y>.8)beep(110,.07,'sine',.06);airTop=P.y}
  $('warn').style.opacity=!onG&&airTop-P.y>FALL*.55?Math.min(1,(airTop-P.y)/FALL):0;
  // 회전 차단봉
  for(const b of plats){if(b.kind!=='sweep'||knockCd>0)continue;const by=b.c.y+b.hy+.35;if(P.y>by+.12||P.y+PH<by-.12)continue;
    const ux=Math.cos(b.ba),uz=-Math.sin(b.ba),rx=P.x-b.c.x,rz=P.z-b.c.z,al=Math.max(-b.L,Math.min(b.L,rx*ux+rz*uz));
    if(Math.hypot(rx-ux*al,rz-uz*al)<PR+.14){const sg=Math.sign(al)||1;kn.set(-Math.sin(b.ba)*sg*9,-Math.cos(b.ba)*sg*9);vy=6.5;onG=false;gr=null;knockCd=.5;beep(220,.15,'sawtooth',.06);toast('쾅!')}}
  // 자동차
  if(P.y<1.4&&wY<.6)for(const c of cars){const dx=P.x-c.g.position.x,dz=P.z-c.g.position.z,cs=Math.cos(c.g.rotation.y),sn=Math.sin(c.g.rotation.y);
    const lx=dx*cs-dz*sn,lz=dx*sn+dz*cs;if(Math.abs(lx)<.9+PR&&Math.abs(lz)<1.9+PR)return die('폰 보며 걷다가 차에 치였다. 길에선 고개를 드세요.')}
  // 물
  const gapW=P.y-wY;
  if(wOn&&gapW<-.25)return die('물에 빠졌다. 폰도 같이 침수.',splash);
  if(onG&&gr&&gr.kind==='crumble'&&!crumbleSeen){crumbleSeen=true;toast('무너지는 발판! 얼른 건너가요')}
  // 체크포인트 / 골
  if(onG&&gr&&gr.cp&&gr.i>(cpIdx>=0?plats[cpIdx].i:-1)){cpIdx=plats.indexOf(gr);toast('체크포인트 저장');beep(780,.2,'triangle',.06)}
  if(onG&&gr==='roof'&&Math.hypot(P.x,P.z)<1.9)return win();
  // 애니메이션
  const sp=Math.hypot(hv.x,hv.y);walk+=sp*dt*2.2;
  let df=face-hero.rotation.y;df=Math.atan2(Math.sin(df),Math.cos(df));hero.rotation.y+=df*Math.min(1,12*dt)}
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
  const a=vx*vx+vz*vz,b=2*(P.x*vx+P.z*vz),c=P.x*P.x+P.z*P.z-(TR+.4)**2,disc=b*b-4*a*c;
  if(P.y+camH<topY+.5&&disc>0){const t1=(-b-Math.sqrt(disc))/(2*a);if(t1>0&&t1<1)t=Math.max(.15,t1*.95)}
  const tgt=new THREE.Vector3(P.x+vx*t,P.y+camH*(.5+t*.5),P.z+vz*t);
  if(snap)camPos.copy(tgt);else camPos.lerp(tgt,Math.min(1,10*dt));
  cam.position.copy(camPos);if(shake)cam.position.add(new THREE.Vector3((Math.random()-.5)*shake,(Math.random()-.5)*shake,(Math.random()-.5)*shake));look.set(P.x,P.y+1.2,P.z);cam.lookAt(look)}

// ---------- 루프 ----------
let last=performance.now(),autoQ=false,fpsN=0,fpsT=0,acc=0;const STEP=1/60;
setQ(hq,true);hero.visible=!fp;P.set(11.5,0,-1.5);yaw=autoYaw();phoneReset();bindMenu();resize();
function step(dt){pollPad();
  if(state==='menu'){clock+=dt;yaw+=dt*.15;updateWorld(dt)}
  if(state==='count'){cd-=dt;if(cd<=0)state='play'}
  if(state==='play'){clock+=dt;runT+=dt;updateWorld(dt);updatePlayer(dt);if(state==='play'){phoneUpdate(dt);tutTick(dt)}}
  updateWater(dt);animHero(dt,Math.hypot(hv.x,hv.y),onG||state!=='play',vy);updateCam(dt,state==='count'&&cd>2.9)}
function loop(t){requestAnimationFrame(loop);const real=Math.min(.25,(t-last)/1000);last=t;acc+=real;let n=0;
  while(acc>=STEP&&n<8){step(STEP);acc-=STEP;n++}if(n>=8)acc=0;
  $('count').textContent=state==='count'?Math.ceil(cd):'';
  hero.position.copy(P);blob.position.set(P.x,shadowY()+.02,P.z);blob.material.opacity=Math.max(.1,.45-(P.y-blob.position.y)*.03);
  screenTex.needsUpdate=true;sky.material.uniforms.t.value=t/1000;water.material.uniforms.t.value=t/1000;
  blinkM.emissiveIntensity=Math.sin(t*.004)>.3?1:.15;padRing.scale.setScalar(1+Math.sin(t*.003)*.08);
  if(hq){moon.position.set(P.x+18,P.y+30,P.z+10);moon.target.position.copy(P);rain.material.uniforms.t.value=t/1000;rain.material.uniforms.c.value.copy(cam.position)}
  if(state==='play'&&hq&&!autoQ){fpsN++;fpsT+=real;if(fpsT>6){if(fpsN/fpsT<30){autoQ=true;setQ(false,true);toast('렉 방지로 저화질 전환 (설정에서 변경)')}else if(fpsT>12)autoQ=true;fpsN=0;fpsT=0}}
  phoneDraw();water.material.uniforms.camP.value.copy(cam.position);
  $('touch').hidden=!(isTouch&&(state==='play'||state==='count'));
  $('hgt').textContent=Math.max(0,Math.round(P.y));$('tm').textContent=fmt(runT);
  $('mfill').style.height=Math.min(100,P.y/topY*100)+'%';$('mw').style.height=wOn?Math.max(0,Math.min(100,wY/topY*100))+'%':'0%';
  if(cpIdx>=0){$('mcp').hidden=false;$('mcp').style.bottom=plats[cpIdx].c.y/topY*100+'%'}else $('mcp').hidden=true;
  renderer.render(scene,cam)}
window.__ready=true;$('load').remove();
requestAnimationFrame(loop);
