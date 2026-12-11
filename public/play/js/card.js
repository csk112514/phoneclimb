// 공유용 기록 카드: 게임 화면을 찍지 않고 캔버스에 직접 그린다.
// 1080x1350 (4:5 세로) — 인스타 피드에서 가장 크게 보이고, X/카톡/디스코드 미리보기에서도 잘리지 않는 비율.
export const CARD_W=1080,CARD_H=1350;
const DIFF_COL=['#4fe3ff','#ff8a3d','#ff4fa3'];
const T='"Black Han Sans",sans-serif',B='"Noto Sans KR",sans-serif';

// 같은 기록이면 같은 그림이 나오도록 고정 시드 난수
function rng(s){return()=>(s=(s*1664525+1013904223)>>>0)/4294967296}
function pill(x,cx,cy,text,font,bg,fg,padX,h){x.font=font;const w=x.measureText(text).width+padX*2;
  x.fillStyle=bg;x.beginPath();x.roundRect(cx-w/2,cy-h/2,w,h,h/2);x.fill();
  x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.fillText(text,cx,cy+2);return w}

// o: {mode:'Hard', diff:2, h, time, cleared, clearTime, best, newBest, top}
export async function drawCard(o){
  try{await Promise.all([document.fonts.load(`80px ${T}`),document.fonts.load(`700 40px ${B}`),document.fonts.load(`900 40px ${B}`)])}catch(e){}
  const W=CARD_W,H=CARD_H,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),R=rng(7),col=DIFF_COL[o.diff]||'#fff';
  // 밤하늘
  x.fillStyle='#1a1540';x.fillRect(0,0,W,H);
  for(let i=0;i<90;i++){x.fillStyle=`rgba(255,255,255,${.15+R()*.5})`;const s=R()<.15?3:2;x.fillRect(R()*W,R()*H*.7,s,s)}
  // 아래쪽 빌딩 숲 실루엣
  for(let bx=-20;bx<W;){const bw=70+R()*110,bh=120+R()*80,by=H-bh;x.fillStyle='#0d0b22';x.fillRect(bx,by,bw-6,bh);
    for(let wy=by+16;wy<H-20;wy+=26)for(let wx=bx+12;wx<bx+bw-24;wx+=22)if(R()<.32){x.fillStyle=R()<.7?'#ffcf7388':'#9fd8ff66';x.fillRect(wx,wy,9,12)}
    bx+=bw}

  // 제목
  x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle='#f4f1ff';x.font=`76px ${T}`;x.fillText('HEADS DOWN',W/2,150);
  // 난이도
  pill(x,W/2,250,o.mode.toUpperCase(),`72px ${T}`,col,'#120f2e',54,112);

  // 높이 (가장 크게)
  x.textBaseline='alphabetic';x.textAlign='center';const hs=String(o.h);
  x.font=`330px ${T}`;const nw=x.measureText(hs).width;x.font=`130px ${T}`;const mw=x.measureText('m').width;
  const left=W/2-(nw+mw+8)/2;x.save();x.fillStyle='#fff';x.textAlign='left';
  x.font=`330px ${T}`;x.fillText(hs,left,690);x.font=`130px ${T}`;x.fillText('m',left+nw+8,690);x.restore();
  if(o.newBest)pill(x,W/2,770,'NEW BEST',`900 40px ${B}`,'#ffd23f','#1a1440',30,64);

  // 옥상까지 진행 막대
  const bx0=130,bw0=W-260,by0=850,bh0=34,p=Math.min(1,o.h/o.top),done=o.cleared;
  x.fillStyle='#ffffff22';x.beginPath();x.roundRect(bx0,by0,bw0,bh0,bh0/2);x.fill();
  x.fillStyle=done?'#7dffb0':col;x.beginPath();x.roundRect(bx0,by0,Math.max(bh0,bw0*(done?1:p)),bh0,bh0/2);x.fill();

  // 아래 두 칸: 시간 / (클리어면 충전 시간, 아니면 최고 기록)
  const cols=[['TIME',o.time]];cols.push(done?['CLEAR',o.clearTime]:['BEST',o.best+'m']);
  cols.forEach(([k,v],i)=>{const cx=W/2+(i?1:-1)*230;x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle='#ffffffa0';x.font=`700 32px ${B}`;x.fillText(k,cx,980);
    x.fillStyle=i&&done?'#7dffb0':'#fff';x.font=`96px ${T}`;x.fillText(v,cx,1080)});

  return c}

// PNG: 단색 배경이라 약 90KB로 JPEG와 크기가 비슷하고, 글자 테두리에 압축 얼룩이 생기지 않는다
export function cardBlob(c){return new Promise(r=>c.toBlob(r,'image/png'))}
