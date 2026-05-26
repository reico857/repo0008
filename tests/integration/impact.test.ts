import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';

let app: ReturnType<typeof Fastify>;

describe('Impact Assessment Core Business Scenarios', () => {
  beforeAll(async () => {
    process.env.DB_PATH = './data/test_impact.sqlite';
    const db = resetDb();
    runMigrations(db);
    seedDatabase(db);
    app = Fastify({ logger: false });
    await registerRoutes(app);
  });

  afterAll(async () => {
    await app.close();
    closeDb();
  });

  // Re-seed before each test to ensure a clean state?
  // Or just create isolated changes. Let's create isolated changes to avoid resetting db for every test.
  
  it('1. Change request with no downstream lineage should result in empty impact, and correct status/risk', async () => {
    // 1. Create an isolated metric with no lineage
    const metricRes = await app.inject({
      method: 'POST',
      url: '/metrics',
      payload: {
        name: 'Isolated Metric',
        businessDomain: 'Test',
        description: 'No lineage',
        formula: '1',
        owner: 'tester1',
        priority: 'test',
      },
    });
    const metric = JSON.parse(metricRes.body).data;
    
    // 2. Create a change request for this metric
    const changeRes = await app.inject({
      method: 'POST',
      url: '/changes',
      payload: {
        changeType: 'formula_change',
        targetType: 'metric',
        targetId: metric.id,
        description: 'Update formula',
        requester: 'tester1',
      },
    });
    const change = JSON.parse(changeRes.body).data;

    // Strict assertion for camelCase
    expect(change.changeType).toBe('formula_change');
    expect(change.change_type).toBeUndefined();

    // 3. Scan impact
    const scanRes = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: change.id, maxDepth: 5 },
    });
    const scanBody = JSON.parse(scanRes.body).data;
    expect(scanBody.totalAffected).toBe(0);
    expect(scanBody.results).toHaveLength(0);

    // 4. Check risk score and status
    const riskRes = await app.inject({ method: 'GET', url: `/impact/${change.id}/risk-score` });
    const riskBody = JSON.parse(riskRes.body).data;
    
    expect(riskBody.riskLevel).toBe('low');
    expect(riskBody.riskScore).toBeLessThan(50);
    expect(riskBody.totalConfirmations).toBe(0);

    const changeStatusRes = await app.inject({ method: 'GET', url: `/changes/${change.id}` });
    const changeStatusBody = JSON.parse(changeStatusRes.body).data;
    
    // Should be 'reviewing' immediately after scan, or 'confirmed' if 0 confirmations needed?
    // Let's check the business logic: if 0 confirmations needed, does it auto-confirm?
    // In ImpactService: allConfirmed = confirmations.length === 0 || false; wait, allConfirmed = confirmations.length === 0 || false; 
    // Wait, the logic is: `const allConfirmed = confirmations.length === 0 || false;` which is true if 0 confirmations!
    // But does `scanImpact` update status to 'confirmed'? No, it updates to `reviewing`.
    expect(changeStatusBody.status).toBe('reviewing');
  });

  it('2. Downstream lineage exists but maxDepth truncation is set, should only return nodes within depth', async () => {
    // We will use existing seeded data. Dataset 1 -> Metric 1 -> Metric 2 -> Report 1
    // Let's create a change on Dataset 1
    const changeRes = await app.inject({
      method: 'POST',
      url: '/changes',
      payload: {
        changeType: 'field_rename',
        targetType: 'dataset',
        targetId: 1,
        description: 'Rename user_id',
        requester: 'tester2',
      },
    });
    const change = JSON.parse(changeRes.body).data;

    // Scan with maxDepth = 1
    const scanRes = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: change.id, maxDepth: 1 },
    });
    const scanBody = JSON.parse(scanRes.body).data;
    
    // Dataset 1 depends_on by Metric 1 and Metric 2 and Metric 4 directly? Let's verify by the result
    // The key is that maxDepth is respected.
    const results = scanBody.results;
    expect(results.length).toBeGreaterThan(0);
    results.forEach((r: any) => {
      expect(r.impactDepth).toBeLessThanOrEqual(1);
      // Ensure camelCase properties
      expect(r.impactDepth).toBeDefined();
      expect(r.impact_depth).toBeUndefined();
    });
  });

  it('3. Same change scanned multiple times, old impact_result and owner_confirmation should be properly cleaned and rebuilt', async () => {
    const changeRes = await app.inject({
      method: 'POST',
      url: '/changes',
      payload: {
        changeType: 'field_delete',
        targetType: 'dataset',
        targetId: 2,
        description: 'Delete field',
        requester: 'tester3',
      },
    });
    const change = JSON.parse(changeRes.body).data;

    // First scan
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: change.id, maxDepth: 5 },
    });

    // Get confirmations
    let confRes = await app.inject({ method: 'GET', url: `/confirmations` });
    let confirmations = JSON.parse(confRes.body).data.filter((c: any) => c.changeRequestId === change.id);
    const initialConfCount = confirmations.length;
    
    // Second scan
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: change.id, maxDepth: 5 },
    });

    confRes = await app.inject({ method: 'GET', url: `/confirmations` });
    confirmations = JSON.parse(confRes.body).data.filter((c: any) => c.changeRequestId === change.id);
    
    // The number of confirmations should be exactly the same, not doubled
    expect(confirmations.length).toBe(initialConfCount);
    
    // Also check impact results count
    const riskRes = await app.inject({ method: 'GET', url: `/impact/${change.id}/risk-score` });
    const riskBody = JSON.parse(riskRes.body).data;
    expect(riskBody.totalConfirmations).toBe(initialConfCount);
  });

  it('4. Impacting multiple report owners: multiple confirmation records, all confirmed -> change status confirmed', async () => {
    // Create a change that impacts multiple reports
    const changeRes = await app.inject({
      method: 'POST',
      url: '/changes',
      payload: {
        changeType: 'formula_change',
        targetType: 'dataset',
        targetId: 3, // Assuming this dataset hits multiple downstream owners
        description: 'Complex formula change',
        requester: 'tester4',
      },
    });
    const change = JSON.parse(changeRes.body).data;

    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: change.id, maxDepth: 5 },
    });

    const confRes = await app.inject({ method: 'GET', url: `/confirmations` });
    const confirmations = JSON.parse(confRes.body).data.filter((c: any) => c.changeRequestId === change.id);
    
    expect(confirmations.length).toBeGreaterThan(0);

    // Confirm all
    for (const conf of confirmations) {
      await app.inject({
        method: 'PATCH',
        url: `/confirmations/${conf.id}`,
        payload: { confirmed: true, comment: 'LGTM' },
      });
    }

    // Check change status
    const changeStatusRes = await app.inject({ method: 'GET', url: `/changes/${change.id}` });
    const changeStatusBody = JSON.parse(changeStatusRes.body).data;
    
    expect(changeStatusBody.status).toBe('confirmed');
  });

  it('5. field_delete on core report generates significantly higher risk level', async () => {
    // Change 1: field_rename
    const changeRenameRes = await app.inject({
      method: 'POST',
      url: '/changes',
      payload: {
        changeType: 'field_rename',
        targetType: 'dataset',
        targetId: 1, // Core report downstream
        description: 'Rename',
        requester: 'tester5',
      },
    });
    const changeRename = JSON.parse(changeRenameRes.body).data;
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: changeRename.id, maxDepth: 5 },
    });
    const renameRiskRes = await app.inject({ method: 'GET', url: `/impact/${changeRename.id}/risk-score` });
    const renameRisk = JSON.parse(renameRiskRes.body).data.riskScore;

    // Change 2: field_delete
    const changeDeleteRes = await app.inject({
      method: 'POST',
      url: '/changes',
      payload: {
        changeType: 'field_delete',
        targetType: 'dataset',
        targetId: 1, // Same dataset
        description: 'Delete',
        requester: 'tester5',
      },
    });
    const changeDelete = JSON.parse(changeDeleteRes.body).data;
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: changeDelete.id, maxDepth: 5 },
    });
    const deleteRiskRes = await app.inject({ method: 'GET', url: `/impact/${changeDelete.id}/risk-score` });
    const deleteRisk = JSON.parse(deleteRiskRes.body).data.riskScore;

    expect(deleteRisk).toBeGreaterThan(renameRisk);
    
    // Also verify strict camelCase for risk API
    const deleteRiskData = JSON.parse(deleteRiskRes.body).data;
    expect(deleteRiskData.riskScore).toBeDefined();
    expect(deleteRiskData.risk_score).toBeUndefined();
  });
});
