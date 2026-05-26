import { describe, it, expect } from 'vitest';
import {
  mapChangeRequest,
  mapLineageEdge,
  mapImpactResult,
  mapOwnerConfirmation,
  mapMetricDefinition,
  mapDatasetField,
  mapDashboardReport,
  mapMetricVersion,
} from '../../src/db/row-mapper';
import {
  ChangeRequestRow,
  LineageEdgeRow,
  ImpactResultRow,
  OwnerConfirmationRow,
  MetricDefinitionRow,
  DatasetFieldRow,
  DashboardReportRow,
  MetricVersionRow,
} from '../../src/types/db-rows';

describe('Row Mapper', () => {
  it('maps ChangeRequestRow to ChangeRequest (snake_case -> camelCase)', () => {
    const row: ChangeRequestRow = {
      id: 1,
      change_type: 'field_rename',
      target_type: 'dataset',
      target_id: 5,
      description: 'rename field',
      requester: 'tester',
      status: 'pending',
      risk_level: 'medium',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-02T00:00:00Z',
    };
    const model = mapChangeRequest(row);
    expect(model.id).toBe(1);
    expect(model.changeType).toBe('field_rename');
    expect(model.targetType).toBe('dataset');
    expect(model.targetId).toBe(5);
    expect(model.riskLevel).toBe('medium');
    expect(model.createdAt).toBe('2024-01-01T00:00:00Z');
    expect(model.updatedAt).toBe('2024-01-02T00:00:00Z');
    expect((model as any).change_type).toBeUndefined();
    expect((model as any).target_type).toBeUndefined();
    expect((model as any).risk_level).toBeUndefined();
  });

  it('maps LineageEdgeRow to LineageEdge', () => {
    const row: LineageEdgeRow = {
      id: 1,
      source_type: 'metric',
      source_id: 10,
      target_type: 'report',
      target_id: 20,
      edge_type: 'contains',
      depth: 2,
      created_at: '2024-01-01T00:00:00Z',
    };
    const model = mapLineageEdge(row);
    expect(model.sourceType).toBe('metric');
    expect(model.targetType).toBe('report');
    expect(model.edgeType).toBe('contains');
    expect(model.depth).toBe(2);
  });

  it('maps ImpactResultRow to ImpactResult', () => {
    const row: ImpactResultRow = {
      id: 1,
      change_request_id: 10,
      affected_type: 'report',
      affected_id: 5,
      affected_name: 'GMV日报',
      impact_depth: 3,
      impact_path: 'dataset:1 -> metric:1 -> report:1',
      risk_score: 75.5,
      created_at: '2024-01-01T00:00:00Z',
    };
    const model = mapImpactResult(row);
    expect(model.changeRequestId).toBe(10);
    expect(model.affectedType).toBe('report');
    expect(model.affectedName).toBe('GMV日报');
    expect(model.impactDepth).toBe(3);
    expect(model.riskScore).toBe(75.5);
  });

  it('maps OwnerConfirmationRow to OwnerConfirmation (confirmed: number -> boolean)', () => {
    const rowTrue: OwnerConfirmationRow = {
      id: 1,
      change_request_id: 10,
      owner_type: 'metric',
      owner_id: 3,
      owner_name: 'tester',
      confirmed: 1,
      confirmed_at: '2024-01-01T00:00:00Z',
      comment: 'ok',
      created_at: '2024-01-01T00:00:00Z',
    };
    const modelTrue = mapOwnerConfirmation(rowTrue);
    expect(modelTrue.confirmed).toBe(true);

    const rowFalse: OwnerConfirmationRow = {
      id: 2,
      change_request_id: 10,
      owner_type: 'dataset',
      owner_id: 3,
      owner_name: 'tester',
      confirmed: 0,
      confirmed_at: null,
      comment: null,
      created_at: '2024-01-01T00:00:00Z',
    };
    const modelFalse = mapOwnerConfirmation(rowFalse);
    expect(modelFalse.confirmed).toBe(false);
  });

  it('maps MetricDefinitionRow to MetricDefinition', () => {
    const row: MetricDefinitionRow = {
      id: 1,
      name: 'GMV',
      business_domain: '电商',
      description: '商品交易总额',
      formula: 'SUM(order_amount)',
      owner: 'zhangsan',
      priority: 'core',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };
    const model = mapMetricDefinition(row);
    expect(model.name).toBe('GMV');
    expect(model.businessDomain).toBe('电商');
    expect(model.priority).toBe('core');
  });

  it('maps DatasetFieldRow to DatasetField (is_primary_key: number -> boolean)', () => {
    const row: DatasetFieldRow = {
      id: 1,
      dataset_name: 'orders',
      field_name: 'order_id',
      field_type: 'STRING',
      description: '主键',
      owner: 'tester',
      is_primary_key: 1,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };
    const model = mapDatasetField(row);
    expect(model.datasetName).toBe('orders');
    expect(model.fieldName).toBe('order_id');
    expect(model.isPrimaryKey).toBe(true);
  });

  it('maps DashboardReportRow to DashboardReport', () => {
    const row: DashboardReportRow = {
      id: 1,
      name: '电商大盘日报',
      business_domain: '电商',
      owner: 'zhangsan',
      priority: 'core',
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };
    const model = mapDashboardReport(row);
    expect(model.name).toBe('电商大盘日报');
    expect(model.businessDomain).toBe('电商');
    expect(model.status).toBe('active');
  });

  it('maps MetricVersionRow to MetricVersion', () => {
    const row: MetricVersionRow = {
      id: 1,
      metric_id: 10,
      version: 'v2.0',
      formula: 'SUM(a) + SUM(b)',
      change_log: '更新公式',
      created_at: '2024-01-01T00:00:00Z',
    };
    const model = mapMetricVersion(row);
    expect(model.metricId).toBe(10);
    expect(model.version).toBe('v2.0');
    expect(model.changeLog).toBe('更新公式');
  });
});