from pathlib import Path

css_path = Path('public/style.css')
backup = Path('public/style_v4.css')

CSS = """
/* =========================================================
   SILANDE · Design System v5
   Graphite + signal orange · hairline grid · editorial type
   ========================================================= */

:root {
  --ink-0: #08090B;
  --ink-1: #0E1014;
  --ink-2: #14171D;
  --ink-3: #1A1E25;
  --line: rgba(255,255,255,0.07);
  --line-2: rgba(255,255,255,0.12);
  --tx-1: #F3F5F8;
  --tx-2: #A4ABB8;
  --tx-3: #6F7785;
  --acc: #FF7A45;
  --acc-soft: rgba(255,122,69,0.14);
  --ok: #3DD68C;
  --warn: #FFB020;
  --err: #FF6B6B;
  --mono: "SF Mono", "JetBrains Mono", ui-monospace, Menlo, monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --r-s: 10px;
  --r-m: 14px;
  --r-l: 20px;
  --shadow: 0 1px 0 rgba(255,255,255,0.03) inset, 0 16px 40px -16px rgba(0,0,0,0.9);
  --dur: 0.18s;
  --ease: cubic-bezier(0.2, 0.6, 0.2, 1);
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
  --bg: var(--ink-0);
  --surface: var(--ink-2);
  --surface-2: var(--ink-3);
  --border: var(--line);
  --border-strong: var(--line-2);
  --text: var(--tx-1);
  --text-dim: var(--tx-2);
  --text-faint: var(--tx-3);
  --accent: var(--acc);
  --accent-dim: var(--acc);
  --success: var(--ok);
  --danger: var(--err);
}

@media (prefers-color-scheme: light) {
  :root {
    --ink-0: #FBFBFC;
    --ink-1: #F5F6F8;
    --ink-2: #FFFFFF;
    --ink-3: #F1F3F6;
    --line: rgba(9,12,18,0.08);
    --line-2: rgba(9,12,18,0.16);
    --tx-1: #0C1016;
    --tx-2: #4A5361;
    --tx-3: #79828F;
    --acc: #D9501C;
    --acc-soft: rgba(217,80,28,0.10);
    --shadow: 0 1px 0 rgba(255,255,255,0.6) inset, 0 16px 32px -20px rgba(9,12,18,0.35);
  }
}

* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; background: var(--ink-0); }

body {
  font-family: var(--sans);
  font-size: 15px;
  line-height: 1.55;
  color: var(--tx-1);
  letter-spacing: -0.011em;
  font-feature-settings: "tnum" 1, "kern" 1;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.layout {
  display: grid;
  grid-template-columns: 1fr;
  height: 100vh;
  height: 100dvh;
  max-width: 1480px;
  margin: 0 auto;
}

@media (min-width: 900px) {
  .layout { grid-template-columns: 460px 1fr; }
}

.app {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--ink-0);
}

.header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: calc(14px + var(--safe-top)) 20px 14px;
  background: color-mix(in srgb, var(--ink-1) 88%, transparent);
  backdrop-filter: saturate(160%) blur(14px);
  border-bottom: 1px solid var(--line);
  flex-shrink: 0;
}

.logo {
  width: 34px; height: 34px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 9px;
  background: linear-gradient(160deg, var(--acc), #C94A18);
  color: #14100D;
  font-family: var(--mono);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.03em;
  box-shadow: 0 4px 14px -6px var(--acc);
  flex-shrink: 0;
}

.header-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.header-title { font-size: 12px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: var(--tx-1); }
.header-sub { margin-top: 3px; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--tx-3); }

.chat {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 22px 20px calc(28px + var(--safe-bottom));
  display: flex;
  flex-direction: column;
  gap: 18px;
  scrollbar-width: thin;
}
.chat::-webkit-scrollbar { width: 8px; }
.chat::-webkit-scrollbar-thumb { background: var(--line-2); border-radius: 99px; }
.chat::-webkit-scrollbar-track { background: transparent; }

.msg { max-width: 100%; font-size: 14.5px; animation: rise var(--dur) var(--ease); }
@keyframes rise { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }

.msg.bot { align-self: flex-start; }
.msg.user {
  align-self: flex-end;
  font-family: var(--mono);
  font-size: 12.5px;
  color: var(--tx-3);
  text-align: right;
  padding-right: 12px;
  border-right: 2px solid var(--acc);
}

.msg .label {
  display: block;
  font-family: var(--mono);
  font-size: 9.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--acc);
  margin-bottom: 8px;
}

.crumbs {
  font-family: var(--mono);
  font-size: 9.5px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--tx-3);
  margin-bottom: 10px;
}

.divider { height: 1px; background: var(--line); margin: 16px 0; }

.sku-tag {
  font-family: var(--mono);
  font-size: 30px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--tx-1);
  line-height: 1.1;
}
.sku-tag::after {
  content: "";
  display: block;
  width: 30px;
  height: 2px;
  margin-top: 12px;
  background: var(--acc);
}
.sku-name { margin-top: 12px; font-size: 14px; color: var(--tx-2); max-width: 46ch; }

.spec {
  display: grid;
  grid-template-columns: 108px 1fr;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid var(--line);
  font-size: 13.5px;
}
.spec:last-child { border-bottom: none; }
.spec .k { font-family: var(--mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--tx-3); padding-top: 3px; }
.spec .v { color: var(--tx-1); }

.kb { display: flex; flex-direction: column; gap: 8px; width: 100%; margin-top: 6px; }
.kb.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

.btn {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 52px;
  padding: 0 16px;
  border: 1px solid var(--line);
  border-radius: var(--r-s);
  background: linear-gradient(180deg, rgba(255,255,255,0.028), rgba(255,255,255,0));
  color: var(--tx-1);
  font-family: var(--sans);
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease), transform var(--dur) var(--ease);
}
.btn:hover { border-color: var(--line-2); background: var(--ink-3); transform: translateY(-1px); }
.btn:active { transform: translateY(0) scale(0.997); }

.btn::before {
  content: "→";
  font-family: var(--mono);
  font-size: 12px;
  color: var(--tx-3);
  transition: color var(--dur) var(--ease), transform var(--dur) var(--ease);
}
.btn:hover::before { color: var(--acc); transform: translateX(2px); }

.kb.grid2 .btn { justify-content: center; text-align: center; }
.kb.grid2 .btn::before { display: none; }

.btn.cta {
  border-color: rgba(255,122,69,0.42);
  background: linear-gradient(180deg, var(--acc-soft), rgba(255,122,69,0.04));
  color: var(--tx-1);
  font-weight: 600;
}
.btn.cta::before { content: "▸"; color: var(--acc); }

.btn.back {
  min-height: 44px;
  border-color: transparent;
  background: none;
  color: var(--tx-3);
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.btn.back:hover { color: var(--tx-2); background: none; border-color: transparent; }
.btn.back::before { content: "←"; }

.chat > .btn.cta {
  margin-top: 18px;
  justify-content: center;
  min-height: 56px;
  border-radius: var(--r-m);
  border: 1px solid rgba(255,122,69,0.45);
  background: linear-gradient(180deg, rgba(255,122,69,0.18), rgba(255,122,69,0.05));
  box-shadow: 0 14px 30px -22px var(--acc);
}
.chat > .btn.cta::before { display: none; }

.search-input {
  width: 100%;
  height: 54px;
  padding: 0 16px;
  border: 1px solid var(--line-2);
  border-radius: var(--r-s);
  background: var(--ink-2);
  color: var(--tx-1);
  font-family: var(--sans);
  font-size: 16px;
  outline: none;
  transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
}
.search-input::placeholder { color: var(--tx-3); font-size: 14px; }
.search-input:focus { border-color: var(--acc); box-shadow: 0 0 0 3px var(--acc-soft); }

.suggestions {
  margin-top: 6px;
  border: 1px solid var(--line-2);
  border-radius: var(--r-m);
  background: var(--ink-2);
  box-shadow: var(--shadow);
  max-height: 280px;
  overflow-y: auto;
}
.suggestion-item {
  padding: 12px 16px;
  font-family: var(--mono);
  font-size: 12.5px;
  letter-spacing: 0.02em;
  color: var(--tx-2);
  cursor: pointer;
  border-bottom: 1px solid var(--line);
}
.suggestion-item:last-child { border-bottom: none; }
.suggestion-item:hover { background: var(--ink-3); color: var(--tx-1); }

details.menu-group {
  margin-top: 10px;
  border: 1px solid var(--line);
  border-radius: var(--r-m);
  background: linear-gradient(180deg, rgba(255,255,255,0.018), transparent);
  overflow: hidden;
}
details.menu-group > summary.menu-group-title {
  list-style: none;
  cursor: pointer;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--tx-2);
  font-weight: 600;
  user-select: none;
}
details.menu-group > summary.menu-group-title::-webkit-details-marker { display: none; }
details.menu-group > summary.menu-group-title::after {
  content: "+";
  font-family: var(--mono);
  font-size: 15px;
  color: var(--tx-3);
  width: 18px;
  text-align: center;
}
details.menu-group[open] > summary.menu-group-title::after { content: "−"; }
details.menu-group > summary.menu-group-title:hover { color: var(--tx-1); }
details.menu-group .kb { padding: 0 8px 8px; margin-top: 0; }

.panel {
  display: none;
  overflow-y: auto;
  padding: 40px 44px;
  background: var(--ink-1);
  border-left: 1px solid var(--line);
}
@media (min-width: 900px) { .panel { display: block; } }

.panel-empty {
  padding-top: 60px;
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--tx-3);
  line-height: 2;
}
.panel-empty .line { display: block; }

.panel-title {
  font-family: var(--mono);
  font-size: 34px;
  font-weight: 600;
  letter-spacing: -0.025em;
  color: var(--tx-1);
  margin: 0;
  display: inline-block;
}
.panel-title::after {
  content: "";
  display: block;
  width: 36px;
  height: 2px;
  margin-top: 14px;
  background: var(--acc);
}
.panel-sub { margin: 16px 0 0; font-size: 14px; color: var(--tx-2); max-width: 52ch; }

details.panel-section { margin-top: 26px; padding-top: 18px; border-top: 1px solid var(--line); }
details.panel-section > summary {
  list-style: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--tx-3);
  font-weight: 600;
  user-select: none;
}
details.panel-section > summary::-webkit-details-marker { display: none; }
details.panel-section > summary:hover { color: var(--tx-2); }
.sec-title { flex: 1; }
.sec-count { font-size: 9.5px; color: var(--tx-3); background: var(--ink-2); border: 1px solid var(--line); padding: 1px 6px; border-radius: 99px; }

.panel-row {
  display: grid;
  grid-template-columns: 150px 1fr;
  gap: 18px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
  font-size: 13.5px;
}
.panel-row:last-child { border-bottom: none; }
.panel-row .k { font-family: var(--mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--tx-3); padding-top: 3px; }
.panel-row .v { color: var(--tx-1); text-align: right; }

.panel-variants { list-style: none; padding: 0; margin: 0; }
.panel-variants li {
  padding: 12px 14px;
  margin-bottom: 6px;
  border: 1px solid var(--line);
  border-left: 2px solid var(--acc);
  border-radius: var(--r-s);
  background: var(--ink-2);
  font-family: var(--mono);
  font-size: 12px;
}
.panel-variants li strong { display: block; margin-bottom: 3px; font-family: var(--sans); font-weight: 600; }
.panel-variants li small { color: var(--tx-3); word-break: break-all; }

.compare-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.compare-table th, .compare-table td { padding: 10px 8px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
.compare-table th { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--tx-3); font-weight: 600; }
.compare-table td.row-key { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--tx-3); }

.warn { color: var(--warn); font-size: 12px; }

.btn:focus-visible,
.search-input:focus-visible,
.suggestion-item:focus-visible,
summary:focus-visible {
  outline: 2px solid var(--acc);
  outline-offset: 3px;
  border-radius: var(--r-s);
}

@media (prefers-reduced-motion: reduce) {
  .msg, .btn { animation: none; transition: none; }
}
"""

if css_path.exists() and backup.exists() is False:
    backup.write_text(css_path.read_text(encoding='utf-8'), encoding='utf-8')

css_path.write_text(CSS, encoding='utf-8')

html = Path('public/index.html').read_text(encoding='utf-8')
print('style.css строк        : ' + str(CSS.count(chr(10)) + 1))
print('подключение в index    : ' + str(html.count('style.css')))
print('inline style в index   : ' + str(html.count('<style')))
print('резерв прежнего css    : ' + str(backup.exists()))
