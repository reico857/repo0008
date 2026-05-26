import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';
import { ImpactService } from '../../src/services/impact.service';
import { ConfirmationService } from '../../src/services/confirmation.service';
import { ChangeService } from '../../src/services/change.service';

const testDbPath = '/app/data/test-impact-flow.sqlite';

describe('Impact and confirmation flow', () => {
  beforeEach(() => {
    process.env.DB_PATH = testDbPath;
    const db = resetDb();
    runMigrations(db);
    seedDatabase(db);
  });

  afterAll(() => {
    closeDb();
  });

  it('scanImpact finds downstream objects from real targetType and targetId', async () => {
    const impactService = new ImpactService();

    const result = await impactService.scanImpact(1, 5);
    const affectedTargets = result.results.map(item => `${item.affectedType}:${item.affectedId}`);
    const risk = impactService.getRiskScore(1);

    expect(result.totalAffected).toBe(5);
    expect(result.metricsAffected).toBe(3);
    expect(result.datasetsAffected).toBe(0);
    expect(result.reportsAffected).toBe(2);
    expect(result.maxDepthReached).toBe(2);
    expect(affectedTargets).toEqual(expect.arrayContaining([
      'metric:1',
      'metric:3',
      'metric:12',
      'report:1',
      'report:5',
    ]));
    expect(risk).toMatchObject({
      riskLevel: 'critical',
      riskScore: 100,
      confirmedCount: 0,
      totalConfirmations: 5,
    });
  });

  it('confirming all impacted owners advances change status to confirmed', async () => {
    const impactService = new ImpactService();
    const confirmationService = new ConfirmationService();
    const changeService = new ChangeService();

    await impactService.scanImpact(1, 5);
    const pendingConfirmations = confirmationService.getConfirmationsByChangeRequest(1);

    expect(pendingConfirmations).toHaveLength(5);
    expect(pendingConfirmations.every(item => item.confirmed === false)).toBe(true);

    for (const confirmation of pendingConfirmations) {
      const updated = confirmationService.updateConfirmation(confirmation.id, { confirmed: true, comment: '已确认' });
      expect(updated).toMatchObject({ confirmed: true, comment: '已确认' });
      expect(updated?.confirmedAt).toBeTruthy();
    }

    const change = changeService.getChange(1);
    const risk = impactService.getRiskScore(1);

    expect(change).toMatchObject({
      id: 1,
      status: 'confirmed',
      targetType: 'dataset',
      targetId: 3,
    });
    expect(risk).toMatchObject({
      confirmedCount: 5,
      totalConfirmations: 5,
    });
    expect(risk.factors.find(item => item.factor === 'confirmation_status')?.score).toBe(0);
  });
});
