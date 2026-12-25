#!/usr/bin/env python3
"""Đọc mọi câu thoại trong game thành tiếng, ghi ra src/3t-voicedata.js.

Máy đọc: VieNeu-TTS v3 Turbo (Phạm Nguyễn Ngọc Bảo, Apache 2.0, người cho giọng mẫu đã đồng ý) và
MOSS-Audio-Tokenizer-Nano (OpenMOSS, Apache 2.0), chạy ngay trên máy này bằng CPU.
Máy nghe: Zipformer tiếng Việt (sherpa-onnx), chỉ để tự kiểm tra, không có trong game.

Mỗi câu: đọc vài lượt → máy nghe chép lại, chọn lượt đúng chữ nhất → chỉnh chỗ nghỉ (dấu phẩy nghỉ ngắn,
dấu chấm nghỉ dài, giữa cụm từ thì liền hơi) → chất giọng (cao, thấp, già, khàn, loa) → nghe lại lần nữa.

Cài (thư mục .giong, không đưa lên git): Python 3.12 với vieneu 3.9.1 (--no-deps), sea-g2p, onnxruntime,
sherpa-onnx, soxr, scipy, av, kaldi-native-fbank, tokenizers, huggingface_hub, PyYAML, soundfile;
models/vieneu (pnnbao-ump/VieNeu-TTS-v3-Turbo, có thư mục onnx_update), models/moss (MOSS-Audio-Tokenizer-Nano-ONNX),
models/asr (Zipformer tiếng Việt).

Chạy:
  npm run build && node tools/voice-lines.js             gom câu, chia vai
  .giong/venv/Scripts/python.exe tools/make-voices.py    đọc hết (có rồi thì bỏ qua), rồi gói vào src/
  ... make-voices.py --thu "Chú Sáu" [--so 5]            đọc thử vài câu, ghi .wav ra .giong/out/thu2
  ... make-voices.py --goi                               chỉ gói lại
"""
import base64, hashlib, json, math, os, re, subprocess, sys, time, unicodedata
from fractions import Fraction
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
G = ROOT / '.giong'
KHO = G / 'out' / 'doc'
SR = 48000
DOI = 'v1'   # đổi khi muốn đọc lại tất cả
MAY = 4      # số máy đọc chạy cùng lúc (mỗi máy khoảng 1,5 GB bộ nhớ)

# ---------- ai đọc bằng giọng nào: (giọng mẫu, cao độ, chữ mỗi giây ít nhất, nhiều nhất, chất giọng) ----------
GIONG = {
    'M': ('Hải Đăng', 1.0, 4.0, 5.0, {}),                 # nam thanh niên
    'N': ('Phạm Tuyên', 1.0, 3.8, 4.7, {}),               # nam đứng tuổi
    'O': ('Thiền Tâm Đức', 1.04, 3.1, 3.8, {'gia': 1}),   # ông cụ
    'F': ('Trúc Ly', 1.0, 4.0, 5.0, {}),                  # nữ trẻ
    'D': ('Ngọc Huyền', 0.95, 3.8, 4.7, {}),              # cô, chị đứng tuổi
    'B': ('Ngọc Linh', 0.95, 3.1, 3.8, {'gia': 1}),       # bà cụ
    'K': ('Trúc Ly', 1.15, 3.6, 4.6, {}),                  # trẻ con
    'G': ('Adam bựa', 0.93, 3.9, 4.8, {'ram': .3}),       # dân anh chị
    'A': ('Quốc Tuấn', 0.92, 3.9, 4.8, {'ram': .25}),
    'C': ('Minh Đức', 1.0, 3.9, 4.8, {}),                 # công an, bộ đội
    'Y': ('Quốc Tuấn', 1.12, 4.3, 5.3, {}),               # Trẻ Trâu
    'X': ('Adam bựa', 1.14, 4.3, 5.3, {}),
    'T': ('Mai Anh', 1.0, 3.6, 4.3, {}),                  # loa phường
    'U': ('Thiền Tâm Đức', 1.0, 2.9, 3.6, {}),            # nhà sư
    'P': ('Phạm Tuyên', 1.08, 3.9, 4.9, {}),              # người chơi kêu đau
}
TRUYEN = {
    'Minh': ('Phạm Tuyên', 1.08, 3.8, 4.7, {}), 'Thảo': ('Đoan Trang', 1.0, 3.6, 4.5, {}),
    'Chú Sáu': ('Thiện Minh', .97, 3.6, 4.4, {'gia': .35}), 'Bác sĩ Hùng': ('Thanh Bình', 1.0, 3.7, 4.5, {}),
    'Anh Tư': ('Xuân Vĩnh', 1.03, 3.9, 4.8, {}), 'Bé Na': ('Trúc Ly', 1.03, 3.9, 4.8, {}),
    'Tùng': ('Quốc Tuấn', 1.0, 4.0, 5.0, {}), 'Đại úy Khánh': ('Minh Đức', 1.0, 3.8, 4.6, {}),
    'Thiếu tá Phong': ('Hải Đăng', .87, 3.6, 4.3, {}), 'Đài': ('Mai Anh', 1.0, 3.8, 4.5, {}),
    'Loa công an': ('Minh Đức', .97, 3.7, 4.4, {}), 'Đàn em': ('Quốc Tuấn', 1.05, 4.0, 5.0, {}),
    'Đàn em Trẻ Trâu': ('Quốc Tuấn', 1.1, 4.3, 5.3, {}), 'Khải Râu': ('Thiện Minh', .91, 3.6, 4.5, {'ram': .35}),
    'Vinh Bạc': ('Thanh Bình', .9, 3.5, 4.3, {}), 'Sói Bạc': ('Adam bựa', .9, 3.8, 4.7, {'ram': .4}),
    'Tên buôn lậu': ('Hải Đăng', .93, 4.0, 5.0, {'ram': .2}), 'Trùm buôn lậu': ('Phạm Tuyên', .92, 3.7, 4.6, {'ram': .35}),
    'Đạt Lùn': ('Adam bựa', 1.03, 4.0, 5.0, {}), 'Tí Sún': ('Quốc Tuấn', 1.12, 4.1, 5.1, {}),
    'Liễu Lam': ('Ngọc Huyền', .95, 3.8, 4.7, {}), 'Bảy Búa': ('Phạm Tuyên', .88, 3.6, 4.5, {'ram': .4}),
    'Bà Tám': ('Ngọc Linh', .92, 3.4, 4.1, {'gia': .6}), 'Cô Mận': ('Quỳnh Anh', 1.0, 3.8, 4.7, {}),
    'Bà Nụ': ('Ngọc Linh', .96, 3.2, 3.9, {'gia': .9}), 'Bác Tư': ('Thiền Tâm Đức', .97, 3.4, 4.1, {'gia': .6}),
    'Long Sẹo': ('Thiện Minh', .9, 3.6, 4.5, {'ram': .35}), 'Tư Rắn': ('Thanh Bình', .95, 3.6, 4.4, {}), 'Ba Hổ': ('Phạm Tuyên', .93, 3.7, 4.6, {'ram': .3}),
    'Khách': ('Hải Đăng', 1.0, 4.0, 5.0, {}), 'Shipper lạ': ('Hải Đăng', 1.07, 4.1, 5.1, {}),
    'Cướp đường': ('Adam bựa', .94, 4.0, 5.0, {'ram': .3}),
}
VAN_HU = [GIONG['Y'], GIONG['X']]   # tiếng hú của Trẻ Trâu: hai đứa thay nhau


def vai(x):
    """(giọng mẫu, cao độ, chậm nhất, nhanh nhất, chất giọng) của một câu"""
    g, t = x['g'], x['t']
    if g == 'H': r = VAN_HU[int(hashlib.md5(t.encode()).hexdigest(), 16) % 2]
    elif g.startswith('S:'):
        m = re.match(r'S:([^(]+?)\s*(\(.+\))?$', g); ten, qua = m[1], m[2] or ''
        r = TRUYEN[ten]
        if ten == 'Đài' and re.search('Thiếu tá Phong|Nhắc lại', t): r = TRUYEN['Thiếu tá Phong']   # chính Phong nói trên đài
        if qua or ten in ('Đài', 'Loa công an') or ten == 'Thiếu tá Phong' and 'Thông báo' in t: r = r[:4] + (dict(r[4], loa=1),)
    else: r = GIONG[g]
    if x.get('pain'): r = (r[0], r[1] * 1.05, r[2], r[3] + .6, dict(r[4], gao=1))
    elif x.get('howl'): r = (r[0], r[1] * 1.04, r[2] - .8, r[3], dict(r[4], gao=1, **({'hu': 1} if re.fullmatch(r'((Hú|hú|u|Ê|ê|Á|à|Ô|hô|Yeee)[ !]*)+', t) else {})))
    elif x.get('gat'): r = (r[0], r[1] * 1.03, r[2] + .1, r[3] + .2, dict(r[4], gao=.5))   # quát, chửi: lấy lượt đọc gắt hơn
    if 'biết bố mày' in t: r = r[:4] + (dict(r[4], nhan='bố'),)   # người dùng yêu cầu: nói liền một mạch, nhấn chữ "bố"
    return r


# ---------- chữ viết trong game → chữ cho máy đọc ----------
VIET = [(r'\(HẾT HỒI 1\)', ''), (r'\bCSGT\b', 'Cảnh sát giao thông'), (r'\bVIP\b', 'víp'), (r'\bSUV\b', 'ét u vi'), (r'\bwifi\b', 'goai phai'), (r'\bview\b', 'viu'), (r'\bgara\b', 'ga ra'), (r'\bcontainer\b', 'công te nơ'), (r'\b([Aa])l[oô]\b', r'\1 lô'),
        (r'\b[Dd]z?ô\b', 'dô'), (r'\bzai\b', 'giai'), (r'\b48\b', 'bốn mươi tám'), (r'\b22\b', 'hai mươi hai'), (r'\b12\b', 'mười hai'), (r'\b6\b', 'sáu'), (r'\b4\b', 'bốn'),
        (r'["“”]', ''), (r'^\s*…\s*', ''), (r'…', ' … '), (r'\?!|!\?', '?'), (r'Yeee', 'Dê'), (r'Hú u u u', 'Hú u u'), (r'Ê ê ê ê', 'Ê ê ê'), (r'Hú hú hú hú', 'Hú hú hú')]


def viet(t):
    for a, b in VIET: t = re.sub(a, b, t)
    t = re.sub(r'\s+([,.!?…])', r'\1', re.sub(r'\s+', ' ', t)).strip()
    return t[0].upper() + t[1:]


# ---------- so chữ: dấu đặt kiểu cũ hay mới (hòa, hoà), i hay y (kỳ, kì) đều là một chữ;
# giọng Hà Nội đọc tr như ch, s như x, r và gi như d: máy nghe chép lẫn nhau cũng không tính là sai ----------
DAU = '\u0300\u0301\u0303\u0309\u0323'


def am(w):
    d = unicodedata.normalize('NFD', w); k = ''.join(c for c in d if c in DAU); c = unicodedata.normalize('NFC', ''.join(c for c in d if c not in DAU))
    c = re.sub(r'^([hklmstv])y$', r'\1i', c); return re.sub(r'^(gi(?=.)|r)', 'd', re.sub(r'^s', 'x', re.sub(r'^tr', 'ch', c))), k


def chu(t): return re.sub(r'[^\w\s]', ' ', unicodedata.normalize('NFC', t).lower()).split()


GAN = {'dombi': ['dom', 'bi'], 'zombie': ['dom', 'bi'], 'wifi': ['goai', 'phai'], 'vip': ['víp'], 'view': ['viu'], 'taxi': ['tắc', 'xi'], 'suv': ['ét', 'u', 'vi'], 'ok': ['ô', 'kê'], 'bar': ['ba'], 'alô': ['a', 'lô'], 'alo': ['a', 'lô'],
       'gara': ['ga', 'ra'], 'container': ['công', 'te', 'nơ'], 'canô': ['ca', 'nô'], 'sv': ['ét', 'u', 'vi'], 'xv': ['ét', 'u', 'vi']}


def tach(t): return [am(x) for w in chu(t) for x in GAN.get(w, [w])]


def khop(a, b):
    """khoảng cách và cách khớp chữ: với mỗi chữ của a, chỉ số chữ tương ứng trong b (hay None)"""
    n, m = len(a), len(b); D = np.zeros((n + 1, m + 1)); D[:, 0] = range(n + 1); D[0] = range(m + 1)
    co = lambda x, y: 0 if x == y else .6 if x[0] == y[0] else 1   # sai mỗi dấu thanh: nhẹ hơn
    for i in range(1, n + 1):
        for j in range(1, m + 1): D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + co(a[i - 1], b[j - 1]))
    M = [None] * n; i, j = n, m
    while i and j:
        if D[i, j] == D[i - 1, j - 1] + co(a[i - 1], b[j - 1]): M[i - 1] = j - 1; i -= 1; j -= 1
        elif D[i, j] == D[i - 1, j] + 1: i -= 1
        else: j -= 1
    return D[n, m], M


# ---------- hai cái máy ----------
class May:
    def __init__(s, luong=4):
        os.environ['HF_HUB_OFFLINE'] = '1'
        from vieneu._v3_turbo_engine.onnx_runtime_lite import OnnxV3LiteEngine
        from vieneu_utils.core_utils import strip_encoder_pad_frame
        from vieneu_utils.phonemize_text import phonemize_text_with_emotions
        import sherpa_onnx, soxr
        OnnxV3LiteEngine._load_denoiser = lambda self: None
        s.E = OnnxV3LiteEngine(checkpoint_path=str(G / 'models/vieneu'), onnx_dir=str(G / 'models/vieneu/onnx_update'), codec_dir=str(G / 'models/moss'), threads=luong)
        d = json.loads((G / 'venv/Lib/site-packages/vieneu/assets/voices_v3_turbo.json').read_text(encoding='utf-8'))['presets']
        s.V = {k: (np.asarray(v['speaker_emb'], np.float32), strip_encoder_pad_frame(np.asarray(v['codes'], np.int64))) for k, v in d.items()}
        s.P = phonemize_text_with_emotions; s.soxr = soxr; a = G / 'models/asr'
        s.R = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=str(a / 'encoder-epoch-12-avg-8.int8.onnx'), decoder=str(a / 'decoder-epoch-12-avg-8.onnx'), joiner=str(a / 'joiner-epoch-12-avg-8.int8.onnx'),
                                                            tokens=str(a / 'tokens.txt'), num_threads=2, sample_rate=16000, feature_dim=80, decoding_method='modified_beam_search')

    def doc(s, t, giong, hat, thuong=False, nhiet=.8):
        """một lượt đọc. Câu dưới 5 chữ bộ đọc tự đổi dấu cuối thành dấu chấm: thuong=False thì trả lại dấu ! ? cho đúng giọng điệu"""
        p = s.P(t)
        if not thuong and t[-1] in '!?': p = p.rstrip(' .!?,') + t[-1]
        np.random.seed(hat); v = s.V[giong]
        return s.E.infer(phonemes=p, speaker_emb=v[0], ref_codes=v[1], temperature=nhiet)

    def nghe(s, y):
        """[(chữ, lúc nói)], độ chắc chắn"""
        x = s.soxr.resample(np.asarray(y, np.float32), SR, 16000).astype(np.float32); x = np.concatenate([np.zeros(4800, np.float32), x / max(1e-6, np.abs(x).max()) * .8, np.zeros(8000, np.float32)])
        st = s.R.create_stream(); st.accept_waveform(16000, x); s.R.decode_stream(st); r = st.result; W = []
        for k, t in zip(r.tokens, r.timestamps):
            if k[:1] in ' ▁' or not W: W.append([k.strip(' ▁'), t - .3])
            else: W[-1][0] += k
        lp = list(getattr(r, 'ys_log_probs', []) or [])
        return [(w, t) for w, t in W if w], float(np.mean(lp)) if lp else 0.


# ---------- chỉnh tiếng ----------
def khung(y, w=.02, h=.005):
    n, k = int(w * SR), int(h * SR); c = np.concatenate([[0], np.cumsum(np.asarray(y, np.float64) ** 2)]); i = np.arange(0, max(1, len(y) - n), k)
    return 10 * np.log10((c[np.minimum(i + n, len(y))] - c[i]) / n + 1e-10), k


def gon(y, truoc=.02, sau=.06):
    """bỏ khoảng lặng hai đầu"""
    e, k = khung(y); on = np.where(e > e.max() - 38)[0]
    a, b = max(0, on[0] * k - int(truoc * SR)), min(len(y), on[-1] * k + int((.02 + sau) * SR)); y = np.array(y[a:b], np.float32)
    n = min(len(y) // 4, int(.004 * SR)); y[:n] *= np.linspace(0, 1, n); n = min(len(y) // 4, int(.03 * SR)); y[-n:] *= np.linspace(1, 0, n) ** 1.5
    return y


NGHI = {1: (.14, .27), 2: (.33, .5), 3: (.42, .65)}   # giây nghỉ: dấu phẩy, dấu chấm, dấu ba chấm


def dau_nghi(t):
    """sau mỗi chữ nghỉ kiểu gì: 0 liền hơi, 1 phẩy, 2 hết câu, 3 ba chấm"""
    o = []
    for w in t.split():
        n = len(tach(w))
        if not n: continue
        o += [0] * (n - 1) + [3 if '…' in w or '...' in w else 2 if re.search(r'[.!?]\W*$', w) else 1 if re.search(r'[,:;]\W*$', w) else 0]
    return o


def cho_lang(y):
    """các khoảng lặng bên trong câu: [(từ, đến)] giây"""
    e, k = khung(y); im = np.append(e < max(e.max() - 34, -62), False); o = []; s = None
    for j, v in enumerate(im):
        if v and s is None: s = j
        elif not v and s is not None:
            if s > 4 and j < len(im) - 5 and j - s >= 4: o.append((s * k / SR + .002, (j - 1) * k / SR + .018))
            s = None
    return o


def luc_noi(a, W):
    """lúc bắt đầu nói từng chữ của câu (giây), đoán theo máy nghe; None nếu nghe sai nhiều quá"""
    b = [x for w, _ in W for x in tach(w)]; T = [t for w, t in W for _ in tach(w)]
    if not b or len(a) < 2: return None
    M = khop(a, b)[1]; X = np.array([np.nan if j is None else T[j] for j in M]); ok = np.flatnonzero(~np.isnan(X))
    return np.interp(np.arange(len(a)), ok, X[ok]) if len(ok) >= max(2, len(a) * .4) else None


def ghep_nghi(X, dau, L):
    """mỗi dấu câu ghép với một khoảng lặng gần nhất, giữ đúng thứ tự → {chữ trước dấu câu: khoảng lặng}"""
    B = [i for i in range(len(dau) - 1) if dau[i]]; n, m = len(B), len(L); D = np.zeros((n + 1, m + 1)); D[:, 0] = np.arange(n + 1) * .35
    def gia(i, j): d = abs(L[j][1] - X[B[i] + 1] + LECH); return d - .8 * min(.35, L[j][1] - L[j][0]) if d < .34 else 9
    for i in range(1, n + 1):
        for j in range(1, m + 1): D[i, j] = min(D[i - 1, j] + .35, D[i, j - 1], D[i - 1, j - 1] + gia(i - 1, j - 1))
    o = {}; i, j = n, m
    while i and j:
        if D[i, j] == D[i, j - 1]: j -= 1
        elif D[i, j] == D[i - 1, j] + .35: i -= 1
        else: i -= 1; j -= 1; o[B[i]] = j
    return o


LECH = .04   # máy nghe báo một chữ trễ hơn lúc bắt đầu nói chừng này giây


def nhip(y, W, a, dau, cham=1.0):
    """đưa mỗi chỗ nghỉ về đúng độ dài; a: chữ phải đọc, W: chữ nghe được kèm lúc nói"""
    X = luc_noi(a, W); cat = []
    if X is None: return y
    L = cho_lang(y); o = ghep_nghi(X, dau, L); e, k = khung(y)
    for i in range(len(a) - 1):
        if not dau[i]: continue
        lo, hi = (v * cham for v in NGHI[dau[i]])
        if i in o:
            p, q = L[o[i]]; d = q - p
            if d < lo or d > hi: cat.append((int((p + q) / 2 * SR), (lo if d < lo else hi) - d))
        else: p, q = int(max(.05, X[i + 1] - LECH - .1) * SR / k), int((X[i + 1] - LECH + .05) * SR / k); q = min(q, len(e) - 1); cat += [((p + int(np.argmin(e[p:q]))) * k + int(.01 * SR), lo)] if q > p else []
    for j, (p, q) in enumerate(L):
        if j not in o.values() and q - p > .11: cat.append((int((p + q) / 2 * SR), .08 - (q - p)))   # ngắt giữa cụm từ: nối liền hơi
    for v, d in sorted(cat, reverse=True):
        n = int(abs(d) * SR); f = int(.006 * SR); y = y.copy()
        if d > 0:
            L_, R = y[:v].copy(), y[v:].copy(); m = min(f, len(L_), len(R)); L_[-m:] *= np.linspace(1, 0, m); R[:m] *= np.linspace(0, 1, m); y = np.concatenate([L_, np.zeros(n, np.float32), R])
        else:
            L_, R = y[:max(1, v - n // 2)].copy(), y[min(len(y) - 1, v + n - n // 2):].copy(); m = min(f, len(L_), len(R)); L_[-m:] *= np.linspace(1, 0, m); R[:m] *= np.linspace(0, 1, m); y = np.concatenate([L_[:-m], L_[-m:] + R[:m], R[m:]])
    return y


def ngat_sai(y, W, a, dau):
    """điểm phạt: dấu câu mà không nghỉ, giữa cụm từ mà lại nghỉ"""
    X = luc_noi(a, W); n = sum(q > 0 for q in dau[:-1])
    if X is None: return .3 if n else 0
    L = cho_lang(y); o = ghep_nghi(X, dau, L); return .3 * (n - len(o)) / max(1, n) + sum(.15 for j, (p, q) in enumerate(L) if j not in o.values() and q - p > .18)


def nhan(y, W, tu):
    """nhấn một chữ: chữ đó to hơn hẳn"""
    g = np.ones(len(y), np.float32); w = am(tu)
    for i, (x, t) in enumerate(W):
        if tach(x)[:1] != [w]: continue
        a, b = int(max(0, t - .05) * SR), int(min(len(y) / SR, W[i + 1][1] - .02 if i + 1 < len(W) else t + .3) * SR); m = int(.03 * SR); e = np.concatenate([np.linspace(0, 1, m), np.ones(max(0, b - a - 2 * m)), np.linspace(1, 0, m)])[:len(y) - a]; g[a:a + len(e)] += .6 * e; break
    return y * g


def gian(y, k):
    """nói nhanh lên k lần, giữ nguyên cao độ"""
    if abs(k - 1) < .012: return y
    import av
    g = av.filter.Graph(); s = g.add_abuffer(sample_rate=SR, format='flt', layout='mono', time_base=Fraction(1, SR)); f = g.add('atempo', f'{k:.4f}'); z = g.add('abuffersink'); s.link_to(f); f.link_to(z); g.configure()
    r = av.AudioFrame.from_ndarray(np.concatenate([y, np.zeros(2400, np.float32)]).astype(np.float32)[None], format='flt', layout='mono'); r.sample_rate = SR; r.pts = 0; s.push(r); s.push(None); o = []
    while True:
        try: o.append(z.pull().to_ndarray().reshape(-1))
        except (av.error.EOFError, av.error.BlockingIOError): break
    return np.concatenate(o)[:int(len(y) / k) + 240]


def loc(y, kieu, f, bac=2):
    from scipy.signal import butter, sosfilt
    return sosfilt(butter(bac, f, kieu, fs=SR, output='sos'), y).astype(np.float32)


def bao(y, f=25): return np.maximum(loc(np.abs(y), 'low', f), 0)


def lac(n, f, rng):
    """một đường lên xuống ngẫu nhiên, chậm"""
    m = max(4, int(n / SR * f) + 4); return np.interp(np.arange(n) / SR * f, np.arange(m), rng.uniform(-1, 1, m))


def chat(y, r, rng):
    """chất giọng: già (run, hơi thở, đục), khàn, qua loa"""
    n = len(y); t = np.arange(n) / SR
    if r.get('gia'):
        k = r['gia']; ph = 2 * np.pi * np.cumsum(5 + .7 * lac(n, 1.5, rng)) / SR
        y = np.interp(t + k * (.00042 * np.sin(ph) + .0011 * lac(n, 2.2, rng)), t, y).astype(np.float32) * (1 + .11 * k * np.sin(ph + 1)).astype(np.float32)
        y = y + loc(rng.normal(0, 1, n), 'band', (900, 5200)) * bao(y) * .16 * k; y = y - loc(y, 'high', 3600, 1) * .28 * k
    if r.get('ram'):
        k = r['ram']; ph = np.cumsum(58 + 16 * lac(n, 6, rng)) / SR; m = np.abs(y).max() + 1e-6; z = y / m
        y = (np.tanh(z * (1.4 + 2 * k)) / math.tanh(1.4 + 2 * k) * m * (1 - .3 * k * (.5 + .5 * np.sin(2 * np.pi * ph)))).astype(np.float32)
    if r.get('hu'):   # tiếng hú: kéo dài, giọng vút lên rồi hạ xuống ở từng tiếng
        y = gian(y, .7); e, k = khung(y); on = e > e.max() - 20; d = np.interp(np.arange(len(y)) / k, np.arange(len(e)), on.astype(float)) > .5; f = np.ones(len(y)); c = np.flatnonzero(np.diff(np.r_[0, d.astype(int), 0]))
        for a, b in zip(c[::2], c[1::2]):
            if b - a > .12 * SR: f[a:b] = 1 + .3 * np.sin(np.pi * np.linspace(0, 1, b - a) ** .75) - .06 * np.linspace(0, 1, b - a)
        q = np.cumsum(f); y = np.interp(q[q < len(y)], np.arange(len(y)), y).astype(np.float32)
    if r.get('gao'): k = r['gao']; m = np.abs(y).max() + 1e-6; y = (np.tanh(y / m * (1 + .8 * k)) / math.tanh(1 + .8 * k)).astype(np.float32); y = y + loc(y, 'band', (1800, 4200)) * .25 * k
    if r.get('loa'): y = loc(loc(y, 'high', 380), 'low', 3000); m = np.abs(y).max() + 1e-6; y = np.tanh(y / m * 2.2).astype(np.float32)
    return y


def to(y, db=-18.5):
    """mọi câu to bằng nhau, chặn đỉnh cho khỏi rè"""
    y = loc(y, 'high', 75); y = y + loc(y, 'band', (2200, 4600), 1) * .16; e, _ = khung(y, .03, .01); on = e[e > e.max() - 22]
    y = y * 10 ** ((db - 10 * np.log10(np.mean(10 ** (on / 10)))) / 20); m = np.abs(y); f = np.where(m > .6, .6 + .36 * np.tanh((m - .6) / .36), m)
    return (np.sign(y) * f).astype(np.float32)


def cao_do(y):
    """cao độ giữa của tiếng nói (Hz)"""
    import pyworld, soxr
    f, _ = pyworld.dio(soxr.resample(np.asarray(y, np.float64), SR, 16000), 16000, f0_floor=70, f0_ceil=520, frame_period=10); f = f[f > 0]; return float(np.median(f)) if len(f) > 5 else 0.


def nen(y, kbps):
    """Opus, mỗi gói 60 mili giây → [số gói][cỡ từng gói][các gói]"""
    import av
    c = av.CodecContext.create('libopus', 'w'); c.sample_rate = SR; c.layout = 'mono'; c.format = 's16'; c.bit_rate = int(kbps * 1000); c.options = {'application': 'voip', 'frame_duration': '60', 'vbr': 'on', 'compression_level': '10'}; c.open()
    n = 2880; x = (np.clip(y, -1, 1) * 32767).astype(np.int16); x = np.concatenate([x, np.zeros(312 + n, np.int16)]); m = (len(y) + 312 + n - 1) // n; P = []
    for i in range(m):
        f = av.AudioFrame.from_ndarray(x[i * n:(i + 1) * n][None].copy(), format='s16', layout='mono'); f.sample_rate = SR; f.pts = i * n; P += [bytes(p) for p in c.encode(f)]
    P = P[:m] if len(P) >= m else P + [bytes(p) for p in c.encode(None)][:m - len(P)]
    assert 0 < len(P) < 256; return bytes([len(P)]) + b''.join(bytes([len(p)]) if len(p) < 252 else bytes([252 + (len(p) & 3), len(p) - 252 >> 2]) for p in P) + b''.join(P)


def mo(b):
    """giải nén lại, để nghe kiểm tra"""
    import av
    n, i, Z = b[0], 1, []
    for _ in range(n):
        l = b[i]; i += 1
        if l > 251: l = l + 4 * b[i]; i += 1
        Z.append(l)
    d = av.CodecContext.create('libopus', 'r'); d.sample_rate = SR; d.layout = 'mono'; o = []
    for l in Z: o += [f.to_ndarray().reshape(-1) for f in d.decode(av.Packet(b[i:i + l]))]; i += l
    y = np.concatenate(o); return (y.astype(np.float32) / 32768 if y.dtype == np.int16 else y)[312:]


# ---------- một câu ----------
RAT_TOT = .16   # lượt đầu mà rõ từng này thì lấy luôn, khỏi đọc thêm
def ma(x, r): return hashlib.md5(json.dumps([DOI, x['g'] if x['g'] == 'H' else '', x['t'], r, bool(x.get('pain')), bool(x.get('howl'))], ensure_ascii=False).encode()).hexdigest()[:16]


def lam(may, x, nhieu=5, tu=0):
    r = vai(x); giong, cao, cham, nhanh, cg = r; t = viet(x['t']); a = tach(t); dau = dau_nghi(t); hat = int(ma(x, r)[:7], 16); ds = []; la = x.get('pain') or x.get('howl')
    if len(a) <= 3: nhieu += 3
    for l in range(nhieu):
        # câu cực ngắn: có lượt đọc trong một câu dẫn rồi cắt lấy, nghe có đà hơn
        dan = len(a) <= 3 and l % 3 == 2; tt = ('Rồi nó hỏi lại: ' if t[-1] == '?' else 'Nó hét to lên: ') + t if dan else t
        y = may.doc(tt, giong, hat + tu + l, thuong=l % 2 == 1)
        if len(y) < 4800: continue
        if dan:
            W, _ = may.nghe(y); e, k = khung(y); T = [q for w, q in W if chu(w)[:1] in (['lên'], ['lại'])]
            if not T: continue
            im = e < e.max() - 32; p = int((T[0] + .05) * SR / k); run = [j for j in range(p, min(len(e), p + 120)) if im[j]]
            if not run: continue
            y = y[run[-1] * k if run[-1] - run[0] < 60 else run[0] * k + 2400:]
            if len(y) < 9600: continue
        y = gon(y); W, lp = may.nghe(y); b = [z for w, _ in W for z in tach(w)]; sai = khop(a, b)[0] / len(a)
        e, _ = khung(y); noi = float((e > e.max() - 30).sum()) * .005; toc = len(a) / max(.12, noi)
        lech = max(0, 3.2 - toc, toc - 6.5) if not la else max(0, noi - 1.4) * 2; cd = cao_do(y) if cg.get('gao') else 0
        ds.append((sai * 6 + lech * .7 - lp * .8 + (0 if la else ngat_sai(y, W, a, dau)), l, y, W, sai, toc, cd)); tot = min(d[0] if d[4] == 0 else 9 for d in ds)
        if tot < (RAT_TOT if l == 0 and x['g'][:2] != 'S:' and not cd else .35 if l >= (2 if x['g'][:2] == 'S:' or cd else 1) else -9): break
        if l == 3 and tot == 9 and len({round(d[4], 3) for d in ds}) == 1: break   # lượt nào máy nghe cũng chép nhầm đúng chữ đó: tại máy nghe
    if not ds: raise RuntimeError('không đọc được: ' + x['t'])
    tb = np.median([d[6] for d in ds]) or 1; ds = [(d[0] - 1.2 * max(-.25, min(.35, d[6] / tb - 1)) if d[6] else d[0], *d[1:]) for d in ds]   # câu quát: ưu tiên lượt vút giọng
    out = None
    for _, l, y, W, sai, toc, cd in sorted(ds, key=lambda d: d[0])[:2]:
        for k in (1, .5, 0) if cg.get('ram') else (1, .5):
            c2 = {u: (v * k if u in ('gia', 'ram') else v) for u, v in cg.items()}; z = nhip(nhan(y, W, cg['nhan']) if 'nhan' in cg else y, W, a, dau, 1 + .35 * c2.get('gia', 0))
            nga = .7 if len(a) < 5 else 0; v = max(cham - nga, min(nhanh + nga, toc)) / toc if not la else 1.; v = max(.82, min(1.25, v))   # câu ngắn: chữ cuối ngân tự nhiên, ít chỉnh
            if cao != 1: z = may.soxr.resample(z, SR * cao, SR).astype(np.float32)
            z = gian(z, v / cao); z = to(chat(z, c2, np.random.default_rng(hat)), -16.5 if la else -18.5); z = gon(z)
            W2, lp2 = may.nghe(z); s2 = khop(a, [q for w, _ in W2 for q in tach(w)])[0] / len(a); o = (s2 - .05 * lp2 + (0 if k == 1 else .02), z, dict(sai=round(s2, 3), goc=round(sai, 3), chu=len(a), nghe=' '.join(w for w, _ in W2), luot=len(ds), toc=round(toc * v, 2), dai=round(len(z) / SR, 3)))
            if out is None or o[0] < out[0]: out = o
            if s2 <= sai or not (cg.get('gia') or cg.get('ram')): break
        if out[2]['sai'] == 0: break
    return out[1], dict(out[2], g=x['g'], t=x['t'], ma=ma(x, r), v=2)


def nhip_lai(may, x, m):
    """câu đọc bằng bản cũ của file này: chỉ chỉnh lại chỗ nghỉ"""
    import soundfile as sf
    d = json.loads((KHO / (m + '.json')).read_text(encoding='utf-8')); y, _ = sf.read(str(KHO / (m + '.flac')), dtype='float32'); t = viet(x['t']); a = tach(t); W, _ = may.nghe(y)
    z = nhip(y, W, a, dau_nghi(t), 1 + .35 * vai(x)[4].get('gia', 0)); W2, _ = may.nghe(z); s1, s2 = (khop(a, [q for w, _ in V for q in tach(w)])[0] / len(a) for V in (W, W2)); ok = s2 <= s1 + .02
    return (z if ok else y), dict(d, sai=round(s2 if ok else s1, 3), chu=len(a), nghe=' '.join(w for w, _ in (W2 if ok else W)), dai=round(len(z if ok else y) / SR, 3), v=2)


def danh_sach(): return json.loads((ROOT / 'tools/voice-lines.json').read_text(encoding='utf-8'))


def phan(i, n, luong, lai=0):
    """một máy trong n máy chạy cùng lúc: nhận việc xong thì nhận tiếp"""
    import soundfile as sf
    KHO.mkdir(parents=True, exist_ok=True); L = danh_sach(); may = None
    if os.name == 'nt': import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1), 0x4000)   # nhường máy cho việc khác
    L.sort(key=lambda x: (not x['g'].startswith('S:'), x['t'], x['g'])); t0 = time.time(); xong = 0
    for x in L[i::n]:
        m = ma(x, vai(x)); f = KHO / (m + '.json'); cu = json.loads(f.read_text(encoding='utf-8')) if f.exists() else None
        if cu and cu.get('v') == 2 and not (lai and cu['sai'] > lai and cu.get('lai', 0) < 1): continue
        may = may or May(luong)
        try:
            if cu and cu.get('v') == 2:   # đọc lại câu còn nhầm: nhiều lượt hơn, chỉ lấy khi rõ hơn
                y, d = lam(may, x, 9, 50); d['lai'] = 1
                if d['sai'] >= cu['sai']: f.write_text(json.dumps(dict(cu, lai=1), ensure_ascii=False), encoding='utf-8'); continue
            elif cu and not (vai(x)[4].get('loa') or x.get('pain') or x.get('howl')): y, d = nhip_lai(may, x, m)
            else: y, d = lam(may, x)
        except Exception as e: print('LỖI', x, repr(e), flush=True); continue
        sf.write(str(KHO / (m + '.flac')), y, SR, subtype='PCM_16'); (KHO / (m + '.json')).write_text(json.dumps(d, ensure_ascii=False), encoding='utf-8'); xong += 1
        if xong % 25 == 0: print(f'{i}: {xong} câu, {time.time() - t0:.0f} giây', flush=True)
    print(f'{i}: hết, {xong} câu', flush=True)


def goi(pho=12, truyen=16):
    """gói tất cả vào src/3t-voicedata.js"""
    import soundfile as sf
    L = danh_sach(); o = {}; thieu = []; tong = 0
    for x in L:
        m = ma(x, vai(x)); f = KHO / (m + '.flac')
        if not f.exists(): thieu.append(x); continue
        y, _ = sf.read(str(f), dtype='float32'); s = x['g'].startswith('S:'); o[x['g'] + '|' + x['t']] = [round(len(y) / SR, 2), base64.b64encode(nen(y, truyen if s else pho)).decode()]; tong += len(y) / SR
    dau = ('/* Tiếng đọc sẵn mọi câu thoại, tạo bởi tools/make-voices.py từ tools/voice-lines.json. Không sửa tay.\n'
           "   Khóa: '<giọng>|<câu>' (bảng giọng ở src/6ze-voice.js) → [số giây, các gói Opus 60 mili giây, base64].\n"
           '   Giọng: VieNeu-TTS v3 Turbo và MOSS-Audio-Tokenizer-Nano (Apache 2.0). */\n')
    p = ROOT / 'src/3t-voicedata.js'; p.write_text(dau + 'const VOX_DATA = ' + json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('],"', '],\n"') + ';\n', encoding='utf-8', newline='\n')
    print(len(o), 'câu,', round(tong), 'giây,', p.stat().st_size // 1024, 'KB; thiếu', len(thieu), thieu[:3])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8'); A = sys.argv[1:]
    if '--phan' in A: i, n = map(int, A[A.index('--phan') + 1].split('/')); phan(i, n, int(A[A.index('--luong') + 1]) if '--luong' in A else 4, float(A[A.index('--lai') + 1]) if '--lai' in A else 0)
    elif '--thu' in A:
        import soundfile as sf
        q = A[A.index('--thu') + 1]; n = int(A[A.index('--so') + 1]) if '--so' in A else 4; may = May(6); d = G / 'out/thu2'; d.mkdir(parents=True, exist_ok=True); L = danh_sach()
        for g in q.split(','):
            for x in [x for x in L if x['g'] == g or x['g'][2:].startswith(g) and x['g'].startswith('S:')][:n]: y, m = lam(may, x); print(f"{x['g']:14s} sai {m['sai']:.2f} (gốc {m['goc']:.2f}) {m['luot']} lượt {m['toc']} chữ/s {m['dai']}s | {x['t']} | {m['nghe'].lower()}", flush=True); sf.write(str(d / (re.sub(r'\W+', '_', x['g'] + ' ' + x['t'])[:50] + '.wav')), y, SR)
    elif '--goi' in A: goi()
    else:
        P = [subprocess.Popen([sys.executable, __file__, '--phan', f'{i}/{MAY}', '--luong', '4', *A], env=dict(os.environ, PYTHONUTF8='1')) for i in range(MAY)]
        for p in P: p.wait()
        goi()
