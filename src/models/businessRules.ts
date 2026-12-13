import type {
  CashRegisterBreakdown,
  Product,
  ProductStatus,
  Sale,
  TrafficLightInfo,
} from './types';

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToLocalDate(days: number, baseDate: Date = new Date()): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  copy.setDate(copy.getDate() + days);
  return getLocalDateString(copy);
}

export function getDaysUntilExpiration(expirationDate: string | null): number | null {
  if (!expirationDate) return null;
  const clean = expirationDate.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return null;

  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const targetMidnight = new Date(y, m - 1, d);
  const diffMs = targetMidnight.getTime() - todayMidnight.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function evaluateProductTrafficLight(
  product: Pick<Product, 'expiration_date' | 'stock_quantity' | 'status'>,
  ignoreManualDamaged = false
): TrafficLightInfo {
  const daysRemaining = getDaysUntilExpiration(product.expiration_date);

  if (!ignoreManualDamaged && product.status === 'danado') {
    if (product.stock_quantity <= 0) {
      return {
        status: 'danado',
        label: 'Dañado / Vencido',
        daysRemaining,
        reason: 'Stock agotado (0 uds)',
      };
    }
    if (daysRemaining !== null && daysRemaining <= 0) {
      return {
        status: 'danado',
        label: 'Dañado / Vencido',
        daysRemaining,
        reason: daysRemaining === 0 ? 'Vence hoy' : `Vencido hace ${Math.abs(daysRemaining)} d`,
      };
    }
    return {
      status: 'danado',
      label: 'Dañado / Vencido',
      daysRemaining,
      reason: 'Marcado como merma / dañado',
    };
  }

  if (product.stock_quantity <= 0) {
    return {
      status: 'danado',
      label: 'Dañado / Vencido',
      daysRemaining,
      reason: 'Stock agotado (0 uds)',
    };
  }

  if (daysRemaining !== null && daysRemaining <= 0) {
    return {
      status: 'danado',
      label: 'Dañado / Vencido',
      daysRemaining,
      reason: daysRemaining === 0 ? 'Vence hoy' : `Vencido hace ${Math.abs(daysRemaining)} d`,
    };
  }

  if (daysRemaining !== null && daysRemaining >= 1 && daysRemaining <= 15) {
    return {
      status: 'por_danar',
      label: 'Por dañar',
      daysRemaining,
      reason: daysRemaining === 1 ? 'Vence mañana' : `Vence en ${daysRemaining} días`,
    };
  }

  return {
    status: 'bueno',
    label: 'Bueno',
    daysRemaining,
    reason: daysRemaining !== null ? `Vence en ${daysRemaining} días` : 'Sin fecha de vencimiento',
  };
}

export function computePersistedStatus(
  expirationDate: string | null,
  stockQuantity: number,
  explicitStatus?: ProductStatus
): ProductStatus {
  if (explicitStatus === 'danado') return 'danado';
  const info = evaluateProductTrafficLight(
    {
      expiration_date: expirationDate,
      stock_quantity: stockQuantity,
      status: explicitStatus ?? 'bueno',
    },
    true
  );
  return info.status;
}

export function calculateCashBreakdown(
  initialCash: number,
  sales: Pick<Sale, 'total_amount' | 'payment_method'>[]
): CashRegisterBreakdown {
  let cashSales = 0;
  let transferSales = 0;
  let cardSales = 0;

  for (const sale of sales) {
    const amount = Number(sale.total_amount) || 0;
    if (sale.payment_method === 'efectivo') {
      cashSales += amount;
    } else if (sale.payment_method === 'transferencia') {
      transferSales += amount;
    } else if (sale.payment_method === 'tarjeta') {
      cardSales += amount;
    }
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const totalSales = round2(cashSales + transferSales + cardSales);
  const expectedCash = round2(Number(initialCash) + cashSales);

  return {
    initialCash: round2(Number(initialCash)),
    cashSales: round2(cashSales),
    transferSales: round2(transferSales),
    cardSales: round2(cardSales),
    totalSales,
    expectedCash,
    salesCount: sales.length,
  };
}

export function calculateCashDifference(countedCash: number, expectedCash: number): number {
  return Math.round((countedCash - expectedCash) * 100) / 100;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function formatDateShort(isoOrDate: string | null): string {
  if (!isoOrDate) return 'Sin fecha';
  const clean = isoOrDate.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return isoOrDate;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}
