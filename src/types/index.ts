export type LineageEntityType = 'metric' | 'dataset' | 'report';
export type LineageDirection = 'upstream' | 'downstream' | 'both';
export type LineageEdgeType = 'depends_on' | 'derives_from' | 'contains';
export type LineagePriority = 'core' | 'internal' | 'test';

export interface MetricDefinition {
  id: number;
  name: string;
  businessDomain: string;
  description: string;
  formula: string;
  owner: string;
  priority: LineagePriority;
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
  priority: LineagePriority;
  status: 'active' | 'archived' | 'draft';
  createdAt: string;
  updatedAt: string;
}

export interface LineageEdge {
  id: number;
  sourceType: LineageEntityType;
  sourceId: number;
  targetType: LineageEntityType;
  targetId: number;
  edgeType: LineageEdgeType;
  depth: number;
  createdAt: string;
}

export interface LineageGraphNode {
  id: number;
  type: LineageEntityType;
  name: string;
  depth: number;
  owner: string;
  priority?: LineagePriority;
}

export interface LineageGraphEdge {
  sourceType: LineageEntityType;
  sourceId: number;
  targetType: LineageEntityType;
  targetId: number;
  edgeType: LineageEdgeType;
}

export interface LineageTraversalEntry {
  key: string;
  depth: number;
  path: string;
}

export interface LineageGraphResult {
  nodes: LineageGraphNode[];
  edges: LineageGraphEdge[];
  startNode: LineageGraphNode;
  direction: LineageDirection;
  maxDepth: number | null;
  truncated: boolean;
  cycleDetected: boolean;
  data: LineageTraversalEntry[];
}

export interface ChangeRequest {
  id: number;
  changeType: 'metric_update' | 'field_rename' | 'field_delete' | 'formula_change';
  targetType: LineageEntityType;
  targetId: number;
  description: string;
  requester: string;
  status: 'pending' | 'scanning' | 'reviewing' | 'confirmed' | 'rejected';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  createdAt: string;
  updatedAt: string;
}

export interface OwnerConfirmation {
  id: number;
  changeRequestId: number;
  ownerType: LineageEntityType;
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
  affectedType: LineageEntityType;
  affectedId: number;
  affectedName: string;
  impactDepth: number;
  impactPath: string;
  riskScore: number;
  createdAt: string;
}

export type PriorityWeight = Record<string, number>;
