import { useCallback, useEffect, useMemo, useState } from 'react';
import { evaluateProductTrafficLight } from '../models/businessRules';
import type {
  InventoryFilter,
  Product,
  ProductInput,
  TrafficLightInfo,
} from '../models/types';
import { inventoryService } from '../services/inventoryService';
import { getSupabaseClient, isSupabaseConfigured } from '../services/supabaseClient';

export interface ProductWithTrafficLight extends Product {
  trafficLight: TrafficLightInfo;
}

export function useInventoryController(enabled: boolean) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<InventoryFilter>('todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('todas');

  const refreshProducts = useCallback(async () => {
    if (!enabled || !isSupabaseConfigured) return;
    setLoading(true);
    setError(null);
    try {
      const list = await inventoryService.fetchProducts();
      setProducts(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar inventario.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setProducts([]);
      return;
    }
    refreshProducts();

    if (!isSupabaseConfigured) return;
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel('products-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          refreshProducts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [enabled, refreshProducts]);

  const enrichedProducts: ProductWithTrafficLight[] = useMemo(() => {
    return products.map((product) => ({
      ...product,
      trafficLight: evaluateProductTrafficLight(product),
    }));
  }, [products]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const counts = useMemo(() => {
    let bueno = 0;
    let por_danar = 0;
    let danado = 0;
    let agotados = 0;

    for (const p of enrichedProducts) {
      if (p.stock_quantity <= 0) agotados++;
      if (p.trafficLight.status === 'bueno') bueno++;
      else if (p.trafficLight.status === 'por_danar') por_danar++;
      else danado++;
    }

    return {
      total: enrichedProducts.length,
      bueno,
      por_danar,
      danado,
      agotados,
    };
  }, [enrichedProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedProducts.filter((p) => {
      if (filter === 'bueno' && p.trafficLight.status !== 'bueno') return false;
      if (filter === 'por_danar' && p.trafficLight.status !== 'por_danar') return false;
      if (filter === 'danado' && p.trafficLight.status !== 'danado') return false;
      if (filter === 'agotados' && p.stock_quantity > 0) return false;

      if (categoryFilter !== 'todas' && p.category !== categoryFilter) return false;

      if (q) {
        const matchName = p.name.toLowerCase().includes(q);
        const matchBarcode = (p.barcode ?? '').toLowerCase().includes(q);
        const matchCategory = p.category.toLowerCase().includes(q);
        return matchName || matchBarcode || matchCategory;
      }

      return true;
    });
  }, [categoryFilter, enrichedProducts, filter, searchQuery]);

  const createProduct = useCallback(async (input: ProductInput) => {
    setSaving(true);
    setError(null);
    try {
      const created = await inventoryService.createProduct(input);
      setProducts((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      return created;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al crear producto.';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const updateProduct = useCallback(async (id: string, input: ProductInput) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await inventoryService.updateProduct(id, input);
      setProducts((prev) =>
        prev
          .map((item) => (item.id === id ? updated : item))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar producto.';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const markAsDamaged = useCallback(async (id: string) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await inventoryService.markAsDamaged(id);
      setProducts((prev) => prev.map((item) => (item.id === id ? updated : item)));
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al marcar merma.';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const seedSampleCatalog = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      const inserted = await inventoryService.seedSampleCatalog();
      setProducts((prev) =>
        [...prev, ...inserted].sort((a, b) => a.name.localeCompare(b.name))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo.');
    } finally {
      setSaving(false);
    }
  }, []);

  return {
    products: enrichedProducts,
    filteredProducts,
    categories,
    counts,
    loading,
    saving,
    error,
    filter,
    setFilter,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    refreshProducts,
    createProduct,
    updateProduct,
    markAsDamaged,
    seedSampleCatalog,
    clearError: () => setError(null),
  };
}
