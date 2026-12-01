'use strict';
/* VOID - asset loader. New art goes in assets/ and is listed in assets/manifest.json (run tools/make_manifest.py).
   Anything missing / not listed / still loading just returns null, and the caller keeps the old code-drawn look - so images can be added one by one. */
const AS = (() => {
  const imgs = {}; let list = null;
  const norm = p => String(p).replace(/^\.?\//, '');
  function load(p) { p = norm(p); if (imgs[p]) return imgs[p]; const im = new Image(), o = { im, ok: false, err: false }; im.onload = () => { o.ok = !!im.naturalWidth; }; im.onerror = () => { o.err = true; console.warn('asset missing: assets/' + p); }; im.src = 'assets/' + p; return imgs[p] = o; }
  try { fetch('assets/manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(m => { if (m && Array.isArray(m.files)) { list = new Set(m.files.map(norm)); } }).catch(() => { }); } catch (e) { }
  return {
    has: p => !!(list && list.has(norm(p))),
    get(p) { p = norm(p); if (!list || !list.has(p)) return null; const o = load(p); return o.ok ? o.im : null; }, // image only when listed AND fully loaded
    count: () => (list ? list.size : 0),
    missing: () => Object.keys(imgs).filter(k => imgs[k].err),
  };
})();
// Ability icon from assets/icons/<id>_ic.png (256px, see guide section 5). Returns true if drawn, false -> caller draws the emoji.
function abIcR(id, x, y, r) { const im = AS.get('icons/' + id + '_ic.png'); if (!im) return false; const s = r * 2.06; ctx.drawImage(im, x - s / 2, y - s / 2, s, s); return true; } // icon fills the whole ring
function abIc(id, x, y, size) { const im = AS.get('icons/' + id + '_ic.png'); if (!im) return false; const s = size * 1.25; ctx.drawImage(im, x - s / 2, y - s / 2, s, s); return true; }
