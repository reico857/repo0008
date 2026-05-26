# 报表血缘影响评估 API

数据平台在指标口径或数据集字段变更时，自动计算受影响报表、业务域、负责人和发布风险，帮助数据团队安排变更窗口。

## 技术栈

- Node.js + Fastify + TypeScript
- SQLite (better-sqlite3)
- Vitest
- Zod 参数校验

## 项目结构

```text
.
├── scripts/                     # 数据库脚本
├── src/
│   ├── app.ts                   # Fastify app 工厂
│   ├── main.ts                  # 服务入口
│   ├── config/                  # 配置读取
│   ├── db/                      # 数据库连接、迁移、初始化
│   ├── repositories/            # 数据访问层
│   ├── services/                # 业务逻辑层
│   ├── controllers/             # 请求处理层
│   ├── routes/                  # 路由注册
│   ├── schemas/                 # 请求校验
│   ├── seed/                    # 种子数据
│   ├── utils/                   # 工具函数
│   └── types/                   # 类型定义
├── tests/
│   ├── integration/             # API 集成测试
│   ├── setup/                   # 测试环境初始化
│   ├── smoke/                   # 工程 smoke test
│   ├── support/                 # 测试辅助工具
│   ├── unit/                    # 单元测试
│   └── http/                    # HTTP 请求示例
├── .github/workflows/           # CI 配置
├── package.json
├── tsconfig.json
└── tsconfig.build.json
```

## 快速开始

```bash
npm install
npm run db:init
npm run dev
```

服务默认运行在 `http://localhost:3000`。

## 常用脚本

- `npm run db:init`：初始化当前 `DB_PATH` 对应的数据库，并写入种子数据
- `npm run db:reset`：删除并重建当前 `DB_PATH` 对应的数据库，再写入种子数据
- `npm run db:seed`：补齐迁移并写入种子数据
- `npm run typecheck`：检查 `src`、`tests`、`scripts` 的 TypeScript 类型
- `npm run test`：顺序执行单元、集成、smoke test
- `npm run check`：执行类型检查和全部测试，适合作为提交前检查与 CI 入口

## 数据库路径与环境变量

- 默认开发库：`./data/lineage.sqlite`
- 默认测试库：`./data/test/lineage.test.sqlite`
- 所有相对路径都会基于仓库根目录解析成绝对路径，减少脚本执行位置不同导致的漂移
- 测试运行时会自动设置 `NODE_ENV=test`，并为每个测试套件分配独立数据库文件，避免与开发库互相污染
- 如需切换数据库，可直接覆盖 `DB_PATH`

```bash
DB_PATH=./data/local-demo.sqlite npm run db:init
DB_PATH=./data/local-demo.sqlite npm run dev
```

## 质量门禁

最小质量门禁由以下几部分组成：

1. 依赖安装：`npm install`
2. 类型检查：`npm run typecheck`
3. 单元与集成测试：`npm run test`
4. 数据库初始化 smoke test：包含在 `npm run test` 中，会直接执行 `scripts/init-db.ts`

本地提交前推荐运行：

```bash
npm run check
```

## CI 策略

仓库内提供了最小化 GitHub Actions 流程：

1. 安装依赖
2. 执行 `npm run check`

这样可以稳定覆盖类型问题、核心 API 回归和数据库初始化脚本可用性，不引入额外基础设施。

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
curl http://localhost:3000/health

curl -X POST http://localhost:3000/impact/scan \
  -H "Content-Type: application/json" \
  -d '{"changeRequestId":1,"maxDepth":5}'

curl http://localhost:3000/impact/1/risk-score

curl -X PATCH http://localhost:3000/confirmations/1 \
  -H "Content-Type: application/json" \
  -d '{"confirmed":true,"comment":"已确认"}'
```

更完整的示例请查看 `scripts/curl-examples.sh` 或 `tests/http/examples.http`。
