# 녹화용 게임 사본 만들기: public/heads-down/play 를 /tmp/hdgame 에 복사하고 봇이 쓸 훅을 붙인다.
# 실제 사이트 파일은 건드리지 않는다.
import os, shutil, sys
SRC = os.path.join(os.path.dirname(__file__), '../../public/heads-down/play')
DST = sys.argv[1] if len(sys.argv) > 1 else '/tmp/hdgame'
shutil.rmtree(DST, ignore_errors=True)
shutil.copytree(SRC, DST)
p = f'{DST}/js/main.js'
s = open(p).read()
def rep(a, b):
    global s
    assert a in s, f'패치 위치를 못 찾음: {a[:60]}'
    s = s.replace(a, b)
a = "const mag=Math.min(1,Math.hypot(ix,iz));let mx=fx*iz-fz*ix,mz=fz*iz+fx*ix;const ml=Math.hypot(mx,mz);if(ml>.05){mx/=ml;mz/=ml;face=Math.atan2(mx,mz)}else{mx=mz=0}"
rep(a, a.replace('const mag', 'let mag') + "if(window.__bi){const q=window.__bi;const l=Math.hypot(q.x,q.z);if(l>.05){mx=q.x/l;mz=q.z/l;face=Math.atan2(mx,mz);mag=Math.min(1,l)}else{mx=mz=0;mag=0}}")
rep("if(fps<48){", "if(false&&fps<48){")          # 가상 시간에서는 자동 화질 낮춤 끄기
rep("hq?1.2e6:9e5", "hq?4e6:9e5")                  # 1080x1920 원본 해상도로 렌더
a = "function beep(f,d,type='square',v=.05){"
rep(a, a + "(window.__sfx||(window.__sfx=[])).push([performance.now(),'b',f,d,type,v]);")
a = "function splash(){"
rep(a, a + "(window.__sfx||(window.__sfx=[])).push([performance.now(),'s']);")
s += "\nwindow.__G={get P(){return P},plats,get state(){return state},get gr(){return gr},get onG(){return onG},get vy(){return vy},get run(){return run},get obs(){return obs},BX,GY,get wY(){return wY},get cleared(){return cleared},topY,PADP,setDiff:d=>{diff=d},start:()=>start(false),flap,get cpIdx(){return cpIdx}};window.__ready2=true;\n"
open(p, 'w').write(s)
with open(f'{DST}/css/style.css', 'a') as f:
    f.write("\n@media (orientation:portrait){#phone{right:auto!important;left:22px;bottom:340px!important;transform:scale(.8) rotate(3deg)!important;transform-origin:bottom left}}\n")
print('ready:', DST)
