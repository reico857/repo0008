# 报表血缘影响评估 API

数据平台在指标口径或数据集字段变更时，自动计算受影响报表、业务域、负责人和发布风险，帮助数据团队安排变更窗口。

## 技术栈

- Node.js + Fastify + TypeScript
- SQLite (better-sqlite3)
- Zod 参数校验

## 项目结构

```
.
├── src/
│   ├── main.ts                  # 应用入口
│   ├── config/                  # 配置
│   ├── db/                      # 数据库连接、迁移
│   ├── models/                  # 数据模型（类型定义）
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
│   └── http/                    # HTTP 请求示例
├── scripts/                     # 脚本（初始化、重置、curl 示例）
├── package.json
├── tsconfig.json
└── README.md
```

## 安装依赖

```bash
npm install
```

## 工程化与代码质量

本项目配备了基础的质量门禁，确保团队协作的代码稳定性。

### 类型检查

```bash
npm run typecheck
```
使用 TypeScript 进行静态类型检查。

### 测试环境

项目使用 Vitest 进行单元与集成测试。测试时数据库路径被自动隔离（使用 SQLite 的 `:memory:` 内存数据库），不会污染本地开发环境的数据。

```bash
# 运行所有测试
npm run test

# 监听模式运行测试（开发用）
npm run test:watch
```

### 持续集成 (CI)

本项目配置了 GitHub Actions (`.github/workflows/ci.yml`)，每次提交或创建 Pull Request 时，将自动运行：
1. `npm run typecheck` 检查类型错误
2. `npm run test` 跑通核心业务回归测试
3. `npm run db:init` (DB_PATH=./data/smoke.sqlite) 验证数据库初始化脚本（Smoke Test）

可以在本地通过运行以下命令模拟 CI 的检查：
```bash
npm run ci
```

## 初始化 SQLite 数据库 (开发环境)

```bash
npm run db:init
```

这会创建 SQLite 数据库文件（默认位于 `./data/lineage.sqlite`）并插入种子数据。

## 启动开发服务器

```bash
npm run dev
```

服务默认运行在 `http://localhost:3000`。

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
