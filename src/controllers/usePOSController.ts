import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateCashBreakdown, evaluateProductTrafficLight } from '../models/businessRules';
import type {
  CartItem,
  CashRegister,
  PaymentMethod,
  Product,
  Profile,
  Sale,
} from '../models/types';
import { cashRegisterService } from '../services/cashRegisterService';
import { salesService } from '../services/salesService';

export function usePOSController(
  profile: Profile | null,
  onAfterSaleOrInventoryChange: () => Promise<void> | void
) {
  const [activeRegister, setActiveRegister] = useState<CashRegister | null>(null);
  const [registerSales, setRegisterSales] = useState<Sale[]>([]);
  const [loadingRegister, setLoadingRegister] = useState<boolean>(false);
  const [processing, setProcessing] = useState<boolean>(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [posError, setPosError] = useState<string | null>(null);
  const [posSuccess, setPosSuccess] = useState<string | null>(null);
  const [lastClosedRegister, setLastClosedRegister] = useState<CashRegister | null>(null);

  const loadRegisterState = useCallback(async () => {
    if (!profile) {
      setActiveRegister(null);
      setRegisterSales([]);
      return;
    }
    setLoadingRegister(true);
    setPosError(null);
    try {
      const openReg = await cashRegisterService.fetchOpenRegister(profile.id);
      setActiveRegister(openReg);
      if (openReg) {
        const sales = await salesService.fetchSalesByRegister(openReg.id);
        setRegisterSales(sales);
      } else {
        setRegisterSales([]);
      }
    } catch (err) {
      setPosError(err instanceof Error ? err.message : 'Error al cargar la caja.');
    } finally {
      setLoadingRegister(false);
    }
  }, [profile]);

  useEffect(() => {
    loadRegisterState();
  }, [loadRegisterState]);

  const breakdown = useMemo(() => {
    if (!activeRegister) return null;
    return calculateCashBreakdown(activeRegister.initial_cash, registerSales);
  }, [activeRegister, registerSales]);

  const cartTotal = useMemo(() => {
    return (
      Math.round(
        cart.reduce((sum, item) => sum + Number(item.product.sale_price) * item.quantity, 0) * 100
      ) / 100
    );
  }, [cart]);

  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const openShift = useCallback(
    async (initialCash: number): Promise<boolean> => {
      if (!profile) return false;
      if (Number.isNaN(initialCash) || initialCash < 0) {
        setPosError('El monto base inicial debe ser mayor o igual a $0.');
        return false;
      }
      setProcessing(true);
      setPosError(null);
      setPosSuccess(null);
      setLastClosedRegister(null);
      try {
        const opened = await cashRegisterService.openRegister(profile.id, initialCash);
        setActiveRegister(opened);
        setRegisterSales([]);
        setPosSuccess('Turno de caja abierto correctamente.');
        await onAfterSaleOrInventoryChange();
        return true;
      } catch (err) {
        setPosError(err instanceof Error ? err.message : 'No se pudo abrir la caja.');
        return false;
      } finally {
        setProcessing(false);
      }
    },
    [onAfterSaleOrInventoryChange, profile]
  );

  const closeShift = useCallback(
    async (countedCash: number): Promise<CashRegister | null> => {
      if (!activeRegister) return null;
      if (Number.isNaN(countedCash) || countedCash < 0) {
        setPosError('Ingresa un monto físico contado válido.');
        return null;
      }

      setProcessing(true);
      setPosError(null);
      setPosSuccess(null);
      try {
        const closed = await cashRegisterService.closeRegister(
          activeRegister.id,
          activeRegister.initial_cash,
          countedCash
        );
        setActiveRegister(null);
        setRegisterSales([]);
        setCart([]);
        setLastClosedRegister(closed);
        await onAfterSaleOrInventoryChange();
        return closed;
      } catch (err) {
        setPosError(err instanceof Error ? err.message : 'No se pudo cerrar el turno.');
        return null;
      } finally {
        setProcessing(false);
      }
    },
    [activeRegister, onAfterSaleOrInventoryChange]
  );

  const addToCart = useCallback((product: Product) => {
    setPosError(null);
    setPosSuccess(null);

    if (product.stock_quantity <= 0) {
      setPosError(`Stock insuficiente: "${product.name}" está agotado (0 uds).`);
      return;
    }

    const traffic = evaluateProductTrafficLight(product);
    if (traffic.status === 'danado') {
      setPosError(`No se puede vender "${product.name}": ${traffic.reason}.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity + 1 > product.stock_quantity) {
          setPosError(
            `Stock insuficiente para "${product.name}". Máximo disponible: ${product.stock_quantity} uds.`
          );
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, product, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }, []);

  const updateCartQuantity = useCallback((productId: string, nextQuantity: number) => {
    setPosError(null);
    if (nextQuantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        if (nextQuantity > item.product.stock_quantity) {
          setPosError(
            `Stock insuficiente para "${item.product.name}". Disponible: ${item.product.stock_quantity} uds.`
          );
          return item;
        }
        return { ...item, quantity: nextQuantity };
      })
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setPosError(null);
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setPosError(null);
    setCart([]);
  }, []);

  const confirmSale = useCallback(
    async (paymentMethod: PaymentMethod): Promise<Sale | null> => {
      if (!profile || !activeRegister) {
        setPosError('Debes abrir un turno de caja antes de registrar ventas.');
        return null;
      }
      if (cart.length === 0) {
        setPosError('Agrega al menos un producto al carrito para cobrar.');
        return null;
      }

      setProcessing(true);
      setPosError(null);
      setPosSuccess(null);
      try {
        const sale = await salesService.completeSale({
          registerId: activeRegister.id,
          cashierId: profile.id,
          initialCash: activeRegister.initial_cash,
          paymentMethod,
          items: cart,
        });

        setCart([]);
        const [updatedSales, updatedReg] = await Promise.all([
          salesService.fetchSalesByRegister(activeRegister.id),
          cashRegisterService.fetchOpenRegister(profile.id),
        ]);
        setRegisterSales(updatedSales);
        if (updatedReg) setActiveRegister(updatedReg);
        setPosSuccess('Venta confirmada y stock actualizado en inventario.');
        await onAfterSaleOrInventoryChange();
        return sale;
      } catch (err) {
        setPosError(err instanceof Error ? err.message : 'Error al procesar la venta.');
        return null;
      } finally {
        setProcessing(false);
      }
    },
    [activeRegister, cart, onAfterSaleOrInventoryChange, profile]
  );

  return {
    activeRegister,
    registerSales,
    breakdown,
    loadingRegister,
    processing,
    cart,
    cartTotal,
    cartCount,
    posError,
    posSuccess,
    lastClosedRegister,
    setLastClosedRegister,
    clearFeedback: () => {
      setPosError(null);
      setPosSuccess(null);
    },
    openShift,
    closeShift,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    confirmSale,
    refreshRegister: loadRegisterState,
  };
}
