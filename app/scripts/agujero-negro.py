"""
Dibuja el agujero negro fijo de «Tu proyecto» (src/assets/agujero-negro.webp).

Sigue el camino de la luz alrededor de un agujero negro (Schwarzschild) y mira dónde corta al disco.
Por eso el disco se ve doblado por encima y por debajo, como en la realidad. Solo rojo, granate y blanco.
Es la misma imagen que ve quien no tiene WebGL o pide menos movimiento.

Uso:  python3 scripts/agujero-negro.py            (necesita numpy y Pillow; tarda menos de un minuto)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

W, H, SS = 1000, 640, 2
CAM_R, TILT, FOV = 26.0, np.radians(80.5), 0.43
R_IN, R_OUT = 2.7, 9.6
ROLL = np.radians(-9)
rng = np.random.default_rng(7)


def ring_noise(r, a, turns=3.2):
    """Vetas del disco: ruido suave en radio y ángulo, retorcido como un remolino."""
    total = np.zeros_like(r)
    a = a + turns * np.log(np.maximum(r, 1.0))
    for i, (nr, na, amp) in enumerate([(7, 3, 0.5), (19, 5, 0.32), (46, 9, 0.24), (90, 16, 0.14)]):
        grid = rng.random((nr + 1, na)).astype(np.float32)
        u = np.clip((r - R_IN) / (R_OUT - R_IN), 0, 0.9999) * nr
        v = (a / (2 * np.pi) % 1.0) * na
        iu, iv = u.astype(int), v.astype(int) % na
        fu, fv = u - iu, v - v.astype(int)
        fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
        iv2 = (iv + 1) % na
        top = grid[iu, iv] * (1 - fv) + grid[iu, iv2] * fv
        low = grid[iu + 1, iv] * (1 - fv) + grid[iu + 1, iv2] * fv
        total += amp * (top * (1 - fu) + low * fu)
    return total / 1.2


NOISE_STATE = rng.bit_generator.state


def disc(p, d):
    r = np.sqrt(p[0] ** 2 + p[2] ** 2)
    a = np.arctan2(p[2], p[0])
    rng.bit_generator.state = NOISE_STATE
    n = ring_noise(r, a)
    edge = np.clip((r - R_IN) / 0.35, 0, 1) * np.clip((R_OUT - r) / 4.2, 0, 1) ** 1.35
    heat = (R_IN / np.maximum(r, R_IN)) ** 1.25
    # El lado que viene hacia nosotros brilla más (efecto Doppler), suavizado para que se vean los dos.
    v = np.sqrt(0.5 / np.maximum(r, 1.6))
    toward = -(-p[2] / r * d[0] + p[0] / r * d[2]) * v
    beam = (1 / (1 - np.clip(toward, -0.7, 0.7) * 0.62)) ** 3
    light = edge * heat * beam * (0.18 + 1.65 * n**2.1)
    return light, np.clip(edge * (0.35 + 0.8 * n), 0, 1)


def ramp(x):
    """De granate profundo a rojo y, solo en lo más caliente, casi blanco."""
    stops = np.array([0, 0.10, 0.34, 0.72, 1.25, 2.3], np.float32)
    cols = np.array(
        [[0, 0, 0], [46, 5, 14], [128, 16, 36], [214, 34, 62], [255, 128, 132], [255, 240, 236]], np.float32
    )
    return np.stack([np.interp(x, stops, cols[:, c]) for c in range(3)], -1)


def render():
    w, h = W * SS, H * SS
    xs = (np.arange(w) + 0.5) / w * 2 - 1
    ys = (1 - (np.arange(h) + 0.5) / h * 2) * h / w
    sx, sy = np.meshgrid(xs.astype(np.float32), ys.astype(np.float32))
    sx, sy = sx * np.cos(ROLL) - sy * np.sin(ROLL), sx * np.sin(ROLL) + sy * np.cos(ROLL)
    pos = np.array([0, CAM_R * np.cos(TILT), CAM_R * np.sin(TILT)], np.float32)
    fwd = -pos / np.linalg.norm(pos)
    right = np.array([1, 0, 0], np.float32)
    up = np.cross(right, fwd)
    d = [fwd[i] + FOV * (sx * right[i] + sy * up[i]) for i in range(3)]
    norm = np.sqrt(sum(c * c for c in d))
    d = [(c / norm).astype(np.float32).ravel() for c in d]
    n = d[0].size
    p = [np.full(n, pos[i], np.float32) for i in range(3)]
    cx = [p[1] * d[2] - p[2] * d[1], p[2] * d[0] - p[0] * d[2], p[0] * d[1] - p[1] * d[0]]
    h2 = sum(c * c for c in cx)
    light, clear = np.zeros(n, np.float32), np.ones(n, np.float32)
    shadow = np.zeros(n, bool)
    near = np.full(n, 99, np.float32)
    live = np.arange(n)
    for _ in range(700):
        q = [c[live] for c in p]
        v = [c[live] for c in d]
        r2 = sum(c * c for c in q)
        r = np.sqrt(r2)
        near[live] = np.minimum(near[live], r)
        dt = np.clip(0.055 * r, 0.02, 0.9)
        k = -1.5 * h2[live] / (r2 * r2 * r)
        v = [v[i] + k * q[i] * dt for i in range(3)]
        nxt = [q[i] + v[i] * dt for i in range(3)]
        hit = (q[1] * nxt[1] < 0) & (clear[live] > 0.01)
        if hit.any():
            t = q[1][hit] / (q[1][hit] - nxt[1][hit])
            at = [q[i][hit] + (nxt[i][hit] - q[i][hit]) * t for i in range(3)]
            rr = np.sqrt(at[0] ** 2 + at[2] ** 2)
            ok = (rr > R_IN) & (rr < R_OUT)
            who = live[hit][ok]
            if who.size:
                sp = np.sqrt(sum(v[i][hit][ok] ** 2 for i in range(3)))
                l, o = disc([c[ok] for c in at], [v[i][hit][ok] / sp for i in range(3)])
                light[who] += clear[who] * l
                clear[who] *= 1 - 0.82 * o
        for i in range(3):
            p[i][live], d[i][live] = nxt[i], v[i]
        rn = np.sqrt(sum(c * c for c in nxt))
        fell = rn < 1.0
        shadow[live[fell]] = True
        gone = fell | ((rn > 32) & (sum(nxt[i] * v[i] for i in range(3)) > 0))
        live = live[~gone]
        if not live.size:
            break
    # Anillo de luz: rayos que casi se quedan dando vueltas.
    ring = np.exp(-(((near - 1.53) / 0.045) ** 2)) * ~shadow * 0.9
    light += ring * clear
    return light.reshape(h, w), shadow.reshape(h, w)


def main():
    light, shadow = render()
    light = light.reshape(H, SS, W, SS).mean((1, 3))
    dark = shadow.reshape(H, SS, W, SS).mean((1, 3))
    base = Image.fromarray(np.clip(light * 90, 0, 255).astype(np.uint8))
    glow = sum(
        np.asarray(base.filter(ImageFilter.GaussianBlur(s)), np.float32) / 90 * g
        for s, g in [(6, 0.30), (20, 0.26), (52, 0.24)]
    )
    rgb = ramp(light * 1.25 + glow * (1 - 0.9 * dark))
    yy, xx = np.mgrid[0:H, 0:W]
    fade = np.clip((1 - np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2))) / 0.30, 0, 1)
    fade = fade * fade * (3 - 2 * fade)
    alpha = np.clip(np.maximum(rgb.max(-1) / 255 * 1.9, dark), 0, 1) * fade
    color = np.where(alpha[..., None] > 0.004, rgb / np.maximum(alpha[..., None] / np.maximum(fade[..., None], 0.004), 0.004), 0)
    out = np.dstack([np.clip(color, 0, 255), alpha * 255]).astype(np.uint8)
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent.parent / 'src/assets/agujero-negro.webp'
    target.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out).save(target, quality=80, alpha_quality=80, method=6)
    print(target, round(target.stat().st_size / 1024, 1), 'KB')


main()
