"""Holds the camera still in one shot of the opening film, and writes the film that film-wide.py and film-tall.py cut from.
5.72-7.84: the shot was cut in while the camera was still turning (4 px a frame at first, still only after a second and a half), so a hard cut
looked like a slow slide (2027-01-02 Roei). The movement is measured on the background and the picture is moved back by as much, a fraction of
a pixel at a time; the shot is enlarged a little so that no edge shows. Timing stays as it was; the sound is taken from the original. Needs numpy and Pillow.
Usage: python3 scripts/film-steady.py, then film-wide.py and film-tall.py"""
import subprocess
import numpy as np
from PIL import Image
SRC, OUT = 'media/promo-1080.mp4', '/tmp/promo-steady.mkv'
W, H, KEEP, FIRST, LAST = 1920, 1080, 970, 143, 195  # KEEP: the part that the cuts use, above the burned-in captions; frames of the shot, both included
SIZE = W * H * 3 // 2

def moved(a, c):
    """how far the picture moved from a to c (pixels of a quarter-size picture)"""
    h, w = a.shape
    win = np.outer(np.hanning(h), np.hanning(w))
    A, C = (np.fft.fft2((f - f.mean()) * win) for f in (a, c))
    R = C * np.conj(A)
    r = np.fft.ifft2(R / (abs(R) + 1e-9)).real
    y, x = np.unravel_index(r.argmax(), r.shape)
    def part(l, m, n): return 0 if l - 2 * m + n == 0 else .5 * (l - n) / (l - 2 * m + n)
    fx = x + part(r[y, x - 1], r[y, x], r[y, (x + 1) % w])
    fy = y + part(r[y - 1, x], r[y, x], r[(y + 1) % h, x])
    return (fx - w if fx > w / 2 else fx), (fy - h if fy > h / 2 else fy)

dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', f'{W}x{H}', '-r', '25', '-i', '-',
                        '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', OUT], stdin=subprocess.PIPE)
shot, n = [], 0

def steady(frames):
    small = [np.asarray(Image.frombytes('L', (W, H), f[:W * H]).crop((0, 0, W, KEEP)).resize((W // 4, KEEP // 4), Image.BOX), float) for f in frames]
    step = np.array([(0, 0)] + [moved(a, c) for a, c in zip(small, small[1:])]) * 4
    # a hand turns a camera smoothly: single measurements are evened out with their neighbours
    k = np.array([1, 2, 3, 2, 1]) / 9
    step = np.stack([np.convolve(np.pad(s[1:], 2, 'edge'), k, 'valid') for s in step.T], 1)
    at = np.vstack([(0, 0), np.cumsum(step, 0)])
    at -= at.min(0)
    need = at.max(0)
    zoom = 1 - max(need[0] / W, need[1] / KEEP)
    print(f'camera moved {need[0]:.0f}x{need[1]:.0f} px, the shot is enlarged {1 / zoom:.3f} times')
    for f, (x, y) in zip(frames, at):
        planes, p = [], 0
        for d in (1, 2, 2):
            w, h, keep = W // d, H // d, KEEP // d
            im = Image.frombytes('L', (w, h), f[p:p + w * h]); p += w * h
            top = im.crop((0, 0, w, keep)).transform((w, keep), Image.AFFINE, (zoom, 0, x / d, 0, zoom, y / d), Image.BICUBIC)
            im.paste(top, (0, 0)); planes.append(im.tobytes())
        yield b''.join(planes)

while len(f := dec.stdout.read(SIZE)) == SIZE:
    if FIRST <= n <= LAST:
        shot.append(f)
        if n == LAST:
            for g in steady(shot): enc.stdin.write(g)
    else: enc.stdin.write(f)
    n += 1
enc.stdin.close()
assert enc.wait() == 0
