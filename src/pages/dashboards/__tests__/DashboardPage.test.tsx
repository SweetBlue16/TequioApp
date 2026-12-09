import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PropsWithChildren } from 'react';
import { DashboardPage } from '../DashboardPage';
import { dashboardService, type DashboardScope } from '@/services/reports/dashboardService';

jest.mock('recharts', () => {
  const frame = ({ children }: PropsWithChildren) => children;
  return {
    ResponsiveContainer: frame, PieChart: frame,
    BarChart: ({ data }: { data: unknown }) => <output aria-label="Bar data">{JSON.stringify(data)}</output>,
    Pie: ({ data }: { data: unknown }) => <output aria-label="Donut data">{JSON.stringify(data)}</output>,
    CartesianGrid: () => null, XAxis: () => null, YAxis: () => null,
    Bar: () => null, Cell: () => null, Tooltip: () => null,
  };
});

type Metrics = Awaited<ReturnType<typeof dashboardService.metrics>>;
function example(scope: DashboardScope): Metrics {
  const revenue = (value: number) => scope === 'producer'
    ? { confirmedRevenue: value } : { confirmedTransactionVolume: value };
  return {
    summary: { ...revenue(150), paidOrderCount: 3, soldPackageCount: 6, totalBatchCount: 2,
      ...(scope === 'admin' && { activeBuyerCount: 18, activeProducerCount: 9 }) },
    breakdown: [
      { periodYear: 2026, periodMonth: 1, categoryName: 'Café', ...revenue(60) },
      { periodYear: 2026, periodMonth: 1, categoryName: 'Fruta', ...revenue(40) },
      { periodYear: 2026, periodMonth: 2, categoryName: 'Café', ...revenue(50) },
    ],
  };
}

describe.each<DashboardScope>(['producer', 'admin'])('The %s dashboard', scope => {
  afterEach(() => jest.restoreAllMocks());

  it('renders confirmed sales grouped by month and category when the request completes', async () => {
    let resolve!: (data: Metrics) => void;
    const metrics = jest.spyOn(dashboardService, 'metrics').mockReturnValue(
      new Promise<Metrics>(done => { resolve = done; })
    );
    render(<DashboardPage scope={scope} />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando');
    expect(screen.queryByText('Pedidos pagados')).toBeNull();

    await act(async () => resolve(example(scope)));

    expect(metrics).toHaveBeenCalledWith(scope, {}, expect.any(AbortSignal));
    expect(screen.getByText('$150.00')).toBeVisible();
    expect(screen.getByText('2026-01: $100.00')).toBeVisible();
    expect(JSON.parse(screen.getByLabelText('Bar data').textContent!)).toEqual([
      { label: '2026-01', value: 100 }, { label: '2026-02', value: 50 },
    ]);
    expect(JSON.parse(screen.getByLabelText('Donut data').textContent!)).toEqual([
      { label: 'Café', value: 110 }, { label: 'Fruta', value: 40 },
    ]);
    if (scope === 'admin') expect(screen.getByText('18')).toBeVisible();
    else expect(screen.queryByText('Compradores activos')).toBeNull();
    expect(screen.getByText('Café: $110.00')).toBeVisible();
  });

  it('validates the range and ignores an older request after clearing the dates', async () => {
    const fixture = example(scope);
    const metrics = jest.spyOn(dashboardService, 'metrics').mockResolvedValue(fixture);
    render(<DashboardPage scope={scope} />);
    await screen.findByText('Pedidos pagados');
    let finish!: (data: Metrics) => void;
    metrics.mockReturnValueOnce(new Promise(done => { finish = done; }));
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-02-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-01-01' } });
    expect(screen.getByRole('alert')).toHaveTextContent('fecha final');
    expect(metrics).toHaveBeenCalledTimes(2);
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar fechas' }));
    await act(async () => finish({ ...fixture, summary: { ...fixture.summary, paidOrderCount: 0 } }));
    expect(screen.getByText('Café: $110.00')).toBeVisible();
  });

  it('disables repeated export while the sales file is being generated', async () => {
    let finish!: () => void;
    jest.spyOn(dashboardService, 'metrics').mockResolvedValue(example(scope));
    const sales = jest.spyOn(dashboardService, 'sales').mockReturnValue(new Promise<void>(done => { finish = done; }));
    render(<DashboardPage scope={scope} />);
    const button = await screen.findByRole('button', { name: 'Descargar reporte de ventas' });
    await userEvent.click(button);
    expect(button).toBeDisabled();
    await userEvent.click(button);
    await act(async () => finish());
    expect(sales).toHaveBeenCalledTimes(1);
    expect(button).toBeEnabled();
  });

  it('recovers from a metrics failure and reports an unsuccessful download for an empty period', async () => {
    const fixture = example(scope);
    jest.spyOn(dashboardService, 'metrics').mockRejectedValueOnce(new Error())
      .mockResolvedValue({ summary: { ...fixture.summary, paidOrderCount: 0 }, breakdown: [] });
    const sales = jest.spyOn(dashboardService, 'sales').mockRejectedValue(new Error());
    render(<DashboardPage scope={scope} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Aún no hay ventas registradas en este periodo')).toBeVisible();
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-02-01' } });
    await userEvent.click(await screen.findByRole('button', { name: 'Descargar reporte de ventas' }));
    await waitFor(() => expect(sales).toHaveBeenCalledWith({ startDate: '2026-02-01' }));
    expect(screen.getByText('No pudimos descargar el reporte de ventas.')).toBeVisible();
  });
});
