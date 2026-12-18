#!/bin/bash
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
REMOTE="$(git remote get-url origin)"

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [ "$BRANCH" != "main" ]; then
  echo "ОШИБКА: ветка $BRANCH. Переключись на main: git checkout main"
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  git add -A
  git commit -q -m "deploy: $(date '+%Y-%m-%d %H:%M')"
  echo "deploy: изменения зафиксированы в main"
fi

git push -q origin main

cp docs/*.pdf public/docs/ 2>/dev/null || true

TMP="$(mktemp -d)"
cp -R public/. "$TMP/"
cd "$TMP"
git init -q
git add -A
git commit -q -m "pages: deploy $(date '+%Y-%m-%d %H:%M')"
git push -q -f "$REMOTE" HEAD:gh-pages
rm -rf "$TMP"

cd "$ROOT"
git fetch -q origin
DIFF="$(git diff --stat origin/main:public origin/gh-pages || true)"
if [ -n "$DIFF" ]; then
  echo "ОШИБКА: public в main и gh-pages разошлись"
  echo "$DIFF"
  exit 1
fi
echo "deploy: main и gh-pages совпадают"
