import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Plus, 
  MessageCircle, 
  DollarSign, 
  FileText, 
  CheckCircle2, 
  ChevronDown,
  ChevronRight,
  X,
  ShoppingBag,
  Package,
  Trash2,
  Tag,
  Layers,
  Sparkles
} from 'lucide-react';
import { api } from '../api';

export default function ClientesView({ 
  clientes = [], 
  pedidos = [],
  onSaveCliente, 
  onDeleteCliente 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCliente, setEditingCliente] = useState(null);
  const [selectedClienteHistory, setSelectedClienteHistory] = useState(null);
  const [expandedOrders, setExpandedOrders] = useState({});

  // Historial de Productos del Cliente
  const [activeHistoryTab, setActiveHistoryTab] = useState('pedidos'); // 'pedidos' | 'productos'
  const [clienteProductos, setClienteProductos] = useState([]);
  const [loadingProductos, setLoadingProductos] = useState(false);
  const [searchProductos, setSearchProductos] = useState('');
  const [showAddProductoModal, setShowAddProductoModal] = useState(false);
  const [newProdNombre, setNewProdNombre] = useState('');
  const [newProdDetalle, setNewProdDetalle] = useState('');
  const [newProdPrecio, setNewProdPrecio] = useState('');

  // Form state
  const [nombre, setNombre] = useState('');
  const [rfc, setRfc] = useState('');
  const [cp, setCp] = useState('');
  const [regimen, setRegimen] = useState('612 Personas Físicas con Actividades Empresariales');
  const [usoCfdi, setUsoCfdi] = useState('G03 Gastos en general');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleOrder = (orderId) => {
    setExpandedOrders(prev => ({
      ...prev,
      [orderId]: !prev[orderId]
    }));
  };

  const filtered = clientes.filter((c) => {
    return (
      c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.rfc || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.telefono || '').includes(searchTerm)
    );
  });

  const totalDeuda = clientes.reduce((acc, c) => acc + (c.deuda || 0), 0);
  const totalGanancia = clientes.reduce((acc, c) => acc + (c.ganancia || 0), 0);

  const openModal = (c = null) => {
    if (c) {
      setEditingCliente(c);
      setNombre(c.nombre);
      setRfc(c.rfc || '');
      setCp(c.cp || '');
      setRegimen(c.regimen || '');
      setUsoCfdi(c.usoCfdi || '');
      setCorreo(c.correo || '');
      setTelefono(c.telefono || '');
    } else {
      setEditingCliente(null);
      setNombre('');
      setRfc('');
      setCp('');
      setRegimen('612 Personas Físicas con Actividades Empresariales');
      setUsoCfdi('G03 Gastos en general');
      setCorreo('');
      setTelefono('');
    }
    setShowAddModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    setLoading(true);
    try {
      const updatedData = {
        nombre: nombre.trim(),
        rfc: rfc.trim().toUpperCase(),
        cp: cp.trim(),
        regimen: regimen.trim(),
        usoCfdi: usoCfdi.trim(),
        correo: correo.trim(),
        telefono: telefono.trim(),
        pedidos: editingCliente ? editingCliente.pedidos : 0,
        deuda: editingCliente ? editingCliente.deuda : 0,
        ganancia: editingCliente ? editingCliente.ganancia : 0
      };
      await onSaveCliente(updatedData);
      if (selectedClienteHistory && selectedClienteHistory.nombre.toLowerCase() === updatedData.nombre.toLowerCase()) {
        setSelectedClienteHistory(prev => ({ ...prev, ...updatedData }));
      }
      setShowAddModal(false);
    } catch (err) {
      alert(err.message || 'Error al guardar cliente');
    } finally {
      setLoading(false);
    }
  };

  const formatMoney = (val) => { const n = Number(val) || 0; const dec = Math.abs(n % 1) > 0.001; return `$${n.toLocaleString('es-MX', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 })}`; };

  const sendWhatsApp = (phone, nom) => {
    const clean = (phone || '').replace(/\D/g, '');
    if (!clean) return;
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(`Hola ${nom}, te contactamos de MINA DESIGN.`)}`, '_blank');
  };

  // Solo pedidos reales (no cotizaciones) confirmados / aprobados
  const clientOrders = selectedClienteHistory
    ? (pedidos || []).filter(p => {
        const matchCliente = (p.cliente || '').trim().toLowerCase() === selectedClienteHistory.nombre.trim().toLowerCase();
        const isRealOrder = p.tipo !== 'COTIZACION' && !p.id?.startsWith('CMD-') && (p.estatus || '').toUpperCase() !== 'COTIZACION';
        const isNotCancelado = (p.estatus || '').toLowerCase() !== 'cancelado';
        return matchCliente && isRealOrder && isNotCancelado;
      })
    : [];

  const totalCobradoCliente = clientOrders.reduce((acc, p) => acc + (p.pagado != null ? p.pagado : (p.total || 0)), 0);
  const totalGananciaClienteOrders = clientOrders.reduce((acc, p) => acc + (p.ganancia || p.gananciaReal || 0), 0);

  useEffect(() => {
    if (selectedClienteHistory && selectedClienteHistory.nombre) {
      loadClienteProductos(selectedClienteHistory.nombre);
    } else {
      setClienteProductos([]);
      setActiveHistoryTab('pedidos');
      setSearchProductos('');
    }
  }, [selectedClienteHistory]);

  const loadClienteProductos = async (nom) => {
    setLoadingProductos(true);
    try {
      const data = await api.getClienteProductos(nom);
      setClienteProductos(data || []);
    } catch (err) {
      console.warn('Error al cargar productos del cliente:', err);
    } finally {
      setLoadingProductos(false);
    }
  };

  const handleDeleteProducto = async (prodNombre) => {
    if (!selectedClienteHistory) return;
    if (!confirm(`¿Eliminar "${prodNombre}" del historial de productos recurrentes de ${selectedClienteHistory.nombre}? Ya no aparecerá sugerido en nuevos pedidos.`)) return;
    try {
      await api.deleteClienteProducto(selectedClienteHistory.nombre, prodNombre);
      setClienteProductos(prev => prev.filter(p => p.nombre.toLowerCase() !== prodNombre.toLowerCase()));
    } catch (err) {
      alert(err.message || 'Error al eliminar producto');
    }
  };

  const handleSaveNuevoProducto = async (e) => {
    e.preventDefault();
    if (!newProdNombre.trim() || !selectedClienteHistory) return;
    try {
      const saved = await api.saveClienteProducto(selectedClienteHistory.nombre, {
        clienteNombre: selectedClienteHistory.nombre,
        nombre: newProdNombre.trim(),
        detalle: newProdDetalle.trim(),
        precioUnitario: parseFloat(newProdPrecio) || 0,
        cantPredeterminada: 1,
        totalPiezas: 0,
        totalPedidos: 0,
        historialPrecios: [{
          cant: 1,
          precio: parseFloat(newProdPrecio) || 0,
          total: parseFloat(newProdPrecio) || 0,
          fecha: new Date().toISOString()
        }],
        esRecurrente: true,
        excluido: false
      });
      setClienteProductos(prev => {
        const remaining = prev.filter(p => p.nombre.toLowerCase() !== saved.nombre.toLowerCase());
        return [saved, ...remaining];
      });
      setShowAddProductoModal(false);
      setNewProdNombre('');
      setNewProdDetalle('');
      setNewProdPrecio('');
    } catch (err) {
      alert(err.message || 'Error al guardar producto');
    }
  };

  const filteredClienteProductos = clienteProductos.filter(p => {
    const q = searchProductos.toLowerCase();
    return (
      (p.nombre || '').toLowerCase().includes(q) ||
      (p.detalle || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">Total Clientes</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100">{clientes.length}</span>
            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-red-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">Deuda Pendiente Total</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-base sm:text-xl font-black text-red-600 truncate">{formatMoney(totalDeuda)}</span>
            <div className="w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-green-200 transition-all col-span-2 sm:col-span-1">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">Ganancia Histórica</span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-base sm:text-xl font-black text-green-700 truncate">{formatMoney(totalGanancia)}</span>
            <div className="w-9 h-9 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 bg-white dark:bg-gray-900 p-3 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
          />
        </div>

        <button
          onClick={() => openModal()}
          className="flex items-center gap-1.5 px-5 py-2.5 bg-[#173865] hover:bg-blue-900 text-white text-xs font-bold rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Cliente</span>
        </button>
      </div>

      {/* Clients Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
        {filtered.length > 0 ? (
          filtered.map((cli, idx) => (
            <div 
              key={idx} 
              onClick={() => setSelectedClienteHistory(cli)}
              className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 flex flex-col justify-between hover:shadow-md hover:border-blue-200 hover:-translate-y-1 transition-all shadow-sm cursor-pointer group"
              title="Haz clic para ver el historial de pedidos de este cliente"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 bg-gray-50 text-gray-600 rounded-full flex items-center justify-center font-black text-base uppercase shadow-inner border border-gray-100 shrink-0 group-hover:bg-blue-50 group-hover:text-[#173865] transition-colors">
                      {cli.nombre.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-black text-gray-800 dark:text-gray-100 text-sm truncate group-hover:text-[#173865] transition-colors">
                        {cli.nombre}
                      </h4>
                      {cli.rfc && (
                        <span className="text-[10px] text-gray-400 block truncate font-mono">
                          RFC: {cli.rfc}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* WhatsApp & Deuda dot */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {cli.telefono && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          sendWhatsApp(cli.telefono, cli.nombre);
                        }}
                        className="w-7 h-7 rounded-full bg-green-50 hover:bg-green-100 text-green-600 border border-green-100 flex items-center justify-center transition-colors"
                        title="Enviar WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div className={`w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${cli.deuda > 0 ? 'bg-red-500' : 'bg-green-500'}`} />
                  </div>
                </div>

                {(cli.telefono || cli.correo) && (
                  <div className="text-[11px] text-gray-400 truncate mb-3">
                    {cli.telefono && cli.correo ? `${cli.telefono} | ${cli.correo}` : (cli.telefono || cli.correo)}
                  </div>
                )}
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-3 gap-1 bg-gray-50 dark:bg-gray-800/60 p-2 sm:p-2.5 rounded-xl border border-gray-100 dark:border-gray-800 text-center text-xs mt-1">
                <div className="min-w-0 px-0.5">
                  <span className="text-[9px] text-gray-500 font-bold block uppercase truncate">Pedidos</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200 text-xs block truncate">{cli.pedidos || 0}</span>
                </div>
                <div className="min-w-0 px-0.5 border-x border-gray-200 dark:border-gray-700">
                  <span className="text-[9px] text-gray-500 font-bold block uppercase truncate">Deuda</span>
                  <span className={`font-bold text-[11px] sm:text-xs block truncate ${cli.deuda > 0 ? 'text-red-600' : 'text-gray-500'}`} title={formatMoney(cli.deuda)}>
                    {formatMoney(cli.deuda)}
                  </span>
                </div>
                <div className="min-w-0 px-0.5">
                  <span className="text-[9px] text-gray-500 font-bold block uppercase truncate">Ganancia</span>
                  <span className="font-bold text-green-600 text-[11px] sm:text-xs block truncate" title={formatMoney(cli.ganancia)}>
                    {formatMoney(cli.ganancia)}
                  </span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-12 text-center text-gray-400 shadow-sm">
            <Users className="w-10 h-10 mx-auto text-gray-300 mb-2" />
            <p className="text-sm font-bold text-gray-500">No se encontraron clientes</p>
          </div>
        )}
      </div>

      {/* MODAL HISTORIAL DEL CLIENTE */}
      {selectedClienteHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-gray-900/60 backdrop-blur-sm overflow-y-auto animate-backdrop-in cursor-pointer" onClick={() => setSelectedClienteHistory(null)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col cursor-default animate-modal-in" onClick={(e) => e.stopPropagation()}>
            {/* Header del Modal */}
            <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-gray-800 flex items-start justify-between shrink-0">
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100">
                  {selectedClienteHistory.nombre}
                </h3>
                {selectedClienteHistory.rfc && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[11px] font-mono font-bold text-[#173865] bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
                      RFC: {selectedClienteHistory.rfc}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openModal(selectedClienteHistory)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-[#173865] border border-blue-100 transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                  title="Editar datos fiscales del cliente"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Datos Fiscales</span>
                </button>

                {onDeleteCliente && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`¿Eliminar al cliente "${selectedClienteHistory.nombre}"?`)) {
                        try {
                          await onDeleteCliente(selectedClienteHistory.nombre);
                          setSelectedClienteHistory(null);
                        } catch (err) {
                          alert(err.message || 'Error al eliminar cliente');
                        }
                      }
                    }}
                    className="w-9 h-9 rounded-full bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors"
                    title="Eliminar cliente"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                <button
                  onClick={() => setSelectedClienteHistory(null)}
                  className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Sub-header Stats (4 Métricas Clave) */}
            <div className="p-3.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              <div className="p-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
                <span className="text-[10px] text-gray-500 font-bold uppercase block">Pedidos</span>
                <span className="font-black text-[#173865] dark:text-blue-400 text-sm">
                  {clientOrders.length} {clientOrders.length === 1 ? 'pedido' : 'pedidos'}
                </span>
              </div>
              <div className="p-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
                <span className="text-[10px] text-gray-500 font-bold uppercase block">Total cobrado</span>
                <span className="font-black text-gray-900 dark:text-gray-100 text-sm">
                  {formatMoney(totalCobradoCliente)}
                </span>
              </div>
              <div className="p-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
                <span className="text-[10px] text-gray-500 font-bold uppercase block">Ganancia total</span>
                <span className="font-black text-green-600 text-sm">
                  {formatMoney(totalGananciaClienteOrders)}
                </span>
              </div>
              <div className="p-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
                <span className="text-[10px] text-gray-500 font-bold uppercase block">Deuda actual</span>
                <span className={`font-black text-sm ${selectedClienteHistory.deuda > 0 ? 'text-red-600' : 'text-gray-500'}`}>
                  {formatMoney(selectedClienteHistory.deuda)}
                </span>
              </div>
            </div>

            {/* Pastillas Tab Switcher: Historial de pedidos | Historial de productos */}
            <div className="px-5 pt-3.5 pb-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shrink-0">
              <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-xl inline-flex gap-1 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveHistoryTab('pedidos')}
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeHistoryTab === 'pedidos'
                      ? 'bg-[#173865] text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Historial de pedidos</span>
                  <span className={`px-2 py-0.2 rounded-md text-[10px] ${
                    activeHistoryTab === 'pedidos' ? 'bg-white/20 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}>
                    {clientOrders.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveHistoryTab('productos')}
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeHistoryTab === 'productos'
                      ? 'bg-[#173865] text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Historial de productos</span>
                  <span className={`px-2 py-0.2 rounded-md text-[10px] ${
                    activeHistoryTab === 'productos' ? 'bg-white/20 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}>
                    {clienteProductos.length}
                  </span>
                </button>
              </div>

              {activeHistoryTab === 'productos' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNewProdNombre('');
                    setNewProdDetalle('');
                    setNewProdPrecio('');
                    setShowAddProductoModal(true);
                  }}
                  className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#173865] hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-100 px-3.5 py-1.5 rounded-xl shadow-sm transition-all active:scale-95 shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>Agregar producto recurrente</span>
                </button>
              )}
            </div>

            {/* TAB 1: Historial de Pedidos */}
            {activeHistoryTab === 'pedidos' && (
              <div className="p-5 space-y-3 overflow-y-auto flex-1">
                {clientOrders.length > 0 ? (
                  clientOrders.map((order) => {
                    const isExpanded = !!expandedOrders[order.id];
                    const gananciaOrd = order.ganancia ?? order.gananciaReal ?? 0;

                    return (
                      <div 
                        key={order.id} 
                        className="bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden hover:shadow-sm transition-shadow"
                      >
                        <div 
                          onClick={() => toggleOrder(order.id)}
                          className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-gray-100/60 transition-colors gap-2"
                        >
                          <div className="flex items-center gap-2.5">
                            <button type="button" className="p-1 text-gray-400 hover:text-[#173865] rounded-full">
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-[#173865]" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-gray-400" />
                              )}
                            </button>

                            <div>
                              <span className="px-2.5 py-0.5 rounded-md font-mono font-bold text-xs bg-white text-gray-800 border border-gray-200">
                                {order.id}
                              </span>
                              <span className="text-xs text-gray-400 font-medium ml-2 block sm:inline mt-0.5 sm:mt-0">
                                {order.fecha ? new Date(order.fecha).toLocaleDateString('es-MX') : '-'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                            <div className="text-right">
                              <span className="text-[10px] text-gray-500 uppercase font-bold block">Cobrado</span>
                              <span className="font-black text-gray-900 dark:text-gray-100 text-xs sm:text-sm">
                                {formatMoney(order.total)}
                              </span>
                            </div>

                            <div className="text-center bg-green-100 border border-green-200 px-3 py-1 rounded-xl">
                              <span className="text-[9px] text-green-700 uppercase font-black block">Ganancia</span>
                              <span className="font-black text-green-900 text-xs sm:text-sm">
                                {formatMoney(gananciaOrd)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="text-gray-400 border-b border-gray-100 text-[10px] uppercase font-bold tracking-wider">
                                    <th className="py-2 px-3">Detalle</th>
                                    <th className="py-2 px-3 text-center">Precio Unit</th>
                                    <th className="py-2 px-2 text-center">Cantidad</th>
                                    <th className="py-2 px-3 text-right">Total</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50 text-xs">
                                  {order.productos && order.productos.length > 0 ? (
                                    order.productos.map((prod, pIdx) => {
                                      const pu = parseFloat(prod.precioUnitario) || 0;
                                      const cant = parseFloat(prod.cant) || 1;
                                      const totalProd = pu * cant;

                                      return (
                                        <tr key={pIdx} className="hover:bg-gray-50 text-gray-700">
                                          <td className="py-2.5 px-3 font-bold text-gray-800">
                                            {prod.nombre}
                                          </td>
                                          <td className="py-2.5 px-3 text-center font-medium text-gray-600">
                                            {formatMoney(pu)}
                                          </td>
                                          <td className="py-2.5 px-2 text-center font-bold text-gray-700">
                                            {cant}
                                          </td>
                                          <td className="py-2.5 px-3 text-right font-black text-gray-900">
                                            {formatMoney(totalProd)}
                                          </td>
                                        </tr>
                                      );
                                    })
                                  ) : (
                                    <tr>
                                      <td colSpan={4} className="py-2 px-3 text-center text-gray-400 italic">
                                        Sin desglose de productos para este pedido
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="p-8 text-center text-gray-400 text-xs">
                    <ShoppingBag className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                    <p className="font-bold text-gray-500">No hay pedidos registrados para este cliente</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Historial de Productos */}
            {activeHistoryTab === 'productos' && (
              <div className="p-5 space-y-4 overflow-y-auto flex-1">
                {/* Buscador de productos si hay más de 2 */}
                {clienteProductos.length > 2 && (
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="text"
                      value={searchProductos}
                      onChange={(e) => setSearchProductos(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-gray-800 text-xs text-gray-800 dark:text-gray-100 pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                    />
                  </div>
                )}

                {loadingProductos ? (
                  <div className="p-10 text-center text-gray-400 text-xs">
                    <Package className="w-8 h-8 mx-auto text-gray-300 mb-2 animate-bounce" />
                    <p className="font-bold text-gray-500">Cargando catálogo de productos del cliente...</p>
                  </div>
                ) : filteredClienteProductos.length > 0 ? (
                  <div className="space-y-3">
                    {filteredClienteProductos.map((prod, pIdx) => {
                      const historial = prod.historialPrecios || [];

                      return (
                        <div
                          key={pIdx}
                          className="bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 rounded-2xl p-3.5 space-y-2.5 hover:shadow-sm transition-all"
                        >
                          {/* Cabecera del Producto */}
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <h4 className="font-black text-gray-900 dark:text-gray-100 text-sm sm:text-base leading-snug">
                                  {prod.nombre}
                                </h4>
                                {(prod.proveedor || prod.detalle) && (
                                  <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 block mt-0.5">
                                    {prod.proveedor ? `Proveedor: ${prod.proveedor}` : prod.detalle}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleDeleteProducto(prod.nombre)}
                                className="w-8 h-8 rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center transition-colors shrink-0"
                                title="Eliminar del historial recurrente"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            {/* Resumen en Columnas: Total vendido, En pedidos y Precio habitual */}
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs items-center">
                              <div>
                                <span className="text-[10px] text-gray-400 uppercase font-bold block">Total vendido</span>
                                <span className="font-bold text-gray-800 dark:text-gray-200">
                                  {prod.totalPiezas || 0} piezas
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-gray-400 uppercase font-bold block">En pedidos</span>
                                <span className="font-bold text-gray-800 dark:text-gray-200">
                                  {prod.totalPedidos || 1} {prod.totalPedidos === 1 ? 'pedido' : 'pedidos'}
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-[10px] text-gray-400 uppercase font-bold block">Precio habitual</span>
                                <span className="font-black text-[#173865] dark:text-blue-300 text-sm">
                                  {formatMoney(prod.precioUnitario)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Historial de Precios y Volúmenes (Desglose por cantidad con scroll horizontal) */}
                          {historial.length > 0 && (
                            <div className="pt-2 border-t border-gray-200/60 dark:border-gray-700/60">
                              <div className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden shadow-2xs">
                                <div className="overflow-x-auto w-full">
                                  <table className="w-full min-w-[460px] text-left text-xs border-collapse">
                                    <thead>
                                      <tr className="bg-gray-50/90 dark:bg-gray-800/90 border-b border-gray-100 dark:border-gray-800 text-[10px] font-bold uppercase text-gray-400">
                                        <th className="py-2.5 px-3 whitespace-nowrap">Pedido</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Fecha</th>
                                        <th className="py-2.5 px-3 text-center whitespace-nowrap">Precio unitario</th>
                                        <th className="py-2.5 px-3 text-center whitespace-nowrap">Cantidad</th>
                                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Total</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                      {historial.map((h, hIdx) => {
                                        const c = parseFloat(h.cant) || 1;
                                        const p = parseFloat(h.precio) || 0;
                                        const tot = h.total != null ? parseFloat(h.total) : (c * p);
                                        const fec = h.fecha ? new Date(h.fecha).toLocaleDateString('es-MX') : '-';

                                        return (
                                          <tr key={hIdx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                              <span className="px-2.5 py-1 rounded-md font-mono font-bold text-[11px] bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700 whitespace-nowrap inline-block">
                                                {h.pedidoId || '-'}
                                              </span>
                                            </td>
                                            <td className="py-2.5 px-3 text-gray-500 font-medium text-[11px] whitespace-nowrap">
                                              {fec}
                                            </td>
                                            <td className="py-2.5 px-3 text-center font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                                              {formatMoney(p)}
                                            </td>
                                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                              <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold text-[#173865] dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 whitespace-nowrap inline-block">
                                                {c} {c === 1 ? 'pza' : 'pzas'}
                                              </span>
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-black text-gray-900 dark:text-gray-100 whitespace-nowrap">
                                              {formatMoney(tot)}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center text-gray-400 text-xs">
                    <Package className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                    <p className="font-bold text-gray-500">No hay productos registrados en el historial de este cliente</p>
                    <p className="text-[11px] text-gray-400 mt-1">Los productos se registran automáticamente cuando creas pedidos o puedes agregar uno recurrente con el botón superior.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Agregar Producto Recurrente al Cliente */}
      {showAddProductoModal && selectedClienteHistory && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setShowAddProductoModal(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4 cursor-default animate-modal-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
              <h3 className="font-black text-gray-900 dark:text-gray-100 text-base">
                Nuevo producto recurrente para {selectedClienteHistory.nombre}
              </h3>
              <button type="button" onClick={() => setShowAddProductoModal(false)} className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNuevoProducto} className="space-y-3 text-xs">
              <div>
                <label className="text-gray-500 font-bold block mb-1 pl-2">Descripción o nombre del producto *</label>
                <input
                  type="text"
                  required
                  value={newProdNombre}
                  onChange={(e) => setNewProdNombre(e.target.value)}
                  className="w-full bg-gray-50 text-gray-800 px-4 py-2.5 rounded-xl border border-gray-200 font-bold outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-gray-500 font-bold block mb-1 pl-2">Detalle o especificaciones técnicas (ej. 6 cm, vinil, laminado)</label>
                <input
                  type="text"
                  value={newProdDetalle}
                  onChange={(e) => setNewProdDetalle(e.target.value)}
                  className="w-full bg-gray-50 text-gray-800 px-4 py-2.5 rounded-xl border border-gray-200 font-medium outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-gray-500 font-bold block mb-1 pl-2">Precio unitario habitual ($) *</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={newProdPrecio}
                  onChange={(e) => setNewProdPrecio(e.target.value)}
                  className="w-full bg-gray-50 text-gray-800 px-4 py-2.5 rounded-xl border border-gray-200 font-bold outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowAddProductoModal(false)}
                  className="px-4 py-2 rounded-xl font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#173865] hover:bg-blue-900 text-white font-bold shadow-md transition-all active:scale-95"
                >
                  Guardar producto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Add / Edit */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setShowAddModal(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4 cursor-default animate-modal-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-black text-gray-900 dark:text-gray-100 text-lg">
                {editingCliente ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="text-gray-500 font-bold block mb-1 pl-2">Nombre Completo / Empresa *</label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full bg-gray-50 text-gray-800 px-4 py-2.5 rounded-xl border border-gray-200 font-bold outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-500 font-bold block mb-1 pl-2">WhatsApp / Teléfono</label>
                  <input
                    type="text"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full bg-gray-50 text-gray-800 px-4 py-2.5 rounded-xl border border-gray-200 font-bold outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="text-gray-500 font-bold block mb-1 pl-2">Correo Electrónico</label>
                  <input
                    type="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    className="w-full bg-gray-50 text-gray-800 px-4 py-2.5 rounded-xl border border-gray-200 font-bold outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <span className="text-[11px] font-bold text-gray-400 uppercase block mb-2 pl-2">Datos CFDI (Opcionales)</span>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={rfc}
                    onChange={(e) => setRfc(e.target.value.toUpperCase())}
                    className="bg-gray-50 text-gray-800 px-4 py-2.5 rounded-xl border border-gray-200 uppercase font-mono font-bold outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                  />
                  <input
                    type="text"
                    value={cp}
                    onChange={(e) => setCp(e.target.value)}
                    className="bg-gray-50 text-gray-800 px-4 py-2.5 rounded-xl border border-gray-200 font-bold outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-xl font-bold text-white bg-[#173865] hover:bg-blue-900 shadow-md transition-all"
                >
                  {loading ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
