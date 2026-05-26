import { describe, it, expect } from 'vitest';
import { calculateRiskScore, calculateBaseRisk, calculatePriorityWeight, calculateDepthImpact } from '../../src/utils/risk';

describe('Risk utils', () => {
  it('calculateBaseRisk returns correct base scores', () => {
    expect(calculateBaseRisk('field_delete')).toBe(85);
    expect(calculateBaseRisk('field_rename')).toBe(60);
    expect(calculateBaseRisk('formula_change')).toBe(70);
    expect(calculateBaseRisk('metric_update')).toBe(40);
    expect(calculateBaseRisk('unknown')).toBe(50);
  });

  it('calculatePriorityWeight returns correct weights', () => {
    expect(calculatePriorityWeight('core')).toBe(1.0);
    expect(calculatePriorityWeight('internal')).toBe(0.6);
    expect(calculatePriorityWeight('test')).toBe(0.2);
    expect(calculatePriorityWeight('other')).toBe(0.5);
  });

  it('calculateDepthImpact increases with depth', () => {
    expect(calculateDepthImpact(1)).toBe(8);
    expect(calculateDepthImpact(3)).toBe(24);
  });

  it('calculateRiskScore caps at 100', () => {
    const result = calculateRiskScore('field_delete', 10, 5, 5, 5, true);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.score).toBeGreaterThanOrEqual(0);
  });

  it('calculateRiskScore elevates low to medium if not all confirmed', () => {
    const result = calculateRiskScore('metric_update', 1, 0, 0, 0, false);
    expect(result.level).not.toBe('low');
  });

  it('calculateRiskScore returns low for safe changes when all confirmed', () => {
    const result = calculateRiskScore('metric_update', 0, 0, 0, 0, true);
    expect(result.level).toBe('low');
  });

  it('calculateRiskScore returns critical for dangerous changes', () => {
    const result = calculateRiskScore('field_delete', 5, 3, 2, 1, false);
    expect(result.level).toBe('critical');
  });
});
