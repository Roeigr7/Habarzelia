"""Cuts the opening film to a true upright 9:16 film for the phone banner.
Each shot is framed on its own subject (centre = share of the width). The strip with the burned-in captions is left out,
because the banner's title covers that part.
The film opens on the first frame Amnon is in, 1.44 s into the original (2027-01-02 Roei: no picture without a man), so its words start 1.44 s earlier too. Usage: python3 scripts/film-steady.py && python3 scripts/film-tall.py"""
import subprocess
SRC, OUT, START, END = '/tmp/promo-steady.mkv', 'public/video/promo-tall-3.mp4', 1.44, 45.12
SHOTS = [(0, .52), (1.44, .47), (2.24, .60), (3.76, .50), (5.72, .49), (7.84, .51), (9.36, .49), (10.88, .50), (12, .47),
         (12.76, .61), (14.08, .45), (15.32, .42), (16.92, .48), (18.28, .46), (21.08, .54), (24.28, .48), (26.08, .41),
         (27.44, .51), (29.92, .45), (31.04, .66), (32.08, .52), (33.08, .75), (33.64, .45), (35.5, .62), (36.1, .55),
         (36.75, .56), (37.5, .52), (39.28, .48), (40.44, .47), (41.76, .62), (43.44, .49)]
W, H = 546, 970
x = '0'
for t, c in SHOTS:  # later shots wrap earlier ones
    px = min(1920 - W, max(0, round(c * 1920 - W / 2)))
    x = f'if(gte(t,{t - .02:.2f}),{px},{x})'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-i', 'media/promo-1080.mp4', '-map', '0:v', '-map', '1:a', '-t', str(round(END - START, 2)),
                '-vf', f"crop={W}:{H}:'{x}':0,trim=start_frame={round(START * 25)},setpts=PTS-STARTPTS,scale=720:1280:flags=lanczos,setsar=1",
                '-af', f'atrim=start={START},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={END - START - .25:.2f}:d=0.25', '-c:v', 'libx264', '-preset', 'slow', '-crf', '28',
                '-maxrate', '800k', '-bufsize', '1600k', '-pix_fmt', 'yuv420p', '-g', '50', '-c:a', 'aac', '-b:a', '96k',
                '-movflags', '+faststart', OUT], check=True)
