import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Package,
  RefreshCw,
} from 'lucide-react';
import type { ProductWithTrafficLight } from '../controllers/useInventoryController';
import { formatCurrency, formatDateShort } from '../models/businessRules';
import type { AppView, DailySalesPoint } from '../models/types';
import { TrafficLightBadge } from './components/TrafficLightBadge';

interface DashboardViewProps {
  metrics: {
    todaySalesTotal: number;
    todaySalesCount: number;
    goodCount: number;
    expiringSoonCount: number;
    damagedOrOutCount: number;
    totalUnitsInStock: number;
    netCashDifference: number;
    closedRegistersCount: number;
    openRegistersCount: number;
  };
  weeklySalesSeries: DailySalesPoint[];
  urgentProducts: ProductWithTrafficLight[];
  loading: boolean;
  onNavigate: (view: AppView) => void;
  onMarkAsDamaged: (id: string) => Promise<unknown>;
  onRefresh: () => Promise<void>;
}

export function DashboardView({
  metrics,
  weeklySalesSeries,
  urgentProducts,
  loading,
  onNavigate,
  onMarkAsDamaged,
  onRefresh,
}: DashboardViewProps) {
  const [hoveredDay, setHoveredDay] = useState<DailySalesPoint | null>(null);

  const maxSale = Math.max(
    10,
    ...weeklySalesSeries.map((pt) => pt.total)
  );
  const totalCatalog =
    metrics.goodCount + metrics.expiringSoonCount + metrics.damagedOrOutCount;

  const pct = (count: number) =>
    totalCatalog > 0 ? Math.round((count / totalCatalog) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Ventas de Hoy</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatCurrency(metrics.todaySalesTotal)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {metrics.todaySalesCount} {metrics.todaySalesCount === 1 ? 'venta' : 'ventas'}{' '}
            registradas hoy
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Productos en Buen Estado</p>
          <p className="font-mono text-2xl font-bold text-emerald-600 tabular-nums mt-2">
            {metrics.goodCount}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Vigencia &gt; 15 días · {metrics.totalUnitsInStock} uds totales
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Productos Por Dañarse</p>
          <p
            className={`font-mono text-2xl font-bold tabular-nums mt-2 ${
              metrics.expiringSoonCount > 0 ? 'text-amber-600' : 'text-slate-900'
            }`}
          >
            {metrics.expiringSoonCount}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Vencen en 1 a 15 días · {metrics.damagedOrOutCount} vencidos/agotados
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Diferencia en Cajas</p>
          <p
            className={`font-mono text-2xl font-bold tabular-nums mt-2 ${
              metrics.netCashDifference === 0
                ? 'text-emerald-600'
                : metrics.netCashDifference < 0
                ? 'text-red-600'
                : 'text-amber-600'
            }`}
          >
            {formatCurrency(metrics.netCashDifference)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {metrics.closedRegistersCount} cierres · {metrics.openRegistersCount} turnos abiertos
          </p>
        </div>
      </section>

      {/* Middle Split: Weekly Sales Chart (7 cols) + Inventory Breakdown (5 cols) */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Sales Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Nivel de Ventas (Últimos 7 días)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {hoveredDay
                  ? `${hoveredDay.label}: ${formatCurrency(hoveredDay.total)} (${hoveredDay.count} tickets)`
                  : 'Pasa el cursor sobre cada barra para ver el detalle diario.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRefresh()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
          </div>

          {/* Crisp SVG Bar Chart */}
          <div className="w-full">
            <div className="grid grid-cols-7 gap-3 items-end h-52 pt-6 pb-2 border-b border-slate-200">
              {weeklySalesSeries.map((day, idx) => {
                const heightPct = maxSale > 0 ? Math.max(4, Math.round((day.total / maxSale) * 100)) : 4;
                const isToday = idx === weeklySalesSeries.length - 1;
                const isHovered = hoveredDay?.dateKey === day.dateKey;

                return (
                  <div
                    key={day.dateKey}
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="flex flex-col items-center justify-end h-full group cursor-pointer"
                  >
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums mb-1.5 opacity-80 group-hover:opacity-100">
                      {day.total > 0 ? formatCurrency(day.total) : '$0'}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end">
                      <div
                        style={{ height: `${day.total > 0 ? heightPct : 3}%` }}
                        className={`w-full rounded-t-md transition-all duration-150 ${
                          day.total === 0
                            ? 'bg-slate-100'
                            : isToday
                            ? isHovered
                              ? 'bg-emerald-500'
                              : 'bg-emerald-600'
                            : isHovered
                            ? 'bg-slate-700'
                            : 'bg-slate-900'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-7 gap-3 pt-2.5 text-center">
              {weeklySalesSeries.map((day, idx) => (
                <span
                  key={day.dateKey}
                  className={`text-xs ${
                    idx === weeklySalesSeries.length - 1
                      ? 'font-semibold text-emerald-700'
                      : 'text-slate-500'
                  }`}
                >
                  {day.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Inventory Health Breakdown */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900">
                  Estado del Inventario
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {totalCatalog} referencias registradas
                </p>
              </div>
              <Package className="w-5 h-5 text-slate-400" />
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-emerald-700">Bueno (&gt; 15 días)</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {metrics.goodCount} ({pct(metrics.goodCount)}%)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${pct(metrics.goodCount)}%` }}
                    className="h-full bg-emerald-600 rounded-full transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-amber-700">Por dañar (1–15 días)</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {metrics.expiringSoonCount} ({pct(metrics.expiringSoonCount)}%)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${pct(metrics.expiringSoonCount)}%` }}
                    className="h-full bg-amber-500 rounded-full transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-red-700">Dañado / Vencido / Agotado</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {metrics.damagedOrOutCount} ({pct(metrics.damagedOrOutCount)}%)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${pct(metrics.damagedOrOutCount)}%` }}
                    className="h-full bg-red-600 rounded-full transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 mt-6 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-emerald-700 transition-colors"
            >
              <span>Ir a Gestión de Inventario</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cash_audit')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Ver cuadres
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Urgent Expiry & Stock Alerts Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Alertas Urgentes de Mercancía
              </h2>
              <p className="text-xs text-slate-500">
                Productos próximos a vencer (1–15 días), vencidos o sin existencias.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Gestionar todo el inventario
          </button>
        </div>

        {urgentProducts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Sin alertas urgentes por el momento.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Todos tus productos tienen existencias y más de 15 días de vigencia.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-6">Producto</th>
                  <th className="py-3 px-4 text-right">Stock Actual</th>
                  <th className="py-3 px-4">Fecha Vencimiento</th>
                  <th className="py-3 px-4">Semáforo</th>
                  <th className="py-3 px-6 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {urgentProducts.slice(0, 10).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-6">
                      <p className="font-medium text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.category}
                        {item.barcode ? ` · ${item.barcode}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {item.stock_quantity} uds
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {formatDateShort(item.expiration_date)}
                    </td>
                    <td className="py-3 px-4">
                      <TrafficLightBadge info={item.trafficLight} />
                    </td>
                    <td className="py-3 px-6 text-right">
                      {item.status !== 'danado' ? (
                        <button
                          type="button"
                          onClick={() => onMarkAsDamaged(item.id)}
                          className="text-xs font-medium text-red-600 hover:text-red-800 whitespace-nowrap"
                        >
                          Registrar merma
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onNavigate('inventory')}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                        >
                          Reabastecer
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
