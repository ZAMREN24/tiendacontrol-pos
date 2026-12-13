import React, { useState } from 'react';
import {
  AlertCircle,
  Edit3,
  PackagePlus,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { ProductWithTrafficLight } from '../controllers/useInventoryController';
import {
  evaluateProductTrafficLight,
  formatCurrency,
  formatDateShort,
} from '../models/businessRules';
import type { InventoryFilter, Product, ProductInput } from '../models/types';
import { TrafficLightBadge } from './components/TrafficLightBadge';

interface InventoryViewProps {
  products: ProductWithTrafficLight[];
  categories: string[];
  counts: {
    total: number;
    bueno: number;
    por_danar: number;
    danado: number;
    agotados: number;
  };
  loading: boolean;
  saving: boolean;
  error: string | null;
  filter: InventoryFilter;
  onFilterChange: (f: InventoryFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  onCreateProduct: (input: ProductInput) => Promise<Product>;
  onUpdateProduct: (id: string, input: ProductInput) => Promise<Product>;
  onMarkAsDamaged: (id: string) => Promise<Product>;
  onSeedSampleCatalog: () => Promise<void>;
  onClearError: () => void;
}

const EMPTY_FORM: ProductInput = {
  barcode: '',
  name: '',
  category: 'Despensa',
  cost_price: 0,
  sale_price: 0,
  stock_quantity: 10,
  min_stock: 5,
  expiration_date: '',
};

export function InventoryView({
  products,
  categories,
  counts,
  loading,
  saving,
  error,
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  onCreateProduct,
  onUpdateProduct,
  onMarkAsDamaged,
  onSeedSampleCatalog,
  onClearError,
}: InventoryViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateModal = () => {
    onClearError();
    setFormError(null);
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      barcode: `770${Math.floor(100000 + Math.random() * 899999)}`,
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    onClearError();
    setFormError(null);
    setEditingProduct(product);
    setForm({
      barcode: product.barcode ?? '',
      name: product.name,
      category: product.category,
      cost_price: product.cost_price,
      sale_price: product.sale_price,
      stock_quantity: product.stock_quantity,
      min_stock: product.min_stock,
      expiration_date: product.expiration_date ? product.expiration_date.slice(0, 10) : '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim() || !form.category.trim()) {
      setFormError('Nombre y categoría son obligatorios.');
      return;
    }
    if (Number(form.sale_price) < 0 || Number(form.cost_price) < 0) {
      setFormError('Los precios no pueden ser negativos.');
      return;
    }
    if (Number(form.stock_quantity) < 0) {
      setFormError('El stock no puede ser negativo.');
      return;
    }

    const payload: ProductInput = {
      ...form,
      expiration_date: form.expiration_date ? form.expiration_date : null,
    };

    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, payload);
      } else {
        await onCreateProduct(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error guardando el producto.');
    }
  };

  const previewTraffic = evaluateProductTrafficLight(
    {
      expiration_date: form.expiration_date || null,
      stock_quantity: Number(form.stock_quantity) || 0,
      status: 'bueno',
    },
    true
  );

  const filterTabs: { id: InventoryFilter; label: string; count: number }[] = [
    { id: 'todos', label: 'Todos', count: counts.total },
    { id: 'bueno', label: 'Buenos', count: counts.bueno },
    { id: 'por_danar', label: 'Por dañar', count: counts.por_danar },
    { id: 'danado', label: 'Dañados / Vencidos', count: counts.danado },
    { id: 'agotados', label: 'Agotados', count: counts.agotados },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar: Filters + Search + Primary Action */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Segmented Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onFilterChange(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {counts.total === 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={onSeedSampleCatalog}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Cargar Catálogo Prueba</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Producto</span>
            </button>
          </div>
        </div>

        {/* Search + Category Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar por nombre, código de barras o categoría..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-slate-900"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            aria-label="Filtrar categoría"
            className="px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="todas">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <PackagePlus className="w-8 h-8 text-slate-400 mx-auto" />
            <div>
              <p className="text-sm font-semibold text-slate-800">
                No hay productos para mostrar
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {counts.total === 0
                  ? 'Crea tu primer producto o carga el catálogo de prueba en Supabase.'
                  : 'Prueba cambiando los filtros o el texto de búsqueda.'}
              </p>
            </div>
            {counts.total === 0 && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={onSeedSampleCatalog}
                  className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                >
                  Cargar 8 Productos de Prueba
                </button>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors"
                >
                  + Crear Manualmente
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-5">Producto / Código</th>
                  <th className="py-3 px-4 text-right">Costo</th>
                  <th className="py-3 px-4 text-right">P. Venta</th>
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4">Vencimiento</th>
                  <th className="py-3 px-4">Semáforo</th>
                  <th className="py-3 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {products.map((p) => {
                  const lowStock = p.stock_quantity > 0 && p.stock_quantity <= p.min_stock;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5">
                        <p className="font-medium text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {p.category}
                          {p.barcode ? ` · ${p.barcode}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {formatCurrency(p.cost_price)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(p.sale_price)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <span
                          className={`font-semibold ${
                            p.stock_quantity <= 0
                              ? 'text-red-600'
                              : lowStock
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {p.stock_quantity}
                        </span>
                        <span className="text-xs text-slate-400"> / mín {p.min_stock}</span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateShort(p.expiration_date)}
                      </td>
                      <td className="py-3 px-4">
                        <TrafficLightBadge info={p.trafficLight} />
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          {p.status !== 'danado' && (
                            <button
                              type="button"
                              onClick={() => onMarkAsDamaged(p.id)}
                              className="text-xs font-medium text-red-600 hover:text-red-800 whitespace-nowrap"
                            >
                              Merma
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900">
                  {editingProduct ? 'Editar Producto' : 'Nuevo Producto en Inventario'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  El semáforo de vencimiento se calcula automáticamente al guardar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Cerrar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nombre del producto *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ej. Leche Entera 1L"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Categoría *
                  </label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Ej. Lácteos"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    required
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Código de barras
                  </label>
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                    placeholder="770..."
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Fecha de vencimiento
                  </label>
                  <input
                    type="date"
                    value={form.expiration_date ?? ''}
                    onChange={(e) => setForm({ ...form, expiration_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Costo ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.cost_price}
                    onChange={(e) =>
                      setForm({ ...form, cost_price: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Venta ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.sale_price}
                    onChange={(e) =>
                      setForm({ ...form, sale_price: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stock *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock_quantity}
                    onChange={(e) =>
                      setForm({ ...form, stock_quantity: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stock mín. *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.min_stock}
                    onChange={(e) =>
                      setForm({ ...form, min_stock: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    required
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs text-slate-600">Estado semáforo resultante:</span>
                <TrafficLightBadge info={previewTraffic} />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  {saving
                    ? 'Guardando...'
                    : editingProduct
                    ? 'Guardar Cambios'
                    : 'Crear Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
