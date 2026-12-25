#!/usr/bin/env bash
# astro build 之后，把独立页面从 source/ 原样放进 public/。
# 只认 source/ 里入库的版本：讲义由 course-notes 的 sync:courses 写入，论文精读由它自己的 publish:site 写入。
# 不直接读那两个仓库的 dist/，本机的旧构建产物曾把线上讲义退回旧版。
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

for site in pathology-atlas courses cine-mri; do
  test -f "source/$site/index.html" || { echo "source/$site 里没有 index.html" >&2; exit 1; }
done
for item in pathology-atlas courses cine-mri uploads CNAME; do
  rm -rf "public/$item"
  cp -R "source/$item" "public/$item"
done
echo "独立页面已放进 public/"
