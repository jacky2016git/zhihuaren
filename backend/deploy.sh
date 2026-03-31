#!/bin/bash
# 知花人后端部署脚本
# 用法: ./deploy.sh [dev|prod]

set -e

MODE=${1:-dev}
APP_DIR="/opt/zhihuaren/backend"
SERVICE_NAME="zhihuaren-backend"

echo "=========================================="
echo " 知花人后端部署脚本"
echo " 模式: $MODE"
echo "=========================================="

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# 检查 root 权限
if [[ $MODE == "prod" && $EUID -ne 0 ]]; then
  log_warn "生产模式建议使用 root 权限运行"
fi

# 1. 检查 Node.js
log_info "检查 Node.js..."
if ! command -v node &> /dev/null; then
  log_error "Node.js 未安装"
fi
node_version=$(node -v)
log_info "Node.js 版本: $node_version"

# 2. 检查 pnpm
log_info "检查 pnpm..."
if ! command -v pnpm &> /dev/null; then
  log_info "安装 pnpm..."
  npm install -g pnpm
fi
pnpm_version=$(pnpm -v)
log_info "pnpm 版本: $pnpm_version"

# 3. 安装依赖
log_info "安装依赖..."
pnpm install

# 4. 检查环境变量
log_info "检查环境变量..."
if [ ! -f .env ]; then
  log_warn ".env 文件不存在，创建默认配置..."
  cp .env.example .env
  log_warn "请编辑 .env 文件配置必要的环境变量!"
fi

# 5. 构建项目
log_info "构建项目..."
pnpm run build

# 6. 数据库迁移
log_info "运行数据库迁移..."
read -p "是否运行数据库迁移? (y/N): " run_migrate
if [[ "$run_migrate" =~ ^[Yy]$ ]]; then
  pnpm run migrate
  log_info "数据库迁移完成"
fi

# 7. 启动服务
log_info "启动服务..."

if command -v pm2 &> /dev/null; then
  log_info "使用 PM2 启动..."
  pm2 stop $SERVICE_NAME 2>/dev/null || true
  pm2 start dist/index.js --name $SERVICE_NAME
  pm2 save
  log_info "PM2 服务已启动"
else
  log_warn "PM2 未安装，使用 node 直接启动..."
  log_warn "生产环境建议使用 PM2: npm install -g pm2"
  nohup node dist/index.js > /var/log/zhihuaren-backend.log 2>&1 &
  log_info "服务已在后台启动，日志: /var/log/zhihuaren-backend.log"
fi

# 8. 验证
sleep 2
log_info "验证服务状态..."
if curl -s http://localhost:3000/health > /dev/null; then
  log_info "服务运行正常!"
  curl -s http://localhost:3000/health | cat
else
  log_error "服务启动失败，请检查日志"
fi

echo ""
log_info "=========================================="
log_info "部署完成!"
log_info "=========================================="
