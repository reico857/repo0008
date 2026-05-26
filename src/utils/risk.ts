import { PriorityWeight } from '../types';

export const PRIORITY_WEIGHTS: PriorityWeight = {
  core: 1.0,
  internal: 0.6,
  test: 0.2,
};

export const CHANGE_TYPE_RISK: Record<string, number> = {
  metric_update: 40,
  field_rename: 60,
  field_delete: 85,
  formula_change: 70,
};

export const DEPTH_MULTIPLIER = 8;

export function calculateBaseRisk(changeType: string): number {
  return CHANGE_TYPE_RISK[changeType] ?? 50;
}

export function calculatePriorityWeight(priority: string): number {
  return PRIORITY_WEIGHTS[priority] ?? 0.5;
}

export function calculateDepthImpact(depth: number): number {
  return depth * DEPTH_MULTIPLIER;
}

export function calculateRiskScore(
  changeType: string,
  maxDepth: number,
  affectedCoreCount: number,
  affectedInternalCount: number,
  affectedTestCount: number,
  allConfirmed: boolean
): { score: number; level: 'low' | 'medium' | 'high' | 'critical' } {
  let score = calculateBaseRisk(changeType);

  score += calculateDepthImpact(maxDepth);

  score += affectedCoreCount * 15 * PRIORITY_WEIGHTS.core;
  score += affectedInternalCount * 10 * PRIORITY_WEIGHTS.internal;
  score += affectedTestCount * 5 * PRIORITY_WEIGHTS.test;

  if (!allConfirmed) {
    score += 20;
  }

  score = Math.min(100, Math.max(0, Math.round(score)));

  let level: 'low' | 'medium' | 'high' | 'critical' = 'low';
  if (score >= 80) {
    level = 'critical';
  } else if (score >= 60) {
    level = 'high';
  } else if (score >= 50) {
    level = 'medium';
  }

  if (level === 'low' && !allConfirmed) {
    level = 'medium';
  }

  return { score, level };
}
