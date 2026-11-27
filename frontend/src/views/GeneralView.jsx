import React, { useState, useMemo } from 'react';
import { 
  Package, 
  Clock, 
  DollarSign, 
  CreditCard, 
  Plus, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Bell, 
  AlertCircle, 
  ChevronRight, 
  TrendingUp, 
  Boxes, 
  ListTodo, 
  CheckCircle2, 
  FileText, 
  Layers,
  X,
  Receipt
} from 'lucide-react';

export default function GeneralView({
  pedidos = [],
  pendientes = [],
  movimientos = [],
  saldos = {},
  inventario = [],
  comprasMSI = [],
  onNavigate,
  onOpenNuevoPedido,
  onOpenNuevaCotizacion,
  onOpenIngreso,
  onOpenEgreso
}) {
  const [showCobranzaModal, setShowCobranzaModal] = useState(false);
  const [cobranzaSearch, setCobranzaSearch] = useState('');

  const formatMoney = (val) => `$${(parseFloat(val) || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // 1. Pedidos por cobrar
  const { pedidosPorCobrar, totalPorCobrar, rezagadosMesAnterior } = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const MESES = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];

    let total = 0;
    const rezagados = [];
    const list = [];

    (pedidos || []).forEach(p => {
      const tot = parseFloat(p.total) || 0;
      const pag = parseFloat(p.pagado) || 0;
      const pendiente = Math.max(0, tot - pag);

      if (pendiente > 0.01) {
        total += pendiente;
        let esMesAnterior = false;
        let mesTexto = '';

        if (p.fecha) {
          const d = new Date(p.fecha);
          if (!isNaN(d.getTime())) {
            const y = d.getFullYear();
            const m = d.getMonth();
            if (y < currentYear || (y === currentYear && m < currentMonth)) {
              esMesAnterior = true;
              mesTexto = `${MESES[m]} ${y}`;
            }
          }
        }

        const item = {
          ...p,
          total: tot,
          pagado: pag,
          saldoPendiente: pendiente,
          esMesAnterior,
          mesTexto
        };

        list.push(item);
        if (esMesAnterior) rezagados.push(item);
      }
    });

    list.sort((a, b) => {
      if (a.esMesAnterior && !b.esMesAnterior) return -1;
      if (!a.esMesAnterior && b.esMesAnterior) return 1;
      return b.saldoPendiente - a.saldoPendiente;
    });

    return {
      pedidosPorCobrar: list,
      totalPorCobrar: total,
      rezagadosMesAnterior: rezagados
    };
  }, [pedidos]);

  // 2. Tarjetas de Crédito & MSI
  const { mensualidadMSIEsteMes, deudaTotalMSI, comprasActivasCount } = useMemo(() => {
    const activas = (comprasMSI || []).filter(c => (c.estado || 'ACTIVA').toUpperCase() === 'ACTIVA');
    const mensual = activas.reduce((acc, c) => acc + (parseFloat(c.monto_mensual) || 0), 0);
    const totalDeuda = activas.reduce((acc, c) => {
      const tot = parseFloat(c.monto_total_con_intereses || c.monto_total) || 0;
      const pagados = parseInt(c.meses_pagados, 10) || 0;
      const cuota = parseFloat(c.monto_mensual) || 0;
      const restante = Math.max(0, tot - (pagados * cuota));
      return acc + restante;
    }, 0);

    return {
      mensualidadMSIEsteMes: mensual,
      deudaTotalMSI: totalDeuda,
      comprasActivasCount: activas.length
    };
  }, [comprasMSI]);

  // 3. Pendientes
  const { pendientesActivos, pendientesEnEspera, pendientesUrgentes } = useMemo(() => {
    const normalize = (st) => {
      if (!st) return 'Pendiente';
      if (st === 'Esperando' || st === 'En Proceso') return 'En espera';
      return st;
    };

    const activos = (pendientes || []).filter(p => !['atendido', 'concluido', 'culminado', 'cancelado'].includes((p.estatus || '').toLowerCase()));
    const enEspera = activos.filter(p => normalize(p.estatus) === 'En espera').length;
    const urgentes = activos.filter(p => (p.urgencia || '').toLowerCase() === 'alta').length;

    return {
      pendientesActivos: activos.length,
      pendientesEnEspera: enEspera,
      pendientesUrgentes: urgentes
    };
  }, [pendientes]);

  // 4. Pedidos Activos en Taller
  const { pedidosActivosList, enProduccionCount, pendientesEntregaCount } = useMemo(() => {
    const list = (pedidos || []).filter(p => 
      p.tipo !== 'COTIZACION' &&
      !p.id?.startsWith('CMD-') &&
      (p.estatus || '').toUpperCase() !== 'COTIZACION' &&
      !['entregado', 'completado', 'cancelado'].includes((p.estatus || '').toLowerCase())
    );

    const enProd = list.filter(p => (p.estatus || '').toLowerCase().includes('producci') || (p.estatus || '').toLowerCase() === 'en proceso').length;
    const porEntregar = list.length - enProd;

    return {
      pedidosActivosList: list,
      enProduccionCount: enProd,
      pendientesEntregaCount: porEntregar
    };
  }, [pedidos]);

  // 5. Cotizaciones en Seguimiento
  const cotizacionesRecientes = useMemo(() => {
    return (pedidos || [])
      .filter(p => p.tipo === 'COTIZACION' || p.id?.startsWith('CMD-') || (p.estatus || '').toUpperCase() === 'COTIZACION')
      .slice(0, 4);
  }, [pedidos]);

  // 6. Saldos y Finanzas
  const { saldoTotalCuentas, ingresosMes, egresosMes, gananciaMes } = useMemo(() => {
    let totSaldos = 0;
    Object.values(saldos || {}).forEach(v => {
      totSaldos += (parseFloat(v) || 0);
    });

    const now = new Date();
    const curYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    let ing = 0;
    let eg = 0;

    (movimientos || []).forEach(m => {
      if (m.cancelado) return;
      if ((m.fecha || '').startsWith(curYearMonth)) {
        const val = parseFloat(m.monto) || 0;
        if (m.tipo === 'INGRESO') ing += val;
        if (m.tipo === 'EGRESO') eg += val;
      }
    });

    return {
      saldoTotalCuentas: totSaldos,
      ingresosMes: ing,
      egresosMes: eg,
      gananciaMes: ing - eg
    };
  }, [saldos, movimientos]);

  // Insumos bajo stock
  const insumosBajoStock = useMemo(() => {
    return (inventario || []).filter(i => {
      const stock = parseFloat(i.stock) || 0;
      const min = parseFloat(i.stock_minimo) || 0;
      return min > 0 && stock <= min;
    }).length;
  }, [inventario]);

  // Filtrado de cobranza modal
  const filteredCobranza = useMemo(() => {
    if (!cobranzaSearch) return pedidosPorCobrar;
    const term = cobranzaSearch.toLowerCase();
    return pedidosPorCobrar.filter(p => 
      (p.id || '').toLowerCase().includes(term) ||
      (p.cliente || '').toLowerCase().includes(term) ||
      (p.estatus || '').toLowerCase().includes(term)
    );
  }, [pedidosPorCobrar, cobranzaSearch]);

  return (
    <div className="w-full space-y-5">
      {/* 4 Cuadros Superiores Clave (Resumen General) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Cuadro 1: Pendiente por Cobrar */}
        <div 
          onClick={() => setShowCobranzaModal(true)}
          className="cursor-pointer bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 sm:p-5 rounded-3xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 block">
              Pendiente por cobrar
            </span>
            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-gray-100 block">
              {formatMoney(totalPorCobrar)}
            </span>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs font-semibold text-gray-500">
                {pedidosPorCobrar.length} pedidos pendientes por liquidar
              </span>
              {rezagadosMesAnterior.length > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  {rezagadosMesAnterior.length} de mes anterior
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Cuadro 2: Deuda en Tarjetas de Crédito */}
        <div 
          onClick={() => onNavigate('cuentas')}
          className="cursor-pointer bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 sm:p-5 rounded-3xl shadow-sm hover:shadow-md hover:border-amber-200 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 block">
              Tarjetas & Deudas MSI
            </span>
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-black text-amber-800 dark:text-amber-400 block">
              {formatMoney(mensualidadMSIEsteMes)}
              <span className="text-xs font-bold text-gray-400 ml-1">/ mes</span>
            </span>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs font-semibold text-gray-500">
                Deuda total diferida: <strong className="text-gray-800 dark:text-gray-200">{formatMoney(deudaTotalMSI)}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Cuadro 3: Pendientes */}
        <div 
          onClick={() => onNavigate('pendientes')}
          className="cursor-pointer bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 sm:p-5 rounded-3xl shadow-sm hover:shadow-md hover:border-rose-200 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 block">
              Pendientes
            </span>
            <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-black text-rose-600 block">
              {pendientesActivos}
            </span>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs font-semibold text-rose-700">
                {pendientesUrgentes} urgentes
              </span>
              <span className="text-xs font-semibold text-gray-400">•</span>
              <span className="text-xs font-semibold text-gray-500">
                {pendientesEnEspera} en espera
              </span>
            </div>
          </div>
        </div>

        {/* Cuadro 4: Pedidos Activos */}
        <div 
          onClick={() => onNavigate('pedidos')}
          className="cursor-pointer bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 sm:p-5 rounded-3xl shadow-sm hover:shadow-md hover:border-emerald-200 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 block">
              Pedidos activos
            </span>
            <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-gray-100 block">
              {pedidosActivosList.length}
            </span>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs font-semibold text-emerald-700">
                {enProduccionCount} en producción
              </span>
              <span className="text-xs font-semibold text-gray-400">•</span>
              <span className="text-xs font-semibold text-gray-500">
                {pendientesEntregaCount} pendientes
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Botones de Acciones Rápidas (Estilo exacto a la imagen) */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={onOpenNuevoPedido}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#173865] hover:bg-blue-900 text-white rounded-full text-xs font-bold shadow-sm transition active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Pedido</span>
        </button>

        <button
          onClick={onOpenNuevaCotizacion}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-xs font-bold shadow-sm transition active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva Cotización</span>
        </button>

        <button
          onClick={onOpenEgreso}
          className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-full text-xs font-bold shadow-sm transition active:scale-95 shrink-0"
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Registrar Gasto</span>
        </button>

        <button
          onClick={onOpenIngreso}
          className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-sm transition active:scale-95 shrink-0"
        >
          <ArrowDownLeft className="w-4 h-4" />
          <span>Registrar Ingreso</span>
        </button>

        <button
          onClick={() => onNavigate('pendientes')}
          className="flex items-center gap-2 px-5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-full text-xs font-bold shadow-sm transition active:scale-95 shrink-0 ml-auto"
        >
          <Bell className="w-4 h-4 text-amber-700" />
          <span>Ver Pendientes ({pendientesActivos})</span>
        </button>
      </div>

      {/* Grid Principal de 2 Columnas (Estilo imagen adjunta) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Columna Izquierda: Pedidos Activos en Taller & Cotizaciones */}
        <div className="space-y-5">
          {/* Bloque: Pedidos Activos en Taller */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-5 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <Package className="w-4 h-4 text-gray-500" />
                <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                  Pedidos Activos en Taller
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-900 text-white shadow-sm">
                  {pedidosActivosList.length} activos
                </span>
              </div>
              <button
                onClick={() => onNavigate('pedidos')}
                className="text-xs font-semibold text-[#173865] hover:underline flex items-center gap-1"
              >
                <span>Ver todos los pedidos</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {pedidosActivosList.length === 0 ? (
                <div className="py-8 text-center text-gray-400 text-xs">
                  No hay pedidos activos en proceso actualmente.
                </div>
              ) : (
                pedidosActivosList.slice(0, 5).map(p => (
                  <div
                    key={p.id}
                    onClick={() => onNavigate('pedidos')}
                    className="cursor-pointer p-3.5 rounded-2xl border border-gray-100 dark:border-gray-800 hover:border-blue-200 dark:hover:border-blue-800 hover:bg-blue-50/20 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="px-2.5 py-1 bg-[#173865] text-white text-[11px] font-black rounded-xl shrink-0 shadow-sm">
                        {p.id}
                      </span>
                      <div className="min-w-0">
                        <span className="font-bold text-xs text-gray-900 dark:text-gray-100 block truncate">
                          {p.cliente || 'Sin cliente'}
                        </span>
                        <span className="text-[11px] text-gray-500 block truncate">
                          {p.estatus || 'Pendiente'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-black text-xs text-gray-900 dark:text-gray-100 block">
                        {formatMoney(p.total)}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Activo
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Bloque: Cotizaciones en Seguimiento */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-5 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-gray-500" />
                <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                  Cotizaciones en Seguimiento
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-900 text-white shadow-sm">
                  {cotizacionesRecientes.length} emitidas
                </span>
              </div>
              <button
                onClick={() => onNavigate('cotizaciones')}
                className="text-xs font-semibold text-[#173865] hover:underline flex items-center gap-1"
              >
                <span>Ver cotizaciones</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {cotizacionesRecientes.length === 0 ? (
                <div className="py-8 text-center text-gray-400 text-xs">
                  No hay cotizaciones pendientes de seguimiento.
                </div>
              ) : (
                cotizacionesRecientes.map(c => (
                  <div
                    key={c.id}
                    onClick={() => onNavigate('cotizaciones')}
                    className="cursor-pointer p-3.5 rounded-2xl border border-gray-100 dark:border-gray-800 hover:border-indigo-200 hover:bg-indigo-50/20 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="px-2.5 py-1 bg-slate-800 text-white text-[11px] font-black rounded-xl shrink-0 shadow-sm">
                        {c.id}
                      </span>
                      <div className="min-w-0">
                        <span className="font-bold text-xs text-gray-900 dark:text-gray-100 block truncate">
                          {c.cliente || 'Sin cliente'}
                        </span>
                        <span className="text-[11px] text-gray-500 block truncate">
                          {c.estatus || 'Cotización'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-black text-xs text-gray-900 dark:text-gray-100 block">
                        {formatMoney(c.total)}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                        Emitida
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Radar de Pendientes Críticos & Finanzas */}
        <div className="space-y-5">
          {/* Radar de Pendientes Críticos */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-5 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-amber-600" />
                <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                  Radar de Pendientes Críticos
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-500 text-white shadow-sm">
                  {pendientesActivos} pendientes
                </span>
              </div>
              <button
                onClick={() => onNavigate('pendientes')}
                className="text-xs font-semibold text-[#173865] hover:underline flex items-center gap-1"
              >
                <span>Abrir radar</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Listado tipo pastillas temáticas como en la imagen */}
            <div className="space-y-2.5">
              {/* Item: Insumos & Stock */}
              <div 
                onClick={() => onNavigate('inventario')}
                className="cursor-pointer p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 hover:bg-emerald-100/50 transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                  <span className="font-bold text-xs text-gray-800">Insumos & Stock</span>
                </div>
                <span className="text-xs font-bold text-emerald-800">
                  {insumosBajoStock > 0 ? `⚠️ ${insumosBajoStock} bajo mínimo` : '✓ En orden'}
                </span>
              </div>

              {/* Item: Tarjetas & Reembolsos */}
              <div 
                onClick={() => onNavigate('cuentas')}
                className="cursor-pointer p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200/80 hover:bg-amber-100/50 transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0"></span>
                  <span className="font-bold text-xs text-gray-800">Tarjetas & Reembolsos</span>
                </div>
                <span className="text-xs font-bold text-amber-900 px-2 py-0.5 rounded-full bg-amber-100">
                  {comprasActivasCount} por liquidar ({formatMoney(mensualidadMSIEsteMes)}/mes)
                </span>
              </div>

              {/* Item: Pedidos con Atención / Cobranza */}
              <div 
                onClick={() => setShowCobranzaModal(true)}
                className="cursor-pointer p-3.5 rounded-2xl bg-rose-50/60 border border-rose-200/80 hover:bg-rose-100/50 transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
                  <span className="font-bold text-xs text-gray-800">Pedidos por Cobrar</span>
                </div>
                <span className="text-xs font-black text-rose-800 px-2.5 py-0.5 rounded-full bg-rose-100">
                  {pedidosPorCobrar.length} pedidos ({formatMoney(totalPorCobrar)})
                </span>
              </div>

              {/* Item: Tareas y Notas del Taller */}
              <div 
                onClick={() => onNavigate('pendientes')}
                className="cursor-pointer p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200/80 hover:bg-blue-100/50 transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#173865] shrink-0"></span>
                  <span className="font-bold text-xs text-gray-800">Tareas y Notas del Taller</span>
                </div>
                <span className="text-xs font-bold text-[#173865] px-2 py-0.5 rounded-full bg-blue-100">
                  {pendientesActivos} activas
                </span>
              </div>
            </div>
          </div>

          {/* Bloque: Finanzas & Flujo de Caja */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-5 rounded-3xl shadow-sm space-y-4">
            <div 
              onClick={() => onNavigate('finanzas')}
              className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800 cursor-pointer group"
              title="Ver análisis financiero completo"
            >
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100 group-hover:text-[#173865] transition-colors">
                  Finanzas & Flujo de Caja
                </h3>
              </div>
              <span className="text-sm font-black text-[#173865] dark:text-blue-400 group-hover:underline">
                {formatMoney(saldoTotalCuentas)} →
              </span>
            </div>

            {/* Saldos por Cuenta */}
            <div className="grid grid-cols-2 gap-2.5">
              {Object.entries(saldos || {}).map(([cuenta, monto]) => (
                <div key={cuenta} className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block truncate">
                    {cuenta}
                  </span>
                  <span className="text-sm font-black text-gray-800 dark:text-gray-200 block mt-0.5 truncate">
                    {formatMoney(monto)}
                  </span>
                </div>
              ))}
            </div>

            {/* Métricas del Mes */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-emerald-50/50 border border-emerald-100">
                <span className="text-[10px] font-bold uppercase text-emerald-800 block">Ingresos</span>
                <span className="text-xs font-black text-emerald-700">{formatMoney(ingresosMes)}</span>
              </div>
              <div className="p-2 rounded-xl bg-rose-50/50 border border-rose-100">
                <span className="text-[10px] font-bold uppercase text-rose-800 block">Gastos</span>
                <span className="text-xs font-black text-rose-700">{formatMoney(egresosMes)}</span>
              </div>
              <div className="p-2 rounded-xl bg-blue-50/50 border border-blue-100">
                <span className="text-[10px] font-bold uppercase text-[#173865] block">Ganancia</span>
                <span className="text-xs font-black text-[#173865]">{formatMoney(gananciaMes)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Detalle de Cobranza (Acceso centralizado desde General) */}
      {showCobranzaModal && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#173865] flex items-center justify-center shrink-0">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base sm:text-lg text-gray-900 dark:text-gray-100">
                    Pedidos con saldo pendiente por cobrar
                  </h3>
                  <p className="text-xs text-gray-500">
                    Control centralizado de deudas por cobrar y rezagos de meses anteriores
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCobranzaModal(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 flex items-center justify-center transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-4 bg-gray-50/70 border-b border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white p-3 rounded-2xl border border-gray-200/70 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">Total por cobrar</span>
                <span className="text-xl font-black text-rose-700 block mt-0.5">{formatMoney(totalPorCobrar)}</span>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-gray-200/70 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">Pedidos con adeudo</span>
                <span className="text-xl font-black text-gray-900 block mt-0.5">{pedidosPorCobrar.length} pedidos</span>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-rose-200 shadow-sm bg-rose-50/20">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">De meses anteriores</span>
                <span className="text-xl font-black text-rose-700 block mt-0.5">{rezagadosMesAnterior.length} pedidos</span>
              </div>
            </div>

            <div className="px-6 py-3 border-b border-gray-100">
              <input
                type="text"
                value={cobranzaSearch}
                onChange={(e) => setCobranzaSearch(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 focus:border-[#173865] rounded-full px-4 py-2 text-xs font-medium focus:outline-none focus:bg-white"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {filteredCobranza.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  No se encontraron pedidos con adeudo pendiente.
                </div>
              ) : (
                filteredCobranza.map((p) => {
                  const fechaStr = p.fecha ? p.fecha.slice(0, 10).split('-').reverse().join('/') : '-';
                  return (
                    <div 
                      key={p.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                        p.esMesAnterior ? 'bg-rose-50/30 border-rose-200' : 'bg-white border-gray-200/80'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="px-2.5 py-1 bg-[#173865] text-white text-[11px] font-black rounded-xl shrink-0 shadow-sm">
                          {p.id}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-gray-900">{p.cliente || 'Sin cliente'}</span>
                            {p.esMesAnterior && (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200 px-2 py-0.5 rounded-full">
                                Mes anterior ({p.mesTexto})
                              </span>
                            )}
                            <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                              {p.estatus || 'Pendiente'}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 mt-1 flex items-center gap-3 flex-wrap">
                            <span>Fecha: {fechaStr}</span>
                            <span>•</span>
                            <span>Total: {formatMoney(p.total)}</span>
                            <span>•</span>
                            <span className="text-emerald-700 font-semibold">Pagado: {formatMoney(p.pagado)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
                        <div className="text-right">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">Saldo pendiente</span>
                          <span className="text-base sm:text-lg font-black text-rose-700 block">{formatMoney(p.saldoPendiente)}</span>
                        </div>
                        <button
                          onClick={() => {
                            setShowCobranzaModal(false);
                            onOpenIngreso();
                          }}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-full shadow-sm transition active:scale-95 flex items-center gap-1.5"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Registrar cobro</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setShowCobranzaModal(false)}
                className="px-5 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold rounded-full transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
