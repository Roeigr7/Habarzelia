"""Prepares the home page's upright workshop film from the WhatsApp copy we have (576x1024): enlarged to 720 wide and
sharpened a little, because phones show it about 1080 wide. A better original needs neither.
Three shots came with black bars burned in around them: those are cropped so the picture fills the frame.
A changed film needs a new file name (videos are cached for good). Usage: python3 scripts/film-clip.py <original.mp4>"""
import subprocess, sys
OUT = 'public/video/clip-720-1.mp4'
# first frame, last frame, crop w:h:x:y
BARS = [(556, 683, '468:832:54:92'), (684, 727, '508:903:34:16'), (969, None, '468:832:54:88')]
parts, at, n = [], 0, 0
def shot(a, b, crop=None):
    global n
    end = '' if b is None else f':end_frame={b + 1}'
    c = f'crop={crop},scale=576:1024:flags=lanczos,' if crop else ''
    parts.append(f'[0:v]fps=30,trim=start_frame={a}{end},setpts=PTS-STARTPTS,{c}setsar=1[s{n}]'); n += 1
for a, b, crop in BARS:
    if at < a: shot(at, a - 1)
    shot(a, b, crop)
    at = None if b is None else b + 1
graph = ';'.join(parts) + ';' + ''.join(f'[s{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0,scale=720:1280:flags=lanczos,cas=0.5[v]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', sys.argv[1], '-filter_complex', graph, '-map', '[v]', '-map', '0:a',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', '1100k', '-bufsize', '2200k', '-pix_fmt', 'yuv420p',
                '-g', '60', '-c:a', 'copy', '-map_metadata', '-1', '-movflags', '+faststart', OUT], check=True)
