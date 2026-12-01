import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
import type { CreateBatchPackagePayload, SaveBatchPayload } from '@/types/batch/Batch';
import { useSession } from '@/contexts/AuthContext';
import { createClient } from '@/services/api';
import { TokenStorage } from '@/services/auth/TokenStorage';
import { ProductService } from '@/services/products/ProductService';
import { deliveryPointService } from '@/services/deliveryPoints/DeliveryPointService';
import { batchService } from '@/services/batches/BatchService';
import { ROUTES } from '@/constants/routes';
import styles from './AddBatch.module.css';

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
 * Multi-step wizard page orchestrator for publishing a new producer batch (/panel-vendedor/lotes/nuevo).
 */
export const AddBatch: React.FC = () => {
  const navigate = useNavigate();
  const { session } = useSession();

  const producerId = session?.userId ? Number(session.userId) : 1;

  const [currentStep, setCurrentStep] = useState<number>(1);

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

    productService
      .getProductsByProducer(producerId, 1, 100)
      .then((response) => {
        if (!isCurrent) return;
        const list = response?.products ?? response?.items ?? [];
        setProducts(list.filter((item) => item.isActive ?? true));
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          console.error('Error al cargar productos del productor:', error);
          setToastMessage('No se pudieron cargar tus productos activos.');
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingProducts(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [producerId]);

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
    if (!campaignDraft.batchName.trim()) {
      setCampaignDraft((prev) => ({ ...prev, batchName: product.name }));
    }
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

  const handlePublishBatch = async (): Promise<void> => {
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
      await batchService.createBatch(payload);
      setShowSuccessModal(true);

      setTimeout(() => {
        setShowSuccessModal(false);
        void navigate(ROUTES.PRODUCER.BATCHES);
      }, 1600);
    } catch (error) {
      console.error('Error al publicar lote:', error);
      setToastMessage('No se pudo publicar el lote. Verifica los datos e inténtalo de nuevo.');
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

        <h1 className={styles.pageTitle}>Nuevo lote</h1>
      </header>

      <Stepper steps={WIZARD_STEPS} currentStep={currentStep} />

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
          onBack={() => setCurrentStep(1)}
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
          onSubmit={handlePublishBatch}
        />
      )}

      <Modal isOpen={showSuccessModal} title="El lote se publicó correctamente">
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

export default AddBatch;