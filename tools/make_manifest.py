#!/usr/bin/env python3
"""Regenerates media.json (anim/ + voice/ files the service worker pre-caches for offline play)
and assets/manifest.json (art the asset loader may draw). Run from the project root after adding files, then bump VERSION in sw.js."""
import json, os
def walk(d, exts):
    out = []
    for r, _, fs in os.walk(d):
        for f in fs:
            if f.lower().endswith(exts) and os.path.getsize(os.path.join(r, f)) > 0:
                out.append(os.path.relpath(os.path.join(r, f), '.').replace(os.sep, '/'))
    return sorted(out)
media = walk('anim', ('.webp', '.png', '.json')) + walk('voice', ('.mp3', '.ogg', '.m4a'))
json.dump(media, open('media.json', 'w'), indent=0)
assets = [p[len('assets/'):] for p in walk('assets', ('.webp', '.png', '.jpg', '.jpeg', '.svg')) ]
json.dump({'files': assets}, open('assets/manifest.json', 'w'), indent=0)
print(len(media), 'media files,', len(assets), 'asset files')
