import { Check } from 'lucide-react';
import { Modal, type ModalProps } from './Modal';
import styles from './Modal.module.css';

export function SuccessModal({ children, ...props }: Readonly<ModalProps>) {
  return (
    <Modal {...props}>
      <div className={styles.successIconOrb} aria-hidden="true">
        <Check size={40} strokeWidth={3} />
      </div>
      {children}
    </Modal>
  );
}
