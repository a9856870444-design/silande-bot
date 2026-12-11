from pathlib import Path

html_path = Path('public/index.html')
h = html_path.read_text(encoding='utf-8')

fonts = (
    '  <link rel="preconnect" href="https://fonts.googleapis.com">\n'
    '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    '  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">\n'
)

if 'Manrope' not in h and '</head>' in h:
    h = h.replace('</head>', fonts + '</head>', 1)
    html_path.write_text(h, encoding='utf-8')

CSS = """

/* ===== typography v8: rounded grotesque + uppercase UI ===== */
:root {
  --round: "Manrope", ui-rounded, "SF Pro Rounded", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --sans: var(--round);
  --mono: var(--round);
}

body {
  font-family: var(--round);
  letter-spacing: -0.005em;
  font-variant-numeric: tabular-nums;
}

.header-title,
.header-sub,
.msg .label,
.crumbs,
.sku-tag,
.spec .k,
.btn,
.search-input,
.suggestion-item,
details.menu-group > summary.menu-group-title,
.panel-title,
.panel-empty,
details.panel-section > summary,
.panel-row .k,
.panel-variants li,
.compare-table th,
.compare-table td.row-key {
  text-transform: uppercase;
}

.btn { font-family: var(--round); font-size: 13px; font-weight: 600; letter-spacing: 0.05em; }
.btn.back { font-family: var(--round); font-size: 11px; letter-spacing: 0.1em; }

.msg .label,
.crumbs,
.spec .k,
.panel-row .k,
.compare-table th,
.compare-table td.row-key {
  font-family: var(--round);
  letter-spacing: 0.1em;
}

.sku-tag { font-family: var(--round); font-weight: 800; letter-spacing: 0.01em; }
.panel-title { font-family: var(--round); font-weight: 800; letter-spacing: 0.01em; }

.search-input { font-family: var(--round); font-size: 16px; font-weight: 600; letter-spacing: 0.03em; }
.search-input::placeholder { text-transform: none; letter-spacing: 0; font-weight: 400; }

.suggestion-item { font-family: var(--round); font-weight: 500; font-size: 13px; letter-spacing: 0.02em; }

details.menu-group > summary.menu-group-title { font-family: var(--round); font-weight: 700; letter-spacing: 0.12em; }

.sku-name, .panel-sub { text-transform: none; }

.msg { font-size: 15px; line-height: 1.6; }
"""

css_path = Path('public/style.css')
css = css_path.read_text(encoding='utf-8')
if 'typography v8' not in css:
    css_path.write_text(css + CSS, encoding='utf-8')

final = css_path.read_text(encoding='utf-8')
print('Manrope в index.html : ' + str(h.count('Manrope')))
print('блок v8 в style.css  : ' + str(final.count('typography v8')))
print('строк в style.css    : ' + str(final.count(chr(10)) + 1))
