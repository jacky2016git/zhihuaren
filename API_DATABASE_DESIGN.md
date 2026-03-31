# 知花人 - API与数据库架构设计文档

**文档版本**: v1.0
**编写日期**: 2026-03-30
**架构负责人**: Backend Architect
**文档状态**: 初稿

---

## 目录

1. [API架构设计](#1-api架构设计)
2. [核心API接口设计](#2-核心api接口设计)
3. [数据模型设计](#3-数据模型设计)
4. [数据库架构](#4-数据库架构)
5. [MQTT消息队列设计](#5-mqtt消息队列设计)

---

## 1. API架构设计

### 1.1 API规范

#### 1.1.1 RESTful设计原则

| 原则 | 说明 |
|------|------|
| **资源导向** | 以名词复数形式表达资源，如 `/plants`、`/sensors` |
| **HTTP方法语义** | GET(查询)、POST(创建)、PUT(完整更新)、PATCH(部分更新)、DELETE(删除) |
| **无状态设计** | 每个请求包含所有必要认证信息，不依赖服务端会话状态 |
| **分层系统** | 通过API Gateway统一接入，内部微服务化 |

#### 1.1.2 版本管理策略

```
API Base URL: https://api.zhihuaren.app/v1

版本控制规则：
- 主版本号（v1）：不兼容的API结构性变更
- 小版本号（v1.1）：向后兼容的功能新增
- 版本信息通过URL路径传递
```

#### 1.1.3 统一响应格式

**成功响应结构：**
```json
{
  "code": 0,
  "message": "success",
  "data": { ... },
  "meta": {
    "timestamp": "2026-03-30T10:00:00.000Z",
    "requestId": "req_abc123",
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 100,
      "totalPages": 5
    }
  }
}
```

**错误响应结构：**
```json
{
  "code": 1001,
  "message": "Invalid parameter",
  "error": {
    "field": "email",
    "detail": "Email format is invalid"
  },
  "meta": {
    "timestamp": "2026-03-30T10:00:00.000Z",
    "requestId": "req_abc123"
  }
}
```

#### 1.1.4 错误码规范

| 错误码范围 | 类别 | 说明 |
|------------|------|------|
| 0 | 成功 | 请求成功 |
| 1000-1999 | 客户端错误 | 参数错误、权限不足、资源不存在 |
| 2000-2999 | 服务端错误 | 系统异常、第三方服务故障 |
| 3000-3999 | 业务错误 | 业务规则校验失败 |
| 4000-4999 | 设备错误 | 硬件设备相关错误 |

**错误码详细定义：**

| 错误码 | 错误信息 | 说明 |
|--------|----------|------|
| 0 | success | 成功 |
| 1000 | INVALID_PARAMETERS | 请求参数错误 |
| 1001 | INVALID_EMAIL | 邮箱格式错误 |
| 1002 | INVALID_PASSWORD | 密码格式错误 |
| 1003 | MISSING_REQUIRED_FIELD | 必填字段缺失 |
| 1004 | INVALID_FIELD_FORMAT | 字段格式错误 |
| 2000 | INTERNAL_ERROR | 服务器内部错误 |
| 2001 | DATABASE_ERROR | 数据库错误 |
| 2002 | CACHE_ERROR | 缓存服务错误 |
| 2003 | THIRD_PARTY_ERROR | 第三方服务错误 |
| 3000 | RESOURCE_NOT_FOUND | 资源不存在 |
| 3001 | PLANT_NOT_FOUND | 植物不存在 |
| 3002 | SENSOR_NOT_FOUND | 传感器不存在 |
| 3003 | DEVICE_NOT_FOUND | 设备不存在 |
| 3004 | USER_NOT_FOUND | 用户不存在 |
| 4000 | DEVICE_OFFLINE | 设备离线 |
| 4001 | DEVICE_BUSY | 设备忙碌中 |
| 4002 | DEVICE_LOW_BATTERY | 设备电量低 |
| 4003 | DEVICE_CONTROL_FAILED | 设备控制失败 |
| 4004 | SENSOR_DATA_UPLOAD_FAILED | 传感器数据上报失败 |

#### 1.1.5 分页规范

```
GET /v1/plants?page=1&pageSize=20&sort=createdAt&order=desc

参数说明：
- page: 页码，从1开始
- pageSize: 每页条数，默认20，最大100
- sort: 排序字段，默认 createdAt
- order: 排序方向 asc | desc

响应 meta.pagination:
{
  "page": 1,
  "pageSize": 20,
  "total": 100,
  "totalPages": 5,
  "hasNext": true,
  "hasPrev": false
}
```

#### 1.1.6 认证与授权

```
认证方式：Bearer Token (JWT)
Header: Authorization: Bearer <access_token>

Token类型：
- access_token: 接口访问令牌，有效期2小时
- refresh_token: 刷新令牌，有效期30天

权限级别：
- read: 只读权限
- write: 读写权限
- admin: 管理员权限
```

### 1.2 基础API路径结构

```
/v1/auth                    # 认证模块
/v1/users                   # 用户模块
/v1/plants                  # 植物管理模块
/v1/sensors                 # 传感器模块
/v1/devices                 # 设备模块
/v1/sensor-data             # 传感器数据模块
/v1/irrigation              # 灌溉控制模块
/v1/fertilization           # 施肥管理模块
/v1/alerts                  # 预警模块
/v1/knowledge               # 知识库模块
/v1/photos                  # 植物照片模块
```

---

## 2. 核心API接口设计

### 2.1 认证模块 (Auth)

#### 2.1.1 用户注册

```
POST /v1/auth/register

请求体：
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "nickname": "植物爱好者",
  "agreeTerms": true
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "userId": "usr_abc123",
    "email": "user@example.com",
    "nickname": "植物爱好者",
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 7200
  }
}
```

#### 2.1.2 用户登录

```
POST /v1/auth/login

请求体：
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "userId": "usr_abc123",
    "email": "user@example.com",
    "nickname": "植物爱好者",
    "avatar": "https://cdn.zhihuaren.app/avatars/123.jpg",
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 7200
  }
}
```

#### 2.1.3 刷新Token

```
POST /v1/auth/refresh

请求体：
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 7200
  }
}
```

#### 2.1.4 登出

```
POST /v1/auth/logout

请求头：
Authorization: Bearer <access_token>

响应示例：
{
  "code": 0,
  "message": "success",
  "data": null
}
```

---

### 2.2 用户模块 (Users)

#### 2.2.1 获取用户信息

```
GET /v1/users/me

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "userId": "usr_abc123",
    "email": "user@example.com",
    "nickname": "植物爱好者",
    "avatar": "https://cdn.zhihuaren.app/avatars/123.jpg",
    "phone": "+86-138****5678",
    "createdAt": "2026-01-15T08:00:00.000Z",
    "settings": {
      "notifications": {
        "irrigation": true,
        "fertilization": true,
        "alert": true,
        "marketing": false
      },
      "units": {
        "temperature": "celsius",
        "length": "cm"
      },
      "timezone": "Asia/Shanghai"
    }
  }
}
```

#### 2.2.2 更新用户信息

```
PATCH /v1/users/me

请求体：
{
  "nickname": "新昵称",
  "avatar": "https://cdn.zhihuaren.app/avatars/new.jpg",
  "phone": "+86-13812345678",
  "settings": {
    "notifications": {
      "marketing": true
    }
  }
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "userId": "usr_abc123",
    "nickname": "新昵称",
    "avatar": "https://cdn.zhihuaren.app/avatars/new.jpg",
    "phone": "+86-138****5678",
    "settings": { ... }
  }
}
```

---

### 2.3 植物管理模块 (Plants)

#### 2.3.1 获取植物列表

```
GET /v1/plants

查询参数：
- page: 页码
- pageSize: 每页条数
- status: 状态筛选 (healthy|needs_attention|unhealthy|all)
- room: 房间筛选
- sort: 排序字段 (createdAt|name|status)
- order: 排序方向

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "plantId": "plt_abc123",
      "name": "龟背竹",
      "nickname": "客厅龟背竹",
      "species": {
        "speciesId": "sp_001",
        "commonName": "龟背竹",
        "scientificName": "Monstera deliciosa",
        "family": "天南星科",
        "genre": "龟背竹属",
        "iconUrl": "https://cdn.zhihuaren.app/species/001.jpg"
      },
      "growthStage": "mature",
      "plantingDate": "2025-06-01",
      "location": {
        "room": "客厅",
        "position": "窗边"
      },
      "status": "healthy",
      "photos": [
        {
          "photoId": "pho_001",
          "url": "https://cdn.zhihuaren.app/photos/001.jpg",
          "takenAt": "2026-03-20T10:00:00.000Z"
        }
      ],
      "sensors": [
        {
          "sensorId": "sen_001",
          "sensorType": "soil_moisture",
          "isOnline": true
        }
      ],
      "nextIrrigation": {
        "scheduledAt": "2026-03-31T08:00:00.000Z",
        "type": "scheduled"
      },
      "nextFertilization": {
        "scheduledAt": "2026-04-15T08:00:00.000Z"
      },
      "environmentScore": 85,
      "createdAt": "2025-06-01T08:00:00.000Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 15,
      "totalPages": 1
    },
    "summary": {
      "total": 15,
      "healthy": 12,
      "needsAttention": 2,
      "unhealthy": 1
    }
  }
}
```

#### 2.3.2 获取植物详情

```
GET /v1/plants/{plantId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "plantId": "plt_abc123",
    "name": "龟背竹",
    "nickname": "客厅龟背竹",
    "species": {
      "speciesId": "sp_001",
      "commonName": "龟背竹",
      "scientificName": "Monstera deliciosa",
      "family": "天南星科",
      "genre": "龟背竹属",
      "defaultSettings": {
        "irrigationThreshold": 40,
        "irrigationIntervalDays": 7,
        "fertilizationIntervalDays": 14,
        "optimalTemperature": { "min": 18, "max": 28 },
        "optimalHumidity": { "min": 60, "max": 80 },
        "optimalLight": { "min": 500, "max": 2000 }
      }
    },
    "growthStage": "mature",
    "plantingDate": "2025-06-01",
    "location": {
      "room": "客厅",
      "position": "窗边",
      "coordinates": { "x": 100, "y": 200 }
    },
    "status": "healthy",
    "healthScore": 92,
    "photos": [ ... ],
    "sensors": [
      {
        "sensorId": "sen_001",
        "sensorType": "soil_moisture",
        "isOnline": true,
        "batteryLevel": 85,
        "lastData": {
          "value": 45,
          "unit": "%",
          "status": "optimal",
          "recordedAt": "2026-03-30T09:55:00.000Z"
        }
      }
    ],
    "irrigationDevice": {
      "deviceId": "dev_001",
      "name": "智能灌溉套件",
      "isOnline": true
    },
    "currentEnvironment": {
      "soilMoisture": { "value": 45, "status": "optimal" },
      "temperature": { "value": 24, "status": "optimal" },
      "humidity": { "value": 65, "status": "optimal" },
      "light": { "value": 1200, "status": "optimal" }
    },
    "nextIrrigation": {
      "scheduledAt": "2026-03-31T08:00:00.000Z",
      "type": "scheduled",
      "estimatedWaterAmount": 150
    },
    "nextFertilization": {
      "scheduledAt": "2026-04-15T08:00:00.000Z",
      "recommendedFertilizer": "通用型液体肥"
    },
    "irrigationStats": {
      "last30Days": {
        "totalCount": 4,
        "totalWaterAmount": 600,
        "onTimeRate": 100
      }
    },
    "fertilizationStats": {
      "last30Days": {
        "totalCount": 2,
        "nextDue": "2026-04-15"
      }
    },
    "createdAt": "2025-06-01T08:00:00.000Z",
    "updatedAt": "2026-03-30T09:55:00.000Z"
  }
}
```

#### 2.3.3 添加植物

```
POST /v1/plants

请求体：
{
  "name": "龟背竹",
  "nickname": "客厅龟背竹",
  "speciesId": "sp_001",
  "growthStage": "mature",
  "plantingDate": "2025-06-01",
  "location": {
    "room": "客厅",
    "position": "窗边"
  },
  "customSettings": {
    "irrigationThreshold": 45,
    "irrigationIntervalDays": 6
  }
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "plantId": "plt_abc123",
    "name": "龟背竹",
    "nickname": "客厅龟背竹",
    "species": { ... },
    "growthStage": "mature",
    "plantingDate": "2025-06-01",
    "location": { ... },
    "status": "healthy",
    "createdAt": "2026-03-30T10:00:00.000Z"
  }
}
```

#### 2.3.4 更新植物

```
PATCH /v1/plants/{plantId}

请求体：
{
  "nickname": "我的龟背竹",
  "growthStage": "mature",
  "location": {
    "room": "卧室",
    "position": "床头柜"
  },
  "customSettings": {
    "irrigationThreshold": 50
  }
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "plantId": "plt_abc123",
    "nickname": "我的龟背竹",
    "growthStage": "mature",
    "location": { ... },
    "updatedAt": "2026-03-30T10:30:00.000Z"
  }
}
```

#### 2.3.5 删除植物

```
DELETE /v1/plants/{plantId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": null
}
```

#### 2.3.6 获取植物品种列表

```
GET /v1/plants/species/list

查询参数：
- keyword: 搜索关键词
- family: 科属筛选
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "speciesId": "sp_001",
      "commonName": "龟背竹",
      "scientificName": "Monstera deliciosa",
      "family": "天南星科",
      "genre": "龟背竹属",
      "iconUrl": "https://cdn.zhihuaren.app/species/001.jpg",
      "difficultyLevel": "easy",
      "defaultSettings": {
        "irrigationThreshold": 40,
        "irrigationIntervalDays": 7,
        "fertilizationIntervalDays": 14
      }
    }
  ],
  "meta": {
    "pagination": { ... }
  }
}
```

---

### 2.4 传感器模块 (Sensors)

#### 2.4.1 获取传感器列表

```
GET /v1/sensors

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "sensorId": "sen_001",
      "sensorType": "soil_moisture",
      "name": "土壤湿度传感器-1",
      "model": "ZH-Sensor-V2",
      "isOnline": true,
      "batteryLevel": 85,
      "signalStrength": -45,
      "firmwareVersion": "1.2.3",
      "boundPlant": {
        "plantId": "plt_abc123",
        "name": "客厅龟背竹"
      },
      "lastData": {
        "value": 45,
        "unit": "%",
        "recordedAt": "2026-03-30T09:55:00.000Z"
      },
      "createdAt": "2025-06-01T08:00:00.000Z"
    }
  ]
}
```

#### 2.4.2 获取传感器详情

```
GET /v1/sensors/{sensorId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "sensorId": "sen_001",
    "sensorType": "soil_moisture",
    "name": "土壤湿度传感器-1",
    "model": "ZH-Sensor-V2",
    "serialNumber": "SN20250601001",
    "isOnline": true,
    "batteryLevel": 85,
    "signalStrength": -45,
    "firmwareVersion": "1.2.3",
    "boundPlant": {
      "plantId": "plt_abc123",
      "name": "客厅龟背竹"
    },
    "sensorConfig": {
      "reportInterval": 300,
      "alertThresholds": {
        "low": 20,
        "high": 80
      }
    },
    "lifetimeStats": {
      "totalDataPoints": 525600,
      "uptimeDays": 365,
      "lastCalibration": "2026-01-15T08:00:00.000Z"
    },
    "createdAt": "2025-06-01T08:00:00.000Z"
  }
}
```

#### 2.4.3 绑定传感器

```
POST /v1/sensors/bind

请求体：
{
  "sensorType": "soil_moisture",
  "serialNumber": "SN20250601001",
  "plantId": "plt_abc123",
  "name": "土壤湿度传感器-1",
  "alertThresholds": {
    "low": 20,
    "high": 80
  }
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "sensorId": "sen_001",
    "sensorType": "soil_moisture",
    "boundPlant": {
      "plantId": "plt_abc123",
      "name": "客厅龟背竹"
    },
    "boundAt": "2026-03-30T10:00:00.000Z"
  }
}
```

#### 2.4.4 解绑传感器

```
POST /v1/sensors/{sensorId}/unbind

响应示例：
{
  "code": 0,
  "message": "success",
  "data": null
}
```

#### 2.4.5 更新传感器配置

```
PATCH /v1/sensors/{sensorId}/config

请求体：
{
  "name": "新的传感器名称",
  "alertThresholds": {
    "low": 25,
    "high": 75
  },
  "reportInterval": 600
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "sensorId": "sen_001",
    "name": "新的传感器名称",
    "sensorConfig": { ... }
  }
}
```

---

### 2.5 设备模块 (Devices)

#### 2.5.1 获取设备列表

```
GET /v1/devices

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "deviceId": "dev_001",
      "deviceType": "irrigation",
      "name": "智能灌溉套件",
      "model": "ZH-Irrigation-V1",
      "isOnline": true,
      "batteryLevel": null,
      "signalStrength": -40,
      "firmwareVersion": "2.0.1",
      "boundPlants": [
        {
          "plantId": "plt_abc123",
          "name": "客厅龟背竹"
        }
      ],
      "status": "idle",
      "lastOperation": {
        "type": "irrigation",
        "result": "success",
        "executedAt": "2026-03-29T08:00:00.000Z"
      },
      "createdAt": "2025-06-01T08:00:00.000Z"
    }
  ]
}
```

#### 2.5.2 获取设备详情

```
GET /v1/devices/{deviceId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "deviceId": "dev_001",
    "deviceType": "irrigation",
    "name": "智能灌溉套件",
    "model": "ZH-Irrigation-V1",
    "serialNumber": "DEV20250601001",
    "isOnline": true,
    "batteryLevel": null,
    "signalStrength": -40,
    "firmwareVersion": "2.0.1",
    "boundPlants": [ ... ],
    "deviceConfig": {
      "waterAmountPerSecond": 25,
      "maxWaterAmount": 2000,
      "defaultWaterAmount": 150
    },
    "status": "idle",
    "lifetimeStats": {
      "totalOperations": 156,
      "uptimeDays": 300,
      "lastMaintenance": "2026-02-01T08:00:00.000Z"
    },
    "createdAt": "2025-06-01T08:00:00.000Z"
  }
}
```

#### 2.5.3 绑定设备

```
POST /v1/devices/bind

请求体：
{
  "deviceType": "irrigation",
  "serialNumber": "DEV20250601001",
  "plantIds": ["plt_abc123", "plt_def456"],
  "name": "客厅灌溉套件",
  "deviceConfig": {
    "defaultWaterAmount": 150
  }
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "deviceId": "dev_001",
    "deviceType": "irrigation",
    "boundPlants": [
      { "plantId": "plt_abc123", "name": "客厅龟背竹" },
      { "plantId": "plt_def456", "name": "卧室绿萝" }
    ],
    "boundAt": "2026-03-30T10:00:00.000Z"
  }
}
```

#### 2.5.4 解绑设备

```
POST /v1/devices/{deviceId}/unbind

响应示例：
{
  "code": 0,
  "message": "success",
  "data": null
}
```

#### 2.5.5 控制设备

```
POST /v1/devices/{deviceId}/control

请求体：
{
  "command": "irrigate",
  "params": {
    "waterAmount": 150
  }
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "deviceId": "dev_001",
    "commandId": "cmd_abc123",
    "status": "sent"
  }
}
```

---

### 2.6 传感器数据模块 (Sensor Data)

#### 2.6.1 获取实时数据

```
GET /v1/sensor-data/realtime

查询参数：
- plantId: 植物ID（可选）
- sensorType: 传感器类型（可选）

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "sensorId": "sen_001",
      "sensorType": "soil_moisture",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "value": 45,
      "unit": "%",
      "status": "optimal",
      "recordedAt": "2026-03-30T09:55:00.000Z"
    },
    {
      "sensorId": "sen_002",
      "sensorType": "temperature",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "value": 24,
      "unit": "°C",
      "status": "optimal",
      "recordedAt": "2026-03-30T09:55:00.000Z"
    }
  ]
}
```

#### 2.6.2 获取历史数据

```
GET /v1/sensor-data/history

查询参数：
- plantId: 植物ID（必填）
- sensorType: 传感器类型（可选，默认全部）
- startTime: 开始时间 ISO8601（必填）
- endTime: 结束时间 ISO8601（必填）
- aggregation: 聚合方式（raw|hour|day|week|month）
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "sensorType": "soil_moisture",
    "aggregation": "hour",
    "records": [
      {
        "timestamp": "2026-03-29T10:00:00.000Z",
        "avg": 42.5,
        "min": 40,
        "max": 45,
        "count": 12
      }
    ],
    "stats": {
      "avg": 43.2,
      "min": 38,
      "max": 48,
      "trend": "stable"
    }
  },
  "meta": {
    "pagination": { ... }
  }
}
```

#### 2.6.3 获取数据统计

```
GET /v1/sensor-data/stats

查询参数：
- plantId: 植物ID（必填）
- sensorType: 传感器类型（可选）
- period: 统计周期（24h|7d|30d|90d）

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "period": "7d",
    "sensors": [
      {
        "sensorType": "soil_moisture",
        "avg": 43.2,
        "min": 38,
        "max": 48,
        "optimalRate": 85.5,
        "alertCount": 2,
        "trend": "stable",
        "chartData": [
          { "date": "2026-03-24", "avg": 42 },
          { "date": "2026-03-25", "avg": 44 }
        ]
      }
    ]
  }
}
```

#### 2.6.4 批量上报传感器数据

```
POST /v1/sensor-data/batch

请求体：
{
  "deviceId": "dev_001",
  "dataPoints": [
    {
      "sensorId": "sen_001",
      "sensorType": "soil_moisture",
      "value": 45,
      "timestamp": "2026-03-30T09:55:00.000Z"
    },
    {
      "sensorId": "sen_002",
      "sensorType": "temperature",
      "value": 24,
      "timestamp": "2026-03-30T09:55:00.000Z"
    }
  ]
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "received": 2,
    "processed": 2,
    "failed": 0
  }
}
```

#### 2.6.5 获取环境曲线数据

```
GET /v1/sensor-data/environment-curve

查询参数：
- plantId: 植物ID（必填）
- period: 时间范围（24h|7d|30d|all）

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "period": "7d",
    "curve": {
      "timestamps": [
        "2026-03-24T00:00:00.000Z",
        "2026-03-24T01:00:00.000Z"
      ],
      "soilMoisture": [42, 43, 45],
      "temperature": [23, 24, 25],
      "humidity": [60, 62, 61],
      "light": [800, 1200, 1500]
    },
    "optimalRanges": {
      "soilMoisture": { "min": 40, "max": 60 },
      "temperature": { "min": 18, "max": 28 },
      "humidity": { "min": 60, "max": 80 },
      "light": { "min": 500, "max": 2000 }
    },
    "alerts": [
      {
        "timestamp": "2026-03-26T14:00:00.000Z",
        "type": "soil_moisture_low",
        "value": 18
      }
    ]
  }
}
```

---

### 2.7 灌溉控制模块 (Irrigation)

#### 2.7.1 获取灌溉任务列表

```
GET /v1/irrigation/tasks

查询参数：
- plantId: 植物ID（可选）
- status: 状态筛选（pending|running|completed|failed|cancelled）
- type: 类型筛选（manual|scheduled|auto）
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "taskId": "tsk_001",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "type": "scheduled",
      "status": "pending",
      "scheduledAt": "2026-03-31T08:00:00.000Z",
      "waterAmount": 150,
      "deviceId": "dev_001",
      "deviceName": "智能灌溉套件",
      "createdAt": "2026-03-30T10:00:00.000Z"
    }
  ],
  "meta": {
    "pagination": { ... }
  }
}
```

#### 2.7.2 获取灌溉任务详情

```
GET /v1/irrigation/tasks/{taskId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "tsk_001",
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "type": "scheduled",
    "status": "running",
    "scheduledAt": "2026-03-31T08:00:00.000Z",
    "startedAt": "2026-03-31T08:00:15.000Z",
    "waterAmount": 150,
    "actualWaterAmount": 148,
    "deviceId": "dev_001",
    "deviceName": "智能灌溉套件",
    "soilMoistureBefore": 32,
    "soilMoistureAfter": 58,
    "createdAt": "2026-03-30T10:00:00.000Z",
    "completedAt": "2026-03-31T08:03:28.000Z"
  }
}
```

#### 2.7.3 创建手动灌溉任务

```
POST /v1/irrigation/tasks

请求体：
{
  "plantId": "plt_abc123",
  "type": "manual",
  "waterAmount": 150,
  "executeNow": true
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "tsk_002",
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "type": "manual",
    "status": "running",
    "waterAmount": 150,
    "createdAt": "2026-03-30T10:30:00.000Z"
  }
}
```

#### 2.7.4 创建定时灌溉任务

```
POST /v1/irrigation/tasks

请求体：
{
  "plantId": "plt_abc123",
  "type": "scheduled",
  "scheduledAt": "2026-03-31T08:00:00.000Z",
  "waterAmount": 150,
  "repeatRule": {
    "frequency": "weekly",
    "daysOfWeek": ["monday", "wednesday", "friday"]
  }
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "tsk_003",
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "type": "scheduled",
    "status": "pending",
    "scheduledAt": "2026-03-31T08:00:00.000Z",
    "waterAmount": 150,
    "repeatRule": {
      "frequency": "weekly",
      "daysOfWeek": ["monday", "wednesday", "friday"]
    },
    "createdAt": "2026-03-30T10:30:00.000Z"
  }
}
```

#### 2.7.5 创建自动灌溉规则

```
POST /v1/irrigation/auto-rules

请求体：
{
  "plantId": "plt_abc123",
  "name": "智能灌溉规则",
  "enabled": true,
  "triggerConditions": [
    {
      "type": "soil_moisture",
      "operator": "below",
      "value": 40
    }
  ],
  "actions": [
    {
      "type": "irrigate",
      "waterAmount": 150,
      "delayMinutes": 0
    }
  ],
  "constraints": {
    "maxExecutionsPerDay": 2,
    "onlyDuringDaytime": true,
    "daytimeStart": "06:00",
    "daytimeEnd": "22:00"
  }
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "ruleId": "rule_001",
    "plantId": "plt_abc123",
    "name": "智能灌溉规则",
    "enabled": true,
    "triggerConditions": [ ... ],
    "actions": [ ... ],
    "constraints": { ... },
    "createdAt": "2026-03-30T10:30:00.000Z"
  }
}
```

#### 2.7.6 获取自动灌溉规则列表

```
GET /v1/irrigation/auto-rules

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "ruleId": "rule_001",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "name": "智能灌溉规则",
      "enabled": true,
      "lastTriggered": "2026-03-29T08:00:00.000Z",
      "triggerCount": 15,
      "createdAt": "2026-03-01T08:00:00.000Z"
    }
  ]
}
```

#### 2.7.7 更新自动灌溉规则

```
PATCH /v1/irrigation/auto-rules/{ruleId}

请求体：
{
  "enabled": false,
  "triggerConditions": [
    {
      "type": "soil_moisture",
      "operator": "below",
      "value": 35
    }
  ]
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

#### 2.7.8 删除自动灌溉规则

```
DELETE /v1/irrigation/auto-rules/{ruleId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": null
}
```

#### 2.7.9 获取灌溉记录列表

```
GET /v1/irrigation/records

查询参数：
- plantId: 植物ID（可选）
- startTime: 开始时间
- endTime: 结束时间
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "recordId": "rec_001",
      "taskId": "tsk_001",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "type": "scheduled",
      "status": "completed",
      "scheduledAt": "2026-03-29T08:00:00.000Z",
      "executedAt": "2026-03-29T08:00:15.000Z",
      "waterAmount": 150,
      "actualWaterAmount": 148,
      "deviceId": "dev_001",
      "soilMoistureBefore": 32,
      "soilMoistureAfter": 58,
      "duration": 198
    }
  ],
  "meta": {
    "pagination": { ... },
    "stats": {
      "totalCount": 156,
      "totalWaterAmount": 23400,
      "successRate": 98.7
    }
  }
}
```

#### 2.7.10 获取月度灌溉统计

```
GET /v1/irrigation/stats/monthly

查询参数：
- plantId: 植物ID（可选）
- year: 年份
- month: 月份

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "year": 2026,
    "month": 3,
    "totalCount": 12,
    "totalWaterAmount": 1800,
    "averageWaterAmount": 150,
    "onTimeRate": 91.7,
    "autoRate": 75.0,
    "manualRate": 25.0,
    "plants": [
      {
        "plantId": "plt_abc123",
        "plantName": "客厅龟背竹",
        "count": 4,
        "totalWaterAmount": 600
      }
    ],
    "dailyStats": [
      {
        "date": "2026-03-01",
        "count": 1,
        "waterAmount": 150
      }
    ]
  }
}
```

#### 2.7.11 取消灌溉任务

```
POST /v1/irrigation/tasks/{taskId}/cancel

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "tsk_001",
    "status": "cancelled"
  }
}
```

---

### 2.8 施肥管理模块 (Fertilization)

#### 2.8.1 获取施肥计划列表

```
GET /v1/fertilization/plans

查询参数：
- plantId: 植物ID（可选）
- status: 状态筛选（active|inactive|all）
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "planId": "fpl_001",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "fertilizerType": "通用型液体肥",
      "dilutionRatio": "1:1000",
      "frequencyDays": 14,
      "nextScheduledAt": "2026-04-15T08:00:00.000Z",
      "status": "active",
      "createdAt": "2026-01-01T08:00:00.000Z"
    }
  ]
}
```

#### 2.8.2 获取施肥计划详情

```
GET /v1/fertilization/plans/{planId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "planId": "fpl_001",
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "fertilizerType": "通用型液体肥",
    "fertilizerId": "fer_001",
    "dilutionRatio": "1:1000",
    "amountPerPlant": 100,
    "amountUnit": "ml",
    "frequencyDays": 14,
    "bestTime": "morning",
    "notes": "春季生长期建议增加频次",
    "nextScheduledAt": "2026-04-15T08:00:00.000Z",
    "status": "active",
    "executionStats": {
      "totalExecutions": 6,
      "lastExecutedAt": "2026-03-15T08:00:00.000Z",
      "completionRate": 100
    },
    "createdAt": "2026-01-01T08:00:00.000Z",
    "updatedAt": "2026-03-30T10:00:00.000Z"
  }
}
```

#### 2.8.3 创建施肥计划

```
POST /v1/fertilization/plans

请求体：
{
  "plantId": "plt_abc123",
  "fertilizerType": "通用型液体肥",
  "fertilizerId": "fer_001",
  "dilutionRatio": "1:1000",
  "amountPerPlant": 100,
  "amountUnit": "ml",
  "frequencyDays": 14,
  "bestTime": "morning",
  "startDate": "2026-04-01",
  "notes": "春季生长期建议增加频次"
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "planId": "fpl_002",
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "fertilizerType": "通用型液体肥",
    "frequencyDays": 14,
    "nextScheduledAt": "2026-04-01T08:00:00.000Z",
    "status": "active",
    "createdAt": "2026-03-30T10:00:00.000Z"
  }
}
```

#### 2.8.4 更新施肥计划

```
PATCH /v1/fertilization/plans/{planId}

请求体：
{
  "frequencyDays": 10,
  "dilutionRatio": "1:800",
  "amountPerPlant": 120,
  "enabled": true
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

#### 2.8.5 删除施肥计划

```
DELETE /v1/fertilization/plans/{planId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": null
}
```

#### 2.8.6 获取施肥记录列表

```
GET /v1/fertilization/records

查询参数：
- plantId: 植物ID（可选）
- startTime: 开始时间
- endTime: 结束时间
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "recordId": "fre_001",
      "planId": "fpl_001",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "fertilizerType": "通用型液体肥",
      "fertilizerName": "花多多1号",
      "amountUsed": 100,
      "amountUnit": "ml",
      "dilutionRatio": "1:1000",
      "executedAt": "2026-03-15T08:30:00.000Z",
      "method": "浇灌",
      "effectFeedback": "good",
      "notes": "叶片颜色变绿了"
    }
  ],
  "meta": {
    "pagination": { ... }
  }
}
```

#### 2.8.7 创建施肥记录

```
POST /v1/fertilization/records

请求体：
{
  "planId": "fpl_001",
  "plantId": "plt_abc123",
  "fertilizerId": "fer_001",
  "amountUsed": 100,
  "amountUnit": "ml",
  "dilutionRatio": "1:1000",
  "executedAt": "2026-03-30T08:30:00.000Z",
  "method": "浇灌",
  "effectFeedback": "good",
  "notes": "长势良好"
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "recordId": "fre_002",
    "planId": "fpl_001",
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "fertilizerType": "通用型液体肥",
    "executedAt": "2026-03-30T08:30:00.000Z",
    "createdAt": "2026-03-30T08:35:00.000Z"
  }
}
```

#### 2.8.8 获取施肥日历

```
GET /v1/fertilization/calendar

查询参数：
- startDate: 开始日期
- endDate: 结束日期
- plantId: 植物ID（可选）

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "date": "2026-04-01",
      "scheduled": [
        {
          "planId": "fpl_002",
          "plantId": "plt_abc123",
          "plantName": "客厅龟背竹",
          "fertilizerType": "通用型液体肥"
        }
      ],
      "completed": []
    },
    {
      "date": "2026-03-15",
      "scheduled": [],
      "completed": [
        {
          "recordId": "fre_001",
          "plantId": "plt_abc123",
          "plantName": "客厅龟背竹",
          "fertilizerType": "通用型液体肥"
        }
      ]
    }
  ]
}
```

#### 2.8.9 获取肥料知识库

```
GET /v1/fertilization/fertilizers

查询参数：
- keyword: 搜索关键词
- type: 肥料类型（liquid|granular|organic|slow-release）
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "fertilizerId": "fer_001",
      "name": "花多多1号",
      "brand": "美乐棵",
      "type": "liquid",
      "npk": "20-20-20",
      "适用植物": "通用型",
      "特点": "营养均衡，适合日常养护",
      "使用方法": "稀释1000倍后浇灌",
      "注意事项": "避免阳光直射，密封保存"
    }
  ],
  "meta": {
    "pagination": { ... }
  }
}
```

#### 2.8.10 获取AI施肥建议

```
GET /v1/fertilization/ai-suggestion

查询参数：
- plantId: 植物ID（必填）

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "currentSeason": "spring",
    "growthStage": "mature",
    "suggestions": [
      {
        "fertilizerType": "通用型液体肥",
        "fertilizerId": "fer_001",
        "reason": "春季生长期需要均衡营养",
        "frequencyDays": 10,
        "amountPerPlant": 100,
        "amountUnit": "ml",
        "dilutionRatio": "1:1000",
        "bestTime": "morning",
        "confidence": 0.92
      },
      {
        "fertilizerType": "高氮型",
        "fertilizerId": "fer_002",
        "reason": "叶片生长需要更多氮肥",
        "frequencyDays": 14,
        "amountPerPlant": 80,
        "amountUnit": "ml",
        "dilutionRatio": "1:1000",
        "bestTime": "morning",
        "confidence": 0.78
      }
    ],
    "cautions": [
      "春季气温回升，可适当增加施肥频次",
      "避免在强光下施肥，以防烧根"
    ],
    "generatedAt": "2026-03-30T10:00:00.000Z"
  }
}
```

---

### 2.9 预警模块 (Alerts)

#### 2.9.1 获取预警规则列表

```
GET /v1/alerts/rules

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "ruleId": "aler_001",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "sensorType": "soil_moisture",
      "condition": "below",
      "threshold": 25,
      "severity": "critical",
      "enabled": true,
      "notificationChannels": ["push", "sms"],
      "lastTriggered": "2026-03-28T14:00:00.000Z",
      "triggerCount": 5
    }
  ]
}
```

#### 2.9.2 创建预警规则

```
POST /v1/alerts/rules

请求体：
{
  "plantId": "plt_abc123",
  "sensorType": "soil_moisture",
  "condition": "below",
  "threshold": 25,
  "severity": "critical",
  "enabled": true,
  "notificationChannels": ["push", "sms"],
  "customMessage": "土壤湿度过低，请立即浇水"
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "ruleId": "aler_002",
    "plantId": "plt_abc123",
    "sensorType": "soil_moisture",
    "condition": "below",
    "threshold": 25,
    "severity": "critical",
    "enabled": true,
    "notificationChannels": ["push", "sms"],
    "createdAt": "2026-03-30T10:00:00.000Z"
  }
}
```

#### 2.9.3 更新预警规则

```
PATCH /v1/alerts/rules/{ruleId}

请求体：
{
  "threshold": 30,
  "severity": "warning",
  "enabled": true
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

#### 2.9.4 删除预警规则

```
DELETE /v1/alerts/rules/{ruleId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": null
}
```

#### 2.9.5 获取预警列表

```
GET /v1/alerts

查询参数：
- plantId: 植物ID（可选）
- severity: 严重程度（info|warning|critical）
- status: 状态（active|acknowledged|resolved）
- startTime: 开始时间
- endTime: 结束时间
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "alertId": "alt_001",
      "ruleId": "aler_001",
      "plantId": "plt_abc123",
      "plantName": "客厅龟背竹",
      "alertType": "soil_moisture_low",
      "severity": "critical",
      "status": "active",
      "message": "土壤湿度过低，当前值18%，低于阈值25%",
      "sensorValue": 18,
      "threshold": 25,
      "suggestion": "建议立即浇水150ml",
      "occurredAt": "2026-03-28T14:00:00.000Z",
      "acknowledgedAt": null,
      "resolvedAt": null
    }
  ],
  "meta": {
    "pagination": { ... },
    "summary": {
      "total": 25,
      "active": 3,
      "acknowledged": 5,
      "resolved": 17
    }
  }
}
```

#### 2.9.6 获取预警详情

```
GET /v1/alerts/{alertId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "alertId": "alt_001",
    "ruleId": "aler_001",
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "alertType": "soil_moisture_low",
    "severity": "critical",
    "status": "acknowledged",
    "message": "土壤湿度过低，当前值18%，低于阈值25%",
    "sensorValue": 18,
    "threshold": 25,
    "sensorData": [
      {
        "timestamp": "2026-03-28T13:00:00.000Z",
        "value": 22
      },
      {
        "timestamp": "2026-03-28T14:00:00.000Z",
        "value": 18
      }
    ],
    "suggestion": "建议立即浇水150ml",
    "actions": [
      {
        "actionType": "quick_irrigation",
        "available": true
      }
    ],
    "occurredAt": "2026-03-28T14:00:00.000Z",
    "acknowledgedAt": "2026-03-28T15:00:00.000Z",
    "acknowledgedBy": "usr_abc123",
    "resolvedAt": "2026-03-28T16:00:00.000Z",
    "resolution": "用户执行了浇水操作"
  }
}
```

#### 2.9.7 确认预警

```
POST /v1/alerts/{alertId}/acknowledge

请求体：
{
  "note": "已看到，准备处理"
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "alertId": "alt_001",
    "status": "acknowledged",
    "acknowledgedAt": "2026-03-28T15:00:00.000Z"
  }
}
```

#### 2.9.8 解决预警

```
POST /v1/alerts/{alertId}/resolve

请求体：
{
  "resolution": "已浇水，土壤湿度已恢复"
}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "alertId": "alt_001",
    "status": "resolved",
    "resolvedAt": "2026-03-28T16:00:00.000Z"
  }
}
```

#### 2.9.9 获取未读预警数量

```
GET /v1/alerts/unread-count

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "total": 5,
    "bySeverity": {
      "critical": 2,
      "warning": 2,
      "info": 1
    }
  }
}
```

---

### 2.10 植物照片模块 (Photos)

#### 2.10.1 获取植物照片列表

```
GET /v1/plants/{plantId}/photos

查询参数：
- page: 页码
- pageSize: 每页条数

响应示例：
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "photoId": "pho_001",
      "plantId": "plt_abc123",
      "url": "https://cdn.zhihuaren.app/photos/001.jpg",
      "thumbnailUrl": "https://cdn.zhihuaren.app/photos/001_thumb.jpg",
      "takenAt": "2026-03-20T10:00:00.000Z",
      "growthStage": "mature",
      "tags": ["新叶", "健康"],
      "notes": "最近长了一片新叶"
    }
  ],
  "meta": {
    "pagination": { ... }
  }
}
```

#### 2.10.2 上传植物照片

```
POST /v1/plants/{plantId}/photos

请求体（multipart/form-data）：
- file: 图片文件
- takenAt: 拍摄时间（可选，默认当前时间）
- tags: 标签（可选）
- notes: 备注（可选）

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "photoId": "pho_002",
    "plantId": "plt_abc123",
    "url": "https://cdn.zhihuaren.app/photos/002.jpg",
    "thumbnailUrl": "https://cdn.zhihuaren.app/photos/002_thumb.jpg",
    "takenAt": "2026-03-30T10:00:00.000Z",
    "createdAt": "2026-03-30T10:05:00.000Z"
  }
}
```

#### 2.10.3 删除植物照片

```
DELETE /v1/plants/{plantId}/photos/{photoId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": null
}
```

---

### 2.11 知识库模块 (Knowledge)

#### 2.11.1 获取植物百科详情

```
GET /v1/knowledge/species/{speciesId}

响应示例：
{
  "code": 0,
  "message": "success",
  "data": {
    "speciesId": "sp_001",
    "commonName": "龟背竹",
    "scientificName": "Monstera deliciosa",
    "family": "天南星科",
    "genre": "龟背竹属",
    "origin": "墨西哥热带雨林",
    "iconUrl": "https://cdn.zhihuaren.app/species/001.jpg",
    "description": "龟背竹是一种常见的室内观叶植物...",
    "careGuide": {
      "irrigation": {
        "frequency": "每周1-2次",
        "amount": "保持土壤微湿",
        "tips": "冬季减少浇水"
      },
      "fertilization": {
        "frequency": "生长期每2周一次",
        "type": "通用型液肥"
      },
      "light": {
        "requirement": "散射光",
        "avoid": "直射阳光"
      },
      "temperature": {
        "optimal": "18-28°C",
        "minimum": "10°C"
      },
      "humidity": {
        "requirement": "60-80%",
        "tips": "夏季可喷水保湿"
      }
    },
    "commonProblems": [
      {
        "symptom": "叶片发黄",
        "possibleCauses": ["浇水过多", "光照不足", "缺肥"],
        "solutions": ["控制浇水", "增加光照", "适当施肥"]
      }
    ],
    "growthStages": [
      {
        "stage": "幼苗期",
        "duration": "0-1年",
        "characteristics": "叶片无裂口"
      }
    ]
  }
}
```

---

## 3. 数据模型设计

### 3.1 核心实体定义

#### 3.1.1 User（用户）

| 字段 | 类型 | 说明 |
|------|------|------|
| userId | UUID | 用户唯一标识 |
| email | VARCHAR(255) | 邮箱（唯一） |
| passwordHash | VARCHAR(255) | 密码哈希 |
| nickname | VARCHAR(50) | 昵称 |
| avatar | VARCHAR(500) | 头像URL |
| phone | VARCHAR(20) | 手机号 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |
| deletedAt | TIMESTAMP | 软删除时间 |

#### 3.1.2 Plant（植物）

| 字段 | 类型 | 说明 |
|------|------|------|
| plantId | UUID | 植物唯一标识 |
| userId | UUID | 所属用户ID |
| name | VARCHAR(100) | 品种名称 |
| nickname | VARCHAR(100) | 用户自定义名称 |
| speciesId | UUID | 品种ID |
| growthStage | ENUM | 生长阶段（seedling/juvenile/mature/ senescence） |
| plantingDate | DATE | 种植日期 |
| room | VARCHAR(50) | 房间位置 |
| position | VARCHAR(100) | 具体位置 |
| status | ENUM | 状态（healthy/needs_attention/unhealthy） |
| healthScore | INT | 健康评分（0-100） |
| customSettings | JSON | 用户自定义设置 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |

#### 3.1.3 Sensor（传感器）

| 字段 | 类型 | 说明 |
|------|------|------|
| sensorId | UUID | 传感器唯一标识 |
| userId | UUID | 所属用户ID |
| plantId | UUID | 绑定的植物ID（可选） |
| sensorType | ENUM | 传感器类型（soil_moisture/temperature/humidity/light/co2） |
| serialNumber | VARCHAR(100) | 序列号（唯一） |
| name | VARCHAR(100) | 自定义名称 |
| model | VARCHAR(100) | 型号 |
| firmwareVersion | VARCHAR(50) | 固件版本 |
| isOnline | BOOLEAN | 是否在线 |
| batteryLevel | INT | 电量百分比 |
| signalStrength | INT | 信号强度 |
| lastSeenAt | TIMESTAMP | 最后在线时间 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |

#### 3.1.4 Device（设备）

| 字段 | 类型 | 说明 |
|------|------|------|
| deviceId | UUID | 设备唯一标识 |
| userId | UUID | 所属用户ID |
| deviceType | ENUM | 设备类型（irrigation/fertilizer） |
| serialNumber | VARCHAR(100) | 序列号（唯一） |
| name | VARCHAR(100) | 自定义名称 |
| model | VARCHAR(100) | 型号 |
| firmwareVersion | VARCHAR(50) | 固件版本 |
| isOnline | BOOLEAN | 是否在线 |
| status | ENUM | 状态（idle/running/error） |
| config | JSON | 设备配置 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |

#### 3.1.5 SensorData（传感器数据）

| 字段 | 类型 | 说明 |
|------|------|------|
| dataId | UUID | 数据记录ID |
| sensorId | UUID | 传感器ID |
| plantId | UUID | 植物ID |
| sensorType | ENUM | 传感器类型 |
| value | DECIMAL(10,2) | 传感器值 |
| unit | VARCHAR(20) | 单位 |
| status | ENUM | 状态（optimal/low/high/critical） |
| recordedAt | TIMESTAMP | 记录时间 |
| receivedAt | TIMESTAMP | 服务器接收时间 |

#### 3.1.6 IrrigationTask（灌溉任务）

| 字段 | 类型 | 说明 |
|------|------|------|
| taskId | UUID | 任务ID |
| plantId | UUID | 植物ID |
| deviceId | UUID | 设备ID |
| userId | UUID | 用户ID |
| type | ENUM | 类型（manual/scheduled/auto） |
| status | ENUM | 状态（pending/running/completed/failed/cancelled） |
| scheduledAt | TIMESTAMP | 计划执行时间 |
| startedAt | TIMESTAMP | 实际开始时间 |
| completedAt | TIMESTAMP | 完成时间 |
| waterAmount | INT | 计划水量（ml） |
| actualWaterAmount | INT | 实际水量（ml） |
| soilMoistureBefore | DECIMAL(5,2) | 执行前土壤湿度 |
| soilMoistureAfter | DECIMAL(5,2) | 执行后土壤湿度 |
| errorMessage | TEXT | 错误信息 |
| repeatRule | JSON | 重复规则 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |

#### 3.1.7 IrrigationRecord（灌溉记录）

| 字段 | 类型 | 说明 |
|------|------|------|
| recordId | UUID | 记录ID |
| taskId | UUID | 关联任务ID |
| plantId | UUID | 植物ID |
| deviceId | UUID | 设备ID |
| type | ENUM | 类型（manual/scheduled/auto） |
| status | ENUM | 状态（success/failed） |
| scheduledAt | TIMESTAMP | 计划时间 |
| executedAt | TIMESTAMP | 执行时间 |
| waterAmount | INT | 计划水量（ml） |
| actualWaterAmount | INT | 实际水量（ml） |
| duration | INT | 执行时长（秒） |
| createdAt | TIMESTAMP | 创建时间 |

#### 3.1.8 IrrigationAutoRule（自动灌溉规则）

| 字段 | 类型 | 说明 |
|------|------|------|
| ruleId | UUID | 规则ID |
| plantId | UUID | 植物ID |
| userId | UUID | 用户ID |
| name | VARCHAR(100) | 规则名称 |
| enabled | BOOLEAN | 是否启用 |
| triggerConditions | JSON | 触发条件 |
| actions | JSON | 执行动作 |
| constraints | JSON | 约束条件 |
| lastTriggeredAt | TIMESTAMP | 最后触发时间 |
| triggerCount | INT | 触发次数 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |

#### 3.1.9 FertilizationPlan（施肥计划）

| 字段 | 类型 | 说明 |
|------|------|------|
| planId | UUID | 计划ID |
| plantId | UUID | 植物ID |
| userId | UUID | 用户ID |
| fertilizerId | UUID | 肥料ID |
| fertilizerType | VARCHAR(100) | 肥料类型名称 |
| dilutionRatio | VARCHAR(20) | 稀释比例 |
| amountPerPlant | INT | 每次用量 |
| amountUnit | VARCHAR(20) | 单位 |
| frequencyDays | INT | 间隔天数 |
| bestTime | ENUM | 最佳时间（morning/afternoon/evening） |
| nextScheduledAt | TIMESTAMP | 下次计划时间 |
| status | ENUM | 状态（active/inactive） |
| notes | TEXT | 备注 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |

#### 3.1.10 FertilizationRecord（施肥记录）

| 字段 | 类型 | 说明 |
|------|------|------|
| recordId | UUID | 记录ID |
| planId | UUID | 关联计划ID |
| plantId | UUID | 植物ID |
| userId | UUID | 用户ID |
| fertilizerId | UUID | 肥料ID |
| fertilizerType | VARCHAR(100) | 肥料类型 |
| amountUsed | INT | 使用量 |
| amountUnit | VARCHAR(20) | 单位 |
| dilutionRatio | VARCHAR(20) | 稀释比例 |
| executedAt | TIMESTAMP | 执行时间 |
| method | VARCHAR(50) | 施肥方式 |
| effectFeedback | ENUM | 效果反馈（good/average/poor） |
| notes | TEXT | 备注 |
| createdAt | TIMESTAMP | 创建时间 |

#### 3.1.11 AlertRule（预警规则）

| 字段 | 类型 | 说明 |
|------|------|------|
| ruleId | UUID | 规则ID |
| plantId | UUID | 植物ID |
| userId | UUID | 用户ID |
| sensorType | ENUM | 传感器类型 |
| condition | ENUM | 条件（above/below） |
| threshold | DECIMAL(10,2) | 阈值 |
| severity | ENUM | 严重程度（info/warning/critical） |
| enabled | BOOLEAN | 是否启用 |
| notificationChannels | JSON | 通知渠道 |
| customMessage | TEXT | 自定义消息 |
| lastTriggeredAt | TIMESTAMP | 最后触发时间 |
| triggerCount | INT | 触发次数 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |

#### 3.1.12 Alert（预警记录）

| 字段 | 类型 | 说明 |
|------|------|------|
| alertId | UUID | 预警ID |
| ruleId | UUID | 关联规则ID |
| plantId | UUID | 植物ID |
| userId | UUID | 用户ID |
| alertType | VARCHAR(50) | 预警类型 |
| severity | ENUM | 严重程度 |
| status | ENUM | 状态（active/acknowledged/resolved） |
| message | TEXT | 预警消息 |
| sensorValue | DECIMAL(10,2) | 触发时的传感器值 |
| threshold | DECIMAL(10,2) | 触发阈值 |
| suggestion | TEXT | 建议操作 |
| occurredAt | TIMESTAMP | 发生时间 |
| acknowledgedAt | TIMESTAMP | 确认时间 |
| acknowledgedBy | UUID | 确认人 |
| resolvedAt | TIMESTAMP | 解决时间 |
| resolution | TEXT | 解决方案 |

#### 3.1.13 PlantPhoto（植物照片）

| 字段 | 类型 | 说明 |
|------|------|------|
| photoId | UUID | 照片ID |
| plantId | UUID | 植物ID |
| userId | UUID | 用户ID |
| url | VARCHAR(500) | 原图URL |
| thumbnailUrl | VARCHAR(500) | 缩略图URL |
| takenAt | TIMESTAMP | 拍摄时间 |
| growthStage | VARCHAR(50) | 生长阶段 |
| tags | JSON | 标签 |
| notes | TEXT | 备注 |
| createdAt | TIMESTAMP | 创建时间 |

#### 3.1.14 Species（植物品种）

| 字段 | 类型 | 说明 |
|------|------|------|
| speciesId | UUID | 品种ID |
| commonName | VARCHAR(100) | 通用名称 |
| scientificName | VARCHAR(200) | 学名 |
| family | VARCHAR(100) | 科 |
| genre | VARCHAR(100) | 属 |
| origin | VARCHAR(200) | 产地 |
| description | TEXT | 描述 |
| iconUrl | VARCHAR(500) | 图标URL |
| difficultyLevel | ENUM | 难度（easy/medium/hard） |
| defaultSettings | JSON | 默认设置 |
| careGuide | JSON | 养护指南 |
| commonProblems | JSON | 常见问题 |
| growthStages | JSON | 生长阶段 |
| createdAt | TIMESTAMP | 创建时间 |
| updatedAt | TIMESTAMP | 更新时间 |

#### 3.1.15 Fertilizer（肥料）

| 字段 | 类型 | 说明 |
|------|------|------|
| fertilizerId | UUID | 肥料ID |
| name | VARCHAR(100) | 名称 |
| brand | VARCHAR(100) | 品牌 |
| type | ENUM | 类型（liquid/granular/organic/slow-release） |
| npk | VARCHAR(20) | NPK含量 |
|适用植物 | VARCHAR(200) | 适用植物 |
| features | TEXT | 产品特点 |
| usage | TEXT | 使用方法 |
| cautions | TEXT | 注意事项 |
| createdAt | TIMESTAMP | 创建时间 |

### 3.2 实体关系图（ER图）

```
+----------------+       +----------------+       +----------------+
|    User        |       |     Plant      |       |    Species     |
+----------------+       +----------------+       +----------------+
| userId (PK)    |-------| userId (FK)    |       | speciesId (PK) |
| email          |       | plantId (PK)   |-------|                |
| nickname       |       | speciesId (FK) |       | commonName     |
+----------------+       | name           |       | scientificName |
                         | nickname       |       +----------------+
                         | growthStage    |
                         | status         |       +----------------+
                         +----------------+       |    Sensor      |
                               |                  +----------------+
                               |                  | sensorId (PK)  |
                    +----------+---------+        | plantId (FK)   |
                    |                    |        | sensorType     |
          +---------v-------+   +---------v----+   | serialNumber   |
          | SensorData      |   | IrrigationTask|   +----------------+
          +-----------------+   +--------------+   +----------------+
          | dataId (PK)     |   | taskId (PK)   |   |    Device      |
          | sensorId (FK)   |   | plantId (FK)  |   +----------------+
          | plantId (FK)    |   | deviceId (FK) |   | deviceId (PK)  |
          | value           |   | status        |   | userId (FK)    |
          | recordedAt      |   +--------------+   | deviceType     |
          +-----------------+           |         +----------------+
                                          |
                         +----------------v---------------+
                         | IrrigationRecord               |
                         +--------------------------------+
                         | recordId (PK)                  |
                         | taskId (FK)                    |
                         | plantId (FK)                  |
                         | deviceId (FK)                 |
                         +--------------------------------+

                         +----------------v---------------+
                         | IrrigationAutoRule             |
                         +--------------------------------+
                         | ruleId (PK)                    |
                         | plantId (FK)                  |
                         | userId (FK)                   |
                         +--------------------------------+

                         +----------------+----------------+
                         | FertilizationPlan             |
                         +--------------------------------+
                         | planId (PK)                    |
                         | plantId (FK)                  |
                         | fertilizerId (FK)             |
                         +--------------------------------+

                         +----------------+----------------+
                         | FertilizationRecord           |
                         +--------------------------------+
                         | recordId (PK)                  |
                         | planId (FK)                   |
                         | plantId (FK)                  |
                         +--------------------------------+

                         +----------------+----------------+
                         |    AlertRule                   |
                         +--------------------------------+
                         | ruleId (PK)                    |
                         | plantId (FK)                   |
                         +--------------------------------+
                                  |
                                  | triggered
                                  v
                         +----------------+----------------+
                         |      Alert                      |
                         +--------------------------------+
                         | alertId (PK)                    |
                         | ruleId (FK)                     |
                         | plantId (FK)                   |
                         +--------------------------------+

                         +----------------+----------------+
                         |   PlantPhoto                   |
                         +--------------------------------+
                         | photoId (PK)                   |
                         | plantId (FK)                   |
                         +--------------------------------+
```

---

## 4. 数据库架构

### 4.1 数据库选型

| 数据库类型 | 选型 | 用途 |
|------------|------|------|
| **关系数据库** | PostgreSQL 15+ | 用户、设备、任务、计划等结构化数据 |
| **时序数据库** | TimescaleDB (PostgreSQL扩展) | 传感器数据存储与聚合查询 |
| **缓存数据库** | Redis 7+ | 会话管理、热点数据缓存、实时状态 |
| **对象存储** | MinIO/S3 | 植物照片、文件存储 |

### 4.2 表结构设计（PostgreSQL DDL）

#### 4.2.1 用户相关表

```sql
-- 用户表
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(50) NOT NULL,
    avatar VARCHAR(500),
    phone VARCHAR(20),
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_created_at ON users(created_at);

-- 用户会话表（用于refresh token管理）
CREATE TABLE user_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id),
    refresh_token_hash VARCHAR(255) NOT NULL,
    device_info JSONB,
    ip_address INET,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_expires_at ON user_sessions(expires_at);
```

#### 4.2.2 植物相关表

```sql
-- 植物品种表
CREATE TABLE species (
    species_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    common_name VARCHAR(100) NOT NULL,
    scientific_name VARCHAR(200),
    family VARCHAR(100),
    genre VARCHAR(100),
    origin VARCHAR(200),
    description TEXT,
    icon_url VARCHAR(500),
    difficulty_level VARCHAR(20) DEFAULT 'medium',
    default_settings JSONB DEFAULT '{}',
    care_guide JSONB DEFAULT '{}',
    common_problems JSONB DEFAULT '[]',
    growth_stages JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_species_common_name ON species(common_name);
CREATE INDEX idx_species_family ON species(family);
CREATE INDEX idx_species_difficulty ON species(difficulty_level);

-- 植物表
CREATE TABLE plants (
    plant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id),
    species_id UUID REFERENCES species(species_id),
    name VARCHAR(100) NOT NULL,
    nickname VARCHAR(100),
    growth_stage VARCHAR(20) DEFAULT 'juvenile',
    planting_date DATE,
    location_room VARCHAR(50),
    location_position VARCHAR(100),
    status VARCHAR(20) DEFAULT 'healthy',
    health_score INT DEFAULT 100,
    custom_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_plants_user_id ON plants(user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_plants_species_id ON plants(species_id);
CREATE INDEX idx_plants_status ON plants(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_plants_created_at ON plants(created_at) WHERE deleted_at IS NULL;

-- 植物照片表
CREATE TABLE plant_photos (
    photo_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    url VARCHAR(500) NOT NULL,
    thumbnail_url VARCHAR(500),
    taken_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    growth_stage VARCHAR(50),
    tags JSONB DEFAULT '[]',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_plant_photos_plant_id ON plant_photos(plant_id);
CREATE INDEX idx_plant_photos_taken_at ON plant_photos(taken_at DESC);
```

#### 4.2.3 设备相关表

```sql
-- 传感器表
CREATE TABLE sensors (
    sensor_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id),
    plant_id UUID REFERENCES plants(plant_id),
    sensor_type VARCHAR(30) NOT NULL,
    serial_number VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(100),
    model VARCHAR(100),
    firmware_version VARCHAR(50),
    is_online BOOLEAN DEFAULT false,
    battery_level INT,
    signal_strength INT,
    last_seen_at TIMESTAMP WITH TIME ZONE,
    sensor_config JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_sensors_user_id ON sensors(user_id);
CREATE INDEX idx_sensors_plant_id ON sensors(plant_id) WHERE plant_id IS NOT NULL;
CREATE INDEX idx_sensors_type ON sensors(sensor_type);
CREATE INDEX idx_sensors_serial ON sensors(serial_number);
CREATE INDEX idx_sensors_online ON sensors(is_online);

-- 设备表（灌溉设备、施肥设备）
CREATE TABLE devices (
    device_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id),
    device_type VARCHAR(30) NOT NULL,
    serial_number VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(100),
    model VARCHAR(100),
    firmware_version VARCHAR(50),
    is_online BOOLEAN DEFAULT false,
    status VARCHAR(20) DEFAULT 'idle',
    battery_level INT,
    signal_strength INT,
    device_config JSONB DEFAULT '{}',
    last_seen_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_devices_user_id ON devices(user_id);
CREATE INDEX idx_devices_type ON devices(device_type);
CREATE INDEX idx_devices_serial ON devices(serial_number);
CREATE INDEX idx_devices_online ON devices(is_online);

-- 设备-植物绑定关系表
CREATE TABLE device_plant_bindings (
    binding_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(device_id),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    bound_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(device_id, plant_id)
);

CREATE INDEX idx_device_plant_device ON device_plant_bindings(device_id);
CREATE INDEX idx_device_plant_plant ON device_plant_bindings(plant_id);
```

#### 4.2.4 传感器数据表（时序数据）

```sql
-- 传感器数据表（使用TimescaleDB实现时序存储）
CREATE TABLE sensor_data (
    data_id UUID DEFAULT gen_random_uuid(),
    sensor_id UUID NOT NULL,
    plant_id UUID NOT NULL,
    sensor_type VARCHAR(30) NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'optimal',
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
    received_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (sensor_id, recorded_at)
);

-- 转换为TimescaleDB超表
SELECT create_hypertable('sensor_data', 'recorded_at',
    chunk_time_interval => INTERVAL '1 day',
    migrate_data => true
);

-- 创建索引
CREATE INDEX idx_sensor_data_plant_time ON sensor_data(plant_id, recorded_at DESC);
CREATE INDEX idx_sensor_data_type ON sensor_data(sensor_type);
CREATE INDEX idx_sensor_data_status ON sensor_data(status);

-- 设置数据保留策略（热数据保留90天，冷数据聚合存储）
SELECT add_retention_policy('sensor_data', INTERVAL '90 days');

-- 创建定期聚合任务
CREATE OR REPLACE FUNCTION gen_sensor_hourly_stats()
RETURNS void AS $$
BEGIN
    INSERT INTO sensor_data_hourly
    SELECT
        sensor_id,
        plant_id,
        sensor_type,
        time_bucket('1 hour', recorded_at) AS hour,
        AVG(value) AS avg_value,
        MIN(value) AS min_value,
        MAX(value) AS max_value,
        COUNT(*) AS sample_count,
        NOW() AS generated_at
    FROM sensor_data
    WHERE recorded_at > NOW() - INTERVAL '2 hours'
    GROUP BY sensor_id, plant_id, sensor_type, time_bucket('1 hour', recorded_at)
    ON CONFLICT (sensor_id, hour) DO UPDATE SET
        avg_value = EXCLUDED.avg_value,
        min_value = EXCLUDED.min_value,
        max_value = EXCLUDED.max_value,
        sample_count = EXCLUDED.sample_count;
END;
$$ LANGUAGE plpgsql;

-- 小时聚合表
CREATE TABLE sensor_data_hourly (
    sensor_id UUID NOT NULL,
    plant_id UUID NOT NULL,
    sensor_type VARCHAR(30) NOT NULL,
    hour TIMESTAMP WITH TIME ZONE NOT NULL,
    avg_value DECIMAL(10,2),
    min_value DECIMAL(10,2),
    max_value DECIMAL(10,2),
    sample_count INT,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (sensor_id, hour)
);

CREATE INDEX idx_hourly_plant_time ON sensor_data_hourly(plant_id, hour DESC);

-- 天聚合表
CREATE TABLE sensor_data_daily (
    sensor_id UUID NOT NULL,
    plant_id UUID NOT NULL,
    sensor_type VARCHAR(30) NOT NULL,
    day DATE NOT NULL,
    avg_value DECIMAL(10,2),
    min_value DECIMAL(10,2),
    max_value DECIMAL(10,2),
    sample_count INT,
    optimal_rate DECIMAL(5,2),
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (sensor_id, day)
);

CREATE INDEX idx_daily_plant_time ON sensor_data_daily(plant_id, day DESC);
```

#### 4.2.5 灌溉相关表

```sql
-- 灌溉任务表
CREATE TABLE irrigation_tasks (
    task_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    device_id UUID REFERENCES devices(device_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    type VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    scheduled_at TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    water_amount INT,
    actual_water_amount INT,
    soil_moisture_before DECIMAL(5,2),
    soil_moisture_after DECIMAL(5,2),
    error_message TEXT,
    repeat_rule JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_irrigation_tasks_plant ON irrigation_tasks(plant_id);
CREATE INDEX idx_irrigation_tasks_status ON irrigation_tasks(status);
CREATE INDEX idx_irrigation_tasks_scheduled ON irrigation_tasks(scheduled_at);
CREATE INDEX idx_irrigation_tasks_user ON irrigation_tasks(user_id);

-- 灌溉记录表
CREATE TABLE irrigation_records (
    record_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES irrigation_tasks(task_id),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    device_id UUID REFERENCES devices(device_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    scheduled_at TIMESTAMP WITH TIME ZONE,
    executed_at TIMESTAMP WITH TIME ZONE,
    water_amount INT,
    actual_water_amount INT,
    duration INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_irrigation_records_plant ON irrigation_records(plant_id);
CREATE INDEX idx_irrigation_records_time ON irrigation_records(executed_at DESC);
CREATE INDEX idx_irrigation_records_user ON irrigation_records(user_id);

-- 自动灌溉规则表
CREATE TABLE irrigation_auto_rules (
    rule_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    name VARCHAR(100) NOT NULL,
    enabled BOOLEAN DEFAULT true,
    trigger_conditions JSONB NOT NULL,
    actions JSONB NOT NULL,
    constraints JSONB DEFAULT '{}',
    last_triggered_at TIMESTAMP WITH TIME ZONE,
    trigger_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_auto_rules_plant ON irrigation_auto_rules(plant_id);
CREATE INDEX idx_auto_rules_enabled ON irrigation_auto_rules(enabled);
```

#### 4.2.6 施肥相关表

```sql
-- 肥料表
CREATE TABLE fertilizers (
    fertilizer_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    brand VARCHAR(100),
    type VARCHAR(30) NOT NULL,
    npk VARCHAR(20),
    applicable_plants VARCHAR(200),
    features TEXT,
    usage TEXT,
    cautions TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_fertilizers_type ON fertilizers(type);
CREATE INDEX idx_fertilizers_name ON fertilizers(name);

-- 施肥计划表
CREATE TABLE fertilization_plans (
    plan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    fertilizer_id UUID REFERENCES fertilizers(fertilizer_id),
    fertilizer_type VARCHAR(100),
    dilution_ratio VARCHAR(20),
    amount_per_plant INT,
    amount_unit VARCHAR(20),
    frequency_days INT NOT NULL,
    best_time VARCHAR(20) DEFAULT 'morning',
    next_scheduled_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'active',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_fertilization_plans_plant ON fertilization_plans(plant_id);
CREATE INDEX idx_fertilization_plans_status ON fertilization_plans(status);
CREATE INDEX idx_fertilization_plans_next ON fertilization_plans(next_scheduled_at);

-- 施肥记录表
CREATE TABLE fertilization_records (
    record_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID REFERENCES fertilization_plans(plan_id),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    fertilizer_id UUID REFERENCES fertilizers(fertilizer_id),
    fertilizer_type VARCHAR(100),
    amount_used INT,
    amount_unit VARCHAR(20),
    dilution_ratio VARCHAR(20),
    executed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    method VARCHAR(50),
    effect_feedback VARCHAR(20),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_fertilization_records_plant ON fertilization_records(plant_id);
CREATE INDEX idx_fertilization_records_time ON fertilization_records(executed_at DESC);
CREATE INDEX idx_fertilization_records_user ON fertilization_records(user_id);
```

#### 4.2.7 预警相关表

```sql
-- 预警规则表
CREATE TABLE alert_rules (
    rule_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    sensor_type VARCHAR(30) NOT NULL,
    condition VARCHAR(10) NOT NULL,
    threshold DECIMAL(10,2) NOT NULL,
    severity VARCHAR(20) DEFAULT 'warning',
    enabled BOOLEAN DEFAULT true,
    notification_channels JSONB DEFAULT '["push"]',
    custom_message TEXT,
    last_triggered_at TIMESTAMP WITH TIME ZONE,
    trigger_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_alert_rules_plant ON alert_rules(plant_id);
CREATE INDEX idx_alert_rules_enabled ON alert_rules(enabled);

-- 预警记录表
CREATE TABLE alerts (
    alert_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id UUID REFERENCES alert_rules(rule_id),
    plant_id UUID NOT NULL REFERENCES plants(plant_id),
    user_id UUID NOT NULL REFERENCES users(user_id),
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    message TEXT NOT NULL,
    sensor_value DECIMAL(10,2),
    threshold DECIMAL(10,2),
    suggestion TEXT,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    acknowledged_by UUID REFERENCES users(user_id),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_alerts_plant ON alerts(plant_id);
CREATE INDEX idx_alerts_status ON alerts(status);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_occurred ON alerts(occurred_at DESC);
CREATE INDEX idx_alerts_user ON alerts(user_id);
```

### 4.3 时序数据存储策略

#### 4.3.1 数据分层存储

| 层级 | 保留时间 | 存储格式 | 查询用途 |
|------|----------|----------|----------|
| **热数据** | 0-7天 | 原始数据 | 实时监控、当前状态 |
| **温数据** | 7-90天 | 小时聚合 | 历史曲线、分析报表 |
| **冷数据** | 90天-1年 | 天聚合 | 长期趋势、月度统计 |
| **归档数据** | >1年 | 周聚合 | 历史存档、年度报表 |

#### 4.3.2 数据聚合策略

```sql
-- 实时聚合（5分钟）
CREATE MATERIALIZED VIEW sensor_data_5min AS
SELECT
    sensor_id,
    plant_id,
    sensor_type,
    time_bucket('5 minutes', recorded_at) AS bucket,
    AVG(value) as avg_value,
    MIN(value) as min_value,
    MAX(value) as max_value,
    COUNT(*) as count
FROM sensor_data
WHERE recorded_at > NOW() - INTERVAL '7 days'
GROUP BY sensor_id, plant_id, sensor_type, time_bucket('5 minutes', recorded_at);

-- 小时聚合
CREATE MATERIALIZED VIEW sensor_data_hour AS
SELECT
    sensor_id,
    plant_id,
    sensor_type,
    time_bucket('1 hour', recorded_at) AS bucket,
    AVG(value) as avg_value,
    MIN(value) as min_value,
    MAX(value) as max_value,
    COUNT(*) as count,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY value) as median_value
FROM sensor_data
WHERE recorded_at > NOW() - INTERVAL '90 days'
GROUP BY sensor_id, plant_id, sensor_type, time_bucket('1 hour', recorded_at);

-- 天聚合
CREATE MATERIALIZED VIEW sensor_data_day AS
SELECT
    sensor_id,
    plant_id,
    sensor_type,
    time_bucket('1 day', recorded_at) AS bucket,
    AVG(value) as avg_value,
    MIN(value) as min_value,
    MAX(value) as max_value,
    COUNT(*) as count,
    -- 计算各状态占比
    SUM(CASE WHEN status = 'optimal' THEN 1 ELSE 0 END)::DECIMAL / COUNT(*) * 100 as optimal_rate,
    SUM(CASE WHEN status = 'low' THEN 1 ELSE 0 END)::DECIMAL / COUNT(*) * 100 as low_rate,
    SUM(CASE WHEN status = 'high' THEN 1 ELSE 0 END)::DECIMAL / COUNT(*) * 100 as high_rate
FROM sensor_data
WHERE recorded_at > NOW() - INTERVAL '1 year'
GROUP BY sensor_id, plant_id, sensor_type, time_bucket('1 day', recorded_at);
```

### 4.4 索引设计

#### 4.4.1 复合索引设计

```sql
-- 植物列表查询（用户ID + 状态 + 创建时间）
CREATE INDEX idx_plants_user_status_created ON plants(user_id, status, created_at DESC);

-- 传感器数据查询（植物ID + 传感器类型 + 时间范围）
CREATE INDEX idx_sensor_data_plant_type_time ON sensor_data(plant_id, sensor_type, recorded_at DESC);

-- 灌溉任务查询（植物ID + 状态 + 计划时间）
CREATE INDEX idx_irrigation_tasks_plant_status_time ON irrigation_tasks(plant_id, status, scheduled_at);

-- 预警查询（用户ID + 状态 + 发生时间）
CREATE INDEX idx_alerts_user_status_time ON alerts(user_id, status, occurred_at DESC);

-- 施肥计划查询（植物ID + 状态 + 下次计划时间）
CREATE INDEX idx_fertilization_plans_plant_status_next ON fertilization_plans(plant_id, status, next_scheduled_at);
```

#### 4.4.2 部分索引

```sql
-- 只查询未删除的植物
CREATE INDEX idx_plants_active ON plants(user_id, created_at DESC) WHERE deleted_at IS NULL;

-- 只查询未超时的会话
CREATE INDEX idx_user_sessions_active ON user_sessions(user_id) WHERE expires_at > NOW();

-- 只查询活跃的灌溉规则
CREATE INDEX idx_irrigation_auto_rules_active ON irrigation_auto_rules(plant_id) WHERE enabled = true;

-- 只查询未解决的预警
CREATE INDEX idx_alerts_unresolved ON alerts(plant_id, occurred_at DESC) WHERE status != 'resolved';
```

---

## 5. MQTT消息队列设计

### 5.1 MQTT主题设计

#### 5.1.1 主题命名规范

```
格式：{scope}/{device_type}/{device_id}/{data_type}

示例：
- plants/sensor/sen_001/data          # 传感器数据上报
- plants/device/dev_001/control        # 设备控制指令
- plants/user/usr_abc123/broadcast     # 用户广播消息
```

#### 5.1.2 主题结构

| 主题层级 | 说明 | 示例 |
|----------|------|------|
| scope | 作用域 | plants |
| device_type | 设备类型 | sensor/device/user |
| device_id | 设备ID | sen_001/dev_001/usr_abc123 |
| data_type | 数据类型 | data/control/status/command |

#### 5.1.3 详细主题定义

**传感器数据上报主题：**
```
plants/sensor/{sensor_id}/data
plants/sensor/{sensor_id}/status
plants/sensor/{sensor_id}/batch
```

**设备控制主题：**
```
plants/device/{device_id}/control      # 下行：控制指令
plants/device/{device_id}/status       # 上行：设备状态
plants/device/{device_id}/response     # 上行：命令响应
```

**用户通知主题：**
```
plants/user/{user_id}/alert           # 预警推送
plants/user/{user_id}/notification     # 普通通知
plants/user/{user_id}/command          # 透传指令
```

**设备发现主题：**
```
plants/discovery/announce             # 设备上报（上线）
plants/discovery/goodbye              # 设备离开（离线）
```

### 5.2 消息格式定义

#### 5.2.1 传感器数据上报消息

```json
{
  "topic": "plants/sensor/sen_001/data",
  "messageId": "msg_abc123",
  "timestamp": "2026-03-30T10:00:00.000Z",
  "payload": {
    "sensorId": "sen_001",
    "sensorType": "soil_moisture",
    "plantId": "plt_abc123",
    "value": 45,
    "unit": "%",
    "status": "optimal",
    "batteryLevel": 85,
    "signalStrength": -45
  }
}
```

#### 5.2.2 设备控制指令消息

```json
{
  "topic": "plants/device/dev_001/control",
  "messageId": "msg_def456",
  "timestamp": "2026-03-30T10:00:00.000Z",
  "payload": {
    "commandId": "cmd_001",
    "command": "irrigate",
    "parameters": {
      "waterAmount": 150,
      "duration": 180
    },
    "expectResponse": true,
    "timeout": 30
  }
}
```

#### 5.2.3 设备状态上报消息

```json
{
  "topic": "plants/device/dev_001/status",
  "messageId": "msg_ghi789",
  "timestamp": "2026-03-30T10:00:00.000Z",
  "payload": {
    "deviceId": "dev_001",
    "deviceType": "irrigation",
    "status": "running",
    "isOnline": true,
    "batteryLevel": null,
    "signalStrength": -40,
    "currentOperation": {
      "type": "irrigate",
      "startedAt": "2026-03-30T10:00:15.000Z",
      "waterAmount": 75
    },
    "errorCode": null,
    "errorMessage": null
  }
}
```

#### 5.2.4 设备命令响应消息

```json
{
  "topic": "plants/device/dev_001/response",
  "messageId": "msg_jkl012",
  "timestamp": "2026-03-30T10:03:15.000Z",
  "payload": {
    "commandId": "cmd_001",
    "status": "success",
    "result": {
      "actualWaterAmount": 148,
      "duration": 185,
      "soilMoistureBefore": 32,
      "soilMoistureAfter": 58
    },
    "errorCode": null,
    "errorMessage": null
  }
}
```

#### 5.2.5 预警推送消息

```json
{
  "topic": "plants/user/usr_abc123/alert",
  "messageId": "msg_mno345",
  "timestamp": "2026-03-30T10:00:00.000Z",
  "payload": {
    "alertId": "alt_001",
    "alertType": "soil_moisture_low",
    "severity": "critical",
    "plantId": "plt_abc123",
    "plantName": "客厅龟背竹",
    "message": "土壤湿度过低，当前值18%，低于阈值25%",
    "sensorValue": 18,
    "threshold": 25,
    "suggestion": "建议立即浇水150ml",
    "quickActions": [
      {
        "actionType": "irrigate",
        "label": "一键浇水"
      }
    ],
    "occurredAt": "2026-03-30T09:55:00.000Z"
  }
}
```

### 5.3 QoS策略设计

| 消息类型 | QoS级别 | 说明 | 重试策略 |
|----------|---------|------|----------|
| 传感器数据上报 | QoS 0 | 丢失可接受，频率高 | 不重试 |
| 设备状态上报 | QoS 1 | 至少一次送达 | 客户端重试 |
| 设备控制指令 | QoS 2 | 恰好一次送达 | 服务端确认 |
| 预警推送 | QoS 1 | 必须送达 | 服务端重试 |
| 命令响应 | QoS 1 | 必须送达 | 客户端重试 |

### 5.4 消息队列架构

```
                                    +------------------+
                                    |   MQTT Broker    |
                                    |   (EMQX Cluster) |
                                    +------------------+
                                           |
              +----------------------------+----------------------------+
              |                            |                            |
   +----------v----------+       +---------v----------+       +----------v----------+
   |   Sensor Gateway    |       |  Device Gateway   |       |   Notification     |
   |   (数据接收服务)     |       |   (设备控制服务)   |       |   Gateway          |
   +---------------------+       +------------------+       +-------------------+
              |                            |                            |
              v                            v                            v
   +---------------------+       +------------------+       +-------------------+
   |  Data Processing    |       |  Command Handler |       |  Push Service     |
   |  (数据处理服务)      |       |   (指令处理服务)   |       |  (推送服务)        |
   +---------------------+       +------------------+       +-------------------+
              |                            |                            |
              v                            v                            v
   +---------------------+       +------------------+       +-------------------+
   |    TimescaleDB      |       |   PostgreSQL     |       |   Redis/FCM/APNs |
   |  (时序数据库)        |       |   (关系数据库)    |       |   (缓存/推送)      |
   +---------------------+       +------------------+       +-------------------+
```

### 5.5 MQTT保留消息

| 主题 | 保留策略 | 说明 |
|------|----------|------|
| `plants/device/{device_id}/status` | 保留最后一条 | 设备最新状态 |
| `plants/sensor/{sensor_id}/status` | 保留最后一条 | 传感器最新状态 |
| `plants/sensor/{sensor_id}/latest` | 保留最后一条 | 传感器最新数据 |

---

## 附录

### A. API响应码速查表

| 场景 | HTTP状态码 | 业务错误码 |
|------|------------|------------|
| 成功 | 200 | 0 |
| 创建成功 | 201 | 0 |
| 删除成功 | 204 | 0 |
| 参数错误 | 400 | 1000-1999 |
| 未认证 | 401 | 1000 |
| 权限不足 | 403 | 1000 |
| 资源不存在 | 404 | 3000-3999 |
| 业务规则错误 | 422 | 3000-3999 |
| 服务器错误 | 500 | 2000-2999 |
| 设备离线 | 503 | 4000-4999 |

### B. 传感器类型枚举

| 类型 | 单位 | 说明 |
|------|------|------|
| soil_moisture | % | 土壤湿度 |
| temperature | °C | 环境温度 |
| humidity | % | 环境湿度 |
| light | lux | 光照强度 |
| co2 | ppm | 二氧化碳浓度 |
| soil_ec | dS/m | 土壤电导率 |
| soil_ph | pH | 土壤酸碱度 |

### C. 设备类型枚举

| 类型 | 说明 |
|------|------|
| irrigation | 灌溉设备 |
| fertilizer | 施肥设备 |
| sensor | 传感器设备 |
| hub | 数据集中器 |

---

**文档结束**

*本文档为知花人技术团队内部使用，未经授权不得外传。*
