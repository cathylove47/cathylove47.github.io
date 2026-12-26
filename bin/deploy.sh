#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

echo "生成网站"
npm run build
echo "检查链接、文章和公式"
npm test
echo "部署到 VPS（主站，rsync 后立即生效）"
VPS_HOST="${VPS_HOST:-root@100.70.90.39}"
VPS_PORT="${VPS_PORT:-19590}"
VPS_KEY="${VPS_KEY:-$HOME/.ssh/vps_mac_ed25519}"
# lab-status 由自己的定时器单独发布，这里排除掉，--delete 就不会删它
rsync -az --chmod=D755,F644 --delete --exclude CNAME --exclude /lab-status/ \
  -e "ssh -p $VPS_PORT -i $VPS_KEY -o IdentitiesOnly=yes -o BatchMode=yes" \
  public/ "$VPS_HOST:/var/www/cathy47.party/"
echo "部署完成"
