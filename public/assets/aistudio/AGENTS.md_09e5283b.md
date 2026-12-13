# AGENTS.md - Reglas de Oro del Proyecto TiendaControl POS

## 1. Resumen del Sistema
Aplicación web Full Stack (React + Vite + Tailwind + Supabase) para gestión de inventario con control de vencimientos, punto de venta (POS) para cajeros y dashboard gerencial con auditoría de cuadres de caja.

## 2. Arquitectura y Convenciones de Código
- **Patrón MVC:** Organizar obligatoriamente el código en `src/models` (tipos e interfaces), `src/services` (consultas a Supabase), `src/controllers` (hooks de lógica de negocio) y `src/views` (pantallas y componentes visuales).
- **Programación Reactiva:** Actualizar estados visuales inmediatamente después de cada venta, apertura/cierre de caja o edición de inventario sin recargar la página.
- **Diseño Visual:** Respetar estrictamente el archivo `DESIGN.md` y los HTML exportados de Stitch.

## 3. Reglas Críticas de Negocio (Prohibido Alterar)
1. **Control de Roles:** El rol `cajero` SOLO accede a Apertura/Cierre de Caja y Punto de Venta (POS). El rol `gerente` accede a Dashboard, Inventario, Cuadres de Caja y POS.
2. **Descuento de Stock Atómico:** Nunca permitir vender una cantidad mayor a `stock_quantity`. Al confirmar una venta, descontar inmediatamente el stock de cada producto vendido.
3. **Semáforo de Vencimientos:**
   - `Dañado / Vencido` (Rojo): `status == 'danado'` O `expiration_date <= HOY` O `stock_quantity == 0`.
   - `Por Dañar` (Amarillo): `expiration_date` entre `HOY + 1 día` y `HOY + 15 días`.
   - `Bueno` (Verde): `expiration_date > HOY + 15 días` (o sin fecha de vencimiento) y `stock_quantity > 0`.
4. **Cálculo de Cuadre de Caja:** `expected_cash` = `initial_cash` + suma de `sales.total_amount` donde `payment_method == 'efectivo'`. `difference` = `counted_cash - expected_cash`.

## 4. Seguridad y Base de Datos
- **PROHIBIDO** modificar nombres de tablas o columnas del `TRD.txt` sin autorización explícita.
- **PROHIBIDO** escribir claves de API en el código fuente. Usar exclusivamente `import.meta.env.VITE_SUPABASE_URL` e `import.meta.env.VITE_SUPABASE_ANON_KEY`.
- Verificar que `.gitignore` incluya `.env` y `node_modules`.