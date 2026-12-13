import { calculateCashBreakdown, computePersistedStatus } from '../models/businessRules';
import type { CartItem, PaymentMethod, Product, Sale } from '../models/types';
import { getSupabaseClient } from './supabaseClient';

export interface CompleteSaleParams {
  registerId: string;
  cashierId: string;
  initialCash: number;
  paymentMethod: PaymentMethod;
  items: CartItem[];
}

export const salesService = {
  async fetchSalesByRegister(registerId: string): Promise<Sale[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('sales')
      .select('*, sale_items(*, products(name, barcode))')
      .eq('cash_register_id', registerId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Error al consultar ventas del turno: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      ...row,
      total_amount: Number(row.total_amount),
    })) as Sale[];
  },

  async fetchAllSales(): Promise<Sale[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('sales')
      .select('*, profiles(full_name), sale_items(*, products(name, barcode))')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      throw new Error(`Error al cargar el historial de ventas: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      ...row,
      total_amount: Number(row.total_amount),
    })) as Sale[];
  },

  async completeSale({
    registerId,
    cashierId,
    initialCash,
    paymentMethod,
    items,
  }: CompleteSaleParams): Promise<Sale> {
    if (items.length === 0) {
      throw new Error('El carrito está vacío.');
    }

    const supabase = getSupabaseClient();

    // 1. Verify fresh stock directly from Supabase before committing
    const productIds = items.map((item) => item.product.id);
    const { data: freshProducts, error: stockFetchError } = await supabase
      .from('products')
      .select('*')
      .in('id', productIds);

    if (stockFetchError) {
      throw new Error(`Error al verificar stock actual: ${stockFetchError.message}`);
    }

    const productMap = new Map<string, Product>();
    for (const p of (freshProducts ?? []) as Product[]) {
      productMap.set(p.id, {
        ...p,
        cost_price: Number(p.cost_price),
        sale_price: Number(p.sale_price),
        stock_quantity: Number(p.stock_quantity),
        min_stock: Number(p.min_stock),
      });
    }

    for (const item of items) {
      const current = productMap.get(item.product.id);
      if (!current) {
        throw new Error(`El producto "${item.product.name}" ya no existe en el catálogo.`);
      }
      if (item.quantity <= 0) {
        throw new Error(`Cantidad inválida para "${current.name}".`);
      }
      if (item.quantity > current.stock_quantity) {
        throw new Error(
          `Stock insuficiente para "${current.name}" (disponible: ${current.stock_quantity} uds).`
        );
      }
    }

    // 2. Calculate total amount
    const totalAmount =
      Math.round(
        items.reduce((acc, item) => acc + Number(item.product.sale_price) * item.quantity, 0) * 100
      ) / 100;

    // 3. Insert sale header
    const { data: saleRow, error: saleInsertError } = await supabase
      .from('sales')
      .insert({
        cash_register_id: registerId,
        cashier_id: cashierId,
        total_amount: totalAmount,
        payment_method: paymentMethod,
      })
      .select('*')
      .single();

    if (saleInsertError) {
      throw new Error(`No se pudo registrar la venta: ${saleInsertError.message}`);
    }

    // 4. Insert sale items
    const saleItemsPayload = items.map((item) => ({
      sale_id: saleRow.id,
      product_id: item.product.id,
      quantity: item.quantity,
      unit_price: Number(item.product.sale_price),
      subtotal: Math.round(Number(item.product.sale_price) * item.quantity * 100) / 100,
    }));

    const { error: itemsInsertError } = await supabase
      .from('sale_items')
      .insert(saleItemsPayload);

    if (itemsInsertError) {
      throw new Error(`No se pudo registrar el detalle de venta: ${itemsInsertError.message}`);
    }

    // 5. Atomically deduct stock and refresh product status
    for (const item of items) {
      const current = productMap.get(item.product.id)!;
      const nextStock = Math.max(0, current.stock_quantity - item.quantity);
      const nextStatus = computePersistedStatus(
        current.expiration_date,
        nextStock,
        current.status
      );

      const { error: stockUpdateError } = await supabase
        .from('products')
        .update({
          stock_quantity: nextStock,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', current.id);

      if (stockUpdateError) {
        throw new Error(
          `Venta guardada, pero hubo un error descontando stock de "${current.name}": ${stockUpdateError.message}`
        );
      }
    }

    // 6. Keep cash_registers.expected_cash synchronized in Supabase
    const registerSales = await this.fetchSalesByRegister(registerId);
    const breakdown = calculateCashBreakdown(initialCash, registerSales);
    await supabase
      .from('cash_registers')
      .update({ expected_cash: breakdown.expectedCash })
      .eq('id', registerId);

    return {
      ...saleRow,
      total_amount: Number(saleRow.total_amount),
    } as Sale;
  },
};
