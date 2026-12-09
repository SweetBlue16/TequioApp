import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Toast } from '@/components/common/Toast';
import { PackageSelectionStep } from '@/components/checkout/PackageSelectionStep/PackageSelectionStep';
import { SimulatedPaymentStep } from '@/components/checkout/SimulatedPaymentStep/SimulatedPaymentStep';
import { OrderReceiptCard } from '@/components/orders/OrderReceiptCard/OrderReceiptCard';
import { ROUTES } from '@/constants/routes';
import { useSession } from '@/contexts/AuthContext';
import { batchService } from '@/services/batches/BatchService';
import { OrderRequestError, orderService } from '@/services/orders/OrderService';
import type { ProducerBatch } from '@/types/batch/Batch';
import type { BuyerOrderReceipt, CreateOrderResult } from '@/types/order/Order';

type CheckoutPhase = 'packages' | 'payment' | 'receipt';

const formatTodaySpanish = (): string =>
  new Date().toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const buildLocalFolio = (orderId: number): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `TQ-${y}${m}${d}-${String(orderId).padStart(4, '0')}`;
};

/**
 * Orchestrates the buyer batch reservation flow: package selection, Stripe Sandbox payment, and receipt.
 */
export const BatchCheckout: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile, session } = useSession();

  const batchId = Number(id);
  const isValidBatchId = Number.isInteger(batchId) && batchId > 0;

  const [batch, setBatch] = useState<ProducerBatch | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isValidBatchId);
  const [loadError, setLoadError] = useState<boolean>(!isValidBatchId);
  const [attempt, setAttempt] = useState<number>(0);

  const [phase, setPhase] = useState<CheckoutPhase>('packages');
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [pendingOrder, setPendingOrder] = useState<CreateOrderResult | null>(null);
  const [reservedSelection, setReservedSelection] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<BuyerOrderReceipt | null>(null);

  useEffect(() => {
    if (!isValidBatchId) {
      return;
    }

    let isMounted = true;

    const loadBatch = async (): Promise<void> => {
      try {
        const result = await batchService.getBatchById(batchId);
        if (isMounted) {
          setBatch(result);
        }
      } catch (error) {
        console.error('Could not load batch for checkout.', error);
        if (isMounted) {
          setLoadError(true);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadBatch();
    return () => {
      isMounted = false;
    };
  }, [batchId, isValidBatchId, attempt]);

  const handleQuantityChange = (packageId: number, nextQuantity: number): void => {
    setQuantities((prev) => ({
      ...prev,
      [packageId]: nextQuantity,
    }));
  };

  const handleProceedToPayment = async (): Promise<void> => {
    if (!batch || isSubmitting) {
      return;
    }

    const selectedItems = batch.packages
      .map((pkg) => ({
        packageId: pkg.id,
        quantity: quantities[pkg.id] ?? 0,
      }))
      .filter((item) => item.quantity > 0);

    const selection = JSON.stringify([batch.id, selectedItems]);
    if (pendingOrder && reservedSelection === selection) {
      setPhase('payment');
      return;
    }
    if (selectedItems.length === 0) {
      return;
    }

    setIsSubmitting(true);
    setFeedbackError(null);

    try {
      const createdOrder = await orderService.createOrder({
        batchId: batch.id,
        packages: selectedItems,
      });

      setReservedSelection(selection);
      setPendingOrder(createdOrder);
      setPhase('payment');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No pudimos apartar los paquetes seleccionados. Intenta nuevamente.';
      setFeedbackError(message);

      if (error instanceof OrderRequestError && error.statusCode === 409) {
        setAttempt((prev) => prev + 1);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmPayment = async (paymentIntentId: string): Promise<void> => {
    if (!batch || !pendingOrder) {
      return;
    }

    const selectedItems = batch.packages
      .map((pkg) => ({
        packageId: pkg.id,
        quantity: quantities[pkg.id] ?? 0,
        packageName: pkg.packageName,
        content: pkg.content,
        unitPrice: pkg.unitPrice,
      }))
      .filter((item) => item.quantity > 0);

    setIsSubmitting(true);
    setFeedbackError(null);

    try {
      await orderService.confirmOrderPayment(pendingOrder.orderId, paymentIntentId);

      const receipt: BuyerOrderReceipt = {
        orderId: pendingOrder.orderId,
        orderFolio: buildLocalFolio(pendingOrder.orderId),
        batchId: batch.id,
        batchName: batch.batchName,
        baseProductName: batch.productName,
        producerName: batch.producerName ?? 'Productor local de Tequio',
        deliveryPointName: batch.deliveryPoint.name,
        deliveryPointAddress: batch.deliveryPoint.addressSummary,
        deliveryPointBusinessHours: batch.deliveryPoint.businessHours,
        transactionDateIso: new Date().toISOString(),
        formattedTransactionDate: formatTodaySpanish(),
        totalPaid: pendingOrder.totalPaid,
        paymentStatus: 'Paid',
        paymentReference: paymentIntentId,
        deliveryCode: pendingOrder.deliveryCode,
        deliveryStatus: 'Pending',
        deliveryValidationDate: null,
        details: selectedItems.map((item) => ({
          packageId: item.packageId,
          packageName: item.packageName,
          content: item.content,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.quantity * item.unitPrice,
        })),
      };

      setConfirmedReceipt(receipt);
      setPhase('receipt');
    } catch (error) {
      if (error instanceof OrderRequestError && error.statusCode === 410) {
        setReservedSelection(undefined);
        setPendingOrder(null);
        setPhase('packages');
        setAttempt(previous => previous + 1);
      }
      const message =
        error instanceof Error
          ? error.message
          : 'No pudimos confirmar el pago con Stripe Sandbox. Intenta nuevamente.';
      setFeedbackError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackNavigation = (): void => {
    if (phase === 'payment') {
      setPhase('packages');
      return;
    }
    navigate(`${ROUTES.PUBLIC.CATALOG}/lotes/${batchId}`);
  };

  if (isLoading) {
    return (
      <main style={{ maxWidth: '1040px', margin: '40px auto', padding: '0 16px', textAlign: 'center' }}>
        <output>Preparando selección de paquetes…</output>
      </main>
    );
  }

  if (loadError || !batch) {
    return (
      <main style={{ maxWidth: '1040px', margin: '40px auto', padding: '0 16px', textAlign: 'center' }}>
        <Toast message="No pudimos cargar este lote para apartar." variant="error" />
        <div style={{ marginTop: '16px' }}>
          <Button onClick={() => navigate(ROUTES.PUBLIC.CATALOG)}>Volver al catálogo</Button>
        </div>
      </main>
    );
  }

  const ownBatch = batch.producerId !== undefined && Number(session?.userId) === batch.producerId;
  const unavailable = batch.status !== 'active' || !batch.packages.some(pkg => pkg.availableQuantity > 0);
  if (phase === 'packages' && (ownBatch || unavailable)) {
    return <main>
      <Toast message={ownBatch ? 'No puedes apartar paquetes de tu propio lote.' : 'El lote ya no está disponible.'} variant="error" />
      <Button onClick={() => navigate(ROUTES.PUBLIC.CATALOG)}>Volver al catálogo</Button>
    </main>;
  }

  const totalAmount = batch.packages.reduce(
    (sum, pkg) => sum + (quantities[pkg.id] ?? 0) * pkg.unitPrice,
    0
  );

  const buyerFullName = profile
    ? `${profile.firstName} ${profile.paternalLastName}`.trim()
    : undefined;

  return (
    <main style={{ maxWidth: '1060px', margin: '0 auto', padding: '1.25rem 1rem 3rem' }}>
      {feedbackError && (
        <Toast
          message={feedbackError}
          variant="error"
          onClose={() => setFeedbackError(null)}
        />
      )}

      {phase !== 'receipt' && (
        <button
          type="button"
          onClick={handleBackNavigation}
          aria-label="Regresar al paso anterior"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            minHeight: '48px',
            padding: '0.5rem 0.75rem',
            marginBottom: '1rem',
            background: 'transparent',
            border: 'none',
            borderRadius: '12px',
            color: 'var(--color-espresso, #18110a)',
            fontSize: '1rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={24} strokeWidth={2.5} aria-hidden="true" />
          <span>Volver</span>
        </button>
      )}

      {phase === 'packages' && (
        <PackageSelectionStep
          batch={batch}
          quantities={quantities}
          onChangeQuantity={handleQuantityChange}
          onProceedToPayment={() => void handleProceedToPayment()}
        />
      )}

      {phase === 'payment' && pendingOrder && (
        <SimulatedPaymentStep
          totalAmount={pendingOrder.totalPaid || totalAmount}
          clientSecret={pendingOrder.clientSecret}
          isSubmitting={isSubmitting}
          onConfirmPayment={handleConfirmPayment}
        />
      )}

      {phase === 'receipt' && confirmedReceipt && (
        <section aria-label="Comprobante de compra confirmada">
          <OrderReceiptCard
            receipt={confirmedReceipt}
            buyerName={buyerFullName}
          />

          <div
            style={{
              maxWidth: '620px',
              margin: '1.5rem auto 0',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.85rem',
              justifyContent: 'center',
            }}
          >
            <Button variant="outline" onClick={() => window.print()}>
              <Printer size={18} aria-hidden="true" />
              <span>Imprimir / Guardar PDF</span>
            </Button>
            <Button onClick={() => navigate(ROUTES.BUYER.MY_PURCHASES)}>
              Ver mis compras
            </Button>
          </div>
        </section>
      )}
    </main>
  );
};

export default BatchCheckout;
