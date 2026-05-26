# 报表血缘影响评估 API

数据平台在指标口径或数据集字段变更时，自动计算受影响报表、业务域、负责人和发布风险，帮助数据团队安排变更窗口。

## 技术栈

- Node.js + Fastify + TypeScript
- SQLite (better-sqlite3)
- Zod 参数校验
- Vitest (测试框架)

## 项目结构

```
.
├── src/
│   ├── main.ts                  # 应用入口
│   ├── config/                  # 配置
│   ├── db/                      # 数据库连接、迁移
│   ├── repositories/            # 数据访问层
│   ├── services/                # 业务逻辑层
│   ├── controllers/             # 请求处理层
│   ├── routes/                  # 路由注册
│   ├── schemas/                 # 请求/响应校验
│   ├── seed/                    # 种子数据
│   ├── utils/                   # 工具函数
│   └── types/                   # 全局类型
├── tests/
│   ├── unit/                    # 单元测试
│   ├── integration/             # 集成测试
│   ├── http/                    # HTTP 请求示例
│   └── setup.ts                 # 测试环境设置
├── scripts/                     # 脚本（初始化、重置、curl 示例）
├── .github/
│   └── workflows/
│       └── ci.yml               # GitHub Actions CI 配置
├── .env.example                 # 环境变量模板
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量（可选）

```bash
cp .env.example .env
# 编辑 .env 文件修改配置
```

### 3. 初始化数据库

```bash
npm run db:init
```

这会创建 SQLite 数据库文件并插入种子数据。

### 4. 启动开发服务器

```bash
npm run dev
```

服务默认运行在 `http://localhost:3000`。

## 开发指南

### 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器（热重载） |
| `npm run build` | 构建 TypeScript 代码 |
| `npm start` | 启动生产服务器 |
| `npm run typecheck` | 运行 TypeScript 类型检查 |
| `npm test` | 运行所有测试 |
| `npm run test:unit` | 只运行单元测试 |
| `npm run test:integration` | 只运行集成测试 |
| `npm run test:watch` | 启动测试监听模式 |
| `npm run test:coverage` | 运行测试并生成覆盖率报告 |
| `npm run db:init` | 初始化数据库（建表 + 种子数据） |
| `npm run db:seed` | 仅填充种子数据 |
| `npm run db:reset` | 重置数据库（删除 + 重建 + 种子数据） |
| `npm run db:smoke` | 运行数据库初始化冒烟测试 |
| `npm run ci` | 运行完整 CI 流程（类型检查 + 冒烟测试 + 覆盖率） |
| `npm run clean` | 清理构建产物和覆盖率报告 |

### 质量门禁

提交代码前建议运行完整的 CI 检查：

```bash
npm run ci
```

这会依次执行：
1. 清理旧的构建产物
2. TypeScript 类型检查
3. 数据库初始化冒烟测试
4. 完整测试套件 + 覆盖率报告

### 测试环境说明

- 开发环境使用 `data/lineage.sqlite`
- 测试环境使用 `data/test.sqlite`（自动隔离）
- 测试前会自动重置测试数据库，避免污染
- CI 中会自动创建 `data` 目录

### 环境变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `PORT` | `3000` | 服务端口 |
| `HOST` | `0.0.0.0` | 服务监听地址 |
| `DB_PATH` | `./data/lineage.sqlite` | 数据库文件路径 |
| `LOG_LEVEL` | `info` | 日志级别 (trace/debug/info/warn/error) |
| `NODE_ENV` | `development` | 运行环境 |

## 重置数据库

```bash
npm run db:reset
```

## 核心 API 入口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查 |
| GET/POST/PATCH/DELETE | `/metrics` | 指标定义管理 |
| GET/POST/PATCH/DELETE | `/datasets` | 数据集字段管理 |
| GET/POST/PATCH/DELETE | `/reports` | 报表管理 |
| GET/POST/DELETE | `/lineage` | 血缘边维护 |
| GET | `/lineage/downstream/:type/:id` | 下游血缘 |
| GET | `/lineage/upstream/:type/:id` | 上游血缘 |
| GET | `/lineage/graph/:type/:id` | 影响图谱 |
| GET/POST/PATCH/DELETE | `/changes` | 变更申请 |
| POST | `/impact/scan` | 影响范围扫描 |
| GET | `/impact/:changeId/results` | 影响结果 |
| GET | `/impact/:changeId/risk-score` | 风险评分 |
| GET/POST/PATCH/DELETE | `/confirmations` | 确认状态记录 |

## curl 示例

```bash
# 健康检查
curl http://localhost:3000/health

# 扫描影响
 curl -X POST http://localhost:3000/impact/scan \
   -H "Content-Type: application/json" \
   -d '{"changeRequestId":1,"maxDepth":5}'

# 获取风险评分
curl http://localhost:3000/impact/1/risk-score

# 更新确认状态
curl -X PATCH http://localhost:3000/confirmations/1 \
  -H "Content-Type: application/json" \
  -d '{"confirmed":true,"comment":"已确认"}'
```

更完整的示例请查看 `scripts/curl-examples.sh` 或 `tests/http/examples.http`。

## 种子数据说明

种子数据包含：
- 15 条指标定义（metric_definition）
- 20 条数据集字段（dataset_field）
- 10 张报表（dashboard_report）
- 40 条血缘边（lineage_edge）
- 3 条变更申请（change_request）

数据覆盖电商、供应链、用户增长、商业化等业务域，包含核心、内部、测试三种优先级。

## 领域规则

- 血缘深度越深，影响范围越大
- 核心报表权重大于内部测试报表
- 字段删除比字段重命名风险更高
- 负责人未确认时不能标记低风险
