"""Recorte del fondo verde en alta: estima el color real de la prenda en el borde y separa el verde (sin halos ni flecos verdosos)."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
MAXL = 780
def cut(path, out, q=80, fleco=False):
    im = Image.open(path).convert('RGB'); C = np.asarray(im).astype(np.float32); H, W, _ = C.shape
    ring = np.concatenate([C[:14].reshape(-1,3), C[-14:].reshape(-1,3), C[:, :14].reshape(-1,3), C[:, -14:].reshape(-1,3)])
    K = np.median(ring, axis=0); GK = K[1] - max(K[0], K[2])
    G = C[...,1] - np.maximum(C[...,0], C[...,2])
    bg = G > .62*GK
    # fondo = verde conectado con la orilla, o huecos verdes de buen tamaño (entre piernas, asas)
    lab, n = nd.label(bg); sizes = np.bincount(lab.ravel()); edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))
    keep = np.zeros(n+1, bool); keep[edge] = True; keep[sizes > 40] = True; keep[0] = False
    bg = keep[lab]
    # sombra verde oscura en el piso (tenis): zona grande de verde puro oscuro pegada a la prenda
    ratio = C[...,1]/(np.maximum(C[...,0], C[...,2]) + 8); mix = ~bg & (G > 22) & (ratio > 1.7)
    lab, n = nd.label(mix); sizes = np.bincount(lab.ravel()); thick = nd.maximum(nd.distance_transform_edt(mix), lab, np.arange(n+1)); sh = (sizes > 1500) & (thick > 7); sh[0] = False; shadow = sh[lab]
    bg |= nd.binary_dilation(shadow, iterations=2) & (G > 12); mix &= ~bg
    fg = ~bg; lab, n = nd.label(fg); sizes = np.bincount(lab.ravel()); big = sizes >= max(400, .002*sizes[1:].max()); big[0] = False
    core_ids = big[lab]
    d_in = nd.distance_transform_edt(fg)
    band = 3.2
    sure = (d_in > band) & core_ids & (G < .25*GK) & ~mix
    if fleco: sure &= nd.distance_transform_edt(~(d_in > 9)) < 11; mix |= fg & ~sure & (d_in < 9)
    smooth = np.stack([nd.uniform_filter(np.where(sure, C[...,i], 0), 5) for i in range(3)], -1) / np.maximum(nd.uniform_filter(sure.astype(np.float32), 5), 1e-3)[...,None]
    idx = nd.distance_transform_edt(~sure, return_distances=False, return_indices=True)
    F = smooth[idx[0], idx[1]]
    d_out = nd.distance_transform_edt(bg)
    zone = ((d_in <= band) & fg) | ((d_out <= 2.2) & bg & ~nd.binary_dilation(shadow, iterations=3)) | mix
    v = F - K; a = ((C - K)*v).sum(-1)/np.maximum((v*v).sum(-1), 1)
    # la proyección se limita con el verdor: lo que es verde de fondo no puede ser prenda
    gF = F[...,1] - np.maximum(F[...,0], F[...,2]); aG = (GK - G)/np.maximum(GK - gF, 1)
    a = np.minimum(a, aG + .12); a = np.where(zone, np.clip((a - .05)/.9, 0, 1), np.where(fg, 1, 0))
    # píxeles sueltos (ruido) fuera
    lab, n = nd.label(a > .1); sizes = np.bincount(lab.ravel()); ok = sizes >= 260; ok[0] = False
    near = nd.binary_dilation(core_ids, iterations=3); a = np.where(ok[lab] | near, a, 0)
    aa = np.maximum(a, .02)[...,None]
    U = np.clip((C - (1 - a[...,None])*K)/aa, 0, 255)
    lim = np.maximum(U[...,0], U[...,2]) + np.maximum(gF, 0) + 2
    U[...,1] = np.where(zone, np.minimum(U[...,1], lim), U[...,1])
    w = np.clip((a[...,None] - .35)/.5, 0, 1); col = np.where(zone[...,None], U*w + F*(1 - w), C)
    rgba = np.dstack([np.clip(col, 0, 255), a*255]).round().astype(np.uint8)
    R = Image.fromarray(rgba, 'RGBA'); bb = R.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    m = 2; bb = (max(0, bb[0]-m), max(0, bb[1]-m), min(W, bb[2]+m), min(H, bb[3]+m)); R = R.crop(bb)
    s = min(1, MAXL/max(R.size))
    if s < 1:
        p = np.asarray(R).astype(np.float32); al = p[...,3:]/255; p[...,:3] *= al
        ch = [Image.fromarray(p[...,i]).resize((round(R.width*s), round(R.height*s)), Image.LANCZOS) for i in range(4)]
        p = np.stack([np.asarray(c) for c in ch], -1); al = np.clip(p[...,3:]/255, 1e-3, 1); p[...,:3] /= al; R = Image.fromarray(np.clip(p, 0, 255).round().astype(np.uint8), 'RGBA')
    R.save(out, 'WEBP', quality=q, alpha_quality=88, method=6)
    g = np.asarray(R).astype(int); mm = g[...,3] > 60; gr = (g[...,1] - np.maximum(g[...,0], g[...,2]))[mm]
    return R.size, os.path.getsize(out), int((gr > 40).sum())
if __name__ == '__main__':
    # python3 herramientas/recorte.py foto.jpg ropa/50.webp [--fleco]   (--fleco: bufandas u orillas con hilos sueltos)
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    size, peso, verdosos = cut(a[0], a[1], fleco='--fleco' in sys.argv)
    print(size, round(peso/1024), 'KB', '· píxeles verdosos:', verdosos)
