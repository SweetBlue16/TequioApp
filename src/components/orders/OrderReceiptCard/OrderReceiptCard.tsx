import React from 'react';
import { ColorBar } from '@/components/common/ColorBar';
import type { BuyerOrderReceipt } from '@/types/order/Order';
import styles from './OrderReceiptCard.module.css';

/**
 * Properties contract for the OrderReceiptCard component.
 */
export interface OrderReceiptCardProps {
  /** Digital order receipt data to render */
  readonly receipt: BuyerOrderReceipt;
  /** Optional authenticated buyer display name for the greeting */
  readonly buyerName?: string | null;
}

const formatCurrencyMxn = (amount: number): string =>
  `${new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)} MXN`;

const buildDeliveryLocationText = (name: string, address: string): string => {
  const cleanName = name.trim();
  const cleanAddress = address.trim();
  if (cleanName && cleanAddress) {
    return `${cleanName} — ${cleanAddress}`;
  }
  return cleanAddress || cleanName || 'Consulta la dirección en tu historial de compras.';
};

/**
 * Renders the standardized Tequio purchase receipt matching the official email ticket format.
 */
export const OrderReceiptCard: React.FC<OrderReceiptCardProps> = ({
  receipt,
  buyerName,
}) => {
  const isDelivered = receipt.deliveryStatus.trim().toLowerCase() === 'delivered';
  const greetingText = buyerName?.trim() ? `Hola, ${buyerName.trim()}:` : 'Hola:';
  const locationText = buildDeliveryLocationText(
    receipt.deliveryPointName,
    receipt.deliveryPointAddress
  );
  const businessHoursText =
    receipt.deliveryPointBusinessHours?.trim() ||
    'Consulta el horario directamente en el detalle del punto de entrega.';

  return (
    <article className={styles.receiptCard} aria-labelledby={`receipt-title-${receipt.orderId}`}>
      <ColorBar height={8} />

      <header className={styles.headerSection}>
        <div className={styles.topBar}>
          <span className={styles.brandLabel}>TEQUIO</span>
          <span
            className={`${styles.statusBadge} ${isDelivered ? styles.statusBadgeDelivered : ''}`}
          >
            {isDelivered ? 'Pedido entregado' : 'Compra confirmada'}
          </span>
        </div>

        <h2 id={`receipt-title-${receipt.orderId}`} className={styles.title}>
          Tu comprobante de compra
        </h2>

        <div className={styles.metaBox}>
          <div className={styles.metaRow}>
            <span className={styles.metaLabel}>Folio de la orden:</span>
            <span className={styles.metaFolio}>{receipt.orderFolio}</span>
          </div>
          <div className={styles.metaRow}>
            <span className={styles.metaLabel}>Fecha de compra:</span>
            <span className={styles.metaValue}>{receipt.formattedTransactionDate}</span>
          </div>
          <div className={styles.metaRow}>
            <span className={styles.metaLabel}>Productor:</span>
            <span className={styles.metaValue}>{receipt.producerName}</span>
          </div>
        </div>
      </header>

      <div className={styles.bodySection}>
        <p className={styles.greeting}>{greetingText}</p>
        <p className={styles.introText}>
          Registramos tu compra correctamente. Guarda este comprobante y muestra tu código al productor cuando recojas tu pedido.
        </p>

        {receipt.deliveryCode && (
          <div className={styles.deliveryCodeBanner} aria-label="Código único de entrega física">
            <p className={styles.codeCaption}>Código único de entrega física</p>
            <p className={styles.codeValue}>{receipt.deliveryCode}</p>
            <p className={styles.codeHelper}>
              Compártelo únicamente al recibir tus productos en el punto de entrega.
            </p>
          </div>
        )}

        <h3 className={styles.sectionHeading}>Paquetes comprados</h3>
        <div className={styles.tableWrapper}>
          <table className={styles.packagesTable}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Paquete</th>
                <th style={{ textAlign: 'center' }}>Cantidad</th>
                <th style={{ textAlign: 'right' }}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {receipt.details.map((item) => (
                <tr key={`${item.packageId}-${item.orderDetailId ?? item.packageName}`}>
                  <td className={styles.pkgNameCell}>{item.packageName}</td>
                  <td className={styles.pkgQtyCell}>{item.quantity}</td>
                  <td className={styles.pkgSubtotalCell}>{formatCurrencyMxn(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={styles.totalBox}>
          <span className={styles.totalLabel}>Total pagado</span>
          <span className={styles.totalValue}>{formatCurrencyMxn(receipt.totalPaid)}</span>
        </div>

        <h3 className={styles.sectionHeading}>Punto de entrega</h3>
        <div className={styles.locationBox}>
          <p className={styles.boxEyebrow}>Dirección</p>
          <p className={styles.locationText}>{locationText}</p>
        </div>

        <div className={styles.hoursBox}>
          <p className={styles.boxEyebrow}>Horario de atención</p>
          <p className={styles.hoursText}>{businessHoursText}</p>
        </div>
      </div>

      <footer className={styles.footerSection}>
        <p className={styles.footerText}>
          Tequio · Gracias por apoyar directamente a los productores locales
        </p>
      </footer>
    </article>
  );
};

export default OrderReceiptCard;