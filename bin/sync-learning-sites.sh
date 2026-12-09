#!/usr/bin/env bash
# 用最新构建产物覆盖 public/ 里的两个独立学习页面；
# 没有构建产物时保留 hexo generate 从 source/<站点> 拷出的版本。
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

for site in pathology-atlas courses; do
  if [ "$site" = pathology-atlas ]; then
    BUILD_DIR=paper-reading-atlas/dist/static
  else
    # 课程站在独立仓库 cathylove47/course-notes，构建产物在同级克隆里
    BUILD_DIR=../course-notes/dist/courses
  fi
  if [ -d "$BUILD_DIR" ]; then
    rm -rf "public/$site"
    cp -R "$BUILD_DIR" "public/$site"
    echo "$site 已同步到 public/ (来源: 本地 $BUILD_DIR)"
  else
    test -d "public/$site" || { echo "缺少 $BUILD_DIR 且 public/$site 不存在" >&2; exit 1; }
    echo "$site 沿用 source/$site (没有 $BUILD_DIR)"
  fi
done
