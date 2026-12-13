import { addDaysToLocalDate, computePersistedStatus } from '../models/businessRules';
import type { Product, ProductInput } from '../models/types';
import { getSupabaseClient } from './supabaseClient';

export const inventoryService = {
  async fetchProducts(): Promise<Product[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      throw new Error(`Error al cargar productos: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      ...row,
      cost_price: Number(row.cost_price),
      sale_price: Number(row.sale_price),
      stock_quantity: Number(row.stock_quantity),
      min_stock: Number(row.min_stock),
    })) as Product[];
  },

  async createProduct(input: ProductInput): Promise<Product> {
    const supabase = getSupabaseClient();
    const computedStatus = computePersistedStatus(
      input.expiration_date,
      input.stock_quantity,
      input.status
    );

    const payload = {
      barcode: input.barcode.trim() || null,
      name: input.name.trim(),
      category: input.category.trim(),
      cost_price: Number(input.cost_price),
      sale_price: Number(input.sale_price),
      stock_quantity: Number(input.stock_quantity),
      min_stock: Number(input.min_stock),
      expiration_date: input.expiration_date || null,
      status: computedStatus,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('products')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Ya existe un producto con ese código de barras.');
      }
      throw new Error(`No se pudo crear el producto: ${error.message}`);
    }

    return {
      ...data,
      cost_price: Number(data.cost_price),
      sale_price: Number(data.sale_price),
      stock_quantity: Number(data.stock_quantity),
      min_stock: Number(data.min_stock),
    } as Product;
  },

  async updateProduct(id: string, input: ProductInput): Promise<Product> {
    const supabase = getSupabaseClient();
    const computedStatus = computePersistedStatus(
      input.expiration_date,
      input.stock_quantity,
      input.status
    );

    const payload = {
      barcode: input.barcode.trim() || null,
      name: input.name.trim(),
      category: input.category.trim(),
      cost_price: Number(input.cost_price),
      sale_price: Number(input.sale_price),
      stock_quantity: Number(input.stock_quantity),
      min_stock: Number(input.min_stock),
      expiration_date: input.expiration_date || null,
      status: computedStatus,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Ya existe otro producto con ese código de barras.');
      }
      throw new Error(`No se pudo actualizar el producto: ${error.message}`);
    }

    return {
      ...data,
      cost_price: Number(data.cost_price),
      sale_price: Number(data.sale_price),
      stock_quantity: Number(data.stock_quantity),
      min_stock: Number(data.min_stock),
    } as Product;
  },

  async markAsDamaged(id: string): Promise<Product> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('products')
      .update({
        status: 'danado',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`No se pudo registrar la merma: ${error.message}`);
    }

    return {
      ...data,
      cost_price: Number(data.cost_price),
      sale_price: Number(data.sale_price),
      stock_quantity: Number(data.stock_quantity),
      min_stock: Number(data.min_stock),
    } as Product;
  },

  async seedSampleCatalog(): Promise<Product[]> {
    const supabase = getSupabaseClient();
    const suffix = Math.floor(Math.random() * 900 + 100);
    const samples: ProductInput[] = [
      {
        barcode: `7701001${suffix}1`,
        name: 'Leche Entera Alpina 1L',
        category: 'Lácteos',
        cost_price: 1.15,
        sale_price: 1.65,
        stock_quantity: 28,
        min_stock: 8,
        expiration_date: addDaysToLocalDate(5), // Amarillo: Por dañar
      },
      {
        barcode: `7701001${suffix}2`,
        name: 'Yogurt Griego Natural 500g',
        category: 'Lácteos',
        cost_price: 1.80,
        sale_price: 2.50,
        stock_quantity: 14,
        min_stock: 5,
        expiration_date: addDaysToLocalDate(11), // Amarillo: Por dañar
      },
      {
        barcode: `7701001${suffix}3`,
        name: 'Arroz Blanco Premium 1kg',
        category: 'Granos y Despensa',
        cost_price: 1.10,
        sale_price: 1.75,
        stock_quantity: 45,
        min_stock: 10,
        expiration_date: addDaysToLocalDate(180), // Verde: Bueno
      },
      {
        barcode: `7701001${suffix}4`,
        name: 'Aceite Vegetal Girasol 900ml',
        category: 'Granos y Despensa',
        cost_price: 2.40,
        sale_price: 3.45,
        stock_quantity: 22,
        min_stock: 6,
        expiration_date: addDaysToLocalDate(120), // Verde: Bueno
      },
      {
        barcode: `7701001${suffix}5`,
        name: 'Café Molido Tradicional 250g',
        category: 'Bebidas',
        cost_price: 2.90,
        sale_price: 4.20,
        stock_quantity: 18,
        min_stock: 5,
        expiration_date: addDaysToLocalDate(90), // Verde: Bueno
      },
      {
        barcode: `7701001${suffix}6`,
        name: 'Pan Tajado Integral 480g',
        category: 'Panadería',
        cost_price: 1.30,
        sale_price: 2.10,
        stock_quantity: 9,
        min_stock: 4,
        expiration_date: addDaysToLocalDate(-2), // Rojo: Vencido
      },
      {
        barcode: `7701001${suffix}7`,
        name: 'Jugo Naranja Natural 1L',
        category: 'Bebidas',
        cost_price: 1.40,
        sale_price: 2.25,
        stock_quantity: 0, // Rojo: Agotado
        min_stock: 6,
        expiration_date: addDaysToLocalDate(25),
      },
      {
        barcode: `7701001${suffix}8`,
        name: 'Detergente Líquido 1.8L',
        category: 'Aseo',
        cost_price: 3.80,
        sale_price: 5.50,
        stock_quantity: 16,
        min_stock: 4,
        expiration_date: null, // Verde: Sin vencimiento
      },
    ];

    const rows = samples.map((item) => ({
      barcode: item.barcode,
      name: item.name,
      category: item.category,
      cost_price: item.cost_price,
      sale_price: item.sale_price,
      stock_quantity: item.stock_quantity,
      min_stock: item.min_stock,
      expiration_date: item.expiration_date,
      status: computePersistedStatus(item.expiration_date, item.stock_quantity),
      updated_at: new Date().toISOString(),
    }));

    const { data, error } = await supabase.from('products').insert(rows).select('*');
    if (error) {
      throw new Error(`No se pudo cargar el catálogo de prueba: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      ...row,
      cost_price: Number(row.cost_price),
      sale_price: Number(row.sale_price),
      stock_quantity: Number(row.stock_quantity),
      min_stock: Number(row.min_stock),
    })) as Product[];
  },
};
