// Heads Down 자동 플레이 녹화: 가상 시간으로 한 프레임씩 진행하며 스크린샷을 찍는다.
// usage: node rec.js <name> <seconds> [json-options]
const { chromium } = require('playwright');
const fs = require('fs');
const [name, secs = '10', optsJson = '{}'] = process.argv.slice(2);
const opts = Object.assign({ diff: 1, fps: 30, w: 720, h: 1280, dpr: 1.5, phoneOffAt: 1e9, climbOffAt: 1e9, climbStartAt: 0, preRoll: 0, jumpDist: 3.3, seed: 1, stopAfterOver: 2.5, shotFrom: 0, fallAt: 1e9 }, JSON.parse(optsJson));
const out = `/tmp/frames/${name}`;
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: opts.w, height: opts.h }, deviceScaleFactor: opts.dpr });
  page.on('pageerror', e => console.error('pageerror', e.message));
  await page.addInitScript(({ seed }) => {
    localStorage.setItem('smombie-tut', '1'); localStorage.setItem('smombie-q2', 'high');
    let s = seed; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    let vt = 0; let cbs = []; let on = false; const rraf = window.requestAnimationFrame.bind(window), rnow = performance.now.bind(performance);
    window.requestAnimationFrame = cb => { if (on) { cbs.push(cb); return cbs.length; } return rraf(t => { if (on) cbs.push(cb); else cb(t); }); };
    performance.now = () => on ? vt : rnow();
    window.__vt = () => { vt = rnow(); on = true; };
    window.__tick = ms => { vt += ms; const c = cbs; cbs = []; c.forEach(f => f(vt)); };
  }, { seed: opts.seed });
  await page.goto('http://localhost:8123/?v=' + Date.now());
  await page.waitForFunction(() => window.__ready2, null, { timeout: 120000 });
  await page.evaluate(() => window.__vt());
  // 메뉴 화면 프레임을 먼저 좀 돌려서 씬을 안정시킨다
  for (let i = 0; i < 5; i++) await page.evaluate(() => window.__tick(33.33));
  await page.evaluate(d => { window.__G.setDiff(d); window.__G.start(); }, opts.diff);
  await page.evaluate(() => { window.__t0 = performance.now(); window.__sfx = []; });
  await page.evaluate(o => { window.__O = o; window.__T = 0; window.__overT = null; }, opts);
  // 봇: 매 프레임 이동 방향, 점프, 폰 점프를 결정
  await page.evaluate(() => {
    const kd = c => dispatchEvent(new KeyboardEvent('keydown', { code: c })), ku = c => dispatchEvent(new KeyboardEvent('keyup', { code: c }));
    let tgt = null, held = false, lastObsX = {}, sp = 120;
    window.__bot = dt => {
      const G = window.__G, O = window.__O; window.__T += dt;
      if (G.state !== 'play') { window.__bi = { x: 0, z: 0 }; return; }
      const T = window.__T, P = G.P;
      // 3D 등반
      if (T > O.fallAt) { window.__bi = { x: P.x, z: P.z }; if (held) { ku('Space'); held = false; } }
      else if (T > O.climbStartAt && T < O.climbOffAt) {
        if (G.onG && G.gr && typeof G.gr === 'object') { const i = G.plats.indexOf(G.gr); tgt = G.plats[i + 1] || tgt; }
        if (!tgt) tgt = G.plats[1];
        let tx = tgt.c.x, tz = tgt.c.z;
        if (G.gr === 'roof' || (G.P.y > G.topY - .5 && !G.cleared)) { tx = G.PADP.x; tz = G.PADP.z; }
        const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
        window.__bi = { x: dx, z: dz };
        let edge = false; const b = G.gr;
        if (b && typeof b === 'object') { const ex = P.x - b.c.x, ez = P.z - b.c.z, lx = ex * b.cs - ez * b.sn, lz = ex * b.sn + ez * b.cs; edge = Math.abs(lx) > b.hx - .3 || Math.abs(lz) > b.hz - .3; }
        if (G.onG && (d < O.jumpDist || (edge && d < 6)) && tgt.c.y > P.y - .5 && !held) { kd('Space'); held = true; }
        if (held && G.vy < -2) { ku('Space'); held = false; }
      } else { window.__bi = { x: 0, z: 0 }; if (held) { ku('Space'); held = false; } }
      // 폰 미니게임
      if (T < O.phoneOffAt) {
        const run = G.run;
        for (const o of G.obs) {
          if (o.x + o.w < G.BX - 5) continue;
          const dist = o.x - (G.BX + 5);
          if (dist > 0 && dist / sp < 0.09 && run.g) { G.flap(); }
          break;
        }
        // 속도 추정
        const o0 = G.obs[0]; if (o0) { const k = o0.w + ':' + o0.h; if (lastObsX.o === o0) sp = Math.max(60, (lastObsX.x - o0.x) / dt); lastObsX = { o: o0, x: o0.x }; }
      }
    };
  });
  const dtms = 1000 / opts.fps, total = Math.round(Number(secs) * opts.fps);
  let f = 0, overFrames = 0;
  const t0 = Date.now();
  for (; f < total; f++) {
    const st = await page.evaluate(dt => { window.__bot(dt / 1000); window.__tick(dt); const G = window.__G; const gi = typeof G.gr === 'object' && G.gr ? G.plats.indexOf(G.gr) : String(G.gr); return { s: G.state, y: G.P.y, w: G.wY, x: G.P.x, z: G.P.z, g: G.onG, gi, k: (G.gr && G.gr.kind) || '' }; }, dtms);
    if (!opts.noShot && f >= opts.shotFrom * opts.fps) await page.screenshot({ path: `${out}/${String(f - Math.round(opts.shotFrom * opts.fps)).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
    if (opts.trace) console.log('T', f, st.s, st.x.toFixed(2), st.y.toFixed(2), st.z.toFixed(2), st.g, st.gi, st.k);
    if (f % 30 === 0) console.log(f, st.s, st.y.toFixed(1), st.w.toFixed(1), ((Date.now() - t0) / 1000).toFixed(0) + 's');
    if (st.s === 'over') { overFrames++; if (overFrames > opts.stopAfterOver * opts.fps) break; }
  }
  console.log('frames', f);
  const sfx = await page.evaluate(() => ({ sfx: window.__sfx || [], t0: window.__t0 }));
  fs.writeFileSync(`${out}.sfx.json`, JSON.stringify({ ...sfx, fps: opts.fps, shotFrom: opts.shotFrom }));
  await browser.close();
})();
