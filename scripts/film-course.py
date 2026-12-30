"""Cuts the student's film for the banner of the course page: a wide cut, and an upright one framed shot by shot for phones.
The strip with the burned-in captions and logo is left out (the banner has its own title and live captions), and so is the closing card.
The source is only 848x478.
The wide cut leaves out seconds 3.6-8.6, where a young student stands in the background (no children under 14 beside the course; the upright
frame never shows that student). FULL = True keeps them; then drop the shift in SAID_WIDE (banner-film.js) too and give the film a new name. Usage: python3 scripts/film-course.py SOURCE.mp4"""
import subprocess, sys
SRC, END, H = sys.argv[1], 32.36, 424
# from this second, the subject's centre as a share of the width
SHOTS = [(0, .67), (1.2, .5), (3.6, .42), (8.6, .53), (11.84, .72), (13.48, .42), (16.2, .6), (17.64, .66), (20.72, .62), (22.84, .5),
         (23.96, .66), (25.56, .62), (25.96, .42), (28.08, .6), (28.92, .6), (31.28, .6)]
W = 352
FULL = False
# the sound is cut 0.2s earlier than the picture: that is where the next sentence begins
SKIP = ('[0:v]trim=0:3.6,setpts=PTS-STARTPTS[a];[0:v]trim=8.6:%s,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1[v];'
        '[0:a]atrim=0:3.4,asetpts=PTS-STARTPTS,afade=t=out:st=3.35:d=0.05[c];[0:a]atrim=8.4:%s,asetpts=PTS-STARTPTS,afade=t=in:d=0.05[d];[c][d]concat=n=2:v=0:a=1[s]' % (END, END))
x = '0'
for t, c in SHOTS:  # later shots wrap earlier ones
    x = f'if(gte(t,{t - .02:.2f}),{min(848 - W, max(0, round(c * 848 - W / 2)))},{x})'
for name, crop, size, crf, rate in (('wide-2', f'848:{H}:0:0', '1280:640', 25, 1300), ('tall-1', f"{W}:{H}:'{x}':0", '704:848', 26, 800)):
    short = name.startswith('wide') and not FULL
    end = END - 5 if short else END
    look = f'crop={crop},scale={size}:flags=lanczos,unsharp=5:5:.5:5:5:0,setsar=1'
    fade = f'afade=t=out:st={end - .25}:d=0.25'
    cut = SKIP if short else '[0:v]null[v];[0:a]anull[s]'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-filter_complex', f'{cut};[v]{look}[vo];[s]{fade}[so]',
                    '-map', '[vo]', '-map', '[so]', '-t', str(end), '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf),
                    '-maxrate', f'{rate}k', '-bufsize', f'{rate * 2}k', '-pix_fmt', 'yuv420p', '-g', '50', '-c:a', 'aac', '-b:a', '96k',
                    '-movflags', '+faststart', f'public/video/course-banner-{name}.mp4'], check=True)
