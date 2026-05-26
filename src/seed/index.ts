import { Database } from 'better-sqlite3';

export function seedDatabase(db: Database) {
  const metricStmt = db.prepare(
    'INSERT OR IGNORE INTO metric_definition (id, name, business_domain, description, formula, owner, priority) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const metrics = [
    [1, 'GMV', '电商', '商品交易总额', 'SUM(order_amount)', 'zhangsan', 'core'],
    [2, '订单转化率', '电商', '支付订单数/访问UV', 'paid_orders/visit_uv', 'zhangsan', 'core'],
    [3, '客单价', '电商', 'GMV/支付订单数', 'gmv/paid_orders', 'lisi', 'core'],
    [4, '退款率', '电商', '退款订单数/总订单数', 'refund_orders/total_orders', 'wangwu', 'internal'],
    [5, '库存周转天数', '供应链', '平均库存/日均销量', 'avg_inventory/daily_sales', 'zhaoliu', 'core'],
    [6, '缺货率', '供应链', '缺货SKU数/总SKU数', 'out_of_stock_skus/total_skus', 'zhaoliu', 'internal'],
    [7, '物流时效', '供应链', '签收时间-发货时间', 'avg(delivery_time)', 'sunba', 'core'],
    [8, 'DAU', '用户增长', '日活跃用户数', 'COUNT(DISTINCT user_id)', 'zhangsan', 'core'],
    [9, '新增用户', '用户增长', '当日新注册用户数', 'COUNT(new_user_id)', 'lisi', 'core'],
    [10, '留存率', '用户增长', '次日仍活跃用户数/新增用户数', 'retained_users/new_users', 'wangwu', 'internal'],
    [11, 'CAC', '用户增长', '获客成本', 'marketing_cost/new_users', 'lisi', 'internal'],
    [12, 'LTV', '用户增长', '用户生命周期价值', 'SUM(revenue_per_user)', 'zhangsan', 'core'],
    [13, '广告ROI', '商业化', '广告收入/广告成本', 'ad_revenue/ad_cost', 'zhaoliu', 'core'],
    [14, 'CPM', '商业化', '千次展示成本', 'ad_cost/impressions*1000', 'sunba', 'internal'],
    [15, '点击率', '商业化', '点击数/展示数', 'clicks/impressions', 'wangwu', 'test'],
  ];
  for (const m of metrics) metricStmt.run(...m);

  const datasetStmt = db.prepare(
    'INSERT OR IGNORE INTO dataset_field (id, dataset_name, field_name, field_type, description, owner, is_primary_key) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const datasets = [
    [1, 'orders', 'order_id', 'STRING', '订单唯一标识', 'zhangsan', 1],
    [2, 'orders', 'user_id', 'STRING', '用户唯一标识', 'zhangsan', 0],
    [3, 'orders', 'order_amount', 'DECIMAL', '订单金额', 'zhangsan', 0],
    [4, 'orders', 'create_time', 'TIMESTAMP', '订单创建时间', 'lisi', 0],
    [5, 'orders', 'pay_time', 'TIMESTAMP', '订单支付时间', 'lisi', 0],
    [6, 'users', 'user_id', 'STRING', '用户唯一标识', 'wangwu', 1],
    [7, 'users', 'register_time', 'TIMESTAMP', '注册时间', 'wangwu', 0],
    [8, 'users', 'channel', 'STRING', '注册渠道', 'lisi', 0],
    [9, 'products', 'sku_id', 'STRING', 'SKU唯一标识', 'zhaoliu', 1],
    [10, 'products', 'category_id', 'STRING', '类目ID', 'zhaoliu', 0],
    [11, 'products', 'price', 'DECIMAL', '商品价格', 'zhaoliu', 0],
    [12, 'inventory', 'sku_id', 'STRING', 'SKU唯一标识', 'sunba', 1],
    [13, 'inventory', 'warehouse_id', 'STRING', '仓库ID', 'sunba', 0],
    [14, 'inventory', 'stock_qty', 'INT', '库存数量', 'sunba', 0],
    [15, 'ads', 'ad_id', 'STRING', '广告计划ID', 'wangwu', 1],
    [16, 'ads', 'impressions', 'INT', '曝光量', 'wangwu', 0],
    [17, 'ads', 'clicks', 'INT', '点击量', 'wangwu', 0],
    [18, 'ads', 'cost', 'DECIMAL', '花费', 'zhaoliu', 0],
    [19, 'logistics', 'waybill_no', 'STRING', '运单号', 'sunba', 1],
    [20, 'logistics', 'deliver_time', 'TIMESTAMP', '发货时间', 'sunba', 0],
  ];
  for (const d of datasets) datasetStmt.run(...d);

  const reportStmt = db.prepare(
    'INSERT OR IGNORE INTO dashboard_report (id, name, business_domain, owner, priority, status) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const reports = [
    [1, '电商大盘日报', '电商', 'zhangsan', 'core', 'active'],
    [2, '供应链周报', '供应链', 'zhaoliu', 'core', 'active'],
    [3, '用户增长月报', '用户增长', 'lisi', 'core', 'active'],
    [4, '商业化收入看板', '商业化', 'wangwu', 'core', 'active'],
    [5, '运营活动效果分析', '电商', 'zhangsan', 'internal', 'active'],
    [6, '库存预警看板', '供应链', 'sunba', 'internal', 'active'],
    [7, '渠道质量分析', '用户增长', 'lisi', 'internal', 'active'],
    [8, '广告投放日报', '商业化', 'zhaoliu', 'internal', 'active'],
    [9, '测试报表-转化率', '电商', 'wangwu', 'test', 'draft'],
    [10, '测试报表-留存', '用户增长', 'wangwu', 'test', 'draft'],
  ];
  for (const r of reports) reportStmt.run(...r);

  const edgeStmt = db.prepare(
    'INSERT OR IGNORE INTO lineage_edge (id, source_type, source_id, target_type, target_id, edge_type, depth) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const edges = [
    [1, 'dataset', 3, 'metric', 1, 'derives_from', 1],
    [2, 'dataset', 2, 'metric', 2, 'derives_from', 1],
    [3, 'metric', 1, 'metric', 3, 'derives_from', 1],
    [4, 'metric', 2, 'metric', 4, 'derives_from', 1],
    [5, 'dataset', 14, 'metric', 5, 'derives_from', 1],
    [6, 'dataset', 14, 'metric', 6, 'derives_from', 1],
    [7, 'dataset', 20, 'metric', 7, 'derives_from', 1],
    [8, 'dataset', 6, 'metric', 8, 'derives_from', 1],
    [9, 'dataset', 6, 'metric', 9, 'derives_from', 1],
    [10, 'dataset', 7, 'metric', 10, 'derives_from', 1],
    [11, 'dataset', 8, 'metric', 11, 'derives_from', 1],
    [12, 'dataset', 3, 'metric', 12, 'derives_from', 1],
    [13, 'dataset', 16, 'metric', 13, 'derives_from', 1],
    [14, 'dataset', 16, 'metric', 14, 'derives_from', 1],
    [15, 'dataset', 17, 'metric', 15, 'derives_from', 1],
    [16, 'metric', 1, 'report', 1, 'contains', 1],
    [17, 'metric', 2, 'report', 1, 'contains', 1],
    [18, 'metric', 3, 'report', 1, 'contains', 1],
    [19, 'metric', 5, 'report', 2, 'contains', 1],
    [20, 'metric', 6, 'report', 2, 'contains', 1],
    [21, 'metric', 7, 'report', 2, 'contains', 1],
    [22, 'metric', 8, 'report', 3, 'contains', 1],
    [23, 'metric', 9, 'report', 3, 'contains', 1],
    [24, 'metric', 10, 'report', 3, 'contains', 1],
    [25, 'metric', 11, 'report', 3, 'contains', 1],
    [26, 'metric', 13, 'report', 4, 'contains', 1],
    [27, 'metric', 14, 'report', 4, 'contains', 1],
    [28, 'metric', 15, 'report', 4, 'contains', 1],
    [29, 'metric', 1, 'report', 5, 'contains', 1],
    [30, 'metric', 4, 'report', 5, 'contains', 1],
    [31, 'metric', 5, 'report', 6, 'contains', 1],
    [32, 'metric', 6, 'report', 6, 'contains', 1],
    [33, 'metric', 9, 'report', 7, 'contains', 1],
    [34, 'metric', 11, 'report', 7, 'contains', 1],
    [35, 'metric', 13, 'report', 8, 'contains', 1],
    [36, 'metric', 15, 'report', 9, 'contains', 1],
    [37, 'metric', 10, 'report', 10, 'contains', 1],
    [38, 'dataset', 3, 'report', 1, 'depends_on', 2],
    [39, 'dataset', 3, 'report', 5, 'depends_on', 2],
    [40, 'metric', 1, 'report', 5, 'depends_on', 2],
  ];
  for (const e of edges) edgeStmt.run(...e);

  const changeStmt = db.prepare(
    'INSERT OR IGNORE INTO change_request (id, change_type, target_type, target_id, description, requester, status, risk_level) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const changes = [
    [1, 'field_rename', 'dataset', 3, '订单金额字段从order_amount重命名为order_amt', 'lisi', 'pending', 'medium'],
    [2, 'field_delete', 'dataset', 14, '删除库存数量字段stock_qty', 'sunba', 'pending', 'high'],
    [3, 'formula_change', 'metric', 1, 'GMV公式增加优惠券抵扣逻辑', 'zhangsan', 'pending', 'high'],
  ];
  for (const c of changes) changeStmt.run(...c);
}
