import React, { useState } from 'react';
import { 
  Package, 
  Search, 
  Clock, 
  TrendingUp, 
  DollarSign
} from 'lucide-react';
import MobileOrderCard from '../components/MobileOrderCard';
import ModalNuevoPendientePedido from '../components/ModalNuevoPendientePedido';

export default function PedidosView({ 
  pedidos = [], 
  onStatusClick, 
  onFacturaClick, 
  onPdfClick, 
  onOpenNuevoPedido,
  onEdit,
  onDelete,
  onSavePendiente
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [selectedOrderForPendiente, setSelectedOrderForPendiente] = useState(null);

  // Filter only PEDIDO type
  const listPedidos = pedidos.filter(p => p.tipo !== 'COTIZACION');

  // Filter logic
  const filtered = listPedidos.filter((p) => {
    const matchSearch = 
      p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.cliente.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchStatus = statusFilter === 'TODOS' || p.estatus === statusFilter;
    return matchSearch && matchStatus;
  });

  // Sort descending: newest orders at the top, 001, 002 at the bottom
  const sorted = [...filtered].sort((a, b) => {
    return b.id.localeCompare(a.id, undefined, { numeric: true, sensitivity: 'base' });
  });

  // Financial summary
  const totalCobrado = listPedidos.reduce((acc, p) => acc + (p.pagado || 0), 0);
  const totalGanancia = listPedidos.reduce((acc, p) => acc + (p.ganancia || 0), 0);
  const activosCount = listPedidos.filter(p => !['Entregado', 'Completado', 'Cancelado'].includes(p.estatus)).length;

  const formatMoney = (val) => { const n = Number(val) || 0; const dec = Math.abs(n % 1) > 0.001; return `$${n.toLocaleString('es-MX', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 })}`; };

  return (
    <div className="space-y-5">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">Total Pedidos</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100">{listPedidos.length}</span>
            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">Activos</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-[#173865] dark:text-blue-400">{activosCount}</span>
            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-green-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">Total Cobrado</span>
          <div className="flex items-center justify-between mt-1.5 gap-2">
            <span className="text-sm sm:text-base xl:text-xl font-black text-green-700 dark:text-green-400 truncate" title={formatMoney(totalCobrado)}>{formatMoney(totalCobrado)}</span>
            <div className="w-9 h-9 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-green-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">Ganancia Real</span>
          <div className="flex items-center justify-between mt-1.5 gap-2">
            <span className="text-sm sm:text-base xl:text-xl font-black text-green-700 dark:text-green-400 truncate" title={formatMoney(totalGanancia)}>{formatMoney(totalGanancia)}</span>
            <div className="w-9 h-9 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 bg-white dark:bg-gray-900 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm w-full">
        {/* Buscador a todo el ancho */}
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
          />
        </div>

        {/* Status filters uno al lado del otro abarcando todo el espacio */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 w-full">
          {[
            { id: 'TODOS', label: 'Todos' },
            { id: 'Pendiente', label: 'Pendientes' },
            { id: 'En Producción', label: 'En producción' },
            { id: 'Completado', label: 'Completados' },
            { id: 'Entregado', label: 'Entregados' },
            { id: 'Cancelado', label: 'Cancelados' }
          ].map((st) => {
            const isSelected = statusFilter === st.id;
            const count = st.id === 'TODOS'
              ? listPedidos.length
              : listPedidos.filter(p => (p.estatus || '').toLowerCase() === st.id.toLowerCase()).length;

            return (
              <button
                key={st.id}
                onClick={() => setStatusFilter(st.id)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-between sm:justify-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#173865] text-white shadow-md'
                    : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 border border-gray-200 dark:border-gray-700'
                }`}
              >
                <span className="truncate">{st.label}</span>
                <span
                  className={`min-w-[18px] h-4 px-1 rounded-md text-[11px] font-bold flex items-center justify-center leading-none shrink-0 ${
                    isSelected
                      ? 'bg-white text-[#173865]'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders Table Container con scroll horizontal garantizado en iPad y tabletas */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-2 sm:p-3 lg:p-4 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                <th className="py-3 px-1.5 w-7"></th>
                <th className="py-3 px-1.5 xl:px-2.5">ID</th>
                <th className="py-3 px-1.5 xl:px-2.5">Fecha</th>
                <th className="py-3 px-1.5 xl:px-2.5">Cliente</th>
                <th className="py-3 px-1.5 xl:px-2.5">Detalle</th>
                <th className="py-3 px-1.5 xl:px-2.5 text-center">Total</th>
                <th className="py-3 px-1.5 xl:px-2.5 text-center">Restante</th>
                <th className="py-3 px-1.5 xl:px-2.5 text-center text-green-600">Ganancia</th>
                <th className="py-3 px-1.5 xl:px-2.5 text-center">Estatus</th>
                <th className="py-3 px-1.5 xl:px-2.5 text-center">Factura</th>
                <th className="py-3 px-1.5 xl:px-2.5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {sorted.length > 0 ? (
                sorted.map((order) => (
                  <MobileOrderCard
                    key={order.id}
                    order={order}
                    onStatusClick={onStatusClick}
                    onFacturaClick={onFacturaClick}
                    onPdfClick={onPdfClick}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onAddPendiente={(order) => setSelectedOrderForPendiente(order)}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-gray-400">
                    <Package className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                    <p className="text-sm font-bold text-gray-500">No se encontraron pedidos</p>
                    <p className="text-xs mt-1">Crea uno nuevo con el botón superior "+ Pedido".</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal para agregar un nuevo pendiente ligado a este pedido */}
      {selectedOrderForPendiente && (
        <ModalNuevoPendientePedido
          isOpen={!!selectedOrderForPendiente}
          order={selectedOrderForPendiente}
          onClose={() => setSelectedOrderForPendiente(null)}
          onSave={onSavePendiente}
        />
      )}
    </div>
  );
}
