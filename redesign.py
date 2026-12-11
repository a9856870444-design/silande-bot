import re
from pathlib import Path

idx = Path('public/index.html')
css = Path('public/style.css')

s = idx.read_text(encoding='utf-8')
inline = re.findall(r'<style[^>]*>(.*?)</style>', s, re.S)
body = '\n'.join(inline).strip()

if css.exists() is False:
    css.write_text('', encoding='utf-8')
cur = css.read_text(encoding='utf-8')

if len(body) > 200 and 'SKIN v4' not in cur:
    cur = cur + '\n\n' + body

SKIN = """
/* ===== SKIN v4 ===== */
:root {
  --bg: #0d1117;
  --surface: #161b22;
  --surface-2: #1c2430;
  --border: #2a3441;
  --border-strong: #3a4657;
  --text: #eef2f8;
  --text-dim: #a8b3c4;
  --text-faint: #7b8798;
  --accent: #2f81f7;
  --accent-dim: #1f5fbf;
  --success: #2ea043;
}
body { background: radial-gradient(1200px 600px at 20% -10%, #16233a 0%, #0d1117 60%); }
.header { background: rgba(22,27,34,0.92); backdrop-filter: blur(10px); border-bottom: 1px solid var(--border-strong); }
.logo { border-radius: 10px; box-shadow: 0 4px 16px rgba(47,129,247,0.35); }
.header-title { font-size: 15px; letter-spacing: 0.06em; }
.chat { padding: 22px 18px; gap: 16px; }
.msg { max-width: 100%; }
.msg .label { color: var(--accent); font-size: 10px; letter-spacing: 0.12em; }
.sku-tag { font-size: 26px; padding-bottom: 10px; border-bottom: 2px solid var(--accent); display: inline-block; }
.sku-name { font-size: 14px; margin-top: 8px; }
.spec { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 9px 12px; margin: 6px 0; }
.spec .k { min-width: 104px; color: var(--text-dim); }
.kb { gap: 8px; padding-top: 10px; border-top: none; }
.kb .btn { border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin-bottom: 8px; background: var(--surface); }
.kb .btn:hover { background: var(--surface-2); border-color: var(--accent); padding-left: 14px; }
.kb.grid2 .btn { border-radius: 10px; margin: 0; }
.btn.cta { background: rgba(46,160,67,0.12); border: 1px solid rgba(46,160,67,0.5); color: #7ee787; border-radius: 10px; }
.btn.back { border: 1px dashed var(--border-strong); color: var(--text-dim); background: transparent; }
.btn::before { color: var(--accent); }
.search-input { background: var(--surface); border: 1px solid var(--border-strong); border-radius: 10px; padding: 14px; font-size: 16px; margin-top: 6px; }
.search-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(47,129,247,0.18); }
.suggestions { border-radius: 10px; box-shadow: 0 12px 30px rgba(0,0,0,0.45); }
.suggestion-item { padding: 12px 14px; }
details.menu-group { border: 1px solid var(--border); border-radius: 10px; padding: 0 12px; margin-top: 10px; background: var(--surface); }
details.menu-group > summary.menu-group-title { padding: 14px 0; color: var(--text-dim); letter-spacing: 0.12em; }
.panel { background: linear-gradient(180deg, #131923, #0f141c); }
.panel-title { font-size: 30px; border-bottom: 2px solid var(--accent); padding-bottom: 10px; display: inline-block; }
details.panel-section { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 0 14px; margin-top: 14px; }
.panel-empty { padding-top: 40px; }
"""

if 'SKIN v4' not in cur:
    cur = cur + '\n\n' + SKIN

css.write_text(cur, encoding='utf-8')

link = '<link rel="stylesheet" href="style.css">'
s2 = re.sub(r'<style[^>]*>.*?</style>', '', s, flags=re.S)
if 'style.css' not in s2:
    if '</head>' in s2:
        s2 = s2.replace('</head>', '  ' + link + '\n</head>', 1)
    else:
        s2 = s2.replace('<body', link + '\n<body', 1)
idx.write_text(s2, encoding='utf-8')

print('inline style в index.html : ' + str(len(re.findall(r'<style[^>]*>', s2))))
print('подключений style.css     : ' + str(s2.count('style.css')))
print('маркер скина в css        : ' + str(cur.count('SKIN v4')))
print('строк в style.css         : ' + str(cur.count(chr(10)) + 1))
