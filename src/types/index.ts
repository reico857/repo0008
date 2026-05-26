export interface MetricDefinition {
  id: number;
  name: string;
  businessDomain: string;
  description: string;
  formula: string;
  owner: string;
  priority: 'core' | 'internal' | 'test';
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
  priority: 'core' | 'internal' | 'test';
  status: 'active' | 'archived' | 'draft';
  createdAt: string;
  updatedAt: string;
}

export interface LineageEdge {
  id: number;
  sourceType: 'metric' | 'dataset' | 'report';
  sourceId: number;
  targetType: 'metric' | 'dataset' | 'report';
  targetId: number;
  edgeType: 'depends_on' | 'derives_from' | 'contains';
  depth: number;
  createdAt: string;
}

export interface ChangeRequest {
  id: number;
  changeType: 'metric_update' | 'field_rename' | 'field_delete' | 'formula_change';
  targetType: 'metric' | 'dataset' | 'report';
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
  ownerType: 'metric' | 'dataset' | 'report';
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
  affectedType: 'metric' | 'dataset' | 'report';
  affectedId: number;
  affectedName: string;
  impactDepth: number;
  impactPath: string;
  riskScore: number;
  createdAt: string;
}

export type PriorityWeight = Record<string, number>;

export type EntityType = 'metric' | 'dataset' | 'report';
export type EdgeType = 'depends_on' | 'derives_from' | 'contains';
export type GraphDirection = 'upstream' | 'downstream' | 'both';

export interface LineageGraphNode {
  id: string;
  type: EntityType;
  entityId: number;
  name: string;
  depth: number;
  owner: string;
  priority: 'core' | 'internal' | 'test' | null;
}

export interface LineageGraphEdge {
  sourceType: EntityType;
  sourceId: number;
  targetType: EntityType;
  targetId: number;
  edgeType: EdgeType;
}

export interface LineageGraphResult {
  nodes: LineageGraphNode[];
  edges: LineageGraphEdge[];
  startNode: string;
  direction: GraphDirection;
  maxDepth: number;
  truncated: boolean;
  cycleDetected: boolean;
}
