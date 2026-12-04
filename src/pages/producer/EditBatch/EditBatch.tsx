import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Check } from 'lucide-react';
import { Stepper } from '@/components/common/Stepper';
import { Modal } from '@/components/common/Modal';
import { Toast } from '@/components/common/Toast';
import { BatchProductStep } from '@/components/producer/batches/BatchProductStep';
import { BatchInfoStep } from '@/components/producer/batches/BatchInfoStep';
import type { BatchCampaignDraft } from '@/components/producer/batches/BatchInfoStep';
import { BatchPackagesStep } from '@/components/producer/batches/BatchPackagesStep';
import { BatchSummaryStep } from '@/components/producer/batches/BatchSummaryStep';
import type { ProductItemResponse } from '@/types/product/Product';
import type { DeliveryPoint } from '@/types/deliveryPoint/DeliveryPoint';
import type {
  CreateBatchPackagePayload,
  ProducerBatch,
  SaveBatchPayload,
} from '@/types/batch/Batch';
import { useSession } from '@/contexts/AuthContext';
import { createClient } from '@/services/api';
import { TokenStorage } from '@/services/auth/TokenStorage';
import { ProductService } from '@/services/products/ProductService';
import { deliveryPointService } from '@/services/deliveryPoints/DeliveryPointService';
import { batchService } from '@/services/batches/BatchService';
import { ROUTES } from '@/constants/routes';
import styles from '../AddBatch/AddBatch.module.css';

const productService = new ProductService(createClient(new TokenStorage()));

const WIZARD_STEPS = [
  { stepNumber: 1, label: 'Producto base' },
  { stepNumber: 2, label: 'Datos de lote' },
  { stepNumber: 3, label: 'Paquetes' },
  { stepNumber: 4, label: 'Entrega y resumen' },
];

const INITIAL_CAMPAIGN_DRAFT: BatchCampaignDraft = {
  batchName: '',
  description: '',
  minimumGoal: '',
  deadline: '',
};

/**
 * Converts a localized Mexican date string ("dd/MM/yyyy, hh:mm a. m.") or ISO date
 * into the "YYYY-MM-DDTHH:mm" format required by datetime-local inputs.
 */
const parseDeadlineToInputFormat = (rawDeadline: string): string => {
  const mxMatch = rawDeadline.match(
    /(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{1,2}):(\d{2})(?:\s*(a\.?\s*m\.?|p\.?\s*m\.?))?/i
  );

  if (mxMatch) {
    const [, day, month, year, rawHour, minute, meridiem] = mxMatch;
    let hours = Number(rawHour);

    if (meridiem) {
      const isPm = /p/i.test(meridiem);
      if (isPm && hours < 12) hours += 12;
      if (!isPm && hours === 12) hours = 0;
    }

    return `${year}-${month}-${day}T${String(hours).padStart(2, '0')}:${minute}`;
  }

  const parsed = new Date(rawDeadline);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  const mxDate = new Date(
    parsed.toLocaleString('en-US', { timeZone: 'America/Mexico_City' })
  );
  const pad = (val: number): string => String(val).padStart(2, '0');
  return `${mxDate.getFullYear()}-${pad(mxDate.getMonth() + 1)}-${pad(
    mxDate.getDate()
  )}T${pad(mxDate.getHours())}:${pad(mxDate.getMinutes())}`;
};

const buildFallbackProduct = (batch: ProducerBatch): ProductItemResponse => ({
  id: batch.baseProductId,
  name: batch.productName,
  shortDescription: batch.description,
  categoryId: 0,
  measurementUnit: 'Paquete',
  imageUrl: batch.productImageUrl ?? '',
  isActive: true,
});

/**
 * Multi-step wizard page for editing an active producer batch (/panel-vendedor/lotes/edicion/:id).
 */
export const EditBatch: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { session } = useSession();

  const batchId = Number(id);
  const producerId = session?.userId ? Number(session.userId) : 1;

  const [currentStep, setCurrentStep] = useState<number>(2);
  const [isLoadingBatch, setIsLoadingBatch] = useState<boolean>(true);

  // Catalog products (Step 1)
  const [products, setProducts] = useState<readonly ProductItemResponse[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [selectedProduct, setSelectedProduct] = useState<ProductItemResponse | null>(null);

  // Campaign metadata (Step 2)
  const [campaignDraft, setCampaignDraft] = useState<BatchCampaignDraft>(INITIAL_CAMPAIGN_DRAFT);

  // Closed packages (Step 3)
  const [packages, setPackages] = useState<readonly CreateBatchPackagePayload[]>([]);

  // Authorized delivery points (Step 4)
  const [deliveryPoints, setDeliveryPoints] = useState<readonly DeliveryPoint[]>([]);
  const [isLoadingPoints, setIsLoadingPoints] = useState<boolean>(true);
  const [selectedDeliveryPointId, setSelectedDeliveryPointId] = useState<number | null>(null);

  // Submission & feedback state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    if (!Number.isInteger(batchId) || batchId <= 0) {
      void navigate(ROUTES.PRODUCER.BATCHES);
      return;
    }

    Promise.all([
      batchService.getBatchById(batchId),
      productService.getProductsByProducer(producerId, 1, 100),
    ])
      .then(([batchDetail, productsResponse]) => {
        if (!isCurrent) return;

        const productList = (
          productsResponse?.products ??
          productsResponse?.items ??
          []
        ).filter((item) => item.isActive ?? true);

        setProducts(productList);

        const matchedProduct =
          productList.find((p) => p.id === batchDetail.baseProductId) ??
          buildFallbackProduct(batchDetail);

        setSelectedProduct(matchedProduct);
        setCampaignDraft({
          batchName: batchDetail.batchName,
          description: batchDetail.description,
          minimumGoal: String(batchDetail.minimumGoalPackages),
          deadline: parseDeadlineToInputFormat(batchDetail.deadline),
        });
        setPackages(
          batchDetail.packages.map((pkg) => ({
            packageId: pkg.id,
            packageName: pkg.packageName,
            content: pkg.content,
            price: pkg.unitPrice,
            availableQuantity: pkg.availableQuantity,
          }))
        );
        setSelectedDeliveryPointId(batchDetail.deliveryPoint.id);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          console.error('Error al cargar el lote para edición:', error);
          setToastMessage('No se pudo cargar la información del lote.');
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingBatch(false);
          setIsLoadingProducts(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [batchId, producerId, navigate]);

  useEffect(() => {
    let isCurrent = true;

    deliveryPointService
      .getDeliveryPoints(1, 100)
      .then((response) => {
        if (!isCurrent) return;
        const activePoints = response.items.filter((point) => point.isActive);
        setDeliveryPoints(activePoints);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          console.error('Error al cargar puntos de entrega:', error);
          setToastMessage('No se pudieron cargar los puntos de entrega autorizados.');
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingPoints(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const handleBackNavigation = (): void => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      return;
    }
    void navigate(ROUTES.PRODUCER.BATCHES);
  };

  const handleSelectProduct = (product: ProductItemResponse): void => {
    setSelectedProduct(product);
    setCurrentStep(2);
  };

  const handleCampaignFieldChange = (
    field: keyof BatchCampaignDraft,
    value: string
  ): void => {
    setCampaignDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddPackage = (newPackage: CreateBatchPackagePayload): void => {
    setPackages((prev) => [...prev, newPackage]);
  };

  const handleRemovePackage = (targetIndex: number): void => {
    setPackages((prev) => prev.filter((_, index) => index !== targetIndex));
  };

  const handleSaveChanges = async (): Promise<void> => {
    if (!selectedProduct || selectedDeliveryPointId === null) {
      return;
    }

    const payload: SaveBatchPayload = {
      baseProductId: selectedProduct.id,
      deliveryPointId: selectedDeliveryPointId,
      batchName: campaignDraft.batchName.trim(),
      description: campaignDraft.description.trim(),
      minimumGoal: Number(campaignDraft.minimumGoal),
      deadline: new Date(campaignDraft.deadline).toISOString(),
      packages,
    };

    try {
      setIsSubmitting(true);
      await batchService.updateBatch(batchId, payload);
      setShowSuccessModal(true);

      setTimeout(() => {
        setShowSuccessModal(false);
        void navigate(ROUTES.PRODUCER.BATCHES);
      }, 1600);
    } catch (error: unknown) {
      console.error('Error al actualizar el lote:', error);
      const backendMsg =
        (error as { response?: { data?: { message?: string; mensaje?: string } } })
          ?.response?.data?.message ??
        (error as { response?: { data?: { message?: string; mensaje?: string } } })
          ?.response?.data?.mensaje;

      setToastMessage(
        backendMsg ??
          'No se pudieron guardar los cambios. Verifica las reglas del lote e inténtalo de nuevo.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <header className={styles.headerRow}>
        <button
          type="button"
          onClick={handleBackNavigation}
          className={styles.backButton}
          aria-label={currentStep > 1 ? 'Volver al paso anterior' : 'Volver a Mis lotes'}
        >
          <ChevronLeft size={34} strokeWidth={2.8} />
        </button>

        <h1 className={styles.pageTitle}>Editar lote</h1>
      </header>

      <Stepper steps={WIZARD_STEPS} currentStep={currentStep} />

      {isLoadingBatch ? (
        <p>Cargando información del lote...</p>
      ) : (
        <>
          {currentStep === 1 && (
            <BatchProductStep
              products={products}
              isLoading={isLoadingProducts}
              selectedProductId={selectedProduct?.id ?? null}
              onSelectProduct={handleSelectProduct}
            />
          )}

          {currentStep === 2 && selectedProduct && (
            <BatchInfoStep
              baseProductName={selectedProduct.name}
              values={campaignDraft}
              onChangeField={handleCampaignFieldChange}
              onBack={() => void navigate(ROUTES.PRODUCER.BATCHES)}
              onNext={() => setCurrentStep(3)}
            />
          )}

          {currentStep === 3 && selectedProduct && (
            <BatchPackagesStep
              baseMeasurementUnit={selectedProduct.measurementUnit || 'Pieza'}
              minimumGoal={Number(campaignDraft.minimumGoal) || 1}
              packages={packages}
              onAddPackage={handleAddPackage}
              onRemovePackage={handleRemovePackage}
              onBack={() => setCurrentStep(2)}
              onNext={() => setCurrentStep(4)}
            />
          )}

          {currentStep === 4 && selectedProduct && (
            <BatchSummaryStep
              product={selectedProduct}
              campaign={campaignDraft}
              packages={packages}
              deliveryPoints={deliveryPoints}
              isLoadingPoints={isLoadingPoints}
              selectedDeliveryPointId={selectedDeliveryPointId}
              onSelectDeliveryPoint={setSelectedDeliveryPointId}
              isSubmitting={isSubmitting}
              onBack={() => setCurrentStep(3)}
              onSubmit={handleSaveChanges}
            />
          )}
        </>
      )}

      <Modal isOpen={showSuccessModal} title="Los cambios del lote se guardaron correctamente">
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

export default EditBatch;