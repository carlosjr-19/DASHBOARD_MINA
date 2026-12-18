import React, { useState } from 'react';
import { 
  X, 
  ArrowDown, 
  ArrowUpRight, 
  ChevronDown, 
  Check, 
  Receipt, 
  Plus, 
  Trash2, 
  Package, 
  ShoppingBag, 
  Wrench, 
  Tag, 
  Layers, 
  AlertCircle, 
  CheckCircle2 
} from 'lucide-react';
import PillSelect from './PillSelect';
import PillDatePicker from './PillDatePicker';
import { api } from '../api';

const CUENTAS = [
  'NU MINA',
  'NU EMI',
  'MERCADO PAGO',
  'EFECTIVO'
];

const CUENTAS_TICKET = [
  'NU MINA',
  'NU EMI',
  'MERCADO PAGO',
  'EFECTIVO',
  'NU TDC',
  'PLATA TDC',
  'MP TDC'
];

export default function ModalMovimientoCaja({ 
  tipo = 'INGRESO', 
  pedidos = [], 
  inventario = [], 
  initialTdcTicket = null,
  onClose, 
  onSave, 
  onRefreshData 
}) {
  const isIngreso = tipo === 'INGRESO';

  // Modo de Egreso: siempre Ticket de compra
  const [modoEgreso] = useState('TICKET');

  // --- STATE DE GASTO SIMPLE O INGRESO ---
  const [cuenta, setCuenta] = useState('NU MINA');
  const [monto, setMonto] = useState('');
  const [detalle, setDetalle] = useState('');
  const [categoria, setCategoria] = useState(isIngreso ? 'Cobro Pedido' : 'Otros');
  const [nota, setNota] = useState('');
  const getLocalTodayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const [fechaSimple, setFechaSimple] = useState(getLocalTodayISO);
  const [socioReembolso, setSocioReembolso] = useState(''); // '' (Mina), 'NATHY', 'EMI'
  const [selectedPedidoId, setSelectedPedidoId] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // --- STATE DE TICKET MULTIDESTINO ---
  const initEstabFromTdc = (() => {
    if (!initialTdcTicket?.concepto) return '';
    const parts = String(initialTdcTicket.concepto).split('|');
    return parts.length > 1 ? parts.slice(1).join('|').trim() : '';
  })();
  const initCuentaFromTdc = (() => {
    if (!initialTdcTicket?.tarjetaId) return 'NU MINA';
    const tid = String(initialTdcTicket.tarjetaId).toUpperCase();
    if (tid.includes('MERCADO PAGO')) return 'MP TDC';
    return tid;
  })();
  const [ticketTotal, setTicketTotal] = useState(
    initialTdcTicket?.montoTotal ? String(initialTdcTicket.montoTotal).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ''
  );
  const [ticketCuenta, setTicketCuenta] = useState(initCuentaFromTdc);
  const [ticketSocio, setTicketSocio] = useState('');
  const [ticketEstablecimiento, setTicketEstablecimiento] = useState(initEstabFromTdc);
  const [ticketFecha, setTicketFecha] = useState(
    initialTdcTicket?.fechaInicio ? String(initialTdcTicket.fechaInicio).slice(0, 10) : getLocalTodayISO()
  );
  const [ticketLoading, setTicketLoading] = useState(false);
  const isTicketTDC = !ticketSocio && ['NU TDC', 'PLATA TDC', 'MP TDC'].includes(ticketCuenta);

  // Pedidos activos con saldo pendiente
  const activeOrdersWithDebt = (pedidos || []).filter((p) => {
    if ((p.tipo || '').toUpperCase() === 'COTIZACION') return false;
    if (p.estatus === 'Cancelado') return false;
    const total = parseFloat(p.total) || 0;
    const pagado = parseFloat(p.pagado) || 0;
    const resta = total - pagado;
    return resta > 0.01;
  });

  const selectedPedido = activeOrdersWithDebt.find((p) => p.id === selectedPedidoId);

  // Insumos registrados en almacén para selección rápida
  const insumosAlmacen = (inventario || []).filter(i => (!i.tipo || i.tipo.toUpperCase() === 'INSUMO'));

  const formatMoney = (val) =>
    `$${(val || 0).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

  const cleanNumStr = (val) => String(val || '').replace(/,/g, '');
  const formatInputMiles = (val) => {
    const clean = cleanNumStr(val).replace(/[^0-9.]/g, '');
    if (!clean) return '';
    const parts = clean.split('.');
    const intPart = parts[0] ? parseInt(parts[0], 10).toLocaleString('es-MX') : '';
    if (parts.length > 1) {
      return `${intPart || '0'}.${parts[1].slice(0, 2)}`;
    }
    return intPart;
  };

  const createEmptyPartida = () => ({
    id: Date.now() + Math.random(),
    tipoDestino: 'PEDIDO', // 'PEDIDO', 'INSUMO', 'COMPRA', 'HERRAMIENTA', 'OPERATIVO'
    monto: '',
    modalidadTdc: 'CONTADO', // 'CONTADO' | 'MSI' | 'CON_INTERESES'
    plazoMeses: '3',
    montoIntereses: '',
    // PEDIDO
    pedidoId: activeOrdersWithDebt.length > 0 ? activeOrdersWithDebt[0].id : (pedidos[0]?.id || ''),
    productoNombre: '',
    nombreInsumo: '',
    detallePedido: '',
    medidaPedido: '',
    notaPedido: '',
    proveedorPedido: '',
    cantPedido: '1',
    precioUnitPedido: '',
    // INSUMO
    modoInsumo: insumosAlmacen.length > 0 ? 'EXISTENTE' : 'NUEVO',
    insumoId: insumosAlmacen.length > 0 ? String(insumosAlmacen[0].id) : '',
    insumoNombre: '',
    detalleInsumo: '',
    proveedorInsumo: '',
    cantInsumo: '1',
    // COMPRA
    articulo: '',
    cantCompra: '1',
    motivoCompra: '',
    // HERRAMIENTA
    herramientaNombre: '',
    herramientaCategoria: 'Herramienta',
    cantHerramienta: '1',
    // OPERATIVO
    categoriaOperativa: 'Otros',
    conceptoOperativo: ''
  });

  const buildInitialPartidas = () => {
    if (initialTdcTicket && Array.isArray(initialTdcTicket.desglosePartidas) && initialTdcTicket.desglosePartidas.length > 0) {
      return initialTdcTicket.desglosePartidas.map((dp, i) => {
        const base = createEmptyPartida();
        const td = dp.tipoDestino || 'PEDIDO';
        const mStr = dp.monto !== undefined ? formatInputMiles(String(dp.monto)) : '';
        const pedIdFromTag = dp.pedidoId || (String(dp.tag || '').startsWith('Pedido ') ? String(dp.tag).replace('Pedido ', '').trim() : base.pedidoId);
        const prodNomFromSub = dp.productoNombre || (String(dp.subdetalle || '').includes('Producto:') ? String(dp.subdetalle).split('Producto:')[1].trim() : '');
        const cantVal = dp.cant || 1;
        const cuVal = dp.costoUnitario || (dp.monto ? Number((dp.monto / Math.max(1, cantVal)).toFixed(2)) : '');
        return {
          ...base,
          id: Date.now() + i + Math.random(),
          tipoDestino: td,
          monto: mStr,
          modalidadTdc: dp.modalidadTdc || (dp.conIntereses ? 'CON_INTERESES' : ((dp.plazoMeses || 1) > 1 ? 'MSI' : 'CONTADO')),
          plazoMeses: String(dp.plazoMeses || 1),
          montoIntereses: dp.montoIntereses ? formatInputMiles(String(dp.montoIntereses)) : '',
          pedidoId: pedIdFromTag,
          productoNombre: prodNomFromSub,
          nombreInsumo: dp.nombreInsumo || dp.concepto || '',
          detallePedido: dp.detalle || '',
          medidaPedido: dp.medida || '',
          notaPedido: dp.nota || '',
          proveedorPedido: dp.proveedor || initEstabFromTdc || '',
          cantPedido: String(cantVal),
          precioUnitPedido: cuVal !== '' ? formatInputMiles(String(cuVal)) : '',
          insumoNombre: dp.concepto || '',
          articulo: dp.concepto || '',
          herramientaNombre: dp.concepto || '',
          conceptoOperativo: dp.concepto || ''
        };
      });
    }
    return [createEmptyPartida()];
  };

  const [partidas, setPartidas] = useState(buildInitialPartidas);

  // Cálculo dinámico de conciliación
  const sumaPartidas = partidas.reduce((acc, p) => acc + (parseFloat(cleanNumStr(p.monto)) || 0), 0);
  const ticketTotalNum = parseFloat(cleanNumStr(ticketTotal)) || 0;
  const restante = Math.round((ticketTotalNum - sumaPartidas) * 100) / 100;
  const isConciliado = ticketTotalNum > 0 && Math.abs(restante) < 0.009 && partidas.length > 0;

  const updatePartida = (idx, field, value) => {
    setPartidas(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const addPartida = () => {
    const nueva = createEmptyPartida();
    setPartidas(prev => [...prev, nueva]);
  };

  const removePartida = (idx) => {
    if (partidas.length <= 1) return;
    setPartidas(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSelectOrder = (order) => {
    if (!order) {
      setSelectedPedidoId('');
      setDetalle('');
      setDropdownOpen(false);
      return;
    }

    const total = parseFloat(order.total) || 0;
    const pagado = parseFloat(order.pagado) || 0;
    const resta = Math.max(0, total - pagado);

    setSelectedPedidoId(order.id);
    setMonto(resta > 0 ? resta.toFixed(2) : '');
    setDetalle(`Abono pedido ${order.id} | ${order.cliente || 'Cliente'}`);
    setDropdownOpen(false);
  };

  // Guardado de Gasto Simple o Ingreso
  const handleSubmit = async (e) => {
    e.preventDefault();
    const parsedMonto = parseFloat(cleanNumStr(monto));
    if (!parsedMonto || parsedMonto <= 0) {
      alert('Por favor ingresa un monto válido mayor a 0');
      return;
    }

    let finalDetalle = detalle.trim();
    let finalCategoria = categoria;
    let finalPedidoId = null;

    if (isIngreso) {
      if (selectedPedidoId) {
        finalPedidoId = selectedPedidoId;
        finalCategoria = 'Cobro Pedido';
        if (!finalDetalle) {
          finalDetalle = `Abono a pedido ${selectedPedido?.id || selectedPedidoId} | ${selectedPedido?.cliente || ''}`.trim();
        }
      } else {
        if (!finalDetalle) {
          alert('Por favor especifica el motivo o descripción del ingreso independiente');
          return;
        }
        finalCategoria = 'Otros Ingresos';
        finalPedidoId = null;
      }
    } else {
      if (!finalDetalle) {
        alert('Por favor especifica el motivo o concepto del egreso');
        return;
      }
    }

    setLoading(true);
    try {
      await onSave({
        tipo,
        cuenta: (!isIngreso && socioReembolso) ? `BOLSILLO ${socioReembolso}` : cuenta,
        monto: parsedMonto,
        detalle: finalDetalle,
        categoria: finalCategoria,
        nota: nota.trim(),
        socioReembolso: !isIngreso ? socioReembolso : '',
        pedidoId: finalPedidoId,
        fecha: (() => {
          const baseDate = fechaSimple || getLocalTodayISO();
          const now = new Date();
          const hh = String(now.getHours()).padStart(2, '0');
          const mm = String(now.getMinutes()).padStart(2, '0');
          const ss = String(now.getSeconds()).padStart(2, '0');
          return `${baseDate}T${hh}:${mm}:${ss}`;
        })()
      });
      onClose();
    } catch (err) {
      alert(err.message || 'Error al registrar movimiento');
    } finally {
      setLoading(false);
    }
  };

  // Guardado de Ticket Multidestino
  const handleSaveTicket = async (e) => {
    e.preventDefault();
    if (!isConciliado) {
      alert(`La suma de las partidas (${formatMoney(sumaPartidas)}) debe coincidir exactamente con el total del ticket (${formatMoney(ticketTotalNum)}).`);
      return;
    }

    setTicketLoading(true);
    try {
      const payloadPartidas = partidas.map((p) => {
        const montoNum = parseFloat(cleanNumStr(p.monto)) || 0;
        const tdcFields = {
          modalidadTdc: isTicketTDC ? (p.modalidadTdc || 'CONTADO') : 'CONTADO',
          plazoMeses: isTicketTDC && p.modalidadTdc !== 'CONTADO' ? Math.max(1, parseInt(p.plazoMeses, 10) || 1) : 1,
          montoIntereses: isTicketTDC && p.modalidadTdc === 'CON_INTERESES' ? (parseFloat(cleanNumStr(p.montoIntereses)) || 0) : 0
        };
        if (p.tipoDestino === 'PEDIDO') {
          const cantP = Math.max(0.01, parseFloat(p.cantPedido) || 1);
          const cuP = parseFloat(cleanNumStr(p.precioUnitPedido)) || Number((montoNum / cantP).toFixed(2));
          return {
            ...tdcFields,
            tipoDestino: 'PEDIDO',
            monto: montoNum,
            pedidoId: p.pedidoId,
            productoNombre: p.productoNombre || '',
            nombreInsumo: (p.nombreInsumo || 'Insumo de pedido').trim(),
            detalle: (p.detallePedido || '').trim(),
            medida: (p.medidaPedido || '').trim(),
            nota: (p.notaPedido || '').trim(),
            proveedor: (p.proveedorPedido || ticketEstablecimiento || '').trim(),
            cant: cantP,
            costoUnitario: cuP
          };
        } else if (p.tipoDestino === 'INSUMO') {
          return {
            ...tdcFields,
            tipoDestino: 'INSUMO',
            monto: montoNum,
            insumoId: p.modoInsumo === 'EXISTENTE' ? (parseInt(p.insumoId) || null) : null,
            insumoNombre: p.modoInsumo === 'NUEVO' ? (p.insumoNombre || '').trim() : '',
            detalleInsumo: p.modoInsumo === 'NUEVO' ? (p.detalleInsumo || '').trim() : '',
            proveedorInsumo: (p.proveedorInsumo || '').trim(),
            cant: parseFloat(p.cantInsumo) || 1.0
          };
        } else if (p.tipoDestino === 'COMPRA') {
          return {
            ...tdcFields,
            tipoDestino: 'COMPRA',
            monto: montoNum,
            articulo: (p.articulo || 'Compra general').trim(),
            cant: parseFloat(p.cantCompra) || 1.0,
            motivo: (p.motivoCompra || '').trim()
          };
        } else if (p.tipoDestino === 'HERRAMIENTA') {
          return {
            ...tdcFields,
            tipoDestino: 'HERRAMIENTA',
            monto: montoNum,
            herramientaNombre: (p.herramientaNombre || 'Herramienta').trim(),
            herramientaCategoria: p.herramientaCategoria || 'Herramienta',
            cant: parseFloat(p.cantHerramienta) || 1.0
          };
        } else {
          return {
            ...tdcFields,
            tipoDestino: 'OPERATIVO',
            monto: montoNum,
            categoriaOperativa: p.categoriaOperativa || 'Otros',
            conceptoOperativo: (p.conceptoOperativo || 'Gasto operativo').trim()
          };
        }
      });

      const resp = await api.addTicketEgresoMultiple({
        montoTotal: ticketTotalNum,
        cuenta: ticketCuenta,
        establecimiento: (ticketEstablecimiento || 'Ticket de compra').trim(),
        socioReembolso: ticketSocio,
        fecha: ticketFecha,
        editCompraMsiId: initialTdcTicket?.id || null,
        partidas: payloadPartidas
      });

      if (onRefreshData) {
        await onRefreshData();
      }
      onClose();
      if (resp?.registradoEnTDC) {
        alert(`¡Compra registrada en TDC (${ticketCuenta}) y distribuida en tus módulos!`);
      } else {
        alert(`¡Ticket de compra por ${formatMoney(ticketTotalNum)} registrado y distribuido con éxito!`);
      }
    } catch (err) {
      alert(err.message || 'Error al guardar ticket de compra múltiple');
    } finally {
      setTicketLoading(false);
    }
  };

  const isTicketMode = !isIngreso && modoEgreso === 'TICKET';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={onClose}>
      <div 
        className={`bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full rounded-3xl shadow-2xl overflow-hidden animate-modal-in cursor-default max-h-[94vh] flex flex-col transition-all ${
          isTicketMode ? 'max-w-2xl sm:max-w-3xl' : 'max-w-md'
        }`}
        onClick={(e) => { e.stopPropagation(); if (dropdownOpen) setDropdownOpen(false); }}
      >
        {/* Header con icono circular */}
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gradient-to-r from-gray-50/50 via-white to-gray-50/50 dark:from-gray-800/40 dark:to-gray-900">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm font-bold text-sm ${
              isIngreso ? 'bg-green-600' : 'bg-red-600'
            }`}>
              {isIngreso ? <ArrowDown className="w-5 h-5" /> : (isTicketMode ? <Receipt className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />)}
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                {isIngreso ? 'Registrar Ingreso' : (isTicketMode ? 'Ticket de compra' : 'Registrar Egreso')}
              </h3>
              <p className="text-xs text-gray-400">
                {isIngreso 
                  ? 'Entrada de dinero a cuentas de Mina' 
                  : (isTicketMode 
                    ? '1 solo cargo bancario distribuido a la n conceptos' 
                    : 'Salida de dinero de cuentas de Mina')}
              </p>
            </div>
          </div>

          <button 
            type="button" 
            onClick={onClose} 
            className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* CUERPO DEL MODAL */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          
          {/* ============================================================ */}
          {/* MODO 1: TICKET MULTIDESTINO (EGRESO CON MÚLTIPLES PARTIDAS) */}
          {/* ============================================================ */}
          {isTicketMode ? (
            <form onSubmit={handleSaveTicket} className="space-y-4">
              {/* Bloque Superior: Ticket de compra */}
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-3">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide block">
                  Ticket de compra
                </span>

                {/* Primero: ¿Quién realizó este pago? */}
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    ¿Quién realizó este pago?
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-white dark:bg-gray-900 rounded-full border border-gray-200 dark:border-gray-700 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setTicketSocio('')}
                      className={`py-1.5 px-2 rounded-full transition-all text-center truncate ${
                        !ticketSocio ? 'bg-[#173865] text-white shadow-xs' : 'text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      Mina
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketSocio('NATHY')}
                      className={`py-1.5 px-2 rounded-full transition-all text-center truncate ${
                        ticketSocio === 'NATHY' ? 'bg-pink-600 text-white shadow-xs' : 'text-pink-700 bg-pink-50/50 hover:bg-pink-100'
                      }`}
                    >
                      Nathy
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketSocio('EMI')}
                      className={`py-1.5 px-2 rounded-full transition-all text-center truncate ${
                        ticketSocio === 'EMI' ? 'bg-blue-600 text-white shadow-xs' : 'text-blue-700 bg-blue-50/50 hover:bg-blue-100'
                      }`}
                    >
                      Emi
                    </button>
                  </div>
                </div>

                <div className={`grid grid-cols-1 ${!ticketSocio ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                  <div>
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                      Monto total *
                    </label>
                    <div className="flex items-center bg-red-50 rounded-full border border-red-200 px-3.5 py-1.5 shadow-inner h-10">
                      <span className="text-red-600 font-bold mr-1">$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        required
                        value={ticketTotal}
                        onChange={(e) => setTicketTotal(formatInputMiles(e.target.value))}
                        className="w-full bg-transparent border-none p-0 text-red-600 font-black font-comfortaa text-base outline-none"
                      />
                    </div>
                  </div>

                  {!ticketSocio && (
                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                        Cuenta de pago
                      </label>
                      <PillSelect
                        value={ticketCuenta}
                        onChange={setTicketCuenta}
                        options={CUENTAS_TICKET}
                        className="w-full px-3.5 py-2 text-xs h-10"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                      Fecha del pago
                    </label>
                    <PillDatePicker
                      value={ticketFecha}
                      onChange={setTicketFecha}
                      className="h-10 w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full px-3.5 shadow-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Establecimiento, tienda o proveedor
                  </label>
                  <input
                    type="text"
                    value={ticketEstablecimiento}
                    onChange={(e) => setTicketEstablecimiento(e.target.value)}
                    className="h-10 w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full px-3.5 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none focus:ring-2 focus:ring-[#173865]"
                  />
                </div>
              </div>

              {/* Barra de Conciliación Bancaria */}
              <div className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all ${
                isConciliado
                  ? 'bg-green-50 border-green-200 text-green-900'
                  : restante < 0
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}>
                <div className="flex items-center gap-2">
                  {isConciliado ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  )}
                  <div>
                    <span className="font-bold text-xs block">
                      {isConciliado
                        ? '¡Conciliación bancaria exacta al centavo!'
                        : restante < 0
                          ? `Te pasaste del monto total por ${formatMoney(Math.abs(restante))}`
                          : `Faltan por asignar: ${formatMoney(restante)}`}
                    </span>
                    <span className="text-[11px] opacity-80">
                      Total del banco: <strong>{formatMoney(ticketTotalNum)}</strong> • Asignado en partidas: <strong>{formatMoney(sumaPartidas)}</strong>
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold font-comfortaa border ${
                    isConciliado
                      ? 'bg-green-100 text-green-800 border-green-300'
                      : 'bg-white text-gray-800 border-gray-300'
                  }`}>
                    {partidas.length} {partidas.length === 1 ? 'partida' : 'partidas'}
                  </span>
                </div>
              </div>

              {/* Lista de Partidas Multidestino */}
              <div className="space-y-3">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide block">
                  2. Desglose de partidas del ticket
                </span>

                {partidas.map((p, idx) => {
                  const pedSelected = (pedidos || []).find(x => x.id === p.pedidoId);
                  const productosDelPedido = pedSelected?.productos || [];

                  return (
                    <div 
                      key={p.id} 
                      className="p-3.5 bg-white dark:bg-gray-800/80 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-2xs space-y-3"
                    >
                      {/* Cabecera de la Partida */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-gray-700 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center font-bold text-xs text-gray-700 dark:text-gray-200">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-xs text-gray-700 dark:text-gray-300">
                            Destino de esta partida:
                          </span>
                        </div>

                        {/* Selector de Tag / Destino */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updatePartida(idx, 'tipoDestino', 'PEDIDO')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1 ${
                              p.tipoDestino === 'PEDIDO'
                                ? 'bg-indigo-600 text-white shadow-2xs'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            <Tag className="w-3 h-3" />
                            <span>Pedido</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updatePartida(idx, 'tipoDestino', 'INSUMO')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1 ${
                              p.tipoDestino === 'INSUMO'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            <Package className="w-3 h-3" />
                            <span>Insumo Almacén</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updatePartida(idx, 'tipoDestino', 'COMPRA')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1 ${
                              p.tipoDestino === 'COMPRA'
                                ? 'bg-amber-600 text-white shadow-2xs'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>Compra Mina</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updatePartida(idx, 'tipoDestino', 'HERRAMIENTA')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1 ${
                              p.tipoDestino === 'HERRAMIENTA'
                                ? 'bg-sky-600 text-white shadow-2xs'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            <Wrench className="w-3 h-3" />
                            <span>Herramienta</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updatePartida(idx, 'tipoDestino', 'OPERATIVO')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1 ${
                              p.tipoDestino === 'OPERATIVO'
                                ? 'bg-gray-700 text-white shadow-2xs'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            <Layers className="w-3 h-3" />
                            <span>Operativo / Libre</span>
                          </button>

                          {partidas.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removePartida(idx)}
                              className="p-1 rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors ml-1"
                              title="Eliminar esta partida"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* CAMPOS ESPECÍFICOS SEGÚN EL TAG */}
                      {/* 1. TAG: PEDIDO */}
                      {p.tipoDestino === 'PEDIDO' && (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">
                                Número de pedido
                              </label>
                              <PillSelect
                                value={p.pedidoId}
                                onChange={(val) => {
                                  updatePartida(idx, 'pedidoId', val);
                                  updatePartida(idx, 'productoNombre', '');
                                }}
                                options={pedidos.map(o => ({ value: o.id, label: `${o.id} — ${o.cliente || 'Cliente'}` }))}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold text-gray-800 dark:text-gray-100"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">
                                Producto del pedido
                              </label>
                              <PillSelect
                                value={p.productoNombre}
                                onChange={(val) => updatePartida(idx, 'productoNombre', val)}
                                options={[
                                  { value: '', label: 'Asignar al primer producto' },
                                  ...productosDelPedido.map(prod => ({ value: prod.nombre, label: prod.nombre }))
                                ]}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">
                                Nombre
                              </label>
                              <input
                                type="text"
                                required
                                value={p.nombreInsumo}
                                onChange={(e) => updatePartida(idx, 'nombreInsumo', e.target.value)}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">Detalle</label>
                              <input
                                type="text"
                                value={p.detallePedido || ''}
                                onChange={(e) => updatePartida(idx, 'detallePedido', e.target.value)}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">Medida</label>
                              <input
                                type="text"
                                value={p.medidaPedido || ''}
                                onChange={(e) => updatePartida(idx, 'medidaPedido', e.target.value)}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">Nota</label>
                              <input
                                type="text"
                                value={p.notaPedido || ''}
                                onChange={(e) => updatePartida(idx, 'notaPedido', e.target.value)}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">Proveedor</label>
                              <input
                                type="text"
                                value={p.proveedorPedido !== '' ? p.proveedorPedido : ticketEstablecimiento}
                                onChange={(e) => updatePartida(idx, 'proveedorPedido', e.target.value)}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2.5">
                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">Cantidad</label>
                              <input
                                type="number"
                                step="any"
                                min="0.01"
                                value={p.cantPedido}
                                onChange={(e) => {
                                  const newCant = e.target.value;
                                  const cNum = parseFloat(newCant) || 0;
                                  const uNum = parseFloat(cleanNumStr(p.precioUnitPedido)) || 0;
                                  const tNum = parseFloat(cleanNumStr(p.monto)) || 0;
                                  setPartidas(prev => prev.map((item, i) => {
                                    if (i !== idx) return item;
                                    if (cNum > 0 && uNum > 0) {
                                      return { ...item, cantPedido: newCant, monto: formatInputMiles(String(Number((cNum * uNum).toFixed(2)))) };
                                    }
                                    if (cNum > 0 && tNum > 0) {
                                      return { ...item, cantPedido: newCant, precioUnitPedido: formatInputMiles(String(Number((tNum / cNum).toFixed(2)))) };
                                    }
                                    return { ...item, cantPedido: newCant };
                                  }));
                                }}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold font-comfortaa text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">Precio unitario ($)</label>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={p.precioUnitPedido}
                                onChange={(e) => {
                                  const fmtU = formatInputMiles(e.target.value);
                                  const uNum = parseFloat(cleanNumStr(fmtU)) || 0;
                                  const cNum = parseFloat(p.cantPedido) || 1;
                                  setPartidas(prev => prev.map((item, i) => {
                                    if (i !== idx) return item;
                                    return {
                                      ...item,
                                      precioUnitPedido: fmtU,
                                      monto: uNum > 0 ? formatInputMiles(String(Number((uNum * cNum).toFixed(2)))) : ''
                                    };
                                  }));
                                }}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold font-comfortaa text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">
                                Precio total ($) *
                              </label>
                              <input
                                type="text"
                                inputMode="decimal"
                                required
                                value={p.monto}
                                onChange={(e) => {
                                  const fmtT = formatInputMiles(e.target.value);
                                  const tNum = parseFloat(cleanNumStr(fmtT)) || 0;
                                  const cNum = parseFloat(p.cantPedido) || 1;
                                  setPartidas(prev => prev.map((item, i) => {
                                    if (i !== idx) return item;
                                    return {
                                      ...item,
                                      monto: fmtT,
                                      precioUnitPedido: tNum > 0 && cNum > 0 ? formatInputMiles(String(Number((tNum / cNum).toFixed(2)))) : ''
                                    };
                                  }));
                                }}
                                className="h-9 w-full bg-red-50 dark:bg-gray-800 border border-red-200 dark:border-red-900 rounded-full px-3 text-xs font-bold font-comfortaa text-red-600 outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 2. TAG: INSUMO / STOCK */}
                      {p.tipoDestino === 'INSUMO' && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updatePartida(idx, 'modoInsumo', 'EXISTENTE')}
                              className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                                p.modoInsumo === 'EXISTENTE'
                                  ? 'bg-[#173865] text-white border-[#173865]'
                                  : 'bg-white text-gray-600 border-gray-200'
                              }`}
                            >
                              Sumar a insumo existente
                            </button>
                            <button
                              type="button"
                              onClick={() => updatePartida(idx, 'modoInsumo', 'NUEVO')}
                              className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                                p.modoInsumo === 'NUEVO'
                                  ? 'bg-[#173865] text-white border-[#173865]'
                                  : 'bg-white text-gray-600 border-gray-200'
                              }`}
                            >
                              Registrar insumo nuevo
                            </button>
                          </div>

                          <div className={`grid grid-cols-1 gap-2.5 ${p.modoInsumo === 'NUEVO' ? 'sm:grid-cols-[1.2fr_1fr_1fr_0.6fr_0.95fr]' : 'sm:grid-cols-[1.4fr_1fr_0.65fr_1fr]'}`}>
                            {p.modoInsumo === 'EXISTENTE' ? (
                              <div>
                                <label className="text-[11px] font-bold text-gray-500 block mb-1">
                                  Seleccionar insumo de almacén
                                </label>
                                <PillSelect
                                  value={p.insumoId}
                                  onChange={(val) => updatePartida(idx, 'insumoId', val)}
                                  options={insumosAlmacen.map(i => ({ value: String(i.id), label: i.nombre, rightLabel: `${i.stock} pzs` }))}
                                  className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold text-gray-800 dark:text-gray-100"
                                />
                              </div>
                            ) : (
                              <>
                                <div>
                                  <label className="text-[11px] font-bold text-gray-500 block mb-1 truncate">
                                    Nombre del insumo
                                  </label>
                                  <input
                                    type="text"
                                    required
                                    value={p.insumoNombre}
                                    onChange={(e) => updatePartida(idx, 'insumoNombre', e.target.value)}
                                    className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="text-[11px] font-bold text-gray-500 block mb-1 truncate">
                                    Detalle
                                  </label>
                                  <input
                                    type="text"
                                    value={p.detalleInsumo || ''}
                                    onChange={(e) => updatePartida(idx, 'detalleInsumo', e.target.value)}
                                    className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                                  />
                                </div>
                              </>
                            )}

                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1 truncate">
                                Proveedor
                              </label>
                              <input
                                type="text"
                                value={p.proveedorInsumo}
                                onChange={(e) => updatePartida(idx, 'proveedorInsumo', e.target.value)}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1 truncate">
                                Cant.
                              </label>
                              <input
                                type="number"
                                step="any"
                                min="0.01"
                                required
                                value={p.cantInsumo}
                                onChange={(e) => updatePartida(idx, 'cantInsumo', e.target.value)}
                                className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold font-comfortaa text-gray-800 dark:text-gray-100 outline-none"
                              />
                            </div>

                            <div>
                              <label className="text-[11px] font-bold text-gray-500 block mb-1">
                                Costo total ($) *
                              </label>
                              <input
                                type="text"
                                inputMode="decimal"
                                required
                                value={p.monto}
                                onChange={(e) => updatePartida(idx, 'monto', formatInputMiles(e.target.value))}
                                className="h-9 w-full bg-red-50 dark:bg-gray-800 border border-red-200 dark:border-red-900 rounded-full px-3 text-xs font-bold font-comfortaa text-red-600 outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 3. TAG: COMPRAS MINA */}
                      {p.tipoDestino === 'COMPRA' && (
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Artículo o producto
                            </label>
                            <input
                              type="text"
                              required
                              value={p.articulo}
                              onChange={(e) => updatePartida(idx, 'articulo', e.target.value)}
                              className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Cantidad
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="1"
                              value={p.cantCompra}
                              onChange={(e) => updatePartida(idx, 'cantCompra', e.target.value)}
                              className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold font-comfortaa text-gray-800 dark:text-gray-100 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Notas o motivo de compra
                            </label>
                            <input
                              type="text"
                              value={p.motivoCompra}
                              onChange={(e) => updatePartida(idx, 'motivoCompra', e.target.value)}
                              className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Costo total ($) *
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="0.01"
                              required
                              value={p.monto}
                              onChange={(e) => updatePartida(idx, 'monto', e.target.value)}
                              className="h-9 w-full bg-red-50 dark:bg-gray-800 border border-red-200 dark:border-red-900 rounded-full px-3 text-xs font-bold font-comfortaa text-red-600 outline-none"
                            />
                          </div>
                        </div>
                      )}

                      {/* 4. TAG: HERRAMIENTAS */}
                      {p.tipoDestino === 'HERRAMIENTA' && (
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Herramienta o equipo
                            </label>
                            <input
                              type="text"
                              required
                              value={p.herramientaNombre}
                              onChange={(e) => updatePartida(idx, 'herramientaNombre', e.target.value)}
                              className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Categoría
                            </label>
                            <PillSelect
                              value={p.herramientaCategoria}
                              onChange={(val) => updatePartida(idx, 'herramientaCategoria', val)}
                              options={['Herramienta', 'Equipo']}
                              className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold text-gray-800 dark:text-gray-100"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Cantidad
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="1"
                              value={p.cantHerramienta}
                              onChange={(e) => updatePartida(idx, 'cantHerramienta', e.target.value)}
                              className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold font-comfortaa text-gray-800 dark:text-gray-100 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Costo total ($) *
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="0.01"
                              required
                              value={p.monto}
                              onChange={(e) => updatePartida(idx, 'monto', e.target.value)}
                              className="h-9 w-full bg-red-50 dark:bg-gray-800 border border-red-200 dark:border-red-900 rounded-full px-3 text-xs font-bold font-comfortaa text-red-600 outline-none"
                            />
                          </div>
                        </div>
                      )}

                      {/* 5. TAG: OPERATIVO */}
                      {p.tipoDestino === 'OPERATIVO' && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Categoría operativa
                            </label>
                            <PillSelect
                              value={p.categoriaOperativa}
                              onChange={(val) => updatePartida(idx, 'categoriaOperativa', val)}
                              options={[
                                { value: 'Gasolina', label: 'Gasolina' },
                                { value: 'Alimentos', label: 'Alimentos' },
                                { value: 'Recolección', label: 'Recolección / Envío' },
                                { value: 'Otros', label: 'Otros' }
                              ]}
                              className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-bold text-gray-800 dark:text-gray-100"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Concepto o motivo
                            </label>
                            <input
                              type="text"
                              required
                              value={p.conceptoOperativo}
                              onChange={(e) => updatePartida(idx, 'conceptoOperativo', e.target.value)}
                              className="h-9 w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-3 text-xs font-medium text-gray-800 dark:text-gray-100 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-gray-500 block mb-1">
                              Monto ($) *
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              required
                              value={p.monto}
                              onChange={(e) => updatePartida(idx, 'monto', formatInputMiles(e.target.value))}
                              className="h-9 w-full bg-red-50 dark:bg-gray-800 border border-red-200 dark:border-red-900 rounded-full px-3 text-xs font-bold font-comfortaa text-red-600 outline-none"
                            />
                          </div>
                        </div>
                      )}

                      {/* Modalidad TDC por partida (solo cuando el ticket se paga con TDC) */}
                      {isTicketTDC && (
                        <div className="pt-2.5 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-bold text-gray-500 mr-1">En {ticketCuenta}:</span>
                            <button
                              type="button"
                              onClick={() => updatePartida(idx, 'modalidadTdc', 'CONTADO')}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                                (p.modalidadTdc || 'CONTADO') === 'CONTADO'
                                  ? 'bg-[#173865] text-white shadow-2xs'
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                              }`}
                            >
                              Contado
                            </button>
                            <button
                              type="button"
                              onClick={() => updatePartida(idx, 'modalidadTdc', 'MSI')}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                                p.modalidadTdc === 'MSI'
                                  ? 'bg-[#173865] text-white shadow-2xs'
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                              }`}
                            >
                              Sin intereses
                            </button>
                            <button
                              type="button"
                              onClick={() => updatePartida(idx, 'modalidadTdc', 'CON_INTERESES')}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                                p.modalidadTdc === 'CON_INTERESES'
                                  ? 'bg-[#173865] text-white shadow-2xs'
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                              }`}
                            >
                              Con intereses
                            </button>
                          </div>

                          {p.modalidadTdc && p.modalidadTdc !== 'CONTADO' && (
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-gray-500">Meses:</span>
                                <input
                                  type="number"
                                  min="1"
                                  max="60"
                                  value={p.plazoMeses}
                                  onChange={(e) => updatePartida(idx, 'plazoMeses', e.target.value)}
                                  className="h-8 w-16 bg-blue-50/60 dark:bg-gray-800 border border-blue-200 dark:border-gray-700 rounded-full px-2.5 text-xs font-bold font-comfortaa text-[#173865] dark:text-blue-300 outline-none text-center"
                                />
                              </div>

                              {p.modalidadTdc === 'CON_INTERESES' && (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-bold text-gray-500">Interés ($):</span>
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={p.montoIntereses}
                                    onChange={(e) => updatePartida(idx, 'montoIntereses', formatInputMiles(e.target.value))}
                                    className="h-8 w-24 bg-amber-50/70 dark:bg-gray-800 border border-amber-200 dark:border-gray-700 rounded-full px-2.5 text-xs font-bold font-comfortaa text-amber-800 dark:text-amber-300 outline-none"
                                  />
                                </div>
                              )}

                              <span className="text-[11px] font-black font-comfortaa text-[#173865] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 rounded-full border border-blue-100">
                                {formatMoney(
                                  ((parseFloat(cleanNumStr(p.monto)) || 0) +
                                    (p.modalidadTdc === 'CON_INTERESES' ? (parseFloat(cleanNumStr(p.montoIntereses)) || 0) : 0)) /
                                    Math.max(1, parseInt(p.plazoMeses, 10) || 1)
                                )}/mes
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Botón para añadir partida */}
                <button
                  type="button"
                  onClick={addPartida}
                  className="w-full py-2.5 rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#173865] text-gray-600 hover:text-[#173865] font-bold text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar otra partida al ticket</span>
                </button>
              </div>

              {/* Botones inferiores de Ticket */}
              <div className="flex gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-full font-bold hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={ticketLoading || !isConciliado}
                  className="flex-1 py-3 rounded-full font-bold text-white shadow-md transition-all flex items-center justify-center gap-2 bg-[#173865] hover:bg-blue-900 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Receipt className="w-4 h-4" />
                  <span>
                    {ticketLoading 
                      ? 'Procesando ticket...' 
                      : isConciliado 
                        ? 'Guardar ticket' 
                        : ticketTotalNum <= 0 
                          ? 'Ingresa el monto total' 
                          : restante > 0 
                            ? `Restan ${formatMoney(restante)}` 
                            : `Excede por ${formatMoney(Math.abs(restante))}`}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            /* ============================================================ */
            /* MODO 2: GASTO SIMPLE O INGRESO TRADICIONAL                   */
            /* ============================================================ */
            <form onSubmit={handleSubmit} className="space-y-4">
              {isIngreso ? (
                <>
                  {/* VINCULAR A PEDIDO + FECHA EN DOS COLUMNAS */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative min-w-0">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                        Vincular a Pedido
                      </label>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDropdownOpen(!dropdownOpen);
                        }}
                        className="h-10 w-full bg-white border border-gray-200 rounded-full px-3.5 text-left font-bold text-xs text-gray-800 shadow-sm flex items-center justify-between hover:border-[#173865] transition focus:outline-none focus:ring-2 focus:ring-[#173865]/20"
                      >
                      {selectedPedido ? (
                        <span className="truncate pr-2 text-gray-800 font-bold">
                          {selectedPedido.id} - {selectedPedido.cliente || 'Cliente'} (Resta: {formatMoney(Math.max(0, (parseFloat(selectedPedido.total) || 0) - (parseFloat(selectedPedido.pagado) || 0)))})
                        </span>
                      ) : (
                        <span className="text-gray-500 font-semibold">Ingreso independiente</span>
                      )}
                      <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 shrink-0 ${
                        dropdownOpen ? 'rotate-180 text-[#173865]' : ''
                      }`} />
                    </button>

                    {dropdownOpen && (
                      <div 
                        onClick={(e) => e.stopPropagation()}
                        className="absolute left-0 w-[min(390px,85vw)] top-full mt-1.5 bg-white rounded-[26px] shadow-[0_14px_38px_-6px_rgba(23,56,101,0.22)] border border-gray-100 p-1.5 z-50 max-h-56 overflow-y-auto animate-modal-in space-y-0.5"
                      >
                        <div
                          onClick={() => handleSelectOrder(null)}
                          className={`px-4 py-2 rounded-xl hover:bg-[#eff4ff] cursor-pointer text-xs font-bold flex justify-between items-center transition-colors ${
                            !selectedPedidoId ? 'bg-[#eff4ff] text-[#173865]' : 'text-gray-700'
                          }`}
                        >
                          <span>Ingreso independiente</span>
                          {!selectedPedidoId && <Check className="w-3.5 h-3.5 text-[#173865]" />}
                        </div>

                        {activeOrdersWithDebt.length > 0 ? (
                          activeOrdersWithDebt.map((p) => {
                            const total = parseFloat(p.total) || 0;
                            const pagado = parseFloat(p.pagado) || 0;
                            const resta = Math.max(0, total - pagado);
                            const isThisSelected = selectedPedidoId === p.id;

                            return (
                              <div
                                key={p.id}
                                onClick={() => handleSelectOrder(p)}
                                className={`px-4 py-2 rounded-xl hover:bg-[#eff4ff] cursor-pointer text-xs font-bold flex justify-between items-center transition-colors ${
                                  isThisSelected ? 'bg-[#eff4ff] text-[#173865]' : 'text-gray-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 truncate">
                                  {isThisSelected && <Check className="w-3.5 h-3.5 text-[#173865] shrink-0" />}
                                  <span className="bg-blue-50 text-[#173865] px-2 py-0.5 rounded-lg font-mono text-[10px] font-bold">
                                    {p.id}
                                  </span>
                                  <span className="truncate">{p.cliente || 'Sin nombre'}</span>
                                </div>

                                <span className="text-xs text-gray-500 font-medium ml-2 whitespace-nowrap">
                                  Resta: <strong className="text-gray-800 font-bold">{formatMoney(resta)}</strong>
                                </span>
                              </div>
                            );
                          })
                        ) : (
                          <div className="px-4 py-2.5 text-xs text-gray-400 italic text-center">
                            No hay pedidos pendientes de cobro.
                          </div>
                        )}
                      </div>
                    )}
                    </div>

                    <div className="min-w-0">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                        Fecha
                      </label>
                      <PillDatePicker
                        value={fechaSimple}
                        onChange={setFechaSimple}
                        className="h-10 w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full px-3.5 shadow-sm"
                      />
                    </div>
                  </div>

                  {!selectedPedido ? (
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                        Motivo o Descripción *
                      </label>
                      <input
                        type="text"
                        required
                        value={detalle}
                        onChange={(e) => setDetalle(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-gray-700 shadow-sm outline-none focus:ring-2 focus:ring-[#173865]"
                      />
                    </div>
                  ) : (
                    <div className="bg-blue-50/70 p-3.5 rounded-2xl border border-blue-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#173865] block">Pedido Vinculado</span>
                        <span className="font-bold text-gray-800">{selectedPedido?.id} — {selectedPedido?.cliente}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-gray-500 block">Saldo Pendiente</span>
                        <span className="font-black text-red-600 font-comfortaa">
                          {formatMoney(Math.max(0, (parseFloat(selectedPedido?.total) || 0) - (parseFloat(selectedPedido?.pagado) || 0)))}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                        Monto *
                      </label>
                      <div className="flex items-center bg-green-50 rounded-xl border border-green-200 px-3.5 py-2 shadow-inner">
                        <span className="text-green-700 font-bold mr-1">$</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          required
                          value={
                            monto === '' || monto === undefined
                              ? ''
                              : (() => {
                                  const raw = String(monto).replace(/,/g, '');
                                  const parts = raw.split('.');
                                  const intFormatted = parts[0] ? parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
                                  return parts.length > 1 ? `${intFormatted}.${parts[1]}` : intFormatted;
                                })()
                          }
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                            const parts = cleaned.split('.');
                            const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
                            setMonto(normalized);
                          }}
                          className="w-full bg-transparent border-none p-0 text-green-700 font-black font-comfortaa text-base outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                        Cuenta Destino
                      </label>
                      <PillSelect
                        value={cuenta}
                        onChange={setCuenta}
                        options={CUENTAS}
                        className="w-full px-4 py-2.5 text-xs"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Selector de Quién Pagó (Control de Reembolsos a Socios) */}
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1.5 pl-2">
                      ¿Quién realizó este pago?
                    </label>
                    <div className="grid grid-cols-3 gap-2 p-1 bg-gray-50 rounded-2xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() => setSocioReembolso('')}
                        className={`h-10 rounded-xl font-bold text-xs transition-all flex items-center justify-center ${
                          !socioReembolso
                            ? 'bg-[#173865] text-white shadow-sm'
                            : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        Mina
                      </button>
                      <button
                        type="button"
                        onClick={() => setSocioReembolso('NATHY')}
                        className={`h-10 rounded-xl font-bold text-xs transition-all flex items-center justify-center ${
                          socioReembolso === 'NATHY'
                            ? 'bg-pink-600 text-white shadow-sm'
                            : 'text-pink-700 bg-pink-50/60 hover:bg-pink-100/70 border border-pink-200'
                        }`}
                      >
                        Nathy
                      </button>
                      <button
                        type="button"
                        onClick={() => setSocioReembolso('EMI')}
                        className={`h-10 rounded-xl font-bold text-xs transition-all flex items-center justify-center ${
                          socioReembolso === 'EMI'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-blue-700 bg-blue-50/60 hover:bg-blue-100/70 border border-blue-200'
                        }`}
                      >
                        Emi
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                      Fecha *
                    </label>
                    <PillDatePicker
                      value={fechaSimple}
                      onChange={setFechaSimple}
                      className="h-10 w-full"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                      Motivo / Descripción *
                    </label>
                    <input
                      type="text"
                      required
                      value={detalle}
                      onChange={(e) => setDetalle(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-gray-700 shadow-sm outline-none focus:ring-2 focus:ring-[#173865]"
                    />
                  </div>

                  <div className={`grid ${!socioReembolso ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                        Monto *
                      </label>
                      <div className="flex items-center bg-red-50 rounded-xl border border-red-200 px-3.5 py-2 shadow-inner h-10">
                        <span className="text-red-600 font-bold mr-1">$</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          required
                          value={monto}
                          onChange={(e) => setMonto(formatInputMiles(e.target.value))}
                          className="w-full bg-transparent border-none p-0 text-red-600 font-black font-comfortaa text-base outline-none"
                        />
                      </div>
                    </div>

                    {!socioReembolso && (
                      <div>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                          Cuenta Origen
                        </label>
                        <PillSelect
                          value={cuenta}
                          onChange={setCuenta}
                          options={CUENTAS}
                          className="w-full px-4 py-2.5 text-xs h-10"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                        Categoría
                      </label>
                      <PillSelect
                        value={categoria}
                        onChange={setCategoria}
                        options={['Insumos', 'Gasolina', 'Alimentos', 'Otros']}
                        className="w-full px-4 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1 pl-2">
                        Nota Adicional
                      </label>
                      <input
                        type="text"
                        value={nota}
                        onChange={(e) => setNota(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 font-medium text-gray-700 shadow-sm outline-none focus:ring-2 focus:ring-[#173865]"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Botones de acción inferiores */}
              <div className="flex gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-full font-bold hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`flex-1 py-3 rounded-full font-bold text-white shadow-md transition-colors ${
                    isIngreso
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {loading ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
