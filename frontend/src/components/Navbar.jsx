import React from 'react';
import { 
  Plus, 
  ArrowUpRight, 
  ArrowDownLeft,
  Menu
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ 
  currentTab, 
  user, 
  onLogout,
  sidebarOpen,
  onToggleSidebar,
  onOpenNuevoPedido,
  onOpenNuevoIngreso,
  onOpenNuevoEgreso
}) {
  const tabLabels = {
    general: 'General',
    pendientes: 'Pendientes',
    pedidos: 'Pedidos',
    cotizaciones: 'Cotizaciones',
    productos: 'Catálogo',
    inventario: 'Inventario',
    proveedores: 'Proveedores',
    cuentas: 'Cuentas',
    finanzas: 'Finanzas',
    calculadora: 'Calculadora',
    clientes: 'Clientes'
  };

  const currentTabLabel = tabLabels[currentTab] || 'Dashboard';

  return (
    <header className="shrink-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 shadow-sm no-print h-14 sm:h-16 flex items-center">
      <div className="w-full px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Left Side: Sidebar Toggle & Brand */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Toggle button */}
          <button
            onClick={onToggleSidebar}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full transition-all flex items-center justify-center active:scale-95 border shadow-sm shrink-0 ${
              sidebarOpen
                ? 'bg-blue-50 text-[#173865] border-blue-100 hover:bg-blue-100'
                : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200'
            }`}
            title={sidebarOpen ? "Ocultar menú lateral" : "Mostrar menú lateral"}
            aria-label="Abrir o cerrar menú lateral"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Brand Logo (siempre visible en móvil cuando el sidebar está oculto) */}
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            <div className="w-8 h-8 rounded-xl bg-[#173865] flex items-center justify-center font-bold text-white shadow-sm text-sm">
              M
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-xs tracking-wide text-gray-900 dark:text-gray-100 block leading-none">MINA</span>
              <span className="text-[9px] font-semibold text-[#173865] dark:text-blue-400 block uppercase leading-none mt-0.5">DESIGN</span>
            </div>
          </div>

          {/* Current section indicator */}
          <div className="hidden md:flex items-center gap-2 truncate">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wide truncate">
              {currentTabLabel}
            </h2>
          </div>
        </div>

        {/* Right Side: Action Buttons (Pedido + Icono Ingreso + Icono Egreso + Tema + Cuenta) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            onClick={onOpenNuevoPedido}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-blue-50 text-[#173865] hover:bg-blue-100 border border-blue-100 text-xs font-bold rounded-full shadow-sm active:scale-95 transition-all"
            title="Crear nuevo pedido"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Pedido</span>
          </button>

          <button
            onClick={onOpenNuevoIngreso}
            className="flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 sm:py-2 bg-green-50 text-green-700 hover:bg-green-100 border border-green-100 text-xs font-bold rounded-full shadow-sm active:scale-95 transition-all"
            title="Registrar Ingreso"
            aria-label="Registrar Ingreso"
          >
            <ArrowDownLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden md:inline">Ingreso</span>
          </button>

          <button
            onClick={onOpenNuevoEgreso}
            className="flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 sm:py-2 bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 text-xs font-bold rounded-full shadow-sm active:scale-95 transition-all"
            title="Registrar Egreso"
            aria-label="Registrar Egreso"
          >
            <ArrowUpRight className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden md:inline">Egreso</span>
          </button>

          <ThemeToggle className="!w-8 !h-8 sm:!w-9 sm:!h-9 shrink-0" />

          {/* User Profile avatar pill */}
          <div className="relative flex items-center">
            <button
              onClick={onLogout}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#173865] text-white flex items-center justify-center text-xs font-black shadow-md border-2 border-white hover:scale-105 transition-transform cursor-pointer shrink-0"
              title={`Usuario: ${user?.nombre || 'Admin'} - Clic para cerrar sesión`}
            >
              {user?.nombre ? user.nombre.charAt(0).toUpperCase() : 'M'}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
