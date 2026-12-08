"""Generates an original, royalty-free ambient pad for the demo video (no samples used)."""
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 170.0
OUT = sys.argv[1]
rng = np.random.default_rng(7)

def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12)

# Cmaj9, Am9, Fmaj9, Gsus2/6  (MIDI notes)
CHORDS = [[48, 55, 64, 71, 74], [45, 52, 60, 67, 71], [41, 48, 57, 64, 67], [43, 50, 59, 62, 69]]
CH_LEN = 8.0
N = int(DUR * SR)
t = np.arange(N) / SR
out = np.zeros(N)

for k in range(int(np.ceil(DUR / CH_LEN)) + 1):
    start = k * CH_LEN - 1.5
    ch = CHORDS[k % len(CHORDS)]
    a, b = int(max(0, start) * SR), int(min(DUR, start + CH_LEN + 3.0) * SR)
    if b <= a:
        continue
    tt = t[a:b] - start
    L = CH_LEN + 3.0
    env = np.clip(tt / 2.5, 0, 1) * np.clip((L - tt) / 3.0, 0, 1)
    env = env ** 1.5
    seg = np.zeros(b - a)
    for i, n in enumerate(ch):
        f = hz(n)
        for det in (-0.12, 0.0, 0.13):
            ph = rng.uniform(0, 2 * np.pi)
            seg += np.sin(2 * np.pi * f * (1 + det / 100) * tt + ph) * (0.55 if i == 0 else 0.32)
            seg += 0.08 * np.sin(2 * np.pi * 2 * f * (1 + det / 100) * tt + ph)
    out[a:b] += seg * env

# gentle bell arpeggio
notes = [76, 79, 83, 86, 81, 79, 76, 74]
step = 1.0
for j in range(int(DUR / step)):
    if j % 2 == 1 and rng.random() < 0.5:
        continue
    n = notes[(j + (j // 8)) % len(notes)] - (0 if (j // 16) % 2 == 0 else 2)
    s0 = int(j * step * SR)
    ln = int(2.6 * SR)
    if s0 + ln > N:
        break
    tt = np.arange(ln) / SR
    f = hz(n)
    bell = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2.01 * f * tt)) * np.exp(-tt * 2.2) * np.clip(tt / 0.01, 0, 1)
    out[s0:s0 + ln] += 0.16 * bell

# warm low-pass + reverb
sos = butter(4, 3200, 'low', fs=SR, output='sos')
out = sosfilt(sos, out)
ir_len = int(2.8 * SR)
ir = rng.standard_normal(ir_len) * np.exp(-np.arange(ir_len) / SR * 2.4)
ir = sosfilt(butter(2, 2500, 'low', fs=SR, output='sos'), ir)
wet = fftconvolve(out, ir)[:N]
wet /= np.max(np.abs(wet)) + 1e-9
dry = out / (np.max(np.abs(out)) + 1e-9)
mix = 0.55 * dry + 0.45 * wet
fade_in = np.clip(t / 2.5, 0, 1)
fade_out = np.clip((DUR - t) / 5.0, 0, 1)
mix *= fade_in * fade_out
mix = mix / np.max(np.abs(mix)) * 0.42  # about -7.5 dBFS peak; music sits under captions
stereo = np.stack([mix, np.roll(mix, int(0.012 * SR))], axis=1)
wavfile.write(OUT, SR, (stereo * 32767).astype(np.int16))
print('wrote', OUT, DUR, 's')
