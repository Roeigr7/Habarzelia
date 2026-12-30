"""Cuts the silent film behind the quote on the home page (computers) out of the opening film: the working shots,
without the ones where Amnon talks to the camera. The strip with the burned-in captions is left out.
A changed film needs a new file name (videos are cached for good). Usage: python3 scripts/film-band.py"""
import subprocess
SRC, OUT = 'media/promo-1080.mp4', 'public/video/promo-band-1920-1.mp4'
SHOTS = [(12.80, 14.04), (15.36, 18.24), (18.32, 21.04), (26.12, 29.88), (29.96, 33.04), (33.12, 35.36)]
pick = '+'.join(f'between(t,{a},{b})' for a, b in SHOTS)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-an',
                '-vf', f"select='{pick}',setpts=N/25/TB,crop=1920:944:0:0,setsar=1",
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-maxrate', '1500k', '-bufsize', '3000k', '-pix_fmt', 'yuv420p',
                '-g', '50', '-movflags', '+faststart', OUT], check=True)
