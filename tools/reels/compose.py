# 녹화한 프레임으로 세로 릴스(1080x1920) 만들기: 자막 PNG 오버레이 + 게임 효과음 합성
# usage: python3 compose.py <spec.json>
import json, os, sys, shutil, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, SR = 1080, 1920, 30, 48000
FONT = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
FONT_B = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'


def caption_png(text, path, size=58, style='box'):
    f = ImageFont.truetype(FONT if style == 'box' else FONT_B, size)
    lines = text.split('\n')
    pad_x, pad_y, gap = 30, 18, 10
    d0 = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    boxes = [d0.textbbox((0, 0), ln, font=f) for ln in lines]
    lh = int(size * 1.18)
    im = Image.new('RGBA', (W, len(lines) * (lh + pad_y * 2) + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    y = 10
    for ln, bb in zip(lines, boxes):
        tw = bb[2] - bb[0]
        x = (W - tw) // 2
        if style == 'box':
            d.rounded_rectangle((x - pad_x, y, x + tw + pad_x, y + lh + pad_y * 2 - 8), radius=16, fill=(255, 255, 255, 255))
            d.text((x - bb[0], y + pad_y - 4 + (lh - size) // 2 - bb[1] + 6), ln, font=f, fill=(12, 12, 16, 255))
            y += lh + pad_y * 2 - 8 - 2
        else:  # outline text
            d.text((x - bb[0], y - bb[1]), ln, font=f, fill=(255, 255, 255, 255), stroke_width=7, stroke_fill=(10, 8, 20, 255))
            y += lh + gap
    im.save(path)


def tone(f, d, typ, v):
    n = int(d * SR)
    t = np.arange(n) / SR
    ph = 2 * np.pi * f * t
    if typ == 'square': w = np.sign(np.sin(ph))
    elif typ == 'triangle': w = 2 / np.pi * np.arcsin(np.sin(ph))
    elif typ == 'sawtooth': w = 2 * (t * f - np.floor(0.5 + t * f))
    else: w = np.sin(ph)
    env = v * (0.0001 / v) ** (t / d)
    return (w * env).astype(np.float32)


def load_splash():
    w = wave.open(os.environ.get('HDGAME', '/tmp/hdgame') + '/assets/sfx/splash.wav')
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    idx = np.arange(0, len(a), w.getframerate() / SR)
    return np.interp(idx, np.arange(len(a)), a).astype(np.float32) * .25


def build(spec):
    name = spec['name']
    out_dir = spec.get('out', '/mnt/project-files/reels')
    os.makedirs(out_dir, exist_ok=True)
    tmp = f'/tmp/comp_{name}'
    shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    # 프레임 목록: segments = [{src, start, end, speed}]
    seq = []  # (src, frame index, output time)
    for seg in spec['segments']:
        src, a, b, sp = seg['src'], seg['start'], seg['end'], seg.get('speed', 1)
        fa, fb = int(a * FPS), int(b * FPS)
        i = fa
        while i < fb:
            seq.append((src, int(i), seg.get('sfx', sp == 1)))
            i += sp
        if seg.get('hold'):  # 마지막 프레임 멈춤
            for _ in range(int(seg['hold'] * FPS)): seq.append((src, fb - 1, False))
    for k, (src, i, _) in enumerate(seq):
        p = f'/tmp/frames/{src}/{i:05d}.jpg'
        if not os.path.exists(p):
            files = sorted(os.listdir(f'/tmp/frames/{src}'))
            p = f'/tmp/frames/{src}/{files[-1]}'
        os.symlink(p, f'{tmp}/{k:05d}.jpg')
    dur = len(seq) / FPS
    # 효과음
    audio = np.zeros(int((dur + 1) * SR), dtype=np.float32)
    splash = load_splash()
    cache = {}
    for k, (src, i, use) in enumerate(seq):
        if not use: continue
        key = src
        if key not in cache:
            j = json.load(open(f'/tmp/frames/{src}.sfx.json'))
            ev = {}
            for e in j['sfx']:
                fe = round((e[0] - j['t0']) / (1000 / j['fps'])) - 1 - round(j['shotFrom'] * j['fps'])
                ev.setdefault(fe, []).append(e)
            cache[key] = ev
        for e in cache[key].get(i, []):
            s = int(k / FPS * SR)
            clip = splash if e[1] == 's' else tone(e[2], e[3], e[4], e[5])
            audio[s:s + len(clip)] += clip[:len(audio) - s]
    gain = spec.get('gain', 2.2)
    audio = np.tanh(audio * gain) * 0.8
    pcm = (audio * 32767).astype(np.int16)
    with wave.open(f'{tmp}/a.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    # 자막
    inputs = ['-framerate', str(FPS), '-i', f'{tmp}/%05d.jpg', '-i', f'{tmp}/a.wav']
    filt = '[0:v]scale=1080:1920:flags=lanczos,format=yuv420p[v0]'
    last = 'v0'
    for n, c in enumerate(spec.get('captions', [])):
        png = f'{tmp}/cap{n}.png'
        caption_png(c['text'], png, c.get('size', 58), c.get('style', 'box'))
        inputs += ['-i', png]
        y = c.get('y', 300)
        filt += f";[{last}][{n + 2}:v]overlay=0:{y}:enable='between(t,{c['from']},{c.get('to', dur)})'[v{n + 1}]"
        last = f'v{n + 1}'
    out = f'{out_dir}/{name}.mp4'
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', filt, '-map', f'[{last}]', '-map', '1:a',
           '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', str(FPS),
           '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True)
    print(out, f'{dur:.1f}s', os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    for s in json.load(open(sys.argv[1])):
        build(s)
