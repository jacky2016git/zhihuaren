# 知花人 - 智能植物养护App

> AI驱动的智能植物养护管家，通过IoT传感器实时监测植物生长环境，结合AI算法提供智能灌溉、施肥建议。

## 功能特性

- **知花监测** - 温湿度/光照/土壤/水肥传感器实时监测
- **知花灌溉** - 自动浇水/定时灌溉/AI智能策略
- **知花施肥** - 智能配肥/周期施肥提醒
- **知花环境** - 环境曲线可视化/异常预警

## 技术架构

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Flutter)                   │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│                    Backend (Node.js)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐ │
│  │  Auth    │  │  Plant   │  │ Irrigation│  │  Alert │ │
│  │  Service │  │  Service │  │  Service  │  │ Service│ │
│  └──────────┘  └──────────┘  └──────────┘  └────────┘ │
└─────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  PostgreSQL  │    │    Redis     │    │   Mosquitto  │
│ (TimescaleDB)│    │   (Cache)    │    │    (MQTT)    │
└──────────────┘    └──────────────┘    └──────────────┘
                                                │
                                                ▼
                                        ┌──────────────┐
                                        │   Sensors &  │
                                        │   Devices    │
                                        └──────────────┘
```

## 快速开始

### 前置要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- Docker & Docker Compose
- Flutter SDK (for App development)

### 1. 克隆并安装依赖

```bash
git clone <repository-url>
cd flowerman
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件配置必要的环境变量
```

### 3. 启动基础设施服务

```bash
docker-compose up -d postgres redis mosquitto minio
```

### 4. 启动后端服务

```bash
npm run dev:backend
```

### 5. 启动传感器模拟器

```bash
npm run dev:simulator
```

### 6. 启动App开发服务器

```bash
npm run dev:app
```

## 项目结构

```
flowerman/
├── backend/                 # 后端服务 (Node.js)
│   ├── src/
│   │   ├── controllers/    # 控制器
│   │   ├── services/       # 业务逻辑
│   │   ├── models/         # 数据模型
│   │   ├── routes/         # 路由定义
│   │   ├── middleware/     # 中间件
│   │   ├── config/         # 配置文件
│   │   └── utils/          # 工具函数
│   └── test/               # 测试文件
├── app/                     # Flutter App
│   └── lib/
│       ├── screens/        # 页面
│       ├── widgets/        # 组件
│       ├── models/         # 数据模型
│       ├── services/       # API服务
│       └── utils/          # 工具函数
├── sensor-simulator/       # 传感器模拟器
│   └── src/
├── docs/                    # 文档
├── docker-compose.yml       # Docker编排
└── README.md
```

## API文档

启动后端服务后访问: http://localhost:3000/api/docs

## 技术栈

| 层级 | 技术 |
|-----|------|
| App | Flutter 3.x, Dart |
| 后端 | Node.js 18+, Express, TypeScript |
| 数据库 | PostgreSQL 15+, TimescaleDB |
| 缓存 | Redis 7+ |
| MQTT | Eclipse Mosquitto |
| 对象存储 | MinIO (S3兼容) |
| 容器 | Docker, Docker Compose |

## 相关文档

- [产品需求文档](./PRD.md)
- [UI设计规范](./UI_DESIGN.md)
- [Sprint路线图](./SPRINT_ROADMAP.md)
- [API与数据库设计](./API_DATABASE_DESIGN.md)

## License

MIT
