#!/bin/bash
# FlowerMan Backend Deployment Script
# 服务器: 118.25.109.244:10022

set -e

# 配置
SERVER_IP="118.25.109.244"
SERVER_PORT="10022"
SERVER_USER="root"
LOCAL_DIR="/Users/jack/Documents/agent-demo/flowerman/backend"
REMOTE_DIR="/opt/zhihuaren/backend"

echo "=========================================="
echo "FlowerMan Backend 部署脚本"
echo "=========================================="

# 1. 上传 species.routes.ts
echo "[1/4] 上传 species.routes.ts..."
scp -P $SERVER_PORT $LOCAL_DIR/src/routes/species.routes.ts $SERVER_USER@$SERVER_IP:$REMOTE_DIR/src/routes/species.routes.ts

# 2. 上传 index.ts
echo "[2/4] 上传 index.ts..."
scp -P $SERVER_PORT $LOCAL_DIR/src/index.ts $SERVER_USER@$SERVER_IP:$REMOTE_DIR/src/index.ts

# 3. 执行 SQL 添加 role 列
echo "[3/4] 执行数据库迁移 SQL..."
ssh -p $SERVER_PORT $SERVER_USER@$SERVER_IP << 'EOF'
cd $REMOTE_DIR
PGPASSWORD=zhihuaren123 psql -h localhost -U zhihuaren -d zhihuaren -c "ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user';"
EOF

# 4. 重启 PM2 服务
echo "[4/4] 重启后端服务..."
ssh -p $SERVER_PORT $SERVER_USER@$SERVER_IP "cd $REMOTE_DIR && pm2 restart zhihuaren-backend"

echo "=========================================="
echo "部署完成!"
echo "=========================================="
