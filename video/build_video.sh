set -e
cd /tmp/rec
python3 - <<'PY'
import json
d=json.load(open('frames.json')); fr=d['frames']; total=d['duration']
with open('list.ffconcat','w') as f:
    f.write('ffconcat version 1.0\n')
    for i,(p,t) in enumerate(fr):
        dur=(fr[i+1][1]-t) if i+1<len(fr) else max(0.5,total-t-0.3)
        f.write(f"file '{p}'\nduration {dur:.4f}\n")
    f.write(f"file '{fr[-1][0]}'\n")
print(len(fr), total)
PY
ffmpeg -y -loglevel error -f concat -safe 0 -i list.ffconcat -vf "fps=30,format=yuv420p" -c:v libx264 -preset veryfast -crf 19 /tmp/silent.mp4
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 /tmp/silent.mp4)
ffmpeg -y -loglevel error -i /tmp/silent.mp4 -i /tmp/music.wav -filter_complex "[1:a]atrim=0:$D,afade=t=out:st=$(python3 -c "print($D-4)"):d=4[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -movflags +faststart "/tmp/DHIKRA demo video.mp4"
echo "duration $D"
cd /tmp && rm -rf vchk && mkdir vchk
for t in 20 27 35 43 50 58 66 75 84 95 103 112 120 130 140 150; do ffmpeg -loglevel error -ss $t -i "/tmp/DHIKRA demo video.mp4" -frames:v 1 -vf scale=640:360 vchk/t$(printf %03d $t).png; done
python3 -c "
from PIL import Image; import glob
fs=sorted(glob.glob('/tmp/vchk/*.png')); s=Image.new('RGB',(2560,1440),'white')
for i,f in enumerate(fs): s.paste(Image.open(f),((i%4)*640,(i//4)*360))
s.save('/tmp/vsheet.png')"
