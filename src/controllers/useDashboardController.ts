import { useCallback, useEffect, useMemo, useState } from 'react';
import { addDaysToLocalDate, getLocalDateString } from '../models/businessRules';
import type { CashRegister, DailySalesPoint, Sale } from '../models/types';
import { cashRegisterService } from '../services/cashRegisterService';
import { salesService } from '../services/salesService';
import { getSupabaseClient, isSupabaseConfigured } from '../services/supabaseClient';
import type { ProductWithTrafficLight } from './useInventoryController';

export function useDashboardController(
  enabled: boolean,
  products: ProductWithTrafficLight[]
) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [registers, setRegisters] = useState<CashRegister[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshDashboard = useCallback(async () => {
    if (!enabled || !isSupabaseConfigured) return;
    setLoading(true);
    setError(null);
    try {
      const [allSales, allRegisters] = await Promise.all([
        salesService.fetchAllSales(),
        cashRegisterService.fetchAllRegisters(),
      ]);
      setSales(allSales);
      setRegisters(allRegisters);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar datos del dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    refreshDashboard();

    if (!isSupabaseConfigured) return;
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel('dashboard-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sales' },
        () => refreshDashboard()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cash_registers' },
        () => refreshDashboard()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [enabled, refreshDashboard]);

  const metrics = useMemo(() => {
    const todayKey = getLocalDateString();

    const todaySales = sales.filter((s) => {
      const d = new Date(s.created_at);
      return getLocalDateString(d) === todayKey;
    });

    const todaySalesTotal =
      Math.round(todaySales.reduce((sum, s) => sum + Number(s.total_amount), 0) * 100) /
      100;

    let goodCount = 0;
    let expiringSoonCount = 0;
    let damagedOrOutCount = 0;
    let totalUnitsInStock = 0;

    for (const p of products) {
      totalUnitsInStock += p.stock_quantity;
      if (p.trafficLight.status === 'bueno') goodCount++;
      else if (p.trafficLight.status === 'por_danar') expiringSoonCount++;
      else damagedOrOutCount++;
    }

    const closedRegisters = registers.filter((r) => r.status === 'cerrada');
    const netCashDifference =
      Math.round(
        closedRegisters.reduce((sum, r) => sum + Number(r.difference ?? 0), 0) * 100
      ) / 100;

    const openRegistersCount = registers.filter((r) => r.status === 'abierta').length;

    return {
      todaySalesTotal,
      todaySalesCount: todaySales.length,
      goodCount,
      expiringSoonCount,
      damagedOrOutCount,
      totalUnitsInStock,
      netCashDifference,
      closedRegistersCount: closedRegisters.length,
      openRegistersCount,
    };
  }, [products, registers, sales]);

  const weeklySalesSeries: DailySalesPoint[] = useMemo(() => {
    const dayFormatter = new Intl.DateTimeFormat('es-ES', { weekday: 'short' });
    const points: DailySalesPoint[] = [];

    for (let offset = -6; offset <= 0; offset++) {
      const key = addDaysToLocalDate(offset);
      const [y, m, d] = key.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      const dayLabel = dayFormatter.format(dateObj);
      const cleanLabel =
        dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1).replace('.', '');
      points.push({
        dateKey: key,
        label: offset === 0 ? 'Hoy' : cleanLabel,
        total: 0,
        count: 0,
      });
    }

    const map = new Map<string, DailySalesPoint>();
    for (const pt of points) map.set(pt.dateKey, pt);

    for (const sale of sales) {
      const saleKey = getLocalDateString(new Date(sale.created_at));
      const target = map.get(saleKey);
      if (target) {
        target.total = Math.round((target.total + Number(sale.total_amount)) * 100) / 100;
        target.count += 1;
      }
    }

    return points;
  }, [sales]);

  const urgentProducts = useMemo(() => {
    return products
      .filter((p) => p.trafficLight.status !== 'bueno')
      .sort((a, b) => {
        // Priority: por_danar / danado sorted by daysRemaining ascending, then stock_quantity
        const dA = a.trafficLight.daysRemaining ?? 9999;
        const dB = b.trafficLight.daysRemaining ?? 9999;
        return dA - dB;
      });
  }, [products]);

  const registerSalesMap = useMemo(() => {
    const grouped = new Map<string, Sale[]>();
    for (const s of sales) {
      const arr = grouped.get(s.cash_register_id) ?? [];
      arr.push(s);
      grouped.set(s.cash_register_id, arr);
    }
    return grouped;
  }, [sales]);

  return {
    sales,
    registers,
    registerSalesMap,
    metrics,
    weeklySalesSeries,
    urgentProducts,
    loading,
    error,
    refreshDashboard,
  };
}
