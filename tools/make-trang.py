"""Mặt trăng thật: src/3a4-trangdata.js từ ảnh của NASA (CGI Moon Kit: Lunar Reconnaissance Orbiter, dùng tự do).

  python3 -I tools/make-trang.py <thư mục có lroc_color_poles_2k.webp và ldem_4_uint.webp>

Chiếu nửa mặt trăng luôn hướng về Trái Đất thành đĩa tròn 512 điểm: nửa trái ảnh là độ sáng mặt đất, nửa phải là độ cao."""
import sys, base64, io, os
import numpy as np
from PIL import Image
D = sys.argv[1]; N = 512; S = 3
C = np.asarray(Image.open(D + '/lroc_color_poles_2k.webp').convert('L')).astype(np.float32)
H = np.asarray(Image.open(D + '/ldem_4_uint.webp').convert('L')).astype(np.float32)
def samp(M, lon, lat):
    h, w = M.shape; x = (lon / (2 * np.pi) + 0.5) * w - 0.5; y = (0.5 - lat / np.pi) * h - 0.5
    x0 = np.floor(x).astype(int); y0 = np.clip(np.floor(y).astype(int), 0, h - 1); fx = x - x0; fy = np.clip(y - y0, 0, 1); y1 = np.clip(y0 + 1, 0, h - 1)
    a = M[y0, x0 % w] * (1 - fx) + M[y0, (x0 + 1) % w] * fx; b = M[y1, x0 % w] * (1 - fx) + M[y1, (x0 + 1) % w] * fx
    return a * (1 - fy) + b * fy
n = N * S; g = (np.arange(n) + 0.5) / n * 2 - 1; X, Y = np.meshgrid(g / 0.99, -g / 0.99); R = np.sqrt(X * X + Y * Y)
k = np.where(R > 0.999, 0.999 / np.maximum(R, 1e-6), 1.0); X = X * k; Y = Y * k; Z = np.sqrt(np.maximum(0, 1 - X * X - Y * Y))
lat = np.arcsin(np.clip(Y, -1, 1)); lon = np.arctan2(X, Z); far = R.reshape(N, S, N, S).mean((1, 3)) > 1.03
def out(M, lo, hi):
    I = samp(M, lon, lat).reshape(N, S, N, S).mean((1, 3)); a, b = np.percentile(I[~far], lo), np.percentile(I[~far], hi); I = np.clip((I - a) / (b - a), 0, 1); I[far] = 0.5; return I
W = np.concatenate([out(C, 0.3, 99.7), out(H, 0.2, 99.8)], 1); b = io.BytesIO()
Image.fromarray((W * 255 + 0.5).astype(np.uint8)).convert('RGB').save(b, 'WEBP', quality=84, method=6)
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', '3a4-trangdata.js')
open(f, 'w').write("'use strict';\n// Sinh tự động bằng tools/make-trang.py từ ảnh của NASA (LRO, CGI Moon Kit). Không sửa tay.\nconst TRANG_DATA = 'data:image/webp;base64," + base64.b64encode(b.getvalue()).decode() + "';\n")
print(len(b.getvalue()), 'byte')
