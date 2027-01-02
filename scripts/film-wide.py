"""Cuts the opening film for the wide banner (computers, tablets held sideways).
The bottom strip with the burned-in captions and the logo is left out (the banner has its own title), and so is the closing card.
The film opens on the first frame Amnon is in, 1.44 s into the original (2027-01-02 Roei: no picture without a man), so its words start 1.44 s earlier too.
Usage: python3 scripts/film-steady.py && python3 scripts/film-wide.py"""
import subprocess
SRC, START, END = '/tmp/promo-steady.mkv', 1.44, 45.12
for width, crf, rate in ((1920, 27, 1700), (1280, 27, 900)):
    height = round(width * 944 / 1920 / 2) * 2
    # the first shot (up to 2.24 s) is brought closer, with Amnon further to the left: the banner's title stands on the right
    vf = (f'[0:v]split[p][q];[p]trim=start_frame={round(START * 25)}:end_frame=56,setpts=PTS-STARTPTS,crop=1670:822:250:0,scale={width}:{height}:flags=lanczos,setsar=1[a];'
          f'[q]trim=start_frame=56,setpts=PTS-STARTPTS,crop=1920:944:0:0,scale={width}:{height}:flags=lanczos,setsar=1[b];[a][b]concat=n=2[v]')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-i', 'media/promo-1080.mp4', '-filter_complex', vf, '-map', '[v]', '-map', '1:a', '-t', str(round(END - START, 2)),
                    '-af', f'atrim=start={START},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={END - START - .25:.2f}:d=0.25', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf),
                    '-maxrate', f'{rate}k', '-bufsize', f'{rate * 2}k', '-pix_fmt', 'yuv420p', '-g', '50', '-c:a', 'aac', '-b:a', '96k',
                    '-movflags', '+faststart', f'public/video/promo-wide-{width}-3.mp4'], check=True)
