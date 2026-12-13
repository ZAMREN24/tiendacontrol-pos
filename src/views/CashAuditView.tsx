import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ClipboardCheck, RefreshCw } from 'lucide-react';
import {
  calculateCashBreakdown,
  formatCurrency,
  formatDateTime,
} from '../models/businessRules';
import type { CashRegister, Sale } from '../models/types';

interface CashAuditViewProps {
  registers: CashRegister[];
  registerSalesMap: Map<string, Sale[]>;
  loading: boolean;
  onRefresh: () => Promise<void>;
}

type AuditFilter = 'todos' | 'abierta' | 'cerrada' | 'con_diferencia';

export function CashAuditView({
  registers,
  registerSalesMap,
  loading,
  onRefresh,
}: CashAuditViewProps) {
  const [filter, setFilter] = useState<AuditFilter>('todos');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredRegisters = useMemo(() => {
    return registers.filter((r) => {
      if (filter === 'abierta') return r.status === 'abierta';
      if (filter === 'cerrada') return r.status === 'cerrada';
      if (filter === 'con_diferencia') {
        return r.status === 'cerrada' && (r.difference ?? 0) !== 0;
      }
      return true;
    });
  }, [filter, registers]);

  const filterTabs: { id: AuditFilter; label: string }[] = [
    { id: 'todos', label: 'Todos los Turnos' },
    { id: 'abierta', label: 'Turnos Abiertos' },
    { id: 'cerrada', label: 'Turnos Cerrados' },
    { id: 'con_diferencia', label: 'Con Diferencia' },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onRefresh()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar Cuadres</span>
        </button>
      </div>

      {/* Audit Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredRegisters.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ClipboardCheck className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              No hay turnos registrados con este filtro.
            </p>
            <p className="text-xs text-slate-500">
              Los turnos aparecerán aquí automáticamente cuando un cajero abra o cierre caja.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-5">Cajero y Horario</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Base Inicial</th>
                  <th className="py-3 px-4 text-right">Ventas Efectivo</th>
                  <th className="py-3 px-4 text-right">Transf. / Tarjeta</th>
                  <th className="py-3 px-4 text-right">Esperado Caja</th>
                  <th className="py-3 px-4 text-right">Contado</th>
                  <th className="py-3 px-5 text-right">Diferencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRegisters.map((reg) => {
                  const regSales = registerSalesMap.get(reg.id) ?? [];
                  const breakdown = calculateCashBreakdown(reg.initial_cash, regSales);
                  const isExpanded = expandedId === reg.id;
                  const diff = reg.difference;

                  return (
                    <React.Fragment key={reg.id}>
                      <tr
                        onClick={() => setExpandedId(isExpanded ? null : reg.id)}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <div>
                              <p className="font-medium text-slate-900">
                                {reg.profiles?.full_name || 'Cajero'}
                              </p>
                              <p className="text-xs text-slate-500 font-mono tabular-nums">
                                {formatDateTime(reg.opened_at)}
                                {reg.closed_at ? ` → ${formatDateTime(reg.closed_at)}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-semibold ${
                              reg.status === 'abierta'
                                ? 'text-emerald-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {reg.status === 'abierta' ? 'Abierta' : 'Cerrada'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                          {formatCurrency(reg.initial_cash)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                          {formatCurrency(breakdown.cashSales)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-500 tabular-nums">
                          {formatCurrency(breakdown.transferSales + breakdown.cardSales)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(
                            reg.status === 'cerrada'
                              ? reg.expected_cash
                              : breakdown.expectedCash
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-900 tabular-nums">
                          {reg.counted_cash !== null
                            ? formatCurrency(reg.counted_cash)
                            : '—'}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono font-bold tabular-nums">
                          {diff === null ? (
                            <span className="text-slate-400 font-normal">En curso</span>
                          ) : (
                            <span
                              className={
                                diff === 0
                                  ? 'text-emerald-600'
                                  : diff < 0
                                  ? 'text-red-600'
                                  : 'text-amber-600'
                              }
                            >
                              {formatCurrency(diff)}
                            </span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={8} className="px-8 py-4">
                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-slate-700">
                                Ventas del turno ({regSales.length})
                              </p>
                              {regSales.length === 0 ? (
                                <p className="text-xs text-slate-500">
                                  No se registraron ventas en este turno.
                                </p>
                              ) : (
                                <div className="divide-y divide-slate-200 border border-slate-200 bg-white rounded-lg">
                                  {regSales.map((s) => (
                                    <div
                                      key={s.id}
                                      className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                                    >
                                      <div className="flex items-center gap-3">
                                        <span className="font-mono text-slate-500 tabular-nums">
                                          {formatDateTime(s.created_at)}
                                        </span>
                                        <span className="font-medium text-slate-800 capitalize">
                                          {s.payment_method}
                                        </span>
                                        <span className="text-slate-500">
                                          {s.sale_items
                                            ?.map(
                                              (si) =>
                                                `${si.quantity}x ${si.products?.name ?? 'Producto'}`
                                            )
                                            .join(', ')}
                                        </span>
                                      </div>
                                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                        {formatCurrency(s.total_amount)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
