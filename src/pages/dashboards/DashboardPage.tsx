import { useEffect, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/common/Button';
import { Toast } from '@/components/common/Toast';
import {
  amount,
  dashboardService,
  series,
  type DashboardScope,
} from '@/services/reports/dashboardService';
import styles from './Dashboard.module.css';

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const palette = ['#1e6f43', '#9c3817', '#63584f', '#384c83', '#762b64'];
type Metrics = Awaited<ReturnType<typeof dashboardService.metrics>>;

export function DashboardPage({ scope }: { scope: DashboardScope }) {
  const [startDate, setStart] = useState('');
  const [endDate, setEnd] = useState('');
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: Metrics }>();
  const [downloading, setDownloading] = useState(false);
  const downloadingRef = useRef(false);
  const [downloadError, setDownloadError] = useState(false);

  const key = JSON.stringify([scope, startDate, endDate, attempt]);
  const invalid = Boolean(startDate && endDate && startDate > endDate);
  const current = result?.key === key ? result : undefined;
  const data = current?.data;

  useEffect(() => {
    if (invalid) return;
    const controller = new AbortController();
    dashboardService
      .metrics(
        scope,
        { startDate: startDate || undefined, endDate: endDate || undefined },
        controller.signal,
      )
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key });
      });
    return () => controller.abort();
  }, [key, scope, startDate, endDate, invalid]);

  async function download() {
    if (invalid || downloadingRef.current) return;
    downloadingRef.current = true;
    setDownloading(true);
    setDownloadError(false);
    try {
      await dashboardService.sales({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
    } catch {
      setDownloadError(true);
    } finally {
      downloadingRef.current = false;
      setDownloading(false);
    }
  }

  const months = series(data?.breakdown ?? [], 'month');
  const categories = series(data?.breakdown ?? [], 'category').filter((row) => row.value > 0);

  return (
    <main className={styles.panel}>
      <h1>{scope === 'producer' ? 'Mis estadísticas de ventas' : 'Estadísticas generales'}</h1>

      <div className={styles.filters}>
        <label>
          Desde
          <input
            type="date"
            value={startDate}
            onChange={(event) => setStart(event.target.value)}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={endDate}
            onChange={(event) => setEnd(event.target.value)}
          />
        </label>
        <Button
          onClick={() => {
            setStart('');
            setEnd('');
          }}
        >
          Limpiar fechas
        </Button>
      </div>

      {invalid && (
        <p className={styles.validationAlert} role="alert">
          La fecha final debe ser igual o posterior a la inicial.
        </p>
      )}

      <section
        className={styles.metricsSection}
        aria-label="Indicadores de ventas"
        aria-busy={!invalid && !current}
      >
        {!invalid && !current && (
          <div className={styles.skeleton} role="status">
            Cargando estadísticas…
            <div aria-hidden="true" className={styles.placeholders}>
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
        )}

        {!invalid && current && !data && (
          <div className={styles.errorActions}>
            <Toast variant="error" message="No pudimos cargar las estadísticas." />
            <Button onClick={() => retry((value) => value + 1)}>Reintentar</Button>
          </div>
        )}

        {data && (
          <>
            <dl className={styles.cards}>
              <div>
                <dt>Ingresos confirmados</dt>
                <dd>{currency.format(amount(data.summary))}</dd>
              </div>
              <div>
                <dt>Pedidos pagados</dt>
                <dd>{data.summary.paidOrderCount}</dd>
              </div>
              <div>
                <dt>Paquetes vendidos</dt>
                <dd>{data.summary.soldPackageCount}</dd>
              </div>
              <div>
                <dt>Lotes</dt>
                <dd>{data.summary.totalBatchCount}</dd>
              </div>
              {scope === 'admin' && data.summary.activeBuyerCount !== undefined && (
                <div>
                  <dt>Compradores activos</dt>
                  <dd>{data.summary.activeBuyerCount}</dd>
                </div>
              )}
              {scope === 'admin' && data.summary.activeProducerCount !== undefined && (
                <div>
                  <dt>Productores activos</dt>
                  <dd>{data.summary.activeProducerCount}</dd>
                </div>
              )}
            </dl>

            {data.summary.paidOrderCount === 0 ? (
              <p className={styles.emptyState}>
                Aún no hay ventas registradas en este periodo
              </p>
            ) : (
              <div className={styles.figures}>
                <figure>
                  <figcaption>Ventas por mes</figcaption>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={months}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="label" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" name="Ventas (MXN)" fill={palette[0]} />
                    </BarChart>
                  </ResponsiveContainer>
                  <ul>
                    {months.map((row) => (
                      <li key={row.label}>
                        {row.label}: {currency.format(row.value)}
                      </li>
                    ))}
                  </ul>
                </figure>

                {categories.length > 0 && (
                  <figure>
                    <figcaption>Ingresos por categoría</figcaption>
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie
                          data={categories}
                          dataKey="value"
                          nameKey="label"
                          innerRadius="55%"
                          outerRadius="85%"
                        >
                          {categories.map((row, i) => (
                            <Cell key={row.label} fill={palette[i % palette.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <ul>
                      {categories.map((row) => (
                        <li key={row.label}>
                          {row.label}: {currency.format(row.value)}
                        </li>
                      ))}
                    </ul>
                  </figure>
                )}
              </div>
            )}

            <div className={styles.downloadRow}>
              <Button disabled={downloading} onClick={download}>
                Descargar reporte de ventas
              </Button>
            </div>

            {downloadError && (
              <Toast
                variant="error"
                message="No pudimos descargar el reporte de ventas."
              />
            )}
          </>
        )}
      </section>
    </main>
  );
}