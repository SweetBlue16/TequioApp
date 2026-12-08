import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { Toast } from '@/components/common/Toast';
import { BatchPublicDetailView } from '@/components/catalog/BatchPublicDetailView/BatchPublicDetailView';
import { JoinTequioModal } from '@/components/home/JoinTequioModal';
import { ROUTES } from '@/constants/routes';
import { useSession } from '@/contexts/AuthContext';
import { batchService } from '@/services/batches/BatchService';
import type { ProducerBatch } from '@/types/batch/Batch';

/**
 * Orchestrates loading and displaying the public detail of an active batch.
 */
export const BatchDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { session } = useSession();

  const batchId = Number(id);
  const isValidBatchId = Number.isInteger(batchId) && batchId > 0;

  const [batch, setBatch] = useState<ProducerBatch | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isValidBatchId);
  const [hasError, setHasError] = useState<boolean>(!isValidBatchId);
  const [attempt, setAttempt] = useState<number>(0);
  const [ownBatchWarning, setOwnBatchWarning] = useState<string | null>(null);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!isValidBatchId) {
      return;
    }

    let isMounted = true;

    const fetchDetail = async (): Promise<void> => {
      try {
        const result = await batchService.getBatchById(batchId);
        if (isMounted) {
          setBatch(result);
        }
      } catch (error) {
        console.error('Could not load batch detail.', error);
        if (isMounted) {
          setHasError(true);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [batchId, isValidBatchId, attempt]);

  const handleRetry = (): void => {
    setHasError(false);
    setIsLoading(true);
    setAttempt((prev) => prev + 1);
  };

  const handleBack = (): void => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(ROUTES.PUBLIC.CATALOG);
  };

  const checkoutPath = `${ROUTES.PUBLIC.CATALOG}/lotes/${batchId}/apartar`;

  const handleReserve = (): void => {
    if (!session) {
      setIsJoinModalOpen(true);
      return;
    }

    if (
      batch?.producerId !== undefined &&
      Number(session.userId) === Number(batch.producerId)
    ) {
      setOwnBatchWarning('Es tu propio producto, no puedes apartar paquetes de tu propio lote.');
      return;
    }

    navigate(checkoutPath);
  };

  const handleGuestAuthRedirect = (authRoute: string): void => {
    setIsJoinModalOpen(false);
    navigate(authRoute, { state: { from: checkoutPath || location.pathname } });
  };

  if (isLoading) {
    return (
      <main style={{ maxWidth: '1040px', margin: '40px auto', padding: '0 16px', textAlign: 'center' }}>
        <output>Cargando información del lote…</output>
      </main>
    );
  }

  if (hasError || !batch) {
    return (
      <main style={{ maxWidth: '1040px', margin: '40px auto', padding: '0 16px', textAlign: 'center' }}>
        <Toast message="No pudimos cargar el detalle de este lote." variant="error" />
        <div style={{ marginTop: '16px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <Button onClick={handleRetry}>Reintentar</Button>
          <Button variant="outline" onClick={() => navigate(ROUTES.PUBLIC.CATALOG)}>
            Ir al catálogo
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main>
      {ownBatchWarning && (
        <Toast
          message={ownBatchWarning}
          variant="error"
          onClose={() => setOwnBatchWarning(null)}
        />
      )}

      <BatchPublicDetailView
        batch={batch}
        onBack={handleBack}
        onReserve={handleReserve}
      />

      <JoinTequioModal
        isOpen={isJoinModalOpen}
        batchName={batch.batchName}
        onClose={() => setIsJoinModalOpen(false)}
        onGoToRegister={() => handleGuestAuthRedirect(ROUTES.AUTH.REGISTER)}
        onGoToLogin={() => handleGuestAuthRedirect(ROUTES.AUTH.LOGIN)}
      />
    </main>
  );
};

export default BatchDetail;