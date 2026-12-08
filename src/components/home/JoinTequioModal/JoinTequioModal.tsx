import React from 'react';
import { X } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import logoTequio from '@/assets/images/logoTequio.png';
import styles from './JoinTequioModal.module.css';

interface JoinTequioModalProps {
  /** Controls dialog visibility. */
  readonly isOpen: boolean;
  /** Optional batch title shown as context for the guest reservation attempt. */
  readonly batchName?: string | null;
  /** Closes the modal without navigating away. */
  readonly onClose: () => void;
  /** Redirects to /registro preserving the return route. */
  readonly onGoToRegister: () => void;
  /** Redirects to /login preserving the return route. */
  readonly onGoToLogin: () => void;
}

/**
 * Framed invitation modal shown when an unauthenticated visitor clicks "Apartar".
 * Uses consistent "paquete" terminology and avoids duplicate modal headings.
 */
export const JoinTequioModal: React.FC<JoinTequioModalProps> = ({
  isOpen,
  batchName,
  onClose,
  onGoToRegister,
  onGoToLogin,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Únete a Tequio para apartar tu paquete"
    >
      <div className={styles.framedBanner}>
        <button
          type="button"
          className={styles.closeIconButton}
          onClick={onClose}
          aria-label="Cerrar ventana"
        >
          <X size={20} strokeWidth={2.5} aria-hidden="true" />
        </button>

        <img
          src={logoTequio}
          alt="Tequio"
          className={styles.logoBadge}
        />

        {batchName && (
          <span className={styles.batchHighlight}>
            Lote: {batchName}
          </span>
        )}

        <p className={styles.description}>
          Regístrate gratis en menos de un minuto para apartar tu paquete y apoyar a
          productores locales.
        </p>

        <div className={styles.actionsGroup}>
          <Button
            type="button"
            variant="terracotta"
            className={styles.primaryAction}
            onClick={onGoToRegister}
          >
            Crear cuenta gratis
          </Button>

          <Button
            type="button"
            variant="outline"
            className={styles.secondaryAction}
            onClick={onGoToLogin}
          >
            Ya tengo cuenta, iniciar sesión
          </Button>
        </div>

        <button
          type="button"
          className={styles.dismissButton}
          onClick={onClose}
        >
          Seguir explorando
        </button>
      </div>
    </Modal>
  );
};

export default JoinTequioModal;