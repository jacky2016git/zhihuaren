# 知花人后端部署文档

## 一、系统要求

### 运行环境
- **Node.js**: >= 18.x (推荐 20.x LTS)
- **包管理器**: pnpm (必须)
- **操作系统**: Linux (Ubuntu 20.04+/CentOS 8+) / macOS / Windows (WSL2)

### 运行时依赖

| 组件 | 版本 | 说明 |
|------|------|------|
| PostgreSQL | >= 14.x | 主数据库 |
| Redis | >= 6.x | 缓存/会话存储 |
| MQTT Broker | (如 EMQX/HiveMQ) | IoT 设备通信 |

### 硬件建议
- **开发/测试**: 2核 CPU, 4GB RAM
- **生产环境**: 4核 CPU, 8GB RAM, 50GB+ SSD

---

## 二、环境配置

### 2.1 安装 Node.js (Ubuntu/Debian)

```bash
# 使用 nvm 安装
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
nvm install 20
nvm use 20
node --version  # 确认 v20.x.x
```

### 2.2 安装 pnpm

```bash
npm install -g pnpm
pnpm --version  # 确认已安装
```

### 2.3 安装 PostgreSQL

```bash
# Ubuntu
sudo apt update
sudo apt install -y postgresql postgresql-contrib

# 启动服务
sudo systemctl start postgresql
sudo systemctl enable postgresql

# 创建数据库和用户
sudo -u postgres psql << EOF
CREATE DATABASE zhihuaren;
CREATE USER zhihuaren WITH ENCRYPTED PASSWORD 'zhihuaren123';
GRANT ALL PRIVILEGES ON DATABASE zhihuaren TO zhihuaren;
\c zhihuaren
GRANT ALL ON SCHEMA public TO zhihuaren;
EOF
```

### 2.4 安装 Redis

```bash
# Ubuntu
sudo apt install -y redis-server

# 启动服务
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

### 2.5 安装 MQTT Broker (EMQX)

```bash
# 安装 EMQX (推荐)
curl -s https://repos.emqx.io/install_emqx.sh | bash

# 启动
sudo systemctl start emqx
sudo systemctl enable emqx

# 访问 Dashboard: http://localhost:18083 (默认 admin/public)
```

---

## 三、项目部署

### 3.1 获取代码

```bash
git clone <repository-url>
cd flowerman/backend
```

### 3.2 安装依赖

```bash
pnpm install
```

### 3.3 环境配置

复制 `.env.example` 为 `.env` 并配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# ============ 必需配置 ============
NODE_ENV=production
PORT=3000

# 安全密钥 (生产环境必须修改!)
JWT_SECRET=your-super-secret-jwt-key-change-in-production
# 生成密钥: openssl rand -hex 32

# CORS 允许的域名
ALLOWED_ORIGINS=https://your-domain.com,https://admin.your-domain.com

# ============ 数据库 ============
DB_HOST=localhost
DB_PORT=5432
DB_NAME=zhihuaren
DB_USER=zhihuaren
DB_PASSWORD=your-db-password

# ============ Redis ============
REDIS_HOST=localhost
REDIS_PORT=6379

# ============ MQTT (IoT) ============
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_USERNAME=your-mqtt-username
MQTT_PASSWORD=your-mqtt-password

# ============ 可选配置 ============
JWT_ACCESS_EXPIRES_IN=2h
JWT_REFRESH_EXPIRES_IN=30d
SCHEDULER_ENABLED=true
MAX_FILE_SIZE=5mb
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

### 3.4 数据库初始化

```bash
# 运行迁移
pnpm run migrate

# 运行种子数据 (可选)
pnpm run seed
```

### 3.5 构建项目

```bash
pnpm run build
```

### 3.6 启动服务

```bash
# 生产环境
pnpm run start

# 或使用 PM2 守护进程
pnpm add -g pm2
pm2 start dist/index.js --name zhihuaren-backend
pm2 save
pm2 startup
```

---

## 四、Docker 部署 (推荐)

### 4.1 Dockerfile

```dockerfile
FROM node:20-alpine

WORKDIR /app

# 安装 pnpm
RUN npm install -g pnpm

# 复制 package 文件
COPY package*.json pnpm-lock.yaml ./

# 安装依赖
RUN pnpm install --frozen-lockfile

# 复制源码
COPY tsconfig.json ./
COPY src ./src

# 构建
RUN pnpm run build

# 清理
RUN rm -rf src tsconfig.json

# 暴露端口
EXPOSE 3000

# 启动
CMD ["pnpm", "run", "start"]
```

### 4.2 docker-compose.yml

```yaml
version: '3.8'

services:
  backend:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=zhihuaren
      - DB_USER=zhihuaren
      - DB_PASSWORD=${DB_PASSWORD}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - MQTT_BROKER_URL=mqtt://mqtt:1883
      - MQTT_USERNAME=${MQTT_USERNAME}
      - MQTT_PASSWORD=${MQTT_PASSWORD}
      - JWT_SECRET=${JWT_SECRET}
      - ALLOWED_ORIGINS=${ALLOWED_ORIGINS}
    depends_on:
      - postgres
      - redis
      - mqtt
    restart: unless-stopped
    networks:
      - zhihuaren-network

  postgres:
    image: postgres:16-alpine
    environment:
      - POSTGRES_DB=zhihuaren
      - POSTGRES_USER=zhihuaren
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped
    networks:
      - zhihuaren-network

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    restart: unless-stopped
    networks:
      - zhihuaren-network

  mqtt:
    image: emqx/emqx:5.3
    environment:
      - EMQX_NAME=emqx
      - EMQX_HOST=127.0.0.1
      - EMQX_Dashboard__default_username=admin
      - EMQX_Dashboard__default_password=${MQTT_DASHBOARD_PASSWORD}
    ports:
      - "1883:1883"
      - "8083:8083"
      - "18083:18083"
    volumes:
      - mqtt_data:/opt/emqx/data
      - mqtt_log:/opt/emqx/log
    restart: unless-stopped
    networks:
      - zhihuaren-network

volumes:
  postgres_data:
  redis_data:
  mqtt_data:
  mqtt_log:

networks:
  zhihuaren-network:
    driver: bridge
```

### 4.3 启动

```bash
# 创建环境变量文件
cat > .env << EOF
DB_PASSWORD=your-db-password
MQTT_USERNAME=your-mqtt-username
MQTT_PASSWORD=your-mqtt-password
MQTT_DASHBOARD_PASSWORD=your-mqtt-dashboard-password
JWT_SECRET=your-super-secret-jwt-key
ALLOWED_ORIGINS=https://your-domain.com
EOF

# 启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f backend
```

---

## 五、PM2 部署 (非 Docker)

### 5.1 安装 PM2

```bash
pnpm add -g pm2
```

### 5.2 创建 ecosystem.config.js

```javascript
module.exports = {
  apps: [
    {
      name: 'zhihuaren-backend',
      script: 'dist/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
};
```

### 5.3 启动

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup  # 设置开机自启
```

### 5.4 管理命令

```bash
pm2 status              # 查看状态
pm2 logs zhihuaren-backend  # 查看日志
pm2 restart zhihuaren-backend  # 重启
pm2 stop zhihuaren-backend     # 停止
pm2 delete zhihuaren-backend   # 删除
```

---

## 六、验证部署

### 6.1 健康检查

```bash
curl http://localhost:3000/health
# 期望返回: {"status":"ok","timestamp":"..."}
```

### 6.2 API 测试

```bash
# 注册用户
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123456"}'

# 登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123456"}'
```

---

## 七、Nginx 反向代理配置

```nginx
server {
    listen 80;
    server_name api.zhihuaren.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 443 ssl http2;
    server_name api.zhihuaren.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

---

## 八、日志管理

### 日志位置
- 应用日志: PM2/Docker 日志或 `/var/log/zhihuaren/`
- PostgreSQL 日志: `/var/log/postgresql/`
- Redis 日志: `/var/log/redis/`

### 日志轮转 (logrotate)

```bash
# /etc/logrotate.d/zhihuaren
/var/log/zhihuaren/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
    postrotate
        pm2 reloadLogs
    endscript
}
```

---

## 九、备份策略

### 数据库备份

```bash
# 每日备份脚本
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/var/backups/zhihuaren
mkdir -p $BACKUP_DIR

pg_dump -h localhost -U zhihuaren -d zhihuaren > $BACKUP_DIR/db_$DATE.sql
gzip $BACKUP_DIR/db_$DATE.sql

# 保留 30 天
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
```

---

## 十、依赖版本汇总

### 生产依赖

| 包名 | 版本 | 用途 |
|------|------|------|
| express | ^4.18.2 | Web 框架 |
| pg | ^8.11.3 | PostgreSQL 客户端 |
| mqtt | ^5.3.4 | MQTT 客户端 |
| redis | ^4.6.12 | Redis 客户端 |
| jsonwebtoken | ^9.0.2 | JWT 认证 |
| bcryptjs | ^2.4.3 | 密码加密 |
| uuid | ^9.0.1 | UUID 生成 |
| node-cron | ^3.0.3 | 定时任务 |
| cors | ^2.8.5 | 跨域支持 |
| helmet | ^7.1.0 | 安全头 |
| express-rate-limit | ^7.1.5 | 请求限流 |
| joi | ^17.12.1 | 数据验证 |
| winston | ^3.11.0 | 日志记录 |
| dotenv | ^16.4.1 | 环境变量 |

### 开发依赖

| 包名 | 版本 | 用途 |
|------|------|------|
| typescript | ^5.3.3 | TypeScript 编译 |
| ts-node | ^10.9.2 | TS 执行 |
| ts-node-dev | ^2.0.0 | 开发热重载 |

---

## 十一、故障排查

### 常见问题

1. **端口被占用**
   ```bash
   lsof -i :3000
   # 杀掉进程或修改 .env PORT
   ```

2. **数据库连接失败**
   ```bash
   # 检查 PostgreSQL 服务
   sudo systemctl status postgresql
   # 检查连接
   psql -h localhost -U zhihuaren -d zhihuaren
   ```

3. **Redis 连接失败**
   ```bash
   # 检查 Redis 服务
   sudo systemctl status redis-server
   # 测试连接
   redis-cli ping
   ```

4. **MQTT 连接失败**
   ```bash
   # 检查 EMQX 状态
   sudo systemctl status emqx
   # 查看日志
   tail -f /var/log/emqx/emqx.log
   ```

---

*文档版本: 1.0.0*
*最后更新: 2026-03-31*
