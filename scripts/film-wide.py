"""Cuts the opening film for the wide banner (computers, tablets held sideways).
The bottom strip with the burned-in captions and the logo is left out (the banner has its own title), and so is the closing card.
Usage: python3 scripts/film-steady.py && python3 scripts/film-wide.py"""
import subprocess
SRC, END = '/tmp/promo-steady.mkv', 45.12
for width, crf, rate in ((1920, 27, 1700), (1280, 27, 900)):
    height = round(width * 944 / 1920 / 2) * 2
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-i', 'media/promo-1080.mp4', '-map', '0:v', '-map', '1:a', '-t', str(END),
                    '-vf', f'crop=1920:944:0:0,scale={width}:{height}:flags=lanczos,setsar=1',
                    '-af', f'afade=t=out:st={END - .25}:d=0.25', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf),
                    '-maxrate', f'{rate}k', '-bufsize', f'{rate * 2}k', '-pix_fmt', 'yuv420p', '-g', '50', '-c:a', 'aac', '-b:a', '96k',
                    '-movflags', '+faststart', f'public/video/promo-wide-{width}-2.mp4'], check=True)
