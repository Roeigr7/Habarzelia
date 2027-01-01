"""Cuts the lectures page film from Amnon's phone film of 2021-04-01 (1920x1080): he strikes glowing iron, then explains.
Framed on him, so that the children stay out of the picture as far as possible (those who remain are seen from behind or from the side). Makes the short silent loop of the
grid and the film that opens with sound. A changed film needs a new file name (videos are cached for good).
Usage: python3 scripts/film-lecture.py <20210401_150343.mp4>"""
import subprocess, sys
SRC = sys.argv[1]
STRIKE, TALK, CROP = (0, 5.9), (46.8, 59.8), ('1080:720:90:200', '960:640:320:228')
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-g', '60', '-map_metadata', '-1', '-movflags', '+faststart']
def run(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, *a], check=True)
def v(t, crop, out): return f'[0:v]trim={t[0]}:{t[1]},setpts=PTS-STARTPTS,fps=30,crop={crop},scale=1080:720:flags=lanczos,setsar=1[{out}]'
def a(t, out):
    d = t[1] - t[0]
    return f'[0:a]atrim={t[0]}:{t[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st={d - .15:.2f}:d=0.15[{out}]'
run('-filter_complex', v(STRIKE, CROP[0], 'x') + ';[x]scale=960:640:flags=lanczos[v]', '-map', '[v]', '-an', *ENC,
    '-crf', '27', '-maxrate', '1500k', '-bufsize', '3000k', 'public/video/lecture-strike-1.mp4')
run('-filter_complex', ';'.join([v(STRIKE, CROP[0], 'v0'), v(TALK, CROP[1], 'v1'), a(STRIKE, 'a0'), a(TALK, 'a1'),
    '[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]']), '-map', '[v]', '-map', '[a]', *ENC,
    '-crf', '25', '-maxrate', '2000k', '-bufsize', '4000k', '-c:a', 'aac', '-b:a', '112k', 'public/video/lecture-film-1.mp4')
