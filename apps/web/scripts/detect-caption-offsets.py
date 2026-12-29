#!/usr/bin/env python3
"""Finds videos whose captions show earlier or later than the speech, e.g. because of an intro.

For each video of the channels with hand-made captions it downloads the first 90 seconds of audio (yt-dlp),
transcribes it with the AI platform, and aligns the transcript with the caption text. The offset is the median
time difference of the matching characters. Only confident results are kept.

Usage: detect-caption-offsets.py TOKEN_FILE OUT_JSON [AI_BASE_URL]
To run several copies at once, set SHARD=i/n (for example SHARD=0/3) and give each its own OUT_JSON.
TOKEN_FILE holds a bearer token for the AI platform. Audio is deleted after each video; only numbers are kept.
Then run write-caption-offsets.py to turn OUT_JSON into the table the app reads.
"""
import difflib
import json
import os
import re
import statistics
import subprocess
import sys
import tempfile
import unicodedata
import urllib.request
from pathlib import Path

CLIP_SECONDS = 90
MIN_MATCHED = 30      # characters that matched between transcript and captions
MIN_AGREE = 0.8       # share of those characters that agree on the same offset (within 1 s)
MIN_OFFSET = 1.0      # smaller offsets are not worth correcting
CAPTION_LINES = 40    # only the opening of the video is compared


def norm(text):
    text = unicodedata.normalize('NFKC', text)
    return re.sub(r'[\s、。,.!?！？・~〜「」『』（）()\-…]', '', text)


def timed_chars(items):
    out = []
    for start, end, text in items:
        text = norm(text)
        for i, char in enumerate(text):
            out.append((char, start + (end - start) * i / len(text)))
    return out


def detect(lines, words):
    cap = timed_chars([(l['start'], l['end'], l['text']) for l in lines[:CAPTION_LINES]])
    asr = [(c, w['start']) for w in words for c in norm(w['text'])]
    a, b = ''.join(c for c, _ in asr), ''.join(c for c, _ in cap)
    if not a or not b:
        return None
    offsets = []
    for block in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        if block.size >= 4:
            offsets += [asr[block.a + k][1] - cap[block.b + k][1] for k in range(block.size)]
    if len(offsets) < MIN_MATCHED:
        return None
    median = statistics.median(offsets)
    agreeing = [o for o in offsets if abs(o - median) <= 1.0]
    return {'offset': round(statistics.median(agreeing), 1), 'matched': len(offsets), 'agree': round(len(agreeing) / len(offsets), 2)}


def main():
    token = Path(sys.argv[1]).read_text().strip()
    out = Path(sys.argv[2])
    base = sys.argv[3] if len(sys.argv) > 3 else 'http://localhost:8090'

    def get(path):
        request = urllib.request.Request(base + path, headers={'Authorization': 'Bearer ' + token})
        data = json.load(urllib.request.urlopen(request, timeout=120))
        return data.get('data', data)

    results = json.loads(out.read_text()) if out.exists() else {}
    shard, shards = (int(n) for n in os.environ.get('SHARD', '0/1').split('/'))
    queue = []
    for channel in get('/api/v1/youtube/channels'):
        if channel['captions'] != 'manual':
            continue
        videos = get(f"/api/v1/youtube/channels/{channel['id']}/videos")
        videos = videos if isinstance(videos, list) else videos['videos']
        queue += [(channel, v) for v in videos if not v.get('isShort')]
    for number, (channel, video) in enumerate(queue):
        if number % shards == shard:
            vid = video['videoId']
            if vid in results:
                continue
            record = {'title': video['title'][:80], 'channel': channel['name'], 'channel_id': channel['id'], 'status': 'error'}
            try:
                captions = get(f'/api/v1/youtube/captions?videoId={vid}')
                with tempfile.TemporaryDirectory() as tmp:
                    subprocess.run(['yt-dlp', '-q', '--no-warnings', '-f', 'bestaudio', '--download-sections', f'*0-{CLIP_SECONDS}',
                                    '-x', '--audio-format', 'wav', '-o', f'{tmp}/a.%(ext)s', f'https://www.youtube.com/watch?v={vid}'],
                                   check=True, timeout=180)
                    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/a.wav', '-ac', '1', '-ar', '16000', f'{tmp}/m.wav'], check=True)
                    answer = subprocess.run(['curl', '-s', '--max-time', '240', '-H', 'Authorization: Bearer ' + token, '-F', f'file=@{tmp}/m.wav;type=audio/wav',
                                             '-F', 'wordTimestamps=true', base + '/api/v1/speech/transcribe'], capture_output=True, text=True, check=True).stdout
                    data = json.loads(answer)
                    data = data.get('data', data)
                    words = [w for s in data['segments'] for w in (s.get('words') or [])]
                found = detect(captions['lines'], words)
                if found is None:
                    record['status'] = 'unclear'
                else:
                    record.update(found)
                    record['status'] = 'shift' if abs(found['offset']) >= MIN_OFFSET and found['agree'] >= MIN_AGREE else 'ok' if found['agree'] >= MIN_AGREE else 'unclear'
            except Exception as error:  # one bad video must not stop the run
                record['error'] = str(error)[:120]
            results[vid] = record
            out.write_text(json.dumps(results, ensure_ascii=False, indent=1))
            print(vid, record['status'], record.get('offset', ''), record['title'][:40], flush=True)


if __name__ == '__main__':
    main()
