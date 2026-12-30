#!/bin/bash
# _set_gh_token.sh —— 一次性保存 GitHub PAT，之后 _deploy_gh_pages.js 自动读取，无需重复提供。
#
# 用法：
#   ./_set_gh_token.sh <PAT>
#
# 保存位置（按优先级，自动选择第一个可用的）：
#   1) macOS 钥匙串 —— service=nick-checkin-deploy, account=github-pat
#   2) 本机凭据文件 —— ~/.nick-checkin.gh_token（chmod 600）
#      （钥匙串写入被系统策略拒绝时自动降级到这里；该文件在 HOME 下，不在仓库内，不会被部署）
#
# 建议令牌类型：Fine-grained PAT
#   Repository access: Only select repositories → 478736492-lang/nick-checkin
#   Permissions: Contents = Read and write
#   Expiration: No expiration
#
# 查看 / 删除：
#   security find-generic-password -a github-pat -s nick-checkin-deploy -w
#   security delete-generic-password -a github-pat -s nick-checkin-deploy
#   rm -f ~/.nick-checkin.gh_token

set -e

if [ -z "$1" ]; then
  echo "用法: $0 <PAT>"
  echo "示例: $0 ghp_xxxxxxxxxxxxxxxxxxxx"
  exit 1
fi

TOKEN="$1"
TOKEN_FILE="$HOME/.nick-checkin.gh_token"

case "$TOKEN" in
  ghp_*|github_pat_*) : ;;
  *) echo "⚠️  令牌格式不像是 GitHub PAT（应以 ghp_ 或 github_pat_ 开头），仍然继续保存。" ;;
esac

# 1) 优先尝试钥匙串
if security add-generic-password -a github-pat -s nick-checkin-deploy -w "$TOKEN" -U 2>/dev/null; then
  echo "✅ 已存入 macOS 钥匙串（service=nick-checkin-deploy, account=github-pat）"
  # 钥匙串可用时，顺手清掉可能的兜底文件，避免多处留副本
  [ -f "$TOKEN_FILE" ] && rm -f "$TOKEN_FILE" && echo "ℹ️  已移除旧的凭据文件副本"
else
  # 2) 降级到凭据文件
  umask 077
  printf '%s' "$TOKEN" > "$TOKEN_FILE"
  chmod 600 "$TOKEN_FILE"
  echo "⚠️  钥匙串写入被系统策略拒绝，已降级保存到凭据文件：$TOKEN_FILE"
  echo "   权限已设为 600（仅当前用户可读），该文件不在仓库内，不会被部署。"
fi

echo
echo "之后直接运行：node _deploy_gh_pages.js"
