import { downloadBlob } from '@/utils/downloadBlob';
import { createClient } from '@/services/api';
import { TokenStorage } from '@/services/auth/TokenStorage';

export type DashboardScope = 'producer' | 'admin';
export interface DateRange {
  startDate?: string;
  endDate?: string;
}
interface Revenue {
  confirmedRevenue: number;
}
interface Volume {
  confirmedTransactionVolume: number;
}
type Amount = Revenue | Volume;
interface Dashboard {
  summary: Amount & {
    paidOrderCount: number;
    soldPackageCount: number;
    totalBatchCount: number;
    activeBuyerCount?: number;
    activeProducerCount?: number;
  };
  breakdown: (Amount & { periodYear: number; periodMonth: number; categoryName: string })[];
}

const client = createClient(new TokenStorage());
export function amount(row: Amount): number {
  return 'confirmedRevenue' in row ? row.confirmedRevenue : row.confirmedTransactionVolume;
}

// SQL Server DATETIME stores the final instant of a day at 23:59:59.997.
function queryDates(range: DateRange) {
  return {
    startDate: range.startDate,
    endDate: range.endDate ? range.endDate + 'T23:59:59.997' : undefined,
  };
}

export const dashboardService = {
  async metrics(scope: DashboardScope, params: DateRange, signal: AbortSignal): Promise<Dashboard> {
    const response = await client.get<Dashboard>(`/metrics/${scope}`, { params: queryDates(params), signal });
    return response.data;
  },
  async manifest(batchId: number): Promise<void> {
    const response = await client.get<Blob>(`/reports/manifest/${batchId}`, { responseType: 'blob' });
    downloadBlob(response.data, `manifiesto-lote-${batchId}.xlsx`);
  },
  async sales(params: DateRange): Promise<void> {
    const response = await client.get<Blob>('/reports/sales', { params: queryDates(params), responseType: 'blob' });
    downloadBlob(response.data, 'reporte-ventas.pdf');
  },
};

export function series(rows: Dashboard['breakdown'], dimension: 'month' | 'category') {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const label = dimension === 'month'
      ? `${row.periodYear}-${String(row.periodMonth).padStart(2, '0')}` : row.categoryName;
    totals.set(label, (totals.get(label) ?? 0) + amount(row));
  }
  return Array.from(totals, ([label, value]) => ({ label, value }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es-MX'));
}
