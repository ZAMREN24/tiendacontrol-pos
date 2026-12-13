import { calculateCashBreakdown, calculateCashDifference } from '../models/businessRules';
import type { CashRegister, Sale } from '../models/types';
import { getSupabaseClient } from './supabaseClient';

function normalizeRegister(row: Record<string, unknown>): CashRegister {
  return {
    id: String(row.id),
    cashier_id: String(row.cashier_id),
    opened_at: String(row.opened_at),
    closed_at: row.closed_at ? String(row.closed_at) : null,
    initial_cash: Number(row.initial_cash),
    expected_cash: Number(row.expected_cash ?? 0),
    counted_cash: row.counted_cash !== null && row.counted_cash !== undefined ? Number(row.counted_cash) : null,
    difference: row.difference !== null && row.difference !== undefined ? Number(row.difference) : null,
    status: row.status as CashRegister['status'],
    profiles: (row.profiles as CashRegister['profiles']) ?? null,
  };
}

export const cashRegisterService = {
  async fetchOpenRegister(cashierId: string): Promise<CashRegister | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cash_registers')
      .select('*, profiles(full_name, role)')
      .eq('cashier_id', cashierId)
      .eq('status', 'abierta')
      .order('opened_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Error al consultar el estado de caja: ${error.message}`);
    }

    return data ? normalizeRegister(data) : null;
  },

  async fetchAllRegisters(): Promise<CashRegister[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cash_registers')
      .select('*, profiles(full_name, role)')
      .order('opened_at', { ascending: false });

    if (error) {
      throw new Error(`Error al cargar el historial de cajas: ${error.message}`);
    }

    return (data ?? []).map((row) => normalizeRegister(row));
  },

  async openRegister(cashierId: string, initialCash: number): Promise<CashRegister> {
    const supabase = getSupabaseClient();

    const existing = await this.fetchOpenRegister(cashierId);
    if (existing) {
      return existing;
    }

    const cleanInitial = Math.max(0, Number(initialCash) || 0);
    const { data, error } = await supabase
      .from('cash_registers')
      .insert({
        cashier_id: cashierId,
        initial_cash: cleanInitial,
        expected_cash: cleanInitial,
        status: 'abierta',
      })
      .select('*, profiles(full_name, role)')
      .single();

    if (error) {
      throw new Error(`No se pudo abrir la caja: ${error.message}`);
    }

    return normalizeRegister(data);
  },

  async closeRegister(
    registerId: string,
    initialCash: number,
    countedCash: number
  ): Promise<CashRegister> {
    const supabase = getSupabaseClient();

    const { data: salesRows, error: salesError } = await supabase
      .from('sales')
      .select('total_amount, payment_method')
      .eq('cash_register_id', registerId);

    if (salesError) {
      throw new Error(`No se pudieron leer las ventas del turno: ${salesError.message}`);
    }

    const breakdown = calculateCashBreakdown(
      initialCash,
      (salesRows ?? []) as Pick<Sale, 'total_amount' | 'payment_method'>[]
    );
    const cleanCounted = Math.max(0, Number(countedCash) || 0);
    const difference = calculateCashDifference(cleanCounted, breakdown.expectedCash);

    const { data, error } = await supabase
      .from('cash_registers')
      .update({
        closed_at: new Date().toISOString(),
        expected_cash: breakdown.expectedCash,
        counted_cash: cleanCounted,
        difference,
        status: 'cerrada',
      })
      .eq('id', registerId)
      .select('*, profiles(full_name, role)')
      .single();

    if (error) {
      throw new Error(`No se pudo cerrar el turno de caja: ${error.message}`);
    }

    return normalizeRegister(data);
  },
};
