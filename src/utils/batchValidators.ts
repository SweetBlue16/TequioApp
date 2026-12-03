import type { CreateBatchPackagePayload } from '@/types/batch/Batch';

/**
 * Validates that a closed package name has 2..150 chars and is unique within the batch.
 */
export const validatePackageName = (
  packageName: string,
  existingPackages: readonly CreateBatchPackagePayload[]
): string | null => {
  const trimmed = packageName.trim();
  if (!trimmed) {
    return 'Ingresa el nombre del paquete o presentación.';
  }
  if (trimmed.length < 2) {
    return 'El nombre del paquete debe tener al menos 2 caracteres.';
  }
  if (trimmed.length > 150) {
    return 'El nombre del paquete no debe exceder 150 caracteres.';
  }
  const normalizedTarget = trimmed.toLowerCase();
  const isDuplicate = existingPackages.some(
    (pkg) => pkg.packageName.trim().toLowerCase() === normalizedTarget
  );
  if (isDuplicate) {
    return 'Ya agregaste un paquete con ese mismo nombre en este lote.';
  }
  return null;
};

/**
 * Validates the closed package content description.
 */
export const validatePackageContent = (content: string): string | null => {
  const trimmed = content.trim();
  if (!trimmed) {
    return 'Describe el contenido del empaque cerrado.';
  }
  if (trimmed.length < 2) {
    return 'El contenido debe tener al menos 2 caracteres.';
  }
  if (trimmed.length > 300) {
    return 'El contenido no debe exceder 300 caracteres.';
  }
  return null;
};

/**
 * Validates that unit price is a positive number within CreateBatchPackageDto bounds.
 */
export const validatePackagePrice = (rawPrice: string): string | null => {
  if (!rawPrice.trim()) {
    return 'Ingresa el precio unitario del paquete.';
  }
  const numericPrice = Number(rawPrice);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return 'El precio del paquete debe ser mayor a cero.';
  }
  if (numericPrice > 9999999.99) {
    return 'El precio excede el límite permitido.';
  }
  return null;
};

/**
 * Validates that available package stock is a positive integer >= 1.
 */
export const validatePackageQuantity = (rawQuantity: string): string | null => {
  if (!rawQuantity.trim()) {
    return 'Ingresa la cantidad disponible.';
  }
  const numericQty = Number(rawQuantity);
  if (!Number.isInteger(numericQty) || numericQty < 1) {
    return 'La cantidad disponible debe ser un número entero mayor a cero.';
  }
  return null;
};

/**
 * Validates all fields of a single closed package before appending it to the batch.
 */
export const validatePackageDraft = (
  draft: {
    packageName: string;
    content: string;
    price: string;
    availableQuantity: string;
  },
  existingPackages: readonly CreateBatchPackagePayload[]
): Record<string, string> => {
  const errors: Record<string, string> = {};

  const nameError = validatePackageName(draft.packageName, existingPackages);
  if (nameError) errors.packageName = nameError;

  const contentError = validatePackageContent(draft.content);
  if (contentError) errors.content = contentError;

  const priceError = validatePackagePrice(draft.price);
  if (priceError) errors.price = priceError;

  const quantityError = validatePackageQuantity(draft.availableQuantity);
  if (quantityError) errors.availableQuantity = quantityError;

  return errors;
};

/**
 * Validates batch title (3..150 chars matching CreateBatchRequestDto).
 */
export const validateBatchName = (batchName: string): string | null => {
  const trimmed = batchName.trim();
  if (!trimmed) {
    return 'Ingresa el nombre descriptivo del lote.';
  }
  if (trimmed.length < 3) {
    return 'El nombre del lote debe tener al menos 3 caracteres.';
  }
  if (trimmed.length > 150) {
    return 'El nombre del lote no debe exceder 150 caracteres.';
  }
  return null;
};

/**
 * Validates batch campaign description.
 */
export const validateBatchDescription = (description: string): string | null => {
  const trimmed = description.trim();
  if (!trimmed) {
    return 'Ingresa la descripción de la cosecha o lote.';
  }
  if (trimmed.length < 10) {
    return 'La descripción debe tener al menos 10 caracteres.';
  }
  if (trimmed.length > 600) {
    return 'La descripción no debe exceder 600 caracteres.';
  }
  return null;
};

/**
 * Validates minimum package goal (>= 1 and <= total available capacity if already defined).
 */
export const validateMinimumGoal = (
  rawGoal: string,
  totalAvailableCapacity?: number
): string | null => {
  if (!rawGoal.trim()) {
    return 'Ingresa la meta mínima comunitaria en paquetes.';
  }
  const numericGoal = Number(rawGoal);
  if (!Number.isInteger(numericGoal) || numericGoal < 1) {
    return 'La meta mínima debe ser un número entero mayor o igual a 1.';
  }
  if (
    totalAvailableCapacity !== undefined &&
    totalAvailableCapacity > 0 &&
    numericGoal > totalAvailableCapacity
  ) {
    return `La meta mínima no puede superar la capacidad total de tus paquetes (${totalAvailableCapacity}).`;
  }
  return null;
};

/**
 * Returns the current date and time in Mexico City timezone (America/Mexico_City).
 */
export const getMexicoNow = (): Date => {
  const mexicoDateString = new Date().toLocaleString('en-US', {
    timeZone: 'America/Mexico_City',
  });
  return new Date(mexicoDateString);
};

/**
 * Formats the current Mexico City date and time as YYYY-MM-DDTHH:mm for datetime-local inputs.
 */
export const getMexicoMinDateTimeLocal = (): string => {
  const mexicoNow = getMexicoNow();
  const pad = (value: number): string => String(value).padStart(2, '0');
  const year = mexicoNow.getFullYear();
  const month = pad(mexicoNow.getMonth() + 1);
  const day = pad(mexicoNow.getDate());
  const hours = pad(mexicoNow.getHours());
  const minutes = pad(mexicoNow.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

/**
 * Validates that the batch deadline is strictly in the future according to Mexico City time.
 */
export const validateBatchDeadline = (deadlineIsoLocal: string): string | null => {
  if (!deadlineIsoLocal.trim()) {
    return 'Selecciona la fecha y hora límite de apartado.';
  }
  const parsedDate = new Date(deadlineIsoLocal);
  if (Number.isNaN(parsedDate.getTime())) {
    return 'La fecha límite ingresada no es válida.';
  }
  const mexicoNow = getMexicoNow();
  if (parsedDate.getTime() <= mexicoNow.getTime()) {
    return 'La fecha y hora límite deben ser posteriores a la hora actual en México.';
  }
  return null;
};