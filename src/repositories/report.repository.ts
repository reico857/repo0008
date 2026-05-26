import { BaseRepository } from './base.repository';
import { DashboardReport } from '../types';
import { DashboardReportRecord } from '../types/db';

export class ReportRepository extends BaseRepository<DashboardReport, DashboardReportRecord> {
  constructor() {
    super('dashboard_report', {
      id: 'id',
      name: 'name',
      businessDomain: 'business_domain',
      owner: 'owner',
      priority: 'priority',
      status: 'status',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    });
  }

  findByOwner(owner: string): DashboardReport[] {
    return this.findBy('owner', owner);
  }

  findByDomain(domain: string): DashboardReport[] {
    return this.findBy('businessDomain', domain);
  }
}
