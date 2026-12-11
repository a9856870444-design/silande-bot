#!/bin/bash
cd "$(dirname "$0")"
printf "BOT_TOKEN: "; read -rs TOKEN; echo
printf "ADMIN_CHAT_ID: "; read -r CHAT
printf "BITRIX24_WEBHOOK (Enter — пропустить): "; read -r HOOK
python3 - "$TOKEN" "$CHAT" "$HOOK" <<'PY'
import sys
from pathlib import Path
token, chat, hook = sys.argv[1], sys.argv[2], sys.argv[3]
p = Path('.env')
lines = p.read_text(encoding='utf-8').split('\n') if p.exists() else []
out = []
for line in lines:
    if line.startswith('BOT_TOKEN='):
        line = 'BOT_TOKEN=' + token
    elif line.startswith('ADMIN_CHAT_ID='):
        line = 'ADMIN_CHAT_ID=' + chat
    elif line.startswith('BITRIX24_WEBHOOK=') and hook:
        line = 'BITRIX24_WEBHOOK=' + hook
    out.append(line)
p.write_text('\n'.join(out) + '\n', encoding='utf-8')
print('ключи записаны, значения не печатались')
PY
