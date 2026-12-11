from pathlib import Path
from shutil import copyfile

css_path = Path('public/style.css')
backup = Path('public/style_v5.css')
if css_path.exists() and backup.exists() == False:
    copyfile(str(css_path), str(backup))

CSS = """
/* =========================================================
   SILANDE · UI v7 · brand colors #B70E0C / #0064A3 / #FFFFFF
   Light, restrained, B2B-industrial
   ========================================================= */

:root {
  color-scheme: light;
  --red: #B70E0C;
  --red-dark: #960B0A;
  --red-soft: rgba(183,14,12,0.07);
  --blue: #0064A3;
  --blue-dark: #004D7F;
  --blue-soft: rgba(0,100,163,0.08);
  --white: #FFFFFF;
  --paper: #F6F7F9;
  --ink: #101215;
  --ink-2: #3D434D;
  --ink-3: #6B7280;
  --ink-4: #9AA1AC;
  --line: #E4E7EC;
  --line-2: #D0D5DD;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
  --mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  --r-s: 8px;
  --r-m: 12px;
  --r-l: 16px;
  --sh-1: 0 1px 2px rgba(16,18,21,0.06);
  --sh-2: 0 8px 24px -12px rgba(16,18,21,0.18);
  --sh-3: 0 20px 40px -20px rgba(16,18,21,0.28);
  --dur: 0.16s;
  --ease: cubic-bezier(0.2, 0.6, 0.2, 1);
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
  --bg: var(--white);
  --surface: var(--white);
  --surface-2: var(--paper);
  --border: var(--line);
  --border-strong: var(--line-2);
  --text: var(--ink);
  --text-dim: var(--ink-2);
  --text-faint: var(--ink-3);
  --accent: var(--red);
  --accent-dim: var(--red-dark);
  --success: #0E7A4A;
  --danger: var(--red);
}

* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; background: var(--white); }

body {
  font-family: var(--sans);
  font-size: 15.5px;
  line-height: 1.55;
  color: var(--ink);
  letter-spacing: -0.011em;
  font-feature-settings: "tnum" 1, "kern" 1;
  -webkit-font-smoothing: antialiased;
}

.layout { display: grid; grid-template-columns: 1fr; height: 100vh; height: 100dvh; max-width: 1480px; margin: 0 auto; background: var(--white); }
@media (min-width: 900px) {
  .layout { grid-template-columns: 480px 1fr; box-shadow: 0 0 0 1px var(--line); }
}

.app { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--white); }

.header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: calc(16px + var(--safe-top)) 20px 16px;
  background: var(--white);
  border-bottom: 1px solid var(--line);
  flex-shrink: 0;
}

.logo {
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: var(--red);
  color: var(--white);
  border-radius: var(--r-s);
  font-family: var(--sans);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.03em;
  flex-shrink: 0;
}

.header-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.header-title { font-size: 15px; font-weight: 650; color: var(--ink); letter-spacing: -0.02em; }
.header-sub { margin-top: 2px; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--ink-4); text-transform: uppercase; }

.chat {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 22px 20px calc(28px + var(--safe-bottom));
  background: var(--white);
}
.chat::-webkit-scrollbar { width: 10px; }
.chat::-webkit-scrollbar-thumb { background: var(--line-2); border-radius: 99px; border: 3px solid var(--white); }

.msg { max-width: 100%; font-size: 15px; color: var(--ink-2); animation: fade var(--dur) var(--ease); }
@keyframes fade { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }

.msg.bot { align-self: flex-start; }
.msg.user {
  align-self: flex-end;
  font-family: var(--mono);
  font-size: 12px;
  color: var(--blue);
  text-align: right;
  padding: 6px 12px;
  background: var(--blue-soft);
  border-radius: 999px;
}

.msg .label {
  display: block;
  margin-bottom: 8px;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--blue);
}

.crumbs {
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-4);
  margin-bottom: 10px;
}

.divider { height: 1px; background: var(--line); margin: 18px 0; }

.sku-tag {
  font-family: var(--mono);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--ink);
  line-height: 1.15;
}
.sku-tag::after {
  content: "";
  display: block;
  width: 32px;
  height: 3px;
  margin-top: 12px;
  background: var(--red);
  border-radius: 2px;
}
.sku-name { margin-top: 12px; font-size: 14.5px; color: var(--ink-3); max-width: 46ch; line-height: 1.5; }

.spec { display: grid; grid-template-columns: 116px 1fr; gap: 14px; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
.spec:last-child { border-bottom: none; }
.spec .k { font-family: var(--mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-4); padding-top: 3px; }
.spec .v { color: var(--ink); }

.suggestions {
  margin-top: 8px;
  border: 1px solid var(--line-2);
  border-radius: var(--r-m);
  background: var(--white);
  box-shadow: var(--sh-3);
  max-height: 300px;
  overflow-y: auto;
}
.suggestion-item { padding: 12px 16px; font-size: 13px; color: var(--ink-2); cursor: pointer; border-bottom: 1px solid var(--line); }
.suggestion-item:last-child { border-bottom: none; }
.suggestion-item:hover { background: var(--blue-soft); color: var(--blue-dark); }

.kb { display: flex; flex-direction: column; gap: 8px; width: 100%; margin-top: 4px; }
.kb.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

.btn {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 52px;
  padding: 0 16px;
  border: 1px solid var(--line-2);
  border-radius: var(--r-s);
  background: var(--white);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 14.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  box-shadow: var(--sh-1);
  -webkit-appearance: none;
  appearance: none;
  transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), transform var(--dur) var(--ease), background var(--dur) var(--ease);
}
.btn:hover { border-color: var(--ink-4); box-shadow: var(--sh-2); transform: translateY(-1px); }
.btn:active { transform: translateY(0); box-shadow: var(--sh-1); }

.btn::before { content: "→"; font-size: 13px; color: var(--ink-4); transition: color var(--dur) var(--ease), transform var(--dur) var(--ease); }
.btn:hover::before { color: var(--red); transform: translateX(2px); }

.kb.grid2 .btn { justify-content: center; text-align: center; }
.kb.grid2 .btn::before { display: none; }

.btn.cta {
  background: var(--red);
  border-color: var(--red);
  color: var(--white);
  font-weight: 600;
  box-shadow: 0 2px 8px -2px rgba(183,14,12,0.45);
}
.btn.cta:hover { background: var(--red-dark); border-color: var(--red-dark); box-shadow: 0 6px 18px -6px rgba(183,14,12,0.5); }
.btn.cta::before { color: rgba(255,255,255,0.8); }
.btn.cta:hover::before { color: var(--white); }

.btn.back {
  min-height: 44px;
  border-color: transparent;
  background: transparent;
  box-shadow: none;
  color: var(--ink-3);
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.btn.back:hover { color: var(--blue); background: var(--blue-soft); border-color: transparent; transform: none; }
.btn.back::before { content: "←"; }

.chat > .btn.cta { margin-top: 16px; justify-content: center; min-height: 56px; border-radius: var(--r-m); }
.chat > .btn.cta::before { display: none; }

.search-input {
  width: 100%;
  height: 54px;
  padding: 0 16px;
  border: 1px solid var(--line-2);
  border-radius: var(--r-s);
  background: var(--white);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 16px;
  letter-spacing: -0.01em;
  outline: none;
  box-shadow: var(--sh-1);
  transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
}
.search-input::placeholder { color: var(--ink-4); font-size: 14px; }
.search-input:focus { border-color: var(--blue); box-shadow: 0 0 0 3px rgba(0,100,163,0.14); }

details.menu-group {
  margin-top: 10px;
  border: 1px solid var(--line);
  border-radius: var(--r-m);
  background: var(--white);
  overflow: hidden;
}
details.menu-group > summary.menu-group-title {
  list-style: none;
  cursor: pointer;
  padding: 15px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--mono);
  font-size: 10.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-3);
  font-weight: 600;
  user-select: none;
  transition: color var(--dur) var(--ease), background var(--dur) var(--ease);
}
details.menu-group > summary.menu-group-title::-webkit-details-marker { display: none; }
details.menu-group > summary.menu-group-title::after { content: "+"; font-size: 15px; color: var(--red); }
details.menu-group[open] > summary.menu-group-title::after { content: "−"; }
details.menu-group > summary.menu-group-title:hover { color: var(--ink); background: var(--paper); }
details.menu-group .kb { padding: 0 10px 10px; }

.panel {
  display: none;
  overflow-y: auto;
  padding: 40px 44px;
  background: var(--paper);
  border-left: 1px solid var(--line);
}
@media (min-width: 900px) { .panel { display: block; } }

.panel-empty { padding-top: 60px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-4); line-height: 2; }
.panel-empty .line { display: block; }

.panel-title { font-family: var(--mono); font-size: 30px; font-weight: 600; letter-spacing: -0.02em; color: var(--ink); margin: 0; }
.panel-title::after { content: ""; display: block; width: 34px; height: 3px; margin-top: 14px; background: var(--red); border-radius: 2px; }
.panel-sub { margin: 16px 0 0; font-size: 14.5px; color: var(--ink-3); max-width: 52ch; }

details.panel-section { margin-top: 28px; padding-top: 20px; border-top: 1px solid var(--line); }
details.panel-section > summary {
  list-style: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--blue);
  font-weight: 600;
  user-select: none;
}
details.panel-section > summary::-webkit-details-marker { display: none; }
details.panel-section > summary:hover { color: var(--blue-dark); }
.sec-title { flex: 1; }
.sec-count { font-size: 9.5px; color: var(--ink-4); background: var(--white); border: 1px solid var(--line); padding: 0 6px; border-radius: 99px; }

.panel-row { display: grid; grid-template-columns: 150px 1fr; gap: 18px; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 13.5px; }
.panel-row:last-child { border-bottom: none; }
.panel-row .k { font-family: var(--mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-4); padding-top: 3px; }
.panel-row .v { color: var(--ink); text-align: right; font-weight: 500; }

.panel-variants { list-style: none; padding: 0; margin: 0; }
.panel-variants li { padding: 12px 14px; margin-bottom: 6px; border: 1px solid var(--line); border-left: 3px solid var(--blue); border-radius: var(--r-s); background: var(--white); font-family: var(--mono); font-size: 12px; color: var(--ink-2); }
.panel-variants li strong { display: block; margin-bottom: 3px; font-family: var(--sans); font-weight: 600; color: var(--ink); }
.panel-variants li small { color: var(--ink-4); word-break: break-all; }

.compare-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.compare-table th, .compare-table td { padding: 10px 9px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
.compare-table th { font-family: var(--mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-4); font-weight: 600; }
.compare-table td.row-key { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-4); }

.warn { color: var(--red); font-size: 12.5px; }

.btn:focus-visible,
.search-input:focus-visible,
.suggestion-item:focus-visible,
summary:focus-visible {
  outline: 2px solid var(--blue);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .msg { animation: none; }
  .btn { transition: none; }
}
"""

css_path.write_text(CSS, encoding='utf-8')

html = Path('public/index.html').read_text(encoding='utf-8')
print('цвета            : #B70E0C / #0064A3 / #FFFFFF')
print('строк в style.css: ' + str(CSS.count(chr(10)) + 1))
print('подключений css  : ' + str(html.count('style.css')))
print('инлайн style     : ' + str(html.count('<style')))
