export type EntityType = 'metric' | 'dataset' | 'report';
export type Priority = 'core' | 'internal' | 'test';
export type ReportStatus = 'active' | 'archived' | 'draft';
export type ChangeType = 'metric_update' | 'field_rename' | 'field_delete' | 'formula_change';
export type ChangeStatus = 'pending' | 'scanning' | 'reviewing' | 'confirmed' | 'rejected';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type LineageEdgeType = 'depends_on' | 'derives_from' | 'contains';

export interface MetricDefinition {
  id: number;
  name: string;
  businessDomain: string;
  description: string;
  formula: string;
  owner: string;
  priority: Priority;
  createdAt: string;
  updatedAt: string;
}

export interface MetricVersion {
  id: number;
  metricId: number;
  version: string;
  formula: string;
  changeLog: string;
  createdAt: string;
}

export interface DatasetField {
  id: number;
  datasetName: string;
  fieldName: string;
  fieldType: string;
  description: string;
  owner: string;
  isPrimaryKey: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardReport {
  id: number;
  name: string;
  businessDomain: string;
  owner: string;
  priority: Priority;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LineageEdge {
  id: number;
  sourceType: EntityType;
  sourceId: number;
  targetType: EntityType;
  targetId: number;
  edgeType: LineageEdgeType;
  depth: number;
  createdAt: string;
}

export interface ChangeRequest {
  id: number;
  changeType: ChangeType;
  targetType: EntityType;
  targetId: number;
  description: string;
  requester: string;
  status: ChangeStatus;
  riskLevel: RiskLevel;
  createdAt: string;
  updatedAt: string;
}

export interface OwnerConfirmation {
  id: number;
  changeRequestId: number;
  ownerType: EntityType;
  ownerId: number;
  ownerName: string;
  confirmed: boolean;
  confirmedAt: string | null;
  comment: string | null;
  createdAt: string;
}

export interface ImpactResult {
  id: number;
  changeRequestId: number;
  affectedType: EntityType;
  affectedId: number;
  affectedName: string;
  impactDepth: number;
  impactPath: string;
  riskScore: number;
  createdAt: string;
}

export interface ImpactStats {
  total: number;
  metrics: number;
  datasets: number;
  reports: number;
  maxDepth: number;
}

export interface RiskFactor {
  factor: string;
  weight: number;
  score: number;
}

export interface RiskScoreSummary {
  changeRequestId: number;
  riskLevel: RiskLevel;
  riskScore: number;
  factors: RiskFactor[];
  confirmedCount: number;
  totalConfirmations: number;
}

export interface ImpactScanSummary {
  changeRequestId: number;
  scannedAt: string;
  totalAffected: number;
  metricsAffected: number;
  datasetsAffected: number;
  reportsAffected: number;
  maxDepthReached: number;
  results: ImpactResult[];
}

export interface ResolvedEntity {
  type: EntityType;
  id: number;
  displayName: string;
  ownerName: string;
  priority: Priority;
}

export type PriorityWeight = Record<string, number>;
