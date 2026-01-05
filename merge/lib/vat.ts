// UAE VAT Configuration
export const UAE_VAT_RATE = 0.05; // 5% VAT

export interface VATBreakdown {
  subtotal: number;
  vatAmount: number;
  total: number;
  vatRate: number;
}

/**
 * Calculate VAT breakdown from a subtotal amount
 * @param subtotal - Amount before VAT
 * @returns VAT breakdown with subtotal, VAT amount, and total
 */
export function calculateVAT(subtotal: number): VATBreakdown {
  const vatAmount = Math.round(subtotal * UAE_VAT_RATE * 100) / 100;
  const total = Math.round((subtotal + vatAmount) * 100) / 100;
  
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    vatAmount,
    total,
    vatRate: UAE_VAT_RATE,
  };
}

/**
 * Extract VAT from a VAT-inclusive amount
 * @param totalWithVat - Amount including VAT
 * @returns VAT breakdown
 */
export function extractVATFromTotal(totalWithVat: number): VATBreakdown {
  const subtotal = Math.round((totalWithVat / (1 + UAE_VAT_RATE)) * 100) / 100;
  const vatAmount = Math.round((totalWithVat - subtotal) * 100) / 100;
  
  return {
    subtotal,
    vatAmount,
    total: totalWithVat,
    vatRate: UAE_VAT_RATE,
  };
}

/**
 * Format VAT amount for display
 * @param amount - Amount to format
 * @returns Formatted string with AED currency
 */
export function formatCurrency(amount: number): string {
  return `AED ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format VAT rate as percentage
 * @returns Formatted VAT rate string
 */
export function formatVATRate(): string {
  return `${(UAE_VAT_RATE * 100).toFixed(0)}%`;
}
