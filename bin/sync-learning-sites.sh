#!/usr/bin/env bash
# astro build 之后，把独立页面原样放进 public/。
# 论文精读、备课讲义优先用本机最新构建产物，没有时用 source/<站点> 里入库的版本。
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

for item in cine-mri uploads CNAME; do
  rm -rf "public/$item"
  cp -R "source/$item" "public/$item"
done

for site in pathology-atlas courses; do
  if [ "$site" = pathology-atlas ]; then
    BUILD_DIR=paper-reading-atlas/dist/static
  else
    # 课程站在独立仓库 cathylove47/course-notes，构建产物在同级克隆里
    BUILD_DIR=../course-notes/dist/courses
  fi
  [ -d "$BUILD_DIR" ] || BUILD_DIR="source/$site"
  test -f "$BUILD_DIR/index.html" || { echo "$BUILD_DIR 里没有 index.html" >&2; exit 1; }
  rm -rf "public/$site"
  cp -R "$BUILD_DIR" "public/$site"
  echo "$site 已放进 public/ (来源: $BUILD_DIR)"
done
