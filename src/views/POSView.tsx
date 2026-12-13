import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type { ProductWithTrafficLight } from '../controllers/useInventoryController';
import {
  calculateCashDifference,
  formatCurrency,
  formatDateTime,
} from '../models/businessRules';
import type {
  CartItem,
  CashRegister,
  CashRegisterBreakdown,
  PaymentMethod,
  Product,
  Sale,
} from '../models/types';
import { TrafficLightBadge } from './components/TrafficLightBadge';

interface POSViewProps {
  products: ProductWithTrafficLight[];
  loadingProducts: boolean;
  activeRegister: CashRegister | null;
  registerSales: Sale[];
  breakdown: CashRegisterBreakdown | null;
  loadingRegister: boolean;
  processing: boolean;
  cart: CartItem[];
  cartTotal: number;
  posError: string | null;
  posSuccess: string | null;
  lastClosedRegister: CashRegister | null;
  onDismissClosedSummary: () => void;
  onOpenShift: (initialCash: number) => Promise<boolean>;
  onCloseShift: (countedCash: number) => Promise<CashRegister | null>;
  onAddToCart: (product: Product) => void;
  onUpdateCartQuantity: (productId: string, qty: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  onConfirmSale: (method: PaymentMethod) => Promise<Sale | null>;
}

export function POSView({
  products,
  loadingProducts,
  activeRegister,
  registerSales,
  breakdown,
  loadingRegister,
  processing,
  cart,
  cartTotal,
  posError,
  posSuccess,
  lastClosedRegister,
  onDismissClosedSummary,
  onOpenShift,
  onCloseShift,
  onAddToCart,
  onUpdateCartQuantity,
  onRemoveFromCart,
  onClearCart,
  onConfirmSale,
}: POSViewProps) {
  const [initialCashInput, setInitialCashInput] = useState('100');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('todas');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [cashReceivedInput, setCashReceivedInput] = useState('');
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [countedCashInput, setCountedCashInput] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'todas' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.barcode ?? '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory]);

  const cashReceived = Number(cashReceivedInput);
  const changeAmount =
    paymentMethod === 'efectivo' && cashReceivedInput.trim() !== '' && !Number.isNaN(cashReceived)
      ? Math.round((cashReceived - cartTotal) * 100) / 100
      : null;

  const handleOpenShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(initialCashInput);
    await onOpenShift(numeric);
  };

  const handleCheckout = async () => {
    const sale = await onConfirmSale(paymentMethod);
    if (sale) {
      setCashReceivedInput('');
    }
  };

  const handleCloseShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const counted = Number(countedCashInput);
    const closed = await onCloseShift(counted);
    if (closed) {
      setCloseModalOpen(false);
      setCountedCashInput('');
    }
  };

  if (loadingRegister) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 animate-pulse space-y-4">
        <div className="h-6 bg-slate-200 rounded w-56" />
        <div className="h-4 bg-slate-100 rounded w-80" />
        <div className="h-28 bg-slate-100 rounded-lg" />
      </div>
    );
  }

  // SCREEN 2: CASH REGISTER OPENING (when no open register exists)
  if (!activeRegister) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        {lastClosedRegister && (
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Turno de Caja Cerrado
                </h2>
                <p className="text-sm text-slate-500">
                  Cerrado el {formatDateTime(lastClosedRegister.closed_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={onDismissClosedSummary}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Cerrar resumen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Base Inicial</p>
                <p className="font-mono font-semibold text-base text-slate-900 tabular-nums mt-0.5">
                  {formatCurrency(lastClosedRegister.initial_cash)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Efectivo Esperado</p>
                <p className="font-mono font-semibold text-base text-slate-900 tabular-nums mt-0.5">
                  {formatCurrency(lastClosedRegister.expected_cash)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Efectivo Contado</p>
                <p className="font-mono font-semibold text-base text-slate-900 tabular-nums mt-0.5">
                  {formatCurrency(lastClosedRegister.counted_cash ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Diferencia</p>
                <p
                  className={`font-mono font-bold text-base tabular-nums mt-0.5 ${
                    (lastClosedRegister.difference ?? 0) === 0
                      ? 'text-emerald-600'
                      : (lastClosedRegister.difference ?? 0) < 0
                      ? 'text-red-600'
                      : 'text-amber-600'
                  }`}
                >
                  {formatCurrency(lastClosedRegister.difference ?? 0)}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-slate-900">
                Apertura de Turno de Caja
              </h2>
              <p className="text-sm text-slate-500">
                Ingresa el monto base en efectivo para habilitar el Punto de Venta.
              </p>
            </div>
          </div>

          {posError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{posError}</span>
            </div>
          )}

          <form onSubmit={handleOpenShiftSubmit} className="space-y-5 mt-6">
            <div>
              <label
                htmlFor="initial-cash"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Monto Base Inicial ($)
              </label>
              <input
                id="initial-cash"
                type="number"
                step="0.01"
                min="0"
                value={initialCashInput}
                onChange={(e) => setInitialCashInput(e.target.value)}
                className="w-full px-4 py-3 font-mono text-xl font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="text-xs text-slate-500 mr-1">Sugeridos:</span>
                {['50', '100', '200', '500'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setInitialCashInput(preset)}
                    className="px-3 py-1.5 text-xs font-mono font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors tabular-nums"
                  >
                    ${preset}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="w-full flex items-center justify-center gap-2 py-3 px-5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Unlock className="w-4 h-4" />
              <span>{processing ? 'Abriendo Turno...' : 'Abrir Turno de Caja'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // SCREEN 3: ACTIVE POS WORKSPACE
  const previewCounted = Number(countedCashInput);
  const previewExpected = breakdown?.expectedCash ?? activeRegister.initial_cash;
  const previewDiff =
    countedCashInput.trim() !== '' && !Number.isNaN(previewCounted)
      ? calculateCashDifference(previewCounted, previewExpected)
      : null;

  return (
    <div className="space-y-5">
      {/* Active Shift Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <div>
            <span className="text-slate-500">Turno abierto · </span>
            <span className="font-medium text-slate-900">
              {formatDateTime(activeRegister.opened_at)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Base inicial: </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(activeRegister.initial_cash)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Efectivo esperado: </span>
            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
              {formatCurrency(breakdown?.expectedCash ?? activeRegister.initial_cash)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Ventas turno: </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {registerSales.length} ({formatCurrency(breakdown?.totalSales ?? 0)})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setCountedCashInput(String(breakdown?.expectedCash ?? activeRegister.initial_cash));
            setCloseModalOpen(true);
          }}
          className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Cerrar Turno y Cuadrar
        </button>
      </div>

      {/* Feedback Alerts */}
      {posError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{posError}</span>
        </div>
      )}
      {posSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm"
        >
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{posSuccess}</span>
        </div>
      )}

      {/* 2-Column POS Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Product Search & Catalog (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar producto por nombre o código de barras..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filtrar por categoría"
              className="px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="todas">Todas las categorías</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {loadingProducts ? (
            <div className="space-y-2.5 py-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-lg">
              <p className="text-sm font-medium text-slate-700">
                No hay productos disponibles con ese criterio.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Verifica el término de búsqueda o solicita al Gerente cargar inventario.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
              {filteredProducts.map((product) => {
                const inCartQty =
                  cart.find((c) => c.product.id === product.id)?.quantity ?? 0;
                const remainingStock = product.stock_quantity - inCartQty;
                const isBlocked =
                  product.stock_quantity <= 0 || product.trafficLight.status === 'danado';
                const reachedMax = inCartQty >= product.stock_quantity && product.stock_quantity > 0;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={isBlocked || reachedMax}
                    onClick={() => onAddToCart(product)}
                    className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                      isBlocked
                        ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                        : reachedMax
                        ? 'bg-amber-50/40 border-amber-200 cursor-not-allowed'
                        : 'bg-white border-slate-200 hover:border-slate-900 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {product.name}
                        </p>
                        <span className="font-mono font-bold text-sm text-slate-900 tabular-nums shrink-0">
                          {formatCurrency(product.sale_price)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {product.category}
                        {product.barcode ? ` · ${product.barcode}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <TrafficLightBadge info={product.trafficLight} showReason={false} />
                      <span
                        className={`font-mono text-xs font-medium tabular-nums ${
                          remainingStock <= 0
                            ? 'text-red-600'
                            : remainingStock <= product.min_stock
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {reachedMax
                          ? 'Máx. en carrito'
                          : `Disp: ${remainingStock} uds`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Active Cart & Checkout (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-slate-700" />
                <h2 className="font-display font-bold text-base text-slate-900">
                  Ticket de Venta
                </h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-medium text-slate-500 hover:text-red-600 transition-colors"
                >
                  Vaciar carrito
                </button>
              )}
            </div>

            {/* Cart Items */}
            {cart.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm text-slate-500">
                  Selecciona productos del catálogo para agregarlos al cobro.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[280px] overflow-y-auto my-2">
                {cart.map((item) => {
                  const subtotal = Number(item.product.sale_price) * item.quantity;
                  const atMax = item.quantity >= item.product.stock_quantity;

                  return (
                    <div key={item.product.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {formatCurrency(item.product.sale_price)} c/u · Stock:{' '}
                          {item.product.stock_quantity}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCartQuantity(item.product.id, item.quantity - 1)
                          }
                          className="w-7 h-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                          aria-label="Disminuir cantidad"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono text-sm font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCartQuantity(item.product.id, item.quantity + 1)
                          }
                          className={`w-7 h-7 rounded-md border flex items-center justify-center ${
                            atMax
                              ? 'border-amber-200 text-amber-600 bg-amber-50'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                          aria-label="Aumentar cantidad"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right shrink-0 w-20">
                        <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(subtotal)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveFromCart(item.product.id)}
                        className="p-1 text-slate-400 hover:text-red-600"
                        aria-label="Eliminar producto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Totals & Payment Method */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-slate-600">Total a Cobrar</span>
                <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatCurrency(cartTotal)}
                </span>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-500 mb-2">
                  Método de pago
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'efectivo', label: 'Efectivo', icon: Banknote },
                      { id: 'transferencia', label: 'Transf.', icon: Smartphone },
                      { id: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {paymentMethod === 'efectivo' && cart.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="cash-received"
                      className="text-xs font-medium text-slate-600 whitespace-nowrap"
                    >
                      Efectivo recibido ($)
                    </label>
                    <input
                      id="cash-received"
                      type="number"
                      step="0.01"
                      min="0"
                      value={cashReceivedInput}
                      onChange={(e) => setCashReceivedInput(e.target.value)}
                      placeholder={cartTotal.toFixed(2)}
                      className="w-32 px-2.5 py-1.5 text-right font-mono text-sm bg-white border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  {changeAmount !== null && (
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200">
                      <span className="text-slate-600">
                        {changeAmount < 0 ? 'Falta por cubrir' : 'Devuelta al cliente'}
                      </span>
                      <span
                        className={`font-mono font-bold text-sm tabular-nums ${
                          changeAmount < 0 ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {formatCurrency(Math.abs(changeAmount))}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={
                  processing ||
                  cart.length === 0 ||
                  (paymentMethod === 'efectivo' &&
                    changeAmount !== null &&
                    changeAmount < 0)
                }
                onClick={handleCheckout}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                {processing ? 'Registrando Venta...' : 'Cobrar y Confirmar Venta'}
              </button>
            </div>
          </div>

          {/* Shift Recent Sales */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-slate-500" />
                <h3 className="font-display font-semibold text-sm text-slate-900">
                  Últimas ventas del turno
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {registerSales.length} tickets
              </span>
            </div>

            {registerSales.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Aún no se han registrado ventas en este turno.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-44 overflow-y-auto">
                {registerSales.slice(0, 6).map((sale) => (
                  <div
                    key={sale.id}
                    className="py-2.5 flex items-center justify-between text-xs gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 capitalize">
                        {sale.payment_method}
                      </p>
                      <p className="text-slate-400 font-mono tabular-nums">
                        {formatDateTime(sale.created_at)}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(sale.total_amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Close Shift / Cash Audit Modal */}
      {closeModalOpen && breakdown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900">
                  Cierre y Cuadre de Caja
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cuenta el dinero físico en el cajón para finalizar tu turno.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Cerrar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Base inicial</span>
                <span className="font-mono font-medium tabular-nums">
                  {formatCurrency(breakdown.initialCash)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Ventas en efectivo</span>
                <span className="font-mono font-medium tabular-nums">
                  + {formatCurrency(breakdown.cashSales)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Ventas transferencia / tarjeta</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(breakdown.transferSales + breakdown.cardSales)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-semibold text-slate-900">
                <span>Efectivo esperado en cajón</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(breakdown.expectedCash)}
                </span>
              </div>
            </div>

            <form onSubmit={handleCloseShiftSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="counted-cash"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Efectivo físico contado ($)
                </label>
                <input
                  id="counted-cash"
                  type="number"
                  step="0.01"
                  min="0"
                  value={countedCashInput}
                  onChange={(e) => setCountedCashInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono text-lg font-semibold bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
                  required
                />
              </div>

              {previewDiff !== null && (
                <div
                  className={`p-3 rounded-lg border text-sm flex items-center justify-between ${
                    previewDiff === 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : previewDiff < 0
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  <span className="font-medium">
                    {previewDiff === 0
                      ? 'Cuadre exacto'
                      : previewDiff < 0
                      ? 'Faltante en caja'
                      : 'Sobrante en caja'}
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatCurrency(previewDiff)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCloseModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  {processing ? 'Cerrando...' : 'Confirmar Cierre de Turno'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
