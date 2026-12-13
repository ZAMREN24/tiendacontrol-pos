import { useCallback } from 'react';
import { useAuthController } from './controllers/useAuthController';
import { useDashboardController } from './controllers/useDashboardController';
import { useInventoryController } from './controllers/useInventoryController';
import { usePOSController } from './controllers/usePOSController';
import { CashAuditView } from './views/CashAuditView';
import { SidebarLayout } from './views/components/SidebarLayout';
import { DashboardView } from './views/DashboardView';
import { InventoryView } from './views/InventoryView';
import { LoginView } from './views/LoginView';
import { POSView } from './views/POSView';

export default function App() {
  const auth = useAuthController();
  const isAuthenticated = Boolean(auth.profile);
  const isManager = auth.profile?.role === 'gerente';

  const inventory = useInventoryController(isAuthenticated);
  const dashboard = useDashboardController(isManager, inventory.products);

  const handleAfterSaleOrShiftChange = useCallback(async () => {
    await inventory.refreshProducts();
    if (isManager) {
      await dashboard.refreshDashboard();
    }
  }, [dashboard, inventory, isManager]);

  const pos = usePOSController(auth.profile, handleAfterSaleOrShiftChange);

  if (auth.loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-9 h-9 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">
            Cargando TiendaControl POS...
          </p>
        </div>
      </div>
    );
  }

  if (!auth.profile) {
    return (
      <LoginView
        submitting={auth.submitting}
        error={auth.error}
        infoMessage={auth.infoMessage}
        onClearMessages={auth.clearMessages}
        onSignIn={auth.signIn}
        onSignUp={auth.signUp}
      />
    );
  }

  // Enforce strict role access: 'cajero' only accesses POS & Cash Register
  const effectiveView = isManager ? auth.activeView : 'pos';

  const headerAction =
    effectiveView === 'pos' && pos.activeRegister ? (
      <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">
        Caja abierta · Turno activo
      </span>
    ) : isManager && effectiveView !== 'pos' ? (
      <button
        type="button"
        onClick={() => auth.navigate('pos')}
        className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors whitespace-nowrap"
      >
        Ir a Punto de Venta
      </button>
    ) : null;

  return (
    <SidebarLayout
      profile={auth.profile}
      activeView={effectiveView}
      onNavigate={auth.navigate}
      onSwitchRole={auth.switchRole}
      onSignOut={auth.signOut}
      switchingRole={auth.submitting}
      headerAction={headerAction}
    >
      {auth.error && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
        >
          {auth.error}
        </div>
      )}

      {effectiveView === 'dashboard' && isManager && (
        <DashboardView
          metrics={dashboard.metrics}
          weeklySalesSeries={dashboard.weeklySalesSeries}
          urgentProducts={dashboard.urgentProducts}
          loading={dashboard.loading}
          onNavigate={auth.navigate}
          onMarkAsDamaged={async (id) => {
            await inventory.markAsDamaged(id);
            await dashboard.refreshDashboard();
          }}
          onRefresh={async () => {
            await Promise.all([
              inventory.refreshProducts(),
              dashboard.refreshDashboard(),
            ]);
          }}
        />
      )}

      {effectiveView === 'inventory' && isManager && (
        <InventoryView
          products={inventory.filteredProducts}
          categories={inventory.categories}
          counts={inventory.counts}
          loading={inventory.loading}
          saving={inventory.saving}
          error={inventory.error}
          filter={inventory.filter}
          onFilterChange={inventory.setFilter}
          searchQuery={inventory.searchQuery}
          onSearchChange={inventory.setSearchQuery}
          categoryFilter={inventory.categoryFilter}
          onCategoryFilterChange={inventory.setCategoryFilter}
          onCreateProduct={inventory.createProduct}
          onUpdateProduct={inventory.updateProduct}
          onMarkAsDamaged={inventory.markAsDamaged}
          onSeedSampleCatalog={inventory.seedSampleCatalog}
          onClearError={inventory.clearError}
        />
      )}

      {effectiveView === 'cash_audit' && isManager && (
        <CashAuditView
          registers={dashboard.registers}
          registerSalesMap={dashboard.registerSalesMap}
          loading={dashboard.loading}
          onRefresh={dashboard.refreshDashboard}
        />
      )}

      {effectiveView === 'pos' && (
        <POSView
          products={inventory.products}
          loadingProducts={inventory.loading}
          activeRegister={pos.activeRegister}
          registerSales={pos.registerSales}
          breakdown={pos.breakdown}
          loadingRegister={pos.loadingRegister}
          processing={pos.processing}
          cart={pos.cart}
          cartTotal={pos.cartTotal}
          posError={pos.posError}
          posSuccess={pos.posSuccess}
          lastClosedRegister={pos.lastClosedRegister}
          onDismissClosedSummary={() => pos.setLastClosedRegister(null)}
          onOpenShift={pos.openShift}
          onCloseShift={pos.closeShift}
          onAddToCart={pos.addToCart}
          onUpdateCartQuantity={pos.updateCartQuantity}
          onRemoveFromCart={pos.removeFromCart}
          onClearCart={pos.clearCart}
          onConfirmSale={pos.confirmSale}
        />
      )}
    </SidebarLayout>
  );
}
