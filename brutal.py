import re
from pathlib import Path

ROOTS = [Path('public'), Path.home() / 'Desktop', Path.home() / 'Downloads']
EXTS = ['png', 'jpg', 'jpeg', 'svg', 'webp']

def find_logos():
    out = []
    for root in ROOTS:
        if root.exists() == False:
            continue
        for p in sorted(root.glob('*')):
            ext = p.suffix.lower().lstrip('.')
            name = p.name.lower()
            if ext in EXTS and ('logo' in name or 'silande' in name):
                out.append(p)
    return out

def from_png(p):
    try:
        from PIL import Image
    except Exception:
        return []
    try:
        img = Image.open(p).convert('RGB')
        img.thumbnail((160, 160))
        q = img.quantize(colors=10)
        pal = q.getpalette()[:30]
        res = []
        for cnt, idx in sorted(q.getcolors(), reverse=True)[:10]:
            r, g, b = pal[idx * 3: idx * 3 + 3]
            res.append((r, g, b))
        return res
    except Exception:
        return []

def from_svg(p):
    try:
        txt = p.read_text(encoding='utf-8', errors='ignore')
    except Exception:
        return []
    return [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in set(re.findall(r'#[0-9A-Fa-f]{6}', txt))]

def hexs(c):
    return '#%02X%02X%02X' % c

def lum(c):
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def sat(c):
    mx, mn = max(c), min(c)
    return 0 if mx == 0 else (mx - mn) / mx

logos = find_logos()
palette = []
src = 'fallback'
for p in logos:
    got = from_png(p) if p.suffix.lower() == 'svg' and False else (from_svg(p) if p.suffix.lower() == '.svg' else from_png(p))
    if len(got) > 0:
        palette = palette + got
        src = str(p)

if len(palette) == 0:
    ink, accent, paper = (13, 13, 15), (255, 77, 0), (246, 244, 239)
else:
    accent = max(palette, key=sat)
    ink = min(palette, key=lum)
    paper = max(palette, key=lum)
    if lum(paper) < 200:
        paper = (246, 244, 239)
    if lum(ink) > 90:
        ink = (13, 13, 15)

INK, ACC, PAPER = hexs(ink), hexs(accent), hexs(paper)

CSS = """
/* SILANDE · BRUTAL TECHNICAL v6 · палитра из логотипа */
:root {
  --ink: """ + INK + """;
  --acc: """ + ACC + """;
  --paper: """ + PAPER + """;
  --ink-2: #17181C;
  --mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
  --bg: var(--paper);
  --surface: var(--paper);
  --surface-2: var(--paper);
  --border: var(--ink);
  --border-strong: var(--ink);
  --text: var(--ink);
  --text-dim: var(--ink);
  --text-faint: var(--ink);
  --accent: var(--acc);
  --accent-dim: var(--acc);
  --success: var(--ink);
  --danger: #D92D20;
}

* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; background: var(--paper); }

body {
  font-family: var(--sans);
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink);
  letter-spacing: -0.005em;
  -webkit-font-smoothing: antialiased;
}

.layout { display: grid; grid-template-columns: 1fr; height: 100vh; height: 100dvh; max-width: 1500px; margin: 0 auto; }
@media (min-width: 900px) { .layout { grid-template-columns: 470px 1fr; } }

.app { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--paper); }

.header {
  display: flex; align-items: center; gap: 14px;
  padding: calc(14px + var(--safe-top)) 18px 14px;
  background: var(--ink);
  color: var(--paper);
  border-bottom: 3px solid var(--acc);
  flex-shrink: 0;
}
.logo {
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: var(--acc); color: var(--ink);
  font-family: var(--mono); font-weight: 800; font-size: 15px;
  border: 2px solid var(--paper);
  flex-shrink: 0;
}
.header-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.header-title { font-family: var(--mono); font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--paper); }
.header-sub { margin-top: 3px; font-family: var(--mono); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--acc); }

.chat {
  flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch;
  display: flex; flex-direction: column; gap: 16px;
  padding: 20px 18px calc(28px + var(--safe-bottom));
}

.msg { max-width: 100%; font-size: 14.5px; }
.msg.user {
  align-self: flex-end; font-family: var(--mono); font-size: 11px;
  text-transform: uppercase; letter-spacing: 0.1em;
  border: 2px solid var(--ink); padding: 6px 10px; background: var(--ink); color: var(--paper);
}
.msg .label {
  display: inline-block; margin-bottom: 10px;
  font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.2em; text-transform: uppercase;
  background: var(--ink); color: var(--paper); padding: 3px 8px;
}
.crumbs { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--ink); opacity: 0.55; margin-bottom: 10px; }
.divider { height: 2px; background: var(--ink); margin: 16px 0; }

.sku-tag { font-family: var(--mono); font-size: 36px; font-weight: 800; letter-spacing: -0.04em; line-height: 1; text-transform: uppercase; }
.sku-tag::after { content: ""; display: block; width: 40px; height: 6px; margin-top: 14px; background: var(--acc); border: 1px solid var(--ink); }
.sku-name { margin-top: 14px; font-size: 14px; max-width: 46ch; }

.spec { display: grid; grid-template-columns: 112px 1fr; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--ink); font-size: 13.5px; }
.spec .k { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.14em; text-transform: uppercase; padding-top: 3px; opacity: 0.6; }
.spec .v { font-weight: 600; }

.kb { display: flex; flex-direction: column; width: 100%; margin-top: 4px; }
.kb.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

.btn {
  display: flex; align-items: center; gap: 12px;
  width: 100%; min-height: 54px; padding: 0 14px; margin-bottom: 10px;
  border: 2px solid var(--ink); border-radius: 0;
  background: var(--paper); color: var(--ink);
  font-family: var(--sans); font-size: 13px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.06em;
  text-align: left; cursor: pointer;
  box-shadow: 4px 4px 0 var(--ink);
  -webkit-appearance: none; appearance: none;
  transition: transform 0.08s linear, box-shadow 0.08s linear;
}
.btn:hover { background: var(--ink); color: var(--paper); box-shadow: 4px 4px 0 var(--acc); }
.btn:active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--ink); }
.btn::before { content: "→"; font-family: var(--mono); font-size: 13px; }
.kb.grid2 .btn { justify-content: center; text-align: center; margin-bottom: 8px; }
.kb.grid2 .btn::before { display: none; }

.btn.cta { background: var(--acc); color: var(--ink); border-color: var(--ink); }
.btn.cta:hover { background: var(--ink); color: var(--acc); }
.btn.back {
  border: 2px dashed var(--ink); box-shadow: none; background: transparent;
  font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.16em; min-height: 44px;
}
.btn.back::before { content: "←"; }

.chat > .btn.cta { margin-top: 14px; justify-content: center; min-height: 58px; }
.chat > .btn.cta::before { display: none; }

.search-input {
  width: 100%; height: 56px; padding: 0 14px;
  border: 2px solid var(--ink); border-radius: 0;
  background: var(--paper); color: var(--ink);
  font-family: var(--mono); font-size: 16px; letter-spacing: 0.02em;
  box-shadow: 4px 4px 0 var(--ink);
  outline: none;
}
.search-input::placeholder { color: var(--ink); opacity: 0.45; font-size: 13px; letter-spacing: 0.04em; }
.search-input:focus { border-color: var(--acc); box-shadow: 4px 4px 0 var(--acc); }

.suggestions { margin-top: 8px; border: 2px solid var(--ink); background: var(--paper); box-shadow: 6px 6px 0 var(--ink); max-height: 300px; overflow-y: auto; }
.suggestion-item { padding: 11px 14px; border-bottom: 1px solid var(--ink); font-family: var(--mono); font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.08em; cursor: pointer; }
.suggestion-item:last-child { border-bottom: none; }
.suggestion-item:hover { background: var(--acc); }

details.menu-group { margin-top: 12px; border: 2px solid var(--ink); background: var(--paper); box-shadow: 6px 6px 0 rgba(0,0,0,0.16); }
details.menu-group > summary.menu-group-title {
  list-style: none; cursor: pointer; padding: 12px 14px;
  display: flex; align-items: center; justify-content: space-between;
  background: var(--ink); color: var(--paper);
  font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.2em; text-transform: uppercase;
  user-select: none;
}
details.menu-group > summary.menu-group-title::-webkit-details-marker { display: none; }
details.menu-group > summary.menu-group-title::after { content: "+"; font-size: 15px; color: var(--acc); }
details.menu-group[open] > summary.menu-group-title::after { content: "−"; }
details.menu-group .kb { padding: 10px 10px 2px; }

.panel { display: none; overflow-y: auto; padding: 36px 40px; background: var(--ink-2); color: var(--paper); border-left: 3px solid var(--acc); }
@media (min-width: 900px) { .panel { display: block; } }
.panel-empty { padding-top: 50px; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.16em; text-transform: uppercase; opacity: 0.6; line-height: 2; }
.panel-empty .line { display: block; }
.panel-title { font-family: var(--mono); font-size: 34px; font-weight: 800; letter-spacing: -0.03em; text-transform: uppercase; margin: 0; }
.panel-title::after { content: ""; display: block; width: 44px; height: 6px; margin-top: 14px; background: var(--acc); }
.panel-sub { margin: 16px 0 0; font-size: 14px; max-width: 52ch; opacity: 0.85; }

details.panel-section { margin-top: 24px; border-top: 2px solid var(--acc); padding-top: 14px; }
details.panel-section > summary { list-style: none; cursor: pointer; display: flex; align-items: center; gap: 10px; font-family: var(--mono); font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase; user-select: none; }
details.panel-section > summary::-webkit-details-marker { display: none; }
.sec-title { flex: 1; }
.sec-count { font-size: 9.5px; border: 1px solid var(--paper); padding: 0 6px; }

.panel-row { display: grid; grid-template-columns: 150px 1fr; gap: 16px; padding: 9px 0; border-bottom: 1px solid rgba(255,255,255,0.18); font-size: 13px; }
.panel-row .k { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.6; padding-top: 3px; }
.panel-row .v { text-align: right; font-weight: 600; }

.panel-variants { list-style: none; padding: 0; margin: 0; }
.panel-variants li { padding: 10px 12px; margin-bottom: 6px; border: 1px solid var(--paper); font-family: var(--mono); font-size: 11.5px; }
.panel-variants li strong { display: block; margin-bottom: 3px; font-family: var(--sans); }
.panel-variants li small { opacity: 0.65; word-break: break-all; }

.compare-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.compare-table th, .compare-table td { padding: 9px 7px; border: 1px solid var(--ink); text-align: left; vertical-align: top; }
.compare-table th { background: var(--ink); color: var(--paper); font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.12em; text-transform: uppercase; }
.compare-table td.row-key { font-family: var(--mono); font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.65; }

.warn { color: var(--danger); font-size: 12px; }

.btn:focus-visible, .search-input:focus-visible, .suggestion-item:focus-visible, summary:focus-visible { outline: 3px solid var(--acc); outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) { .btn { transition: none; } }
"""

Path('public/style.css').write_text(CSS, encoding='utf-8')

print('логотипы найдены   : ' + (', '.join([p.name for p in logos]) if len(logos) > 0 else 'нет'))
print('источник палитры   : ' + src)
print('ink / accent / paper: ' + INK + ' / ' + ACC + ' / ' + PAPER)
print('строк в style.css  : ' + str(CSS.count(chr(10)) + 1))
