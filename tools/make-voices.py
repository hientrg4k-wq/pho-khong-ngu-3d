#!/usr/bin/env python3
"""Tạo tiếng nói cho NPC và cốt truyện: tools/voice-lines.json -> src/3t-voicedata.js.

Giọng gốc: Piper vi_VN-vais1000-medium (giọng Hà Nội, CC BY 4.0, dữ liệu VAIS-1000), tải ở
huggingface.co/rhasspy/piper-voices. Đổi thành nhiều giọng (nam, nữ, dân anh chị, công an, Trẻ Trâu,
từng nhân vật) bằng bộ tách giọng WORLD (pyworld): đổi cao độ, đổi khoang miệng (formant), nói nhanh
hơn và lên xuống mạnh hơn cho đanh, có lực; câu có "!" thì gắt hơn; Trẻ Trâu hú thì giọng vút lên.
Câu chửi (TUC) giữ giọng đanh; các câu khác nói lơ lớ, lệch dấu (lolo), phụ đề vẫn viết đúng.
Bộ đàm / đài / loa: lọc như qua loa nhỏ. Mã hóa MP3 22 kHz 24 kbps, nhúng base64.

Cài: pip install piper-tts pyworld numpy ; cần ffmpeg (libmp3lame).
Chạy: python3 tools/make-voices.py <đường dẫn vi_VN-vais1000-medium.onnx> [thư mục đệm]
"""
import re, unicodedata
import sys, os, io, json, wave, base64, hashlib, subprocess
from multiprocessing import Pool
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = sys.argv[1] if len(sys.argv) > 1 else 'vi_VN-vais1000-medium.onnx'
CACHE = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, '.voice-cache')

# fk: cao độ, ak: formant (<1 = khoang miệng to, giọng đàn ông), ex: độ lên xuống, ls: chậm/nhanh (<1 nhanh),
# br: khàn, radio: qua bộ đàm
BASE = {
  'F': dict(fk=1.16, ak=1.05, ex=1.85, ls=0.80),
  'M': dict(fk=0.50, ak=0.80, ex=1.12, ls=0.88, br=1, fall=1),
  'G': dict(fk=0.44, ak=0.77, ex=1.0, ls=1.04, br=2, fall=1, dan=1),
  'C': dict(fk=0.48, ak=0.79, ex=1.05, ls=0.92, br=1, fall=1),
  'Y': dict(fk=0.66, ak=0.86, ex=1.45, ls=0.78, br=1),
  'H': dict(fk=0.70, ak=0.86, ex=1.6, ls=0.80, howl=1, br=1),
}
STORY = {
  'Minh': dict(fk=0.50, ak=0.80, ex=1.1, ls=0.9, br=1, fall=1), 'Thảo': dict(fk=1.12, ak=1.03, ex=1.55, ls=0.86),
  'Chú Sáu': dict(fk=0.43, ak=0.76, ex=1.0, ls=1.06, br=2, fall=1, dan=1), 'Bác sĩ Hùng': dict(fk=0.52, ak=0.81, ex=1.1, ls=0.94, br=1, fall=1),
  'Bé Na': dict(fk=1.28, ak=1.13, ex=1.5, ls=0.9), 'Anh Tư': dict(fk=0.45, ak=0.77, ex=1.0, ls=1.0, br=2, fall=1, dan=1),
  'Tùng': dict(fk=0.66, ak=0.86, ex=1.45, ls=0.8, br=1), 'Đại úy Khánh': dict(fk=0.48, ak=0.79, ex=1.05, ls=0.92, br=1, fall=1),
  'Thiếu tá Phong': dict(fk=0.46, ak=0.78, ex=1.0, ls=0.95, br=1, fall=1), 'Đài': dict(fk=1.0, ak=1.0, ex=1.2, ls=0.92),
  'Khải Râu': dict(fk=0.44, ak=0.77, ex=1.0, ls=1.0, br=2, fall=1), 'Vinh Bạc': dict(fk=0.47, ak=0.78, ex=0.9, ls=1.1, br=1, fall=1),
  'Đạt Lùn': dict(fk=0.6, ak=0.83, ex=1.35, ls=0.86, br=2), 'Bà Tám': dict(fk=0.82, ak=0.93, ex=1.3, ls=1.0, br=1),
  'Tí Sún': dict(fk=0.72, ak=0.89, ex=1.5, ls=0.82, br=1), 'Liễu Lam': dict(fk=1.04, ak=1.0, ex=1.5, ls=0.86), 'Bảy Búa': dict(fk=0.4, ak=0.74, ex=1.05, ls=1.02, br=2, fall=1),
  'Khách': dict(fk=0.68, ak=0.88, ex=1.4, ls=0.86, br=1), 'Cướp đường': dict(fk=0.52, ak=0.8, ex=1.25, ls=0.86, br=2), 'Shipper lạ': dict(fk=0.7, ak=0.89, ex=1.45, ls=0.82, br=1),
  'Trùm buôn lậu': dict(fk=0.43, ak=0.76, ex=1.1, ls=0.96, br=2, fall=1), 'Cô Mận': dict(fk=0.95, ak=0.97, ex=1.5, ls=0.92),
  'Bà Nụ': dict(fk=0.86, ak=0.94, ex=1.2, ls=1.1, br=2, fall=1), 'Bác Tư': dict(fk=0.46, ak=0.78, ex=1.1, ls=1.0, br=2, fall=1),
  'Sói Bạc': dict(fk=0.55, ak=0.82, ex=1.3, ls=0.85, br=2), 'Đàn em': dict(fk=0.62, ak=0.84, ex=1.35, ls=0.84, br=1),
  'Tên buôn lậu': dict(fk=0.56, ak=0.82, ex=1.35, ls=0.86, br=2), 'Loa công an': dict(fk=0.48, ak=0.79, ex=1.05, ls=0.92, br=1), 'Đàn em Trẻ Trâu': dict(fk=0.66, ak=0.86, ex=1.45, ls=0.8, br=1),
}
# câu chửi tục / khích bác: giữ nguyên giọng đanh
TUC = re.compile(r'(đéo|mẹ mày|bố mày|\bchó\b|ngu như|ở mông|tiên sư|ngứa đòn|chán sống|mày điên|gan hùm|thay cơm|chết với tao|tới số)', re.I)
# giọng lơ lớ: đọc lệch dấu (huyền thành ngang, hỏi/ngã thành sắc, nặng thành huyền); phụ đề không đổi
def lolo(t):
    out = []
    for w in t.split(' '):
        d = unicodedata.normalize('NFD', w); core = re.sub(r'[^a-zđ]', '', unicodedata.normalize('NFD', w.lower()))
        stop = re.search(r'(c|ch|p|t)$', core)
        if stop: d = d.replace('\u0323', '\u0301')
        else: d = d.replace('\u0300', '').replace('\u0323', '\u0300').replace('\u0309', '\u0301').replace('\u0303', '\u0301')
        d = re.sub('([\u0300\u0301])([\u0302\u0306\u031b]+)', r'\2\1', d)   # dấu thanh đứng sau dấu mũ
        out.append(unicodedata.normalize('NFC', d))
    return ' '.join(out)
def profile(g, text, pain=False):
    radio = False
    if g.startswith('S:'):
        who = g[2:]; radio = '(bộ đàm)' in who or '(đài)' in who or '(điện thoại)' in who or who in ('Đài', 'Loa công an')
        name = who.replace(' (bộ đàm)', '').replace(' (đài)', '').replace(' (điện thoại)', '')
        p = dict(STORY.get(name, BASE['M']))
    else:
        p = dict(BASE[g])
    if text.rstrip().endswith('!'):   # quát: to, gắt; giọng nam không luyến láy thêm
        p['fk'] *= 1.05; p['ls'] *= 0.95 if p.get('dan') else 0.92
        if p['fk'] > 0.8: p['ex'] *= 1.15
    p['radio'] = radio
    if pain:   # kêu đau: vút cao, gắt, nhanh, không ngắt
        p.update(fk=p['fk'] * 1.14, ex=p['ex'] * 1.35, ls=p['ls'] * 0.9, dan=0, fall=0, br=max(p.get('br', 0), 1))
    if not pain and g != 'H' and not TUC.search(text):   # người dùng yêu cầu: câu chửi giữ nguyên, câu khác nói lơ lớ
        p.update(lo=1, ls=p['ls'] * 1.07, ex=p['ex'] * 0.9)
    if 'biết bố mày là ai' in text:   # câu ruột: nói liền một mạch, gằn giọng, nhấn chữ "bố"
        p.update(dan=0, ls=p['ls'] * 0.86, br=3, grit=1, ex=p['ex'] * 0.9,
                 emph=[i for i, w in enumerate(norm(text).split()) if w.lower().strip('?!.,') == 'bố'])
    return p

def dan(t):
    # dằn từng cụm: ngắt sau tiếng xưng hô ở đầu câu và trước chữ nối ("Mày, biết bố mày, là ai không?")
    out = []
    for c in t.replace('!', '!|').replace('?', '?|').replace('.', '.|').split('|'):
        w = c.split()
        if len(w) >= 5 and ',' not in c:
            if w[0].lower() in ('mày', 'tao', 'bố', 'thằng', 'bọn', 'lũ', 'đứa', 'hôm'): 
                if w[0].lower() != 'hôm': w[0] += ','
            for i in range(2, len(w) - 1):
                if w[i].lower() in ('là', 'cho', 'thì', 'mà', 'đòi'): w[i - 1] += ','; break
        out.append(' '.join(w))
    return ' '.join(x for x in out if x)

def norm(t):
    r = {'CSGT': 'xê ét giê tê', '…': ', ', 'haha': 'ha ha', 'Haha': 'Ha ha', 'Hehe': 'Hê hê', 'hehe': 'hê hê', 'Alô': 'A lô', 'alô': 'a lô', 'Yeee': 'Dê ê ê', '?!': '!'}
    for a, b in r.items(): t = t.replace(a, b)
    return t

_V = None
def tts(text, ls, nw=0.8):
    global _V
    from piper import PiperVoice, SynthesisConfig
    if _V is None: _V = PiperVoice.load(MODEL)
    b = io.BytesIO()
    with wave.open(b, 'wb') as wf: _V.synthesize_wav(text, wf, syn_config=SynthesisConfig(length_scale=ls, noise_scale=0.75, noise_w_scale=nw))
    b.seek(0); w = wave.open(b)
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768, w.getframerate()

def trim(x, sr):
    a = np.abs(x); k = np.where(a > 0.02 * a.max())[0]
    return x[k[0]:k[-1]] if len(k) else x

def spans(text, ls, idx, sr):
    # vị trí (giây) các chữ cần nhấn: đo độ dài câu cắt tới trước chữ đó và tới hết chữ đó
    w = text.split(); out = []
    for i in idx:
        a = len(trim(tts(' '.join(w[:i]), ls, 0.2)[0], sr)) / sr if i else 0.0
        b = len(trim(tts(' '.join(w[:i + 1]), ls, 0.2)[0], sr)) / sr
        out.append((a, b))
    return out

def convert(x, sr, p, emph=()):
    import pyworld as pw
    x = trim(x, sr)
    f0, t = pw.harvest(x, sr, f0_floor=70, f0_ceil=600, frame_period=5)
    sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr)
    gain = np.ones(len(f0))
    for a, b in emph:   # chữ nhấn: cao hơn, to hơn, kéo dài hơn
        w = np.clip(np.minimum((t - a + 0.04) / 0.05, (b + 0.03 - t) / 0.05), 0, 1)
        f0 = np.where(f0 > 0, f0 * (1 + 0.22 * w), 0); gain *= 1 + 0.9 * w
        if b > a:
            n = len(f0); st = np.ones(n); st[(t >= a) & (t <= b)] = 1.35
            src = np.concatenate([[0], np.cumsum(st)])[:-1]
            src = np.interp(np.arange(0, src[-1], 1), src, np.arange(n)).round().astype(int)
            f0, sp, ap, gain, t = f0[src], sp[src], ap[src], gain[src], np.arange(len(src)) * 0.005
    v = f0 > 0
    if v.any():
        lf = np.log(np.where(v, f0, 1)); m = np.median(lf[v])
        lf = m + (lf - m) * p['ex'] + np.log(p['fk'])
        if p.get('howl'):   # mỗi tiếng vút lên rồi hạ xuống
            i = 0; n = len(f0)
            while i < n:
                if not v[i]: i += 1; continue
                j = i
                while j < n and v[j]: j += 1
                r = np.linspace(0, 1, j - i); lf[i:j] += np.log(1 + 0.55 * np.sin(np.pi * r) + 0.25 * r)
                i = j
        if p.get('fall'):   # cuối câu hạ giọng xuống, chắc nịch
            idx = np.where(v)[0]; tail = idx[int(len(idx) * 0.75):]
            if len(tail) > 1: lf[tail] += np.log(np.linspace(1.0, 0.86, len(tail)))
        if p.get('grit'):   # gằn: giọng rè, rung không đều
            lf += np.random.RandomState(7).randn(len(lf)) * 0.035
        f0 = np.where(v, np.exp(lf), 0)
    n = sp.shape[1]; fr = np.arange(n); src = np.clip(fr / p['ak'], 0, n - 1)
    sp = np.array([np.interp(src, fr, r) for r in sp]); ap = np.array([np.interp(src, fr, r) for r in ap])
    if p.get('br'): ap = np.clip(ap, 0, 1) ** {1: 0.8, 2: 0.6, 3: 0.45}[p['br']]   # khàn
    sp = sp * (gain ** 2)[:, None]
    y = pw.synthesize(f0, sp, np.clip(ap, 0, 1), sr, 5)
    a = np.abs(y); k = np.where(a > 0.02 * a.max())[0]
    if len(k): y = y[max(0, k[0] - int(0.04 * sr)): k[-1] + int(0.08 * sr)]
    return y / max(1e-6, np.abs(y).max()) * 0.95

def job(item):
    g, text = item['g'], item['t']
    p = profile(g, text, item.get('pain'))
    h = hashlib.sha1(json.dumps([g, text, p, 5 if p.get('emph') else 4], ensure_ascii=False).encode()).hexdigest()[:16]
    mp3 = os.path.join(CACHE, h + '.mp3')
    if not os.path.exists(mp3):
        tx = dan(norm(text)) if p.get('dan') else norm(text)
        if p.get('lo'): tx = lolo(tx)
        x, sr = tts(tx, p['ls'], 0.2 if p.get('emph') else 0.8)
        y = convert(x, sr, p, spans(tx, p['ls'], p['emph'], sr) if p.get('emph') else ())
        wav = mp3[:-4] + '.wav'
        with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((y * 32767).astype(np.int16).tobytes())
        af = ('highpass=f=380,lowpass=f=3000,acompressor=threshold=-24dB:ratio=6:attack=3:release=60:makeup=8dB,asoftclip=type=tanh,alimiter=limit=0.9' if p['radio'] else
              ('highpass=f=70,equalizer=f=160:t=q:w=1:g=4,equalizer=f=2600:t=q:w=1.2:g=2,' if p['fk'] < 0.8 else 'highpass=f=120,equalizer=f=3200:t=q:w=1.2:g=6,') + 'acompressor=threshold=-24dB:ratio=5:attack=3:release=70:makeup=7dB,alimiter=limit=0.95')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', af, '-ac', '1', '-ar', '22050', '-b:a', '24k', mp3], check=True)
        os.remove(wav)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], capture_output=True, text=True).stdout.strip())
    return g + '|' + text, round(d, 2), base64.b64encode(open(mp3, 'rb').read()).decode()

if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)
    items = json.load(open(os.path.join(ROOT, 'tools', 'voice-lines.json')))
    with Pool(4) as P: res = P.map(job, items, chunksize=4)
    out = ['/* src/3t-voicedata.js: tiếng nói NPC, tạo bởi tools/make-voices.py (không sửa tay).',
           '   Giọng gốc: Piper vi_VN-vais1000-medium (CC BY 4.0, dữ liệu VAIS-1000), đổi giọng bằng WORLD. */',
           'const VOX_DATA = {']
    out += ['  %s: [%s, "%s"],' % (json.dumps(k, ensure_ascii=False), d, b) for k, d, b in res]
    out.append('};')
    open(os.path.join(ROOT, 'src', '3t-voicedata.js'), 'w').write('\n'.join(out) + '\n')
    tot = sum(len(b) for _, _, b in res)
    print(len(res), 'câu,', round(sum(d for _, d, _ in res)), 'giây,', round(tot / 1e6, 2), 'MB base64')
