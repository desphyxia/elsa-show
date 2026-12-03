"""Voice consistency and accent check for every voiced line in episode 2.
- speaker embedding (microsoft/wavlm-base-plus-sv): how alike each line is to the character's other lines
- pitch (F0) and tempo per line
- Whisper language ID (P(sv), P(en), P(no)+P(da)…) and a Swedish transcription compared with the script
Setup (once, ~1 GB): python3 -m venv .venv && .venv/bin/pip install torch --index-url https://download.pytorch.org/whl/cpu && .venv/bin/pip install transformers soundfile numpy scipy
Usage: .venv/bin/python tools/voice-check.py out/ep02-voices.json out/ep02-voicecheck.json [openai/whisper-medium]
The models download from Hugging Face on first use. Episode 2 report: docs/audio/ep02/röstanalys.html."""
import json
import re
import subprocess
import sys

import numpy as np
import torch
from transformers import AutoFeatureExtractor, WavLMForXVector, WhisperForConditionalGeneration, WhisperProcessor

torch.set_num_threads(4)
man = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
WHISPER = sys.argv[3] if len(sys.argv) > 3 else 'openai/whisper-medium'


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def pitch(x, sr=16000):
    """Median F0 and spread (semitones) from a normalised autocorrelation; voiced frames only."""
    n = 640
    f0 = []
    for i in range(0, len(x) - n, 160):
        fr = x[i:i + n] - x[i:i + n].mean()
        if np.sqrt((fr ** 2).mean()) < 0.02:
            continue
        ac = np.correlate(fr, fr, 'full')[n - 1:]
        ac /= ac[0] + 1e-9
        lo, hi = sr // 500, sr // 70
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.55:
            f0.append(sr / k)
    if len(f0) < 5:
        return None, None
    f0 = np.array(f0)
    st = 12 * np.log2(f0 / np.median(f0))
    return float(np.median(f0)), float(np.percentile(st, 90) - np.percentile(st, 10))


def norm(t):
    t = t.lower().replace('…', ' ')
    return re.sub(r'[^a-zåäöé ]+', ' ', t).split()


def wer_words(ref, hyp):
    """Word edit distance and the reference words that were not heard as written."""
    r, h = norm(ref), norm(hyp)
    d = np.zeros((len(r) + 1, len(h) + 1), int)
    d[:, 0] = range(len(r) + 1)
    d[0, :] = range(len(h) + 1)
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            d[i, j] = min(d[i - 1, j] + 1, d[i, j - 1] + 1, d[i - 1, j - 1] + (r[i - 1] != h[j - 1]))
    i, j, miss = len(r), len(h), []
    while i > 0 and j > 0:
        if r[i - 1] == h[j - 1] and d[i, j] == d[i - 1, j - 1]:
            i, j = i - 1, j - 1
        elif d[i, j] == d[i - 1, j - 1] + 1:
            miss.append(f'{r[i - 1]}→{h[j - 1]}')
            i, j = i - 1, j - 1
        elif d[i, j] == d[i - 1, j] + 1:
            miss.append(f'{r[i - 1]}→∅')
            i -= 1
        else:
            j -= 1
    while i > 0:
        miss.append(f'{r[i - 1]}→∅')
        i -= 1
    return int(d[len(r), len(h)]) / max(1, len(r)), list(reversed(miss))


audio = [load(m['audio']) for m in man]

# ---------------------------------------------------------------- speaker embeddings
fe = AutoFeatureExtractor.from_pretrained('microsoft/wavlm-base-plus-sv')
sv = WavLMForXVector.from_pretrained('microsoft/wavlm-base-plus-sv').eval()
emb = []
with torch.no_grad():
    for x in audio:
        inp = fe(x, sampling_rate=16000, return_tensors='pt')
        e = sv(**inp).embeddings[0]
        emb.append(torch.nn.functional.normalize(e, dim=-1).numpy())
emb = np.array(emb)
print('embeddings done', flush=True)

# ---------------------------------------------------------------- Whisper: language ID + transcription
proc = WhisperProcessor.from_pretrained(WHISPER)
wm = WhisperForConditionalGeneration.from_pretrained(WHISPER).eval()
tok = proc.tokenizer
langs = {c: tok.convert_tokens_to_ids(f'<|{c}|>') for c in ['sv', 'en', 'no', 'nn', 'da', 'de', 'nl', 'fi', 'is']}
all_lang_ids = [i for t, i in tok.get_vocab().items() if re.fullmatch(r'<\|[a-z]{2,3}\|>', t)]
sot = tok.convert_tokens_to_ids('<|startoftranscript|>')
res = []
with torch.no_grad():
    for k, (m, x) in enumerate(zip(man, audio)):
        feats = proc(x, sampling_rate=16000, return_tensors='pt').input_features
        enc = wm.model.encoder(feats)
        logits = wm(encoder_outputs=enc, decoder_input_ids=torch.tensor([[sot]])).logits[0, -1]
        lid = torch.softmax(logits[all_lang_ids], -1)
        p = {c: float(lid[all_lang_ids.index(i)]) for c, i in langs.items()}
        ids = wm.generate(feats, language='sv', task='transcribe', max_new_tokens=80)
        hyp = tok.decode(ids[0], skip_special_tokens=True).strip()
        w, miss = wer_words(m['text'], hyp)
        f0, spread = pitch(x)
        res.append({**m, 'p_sv': p['sv'], 'p_en': p['en'], 'p_nordic_other': p['no'] + p['nn'] + p['da'], 'p_de_nl': p['de'] + p['nl'],
                    'heard': hyp, 'wer': w, 'misheard': miss, 'f0': f0, 'f0_spread_st': spread,
                    'chars_per_s': len(re.sub(r'[^\wåäö]', '', m['text'])) / max(0.3, m['dur'])})
        print(k, m['character'], f"sv={p['sv']:.2f} en={p['en']:.2f}", m['text'], '|', hyp, flush=True)

# ---------------------------------------------------------------- consistency within each character
chars = sorted(set(m['character'] for m in man))
idx = {c: [i for i, m in enumerate(man) if m['character'] == c] for c in chars}
for c, ii in idx.items():
    for i in ii:
        others = [j for j in ii if j != i]
        cen = emb[others].mean(0) if others else emb[i]
        cen /= np.linalg.norm(cen)
        res[i]['sim_to_own'] = float(emb[i] @ cen)
        # nearest other character's centroid (to see if a line drifts toward someone else's voice)
        best = None
        for c2, jj in idx.items():
            if c2 == c or not jj:
                continue
            cc = emb[jj].mean(0)
            cc /= np.linalg.norm(cc)
            s = float(emb[i] @ cc)
            if best is None or s > best[1]:
                best = (c2, s)
        res[i]['nearest_other'] = best
summary = {}
for c, ii in idx.items():
    s = [res[i]['sim_to_own'] for i in ii]
    pair = [float(emb[a] @ emb[b]) for a in ii for b in ii if a < b]
    f0 = [res[i]['f0'] for i in ii if res[i]['f0']]
    summary[c] = {
        'lines': len(ii), 'sim_mean': float(np.mean(s)), 'sim_min': float(np.min(s)), 'pair_min': float(np.min(pair)) if pair else None,
        'f0_median': float(np.median(f0)) if f0 else None, 'f0_range_semitones': float(12 * np.log2(max(f0) / min(f0))) if len(f0) > 1 else None,
        'p_sv_mean': float(np.mean([res[i]['p_sv'] for i in ii])), 'wer_mean': float(np.mean([res[i]['wer'] for i in ii])),
    }
# how alike different characters are (calibration: different speakers should score clearly lower)
between = {}
for a in chars:
    for b in chars:
        if a < b:
            between[f'{a} / {b}'] = float(np.mean([emb[i] @ emb[j] for i in idx[a] for j in idx[b]]))
json.dump({'lines': res, 'summary': summary, 'between': between}, open(OUT, 'w'), ensure_ascii=False, indent=1)
print('done', flush=True)
