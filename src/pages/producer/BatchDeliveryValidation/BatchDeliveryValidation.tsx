import { dashboardService } from '@/services/reports/dashboardService';
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Check, Package, ShieldCheck, Clock } from 'lucide-react';
import { OrnamentCard } from '@/components/common/OrnamentCard';
import { MapboxPicker } from '@/components/common/MapboxPicker';
import { InputField } from '@/components/common/InputField';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Pagination } from '@/components/common/Pagination';
import { Toast } from '@/components/common/Toast';
import { DeliveryProgressBanner } from '@/components/producer/deliveries/DeliveryProgressBanner';
import { ConfirmedDeliveriesTable } from '@/components/producer/deliveries/ConfirmedDeliveriesTable';
import { buildGoogleMapsSearchUrl } from '@/utils/deliveryPointGeocoding';
import mapsIcon from '@/assets/icons/common/icon_maps.png';
import type { ProducerBatch } from '@/types/batch/Batch';
import type {
  BatchDeliveriesSummary,
  DeliveryPreviewResult,
} from '@/types/order/Order';
import { batchService } from '@/services/batches/BatchService';
import { orderService, OrderRequestError } from '@/services/orders/OrderService';
import { ROUTES } from '@/constants/routes';
import styles from './BatchDeliveryValidation.module.css';

const DELIVERIES_PER_PAGE = 6;

type DeliveryFilterTab = 'confirmed' | 'pending';

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Producer view for previewing and confirming physical delivery codes on a confirmed batch.
 */
export const BatchDeliveryValidation: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [exportingManifest, setExportingManifest] = useState(false);
  const batchId = Number(id);
  const isValidBatchId = Number.isFinite(batchId) && batchId > 0;

  const [batch, setBatch] = useState<ProducerBatch | null>(null);
  const [deliveriesSummary, setDeliveriesSummary] = useState<BatchDeliveriesSummary>({
    totalPaidOrders: 0,
    deliveredOrders: 0,
    items: [],
  });
  const [isLoading, setIsLoading] = useState<boolean>(isValidBatchId);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<DeliveryFilterTab>('confirmed');

  const [deliveryCodeInput, setDeliveryCodeInput] = useState<string>('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isPreviewing, setIsPreviewing] = useState<boolean>(false);
  const [previewData, setPreviewData] = useState<DeliveryPreviewResult | null>(null);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(() =>
    isValidBatchId ? null : 'El identificador del lote no es válido.'
  );

  const loadDeliveriesSummary = useCallback(async (): Promise<void> => {
    const summary = await orderService.getBatchConfirmedDeliveries(batchId);
    setDeliveriesSummary(summary);
  }, [batchId]);

  useEffect(() => {
    if (!isValidBatchId) {
      return;
    }

    let isCurrent = true;

    Promise.all([
      batchService.getBatchById(batchId),
      orderService.getBatchConfirmedDeliveries(batchId),
    ])
      .then(([batchData, summaryData]) => {
        if (!isCurrent) return;
        setBatch(batchData);
        setDeliveriesSummary(summaryData);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          const message =
            error instanceof OrderRequestError
              ? error.message
              : 'No se pudo cargar la información de entregas del lote.';
          setToastMessage(message);
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [batchId, isValidBatchId]);

  const handleBack = (): void => {
    void navigate(ROUTES.PRODUCER.VALIDATE_DELIVERY);
  };

  const handleCodeChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    setDeliveryCodeInput(event.target.value.toUpperCase());
    if (codeError) {
      setCodeError(null);
    }
  };

  const handlePreviewCode = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const trimmedCode = deliveryCodeInput.trim();

    if (!trimmedCode) {
      setCodeError('Ingresa el código de entrega presentado por el comprador.');
      return;
    }

    try {
      setIsPreviewing(true);
      setCodeError(null);
      const preview = await orderService.previewDeliveryCode(trimmedCode, batchId);
      setPreviewData(preview);
    } catch (error: unknown) {
      const message =
        error instanceof OrderRequestError
          ? error.message
          : 'No se pudo verificar el código de entrega.';
      setCodeError(message);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirmHandover = async (): Promise<void> => {
    if (!previewData) {
      return;
    }

    try {
      setIsConfirming(true);
      await orderService.confirmPhysicalDelivery(previewData.deliveryCode);
      setPreviewData(null);
      setDeliveryCodeInput('');
      setCurrentPage(1);
      setActiveTab('confirmed');
      setShowSuccessModal(true);

      await loadDeliveriesSummary();

      setTimeout(() => {
        setShowSuccessModal(false);
      }, 1700);
    } catch (error: unknown) {
      const message =
        error instanceof OrderRequestError
          ? error.message
          : 'No se pudo confirmar la entrega física.';
      setPreviewData(null);
      setToastMessage(message);
    } finally {
      setIsConfirming(false);
    }
  };

  const pendingOrdersCount = Math.max(
    0,
    deliveriesSummary.totalPaidOrders - deliveriesSummary.deliveredOrders
  );

  const totalPages = Math.max(
    1,
    Math.ceil(deliveriesSummary.items.length / DELIVERIES_PER_PAGE)
  );
  const paginatedDeliveries = deliveriesSummary.items.slice(
    (currentPage - 1) * DELIVERIES_PER_PAGE,
    currentPage * DELIVERIES_PER_PAGE
  );

  const mapsUrl = batch
    ? buildGoogleMapsSearchUrl(
        batch.deliveryPoint.latitude,
        batch.deliveryPoint.longitude
      )
    : '#';

  async function downloadManifest() {
    setExportingManifest(true);
    try {
      await dashboardService.manifest(batchId);
    } catch {
      setToastMessage('No pudimos descargar el manifiesto de entrega.');
    } finally {
      setExportingManifest(false);
    }
  }

  return (
    <div className={styles.pageContainer}>
      <header className={styles.headerRow}>
        <button
          type="button"
          onClick={handleBack}
          className={styles.backButton}
          aria-label="Volver a Lotes confirmados"
        >
          <ChevronLeft size={34} strokeWidth={2.8} />
        </button>

        <h1 className={styles.pageTitle}>Validar entrega</h1>
      </header>

      {isLoading && (
        <div className={styles.statusBox}>
          <p>Cargando información de entregas del lote...</p>
        </div>
      )}

      {!isLoading && batch && (
        <>
          {batch.status === 'confirmed' &&
            <Button disabled={exportingManifest} onClick={downloadManifest}>Descargar manifiesto XLSX</Button>}
          <DeliveryProgressBanner
            deliveredOrders={deliveriesSummary.deliveredOrders}
            totalPaidOrders={deliveriesSummary.totalPaidOrders}
          />

          <OrnamentCard ribbonPosition="center">
            <div className={styles.cardBody}>
              <div className={styles.batchOverviewGrid}>
                <div className={styles.batchIdentity}>
                  {batch.productImageUrl ? (
                    <img
                      src={batch.productImageUrl}
                      alt={batch.batchName}
                      className={styles.productImage}
                    />
                  ) : (
                    <div className={styles.placeholderImage} aria-hidden="true">
                      <Package size={32} />
                    </div>
                  )}

                  <div className={styles.identityText}>
                    <span className={styles.fieldLabel}>Lote confirmado</span>
                    <h2 className={styles.batchTitle}>{batch.batchName}</h2>
                    {batch.description && (
                      <p className={styles.batchDescription}>{batch.description}</p>
                    )}

                    <div className={styles.locationRow}>
                      <img
                        src={mapsIcon}
                        alt=""
                        aria-hidden="true"
                        className={styles.mapsIcon}
                      />
                      <div className={styles.locationDetails}>
                        <strong>{batch.deliveryPoint.name}</strong>
                        <span>{batch.deliveryPoint.addressSummary}</span>
                        {batch.deliveryPoint.businessHours && (
                          <span className={styles.hoursText}>
                            Horario: {batch.deliveryPoint.businessHours}
                          </span>
                        )}
                      </div>
                    </div>

                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.mapsExternalLink}
                    >
                      Abrir ubicación en Google Maps
                    </a>
                  </div>
                </div>

                <div className={styles.mapColumn}>
                  <MapboxPicker
                    coordinates={{
                      latitude: batch.deliveryPoint.latitude,
                      longitude: batch.deliveryPoint.longitude,
                    }}
                    interactive={false}
                  />
                </div>
              </div>

              {batch.packages.length > 0 && (
                <section
                  className={styles.batchPackagesSummary}
                  aria-label="Paquetes configurados en este lote"
                >
                  <div className={styles.packagesSummaryHeader}>
                    <span className={styles.packagesSummaryTitle}>
                      Catálogo de paquetes del lote
                    </span>
                    <span className={styles.packagesSummaryMeta}>
                      Meta mínima: {batch.minimumGoalPackages} paquetes •{' '}
                      {deliveriesSummary.totalPaidOrders}{' '}
                      {deliveriesSummary.totalPaidOrders === 1
                        ? 'pedido pagado'
                        : 'pedidos pagados'}
                    </span>
                  </div>

                  <div className={styles.packagesChipsGrid}>
                    {batch.packages.map((pkg) => (
                      <div key={pkg.id} className={styles.packageSummaryChip}>
                        <div className={styles.packageChipTop}>
                          <strong>{pkg.packageName}</strong>
                          <span className={styles.packageChipPrice}>
                            {formatCurrency(pkg.unitPrice)}
                          </span>
                        </div>
                        <span className={styles.packageChipContent}>
                          {pkg.content}
                        </span>
                        <span className={styles.packageChipStock}>
                          Restantes sin vender: {pkg.availableQuantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <form
                className={styles.validationForm}
                onSubmit={handlePreviewCode}
                noValidate
              >
                <div className={styles.inputColumn}>
                  <InputField
                    id="delivery-code-input"
                    label="Código de entrega del comprador"
                    placeholder="Ej. TQ-A1B2C3D4E5F6"
                    value={deliveryCodeInput}
                    onChange={handleCodeChange}
                    errorMessage={codeError ?? undefined}
                    maxLength={32}
                    autoComplete="off"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isPreviewing}
                  className={styles.validateButton}
                >
                  <ShieldCheck size={18} aria-hidden="true" />
                  <span>Validar código</span>
                </Button>
              </form>

              <section
                className={styles.historySection}
                aria-labelledby="deliveries-status-heading"
              >
                <div className={styles.sectionHeaderRow}>
                  <h3
                    id="deliveries-status-heading"
                    className={styles.sectionHeading}
                  >
                    Estado de entregas del lote
                  </h3>

                  <div className={styles.filterTabs} role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'confirmed'}
                      className={`${styles.filterTab} ${
                        activeTab === 'confirmed' ? styles.filterTabActive : ''
                      }`}
                      onClick={() => setActiveTab('confirmed')}
                    >
                      Confirmadas ({deliveriesSummary.deliveredOrders})
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'pending'}
                      className={`${styles.filterTab} ${
                        activeTab === 'pending' ? styles.filterTabActive : ''
                      }`}
                      onClick={() => setActiveTab('pending')}
                    >
                      No confirmadas ({pendingOrdersCount})
                    </button>
                  </div>
                </div>

                {activeTab === 'confirmed' ? (
                  <>
                    <ConfirmedDeliveriesTable items={paginatedDeliveries} />

                    <footer className={styles.paginationFooter}>
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalRecords={deliveriesSummary.items.length}
                        pageSize={DELIVERIES_PER_PAGE}
                        onPageChange={setCurrentPage}
                      />
                    </footer>
                  </>
                ) : (
                  <div className={styles.pendingOrdersCard}>
                    <div className={styles.pendingIconWrap} aria-hidden="true">
                      <Clock size={26} />
                    </div>
                    {pendingOrdersCount === 0 ? (
                      <p className={styles.pendingTitle}>
                        Todos los pedidos pagados de este lote ya fueron entregados.
                      </p>
                    ) : (
                      <>
                        <p className={styles.pendingTitle}>
                          Faltan{' '}
                          <strong>
                            {pendingOrdersCount}{' '}
                            {pendingOrdersCount === 1
                              ? 'pedido pagado'
                              : 'pedidos pagados'}
                          </strong>{' '}
                          por recoger en el punto de entrega.
                        </p>
                        <p className={styles.pendingHint}>
                          Por seguridad, los datos y paquetes de cada pedido pendiente
                          se muestran al ingresar el código único presentado por el
                          comprador en el campo superior.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </section>
            </div>
          </OrnamentCard>
        </>
      )}

      {!isLoading && !batch && (
        <div className={styles.statusBox}>
          <p>No encontramos el lote solicitado.</p>
        </div>
      )}

      <Modal
        isOpen={previewData !== null}
        onClose={() => !isConfirming && setPreviewData(null)}
        title="Confirmar entrega física"
        highlight={previewData?.buyerFullName}
        description={
          previewData
            ? `Código: ${previewData.deliveryCode} • Total pagado: ${formatCurrency(previewData.totalPaid)}`
            : undefined
        }
      >
        {previewData && (
          <div className={styles.previewModalBody}>
            <div className={styles.previewPackagesBox}>
              <span className={styles.previewPackagesTitle}>
                Paquetes a entregar:
              </span>
              <ul className={styles.previewPackagesList}>
                {previewData.packages.map((pkg, idx) => (
                  <li
                    key={`${previewData.orderId}-${pkg.packageName}-${idx}`}
                    className={styles.previewPackageRow}
                  >
                    <span>
                      <strong>{pkg.quantity}x</strong> {pkg.packageName}
                    </span>
                    <span>{formatCurrency(pkg.subtotal)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.modalActions}>
              <Button
                variant="primary"
                onClick={handleConfirmHandover}
                isLoading={isConfirming}
                style={{
                  backgroundColor: '#1e6f43',
                  color: '#ffffff',
                  minWidth: '150px',
                }}
              >
                Confirmar entrega
              </Button>
              <Button
                variant="terracotta"
                onClick={() => setPreviewData(null)}
                disabled={isConfirming}
                style={{ minWidth: '120px' }}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showSuccessModal}
        title="La entrega se registró correctamente"
      >
        <div className={styles.successOrb} aria-hidden="true">
          <Check size={40} strokeWidth={3} />
        </div>
      </Modal>

      {toastMessage && (
        <Toast
          message={toastMessage}
          variant="error"
          onClose={() => setToastMessage(null)}
        />
      )}
    </div>
  );
};

export default BatchDeliveryValidation;
