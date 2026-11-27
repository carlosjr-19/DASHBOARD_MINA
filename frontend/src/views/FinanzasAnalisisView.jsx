import React, { useMemo, useState } from 'react';
import { 
  TrendingUp, 
  BarChart3, 
  Target, 
  Sparkles, 
  DollarSign, 
  Truck, 
  CreditCard, 
  Plus, 
  Minus,
  Wallet,
  Activity,
  Layers,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import PanoramaFinancieroView from '../components/PanoramaFinancieroView';

export default function FinanzasAnalisisView({
  pedidos = [],
  movimientos = [],
  saldos = {},
  recolecciones = [],
  onOpenIngreso,
  onOpenEgreso
}) {
  const [activeSubTab, setActiveSubTab] = useState('panorama'); // 'panorama' | 'comparativa'

  const formatMoney = (val) => `$${(val || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Métricas generales de movimientos válidos
  const movsValidos = useMemo(() => (movimientos || []).filter(m => !m.cancelado), [movimientos]);
  const totalIngresos = useMemo(() => movsValidos.filter(m => m.tipo === 'INGRESO').reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0), [movsValidos]);
  const totalEgresos = useMemo(() => movsValidos.filter(m => m.tipo === 'EGRESO').reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0), [movsValidos]);
  const gananciaNeta = totalIngresos - totalEgresos;
  const margenGlobal = totalIngresos > 0 ? ((gananciaNeta / totalIngresos) * 100).toFixed(1) : 0;
  const saldoTotalCuentas = useMemo(() => Object.values(saldos || {}).reduce((acc, s) => acc + (parseFloat(s) || 0), 0), [saldos]);

  // Pendientes de cobro calculados de pedidos
  const deudaTotalClientes = useMemo(() => {
    return (pedidos || [])
      .filter(p => p.tipo !== 'COTIZACION' && !p.id?.startsWith('CMD-') && (p.estatus || '').toLowerCase() !== 'cancelado')
      .reduce((acc, p) => {
        const tot = parseFloat(p.total) || 0;
        const pag = parseFloat(p.pagado) || 0;
        return acc + Math.max(0, tot - pag);
      }, 0);
  }, [pedidos]);

  const pedidosConDeudaCount = useMemo(() => {
    return (pedidos || []).filter(p => {
      if (p.tipo === 'COTIZACION' || p.id?.startsWith('CMD-') || (p.estatus || '').toLowerCase() === 'cancelado') return false;
      const tot = parseFloat(p.total) || 0;
      const pag = parseFloat(p.pagado) || 0;
      return (tot - pag) > 0.01;
    }).length;
  }, [pedidos]);

  // Comparativa de Ganancias, Ingresos y Egresos con meses anteriores
  const comparativaMensual = useMemo(() => {
    const MESES_NOMBRES = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const mesesMap = {};

    (movimientos || []).forEach(m => {
      if (m.cancelado || !m.fecha) return;
      const key = m.fecha.slice(0, 7); // 'YYYY-MM'
      if (!mesesMap[key]) {
        mesesMap[key] = { mesKey: key, ingresos: 0, egresos: 0 };
      }
      const monto = parseFloat(m.monto) || 0;
      if (m.tipo === 'INGRESO') mesesMap[key].ingresos += monto;
      if (m.tipo === 'EGRESO') mesesMap[key].egresos += monto;
    });

    const sortedKeys = Object.keys(mesesMap).sort();
    return sortedKeys.map((key, idx) => {
      const item = mesesMap[key];
      const ganancia = item.ingresos - item.egresos;
      const [year, month] = key.split('-');
      const mesNombre = MESES_NOMBRES[parseInt(month, 10) - 1] || key;
      const label = `${mesNombre} ${year}`;
      
      let varGanancia = null;
      if (idx > 0) {
        const prevKey = sortedKeys[idx - 1];
        const prevGanancia = mesesMap[prevKey].ingresos - mesesMap[prevKey].egresos;
        if (prevGanancia > 0) {
          varGanancia = ((ganancia - prevGanancia) / prevGanancia) * 100;
        }
      }

      const margenNeto = item.ingresos > 0 ? (ganancia / item.ingresos) * 100 : 0;

      return {
        key,
        label,
        ingresos: item.ingresos,
        egresos: item.egresos,
        ganancia,
        margenNeto,
        varGanancia
      };
    });
  }, [movimientos]);

  const maxComparativa = useMemo(() => {
    if (!comparativaMensual.length) return 1000;
    return Math.max(...comparativaMensual.map(m => Math.max(m.ingresos, m.egresos, Math.abs(m.ganancia))), 1000);
  }, [comparativaMensual]);

  const ultimoMes = comparativaMensual[comparativaMensual.length - 1];

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#173865] text-white flex items-center justify-center shadow-md">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
                Finanzas
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Comparativa con meses anteriores, salud financiera, conciliación y auditoría de operaciones
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenIngreso}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Ingreso</span>
          </button>
          <button
            onClick={onOpenEgreso}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Minus className="w-4 h-4" />
            <span>Egreso</span>
          </button>
        </div>
      </div>

      {/* 4 Tarjetas Métricas Superiores */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Total ingresos</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          </div>
          <div className="mt-2">
            <div className="text-lg sm:text-2xl font-black text-emerald-600">
              {formatMoney(totalIngresos)}
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              {movsValidos.filter(m => m.tipo === 'INGRESO').length} entradas registradas
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Total egresos</span>
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
          </div>
          <div className="mt-2">
            <div className="text-lg sm:text-2xl font-black text-rose-600">
              {formatMoney(totalEgresos)}
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              Compras, insumos y operación
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Ganancia neta</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#173865] border border-blue-100">
              {margenGlobal}% margen
            </span>
          </div>
          <div className="mt-2">
            <div className="text-lg sm:text-2xl font-black text-[#173865] dark:text-blue-300">
              {formatMoney(gananciaNeta)}
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              Utilidad neta acumulada
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Saldo en cuentas</span>
            <Wallet className="w-4 h-4 text-[#173865]" />
          </div>
          <div className="mt-2">
            <div className="text-lg sm:text-2xl font-black text-gray-800 dark:text-gray-100">
              {formatMoney(saldoTotalCuentas)}
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              Liquidez disponible en cuentas
            </div>
          </div>
        </div>
      </div>

      {/* Recuadro de Gráficas Comparativas con Meses Anteriores */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-5 rounded-3xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#173865] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                  Comparativa con meses anteriores
                </h3>
                {ultimoMes?.varGanancia !== null && ultimoMes?.varGanancia !== undefined && (
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                    ultimoMes.varGanancia >= 0
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}>
                    {ultimoMes.varGanancia >= 0 ? '+' : ''}{ultimoMes.varGanancia.toLocaleString('es-MX', { maximumFractionDigits: 1 })}% en ganancia neta
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Comparación directa de ingresos, egresos y ganancia neta para motivar el crecimiento continuo mes a mes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center shrink-0">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs text-gray-600">
              <Target className="w-3.5 h-3.5 text-[#173865]" />
              <span>Meta mensual: <strong className="text-[#173865] font-black">Superar {formatMoney(ultimoMes?.ganancia || 0)}</strong></span>
            </div>
          </div>
        </div>

        {/* Leyenda de colores */}
        <div className="flex items-center gap-4 text-xs font-semibold text-gray-600 dark:text-gray-300 flex-wrap pt-1 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-emerald-500 inline-block shadow-sm"></span>
            <span>Ingresos</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-rose-500 inline-block shadow-sm"></span>
            <span>Egresos</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-[#173865] inline-block shadow-sm"></span>
            <span>Ganancia neta</span>
          </div>
        </div>

        {/* Visualización de Barras Comparativas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {comparativaMensual.map((m, idx) => {
            const isActual = idx === comparativaMensual.length - 1;
            const pctIngresos = Math.min(100, Math.max(12, (m.ingresos / maxComparativa) * 100));
            const pctEgresos = Math.min(100, Math.max(12, (m.egresos / maxComparativa) * 100));
            const pctGanancia = Math.min(100, Math.max(12, (Math.max(0, m.ganancia) / maxComparativa) * 100));

            return (
              <div 
                key={m.key}
                className={`p-4 rounded-2xl border transition-all ${
                  isActual
                    ? 'bg-blue-50/40 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/60 ring-2 ring-[#173865]/10'
                    : 'bg-gray-50/60 dark:bg-gray-800/40 border-gray-200/80 dark:border-gray-700/60'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-gray-900 dark:text-gray-100">
                      {m.label}
                    </span>
                    {isActual && (
                      <span className="text-[10px] font-black uppercase tracking-wider bg-[#173865] text-white px-2 py-0.5 rounded-full shadow-sm">
                        Mes actual
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-gray-600 bg-white dark:bg-gray-800 px-2.5 py-0.5 rounded-full border border-gray-200 dark:border-gray-700">
                    Margen: {m.margenNeto.toFixed(1)}%
                  </span>
                </div>

                {/* Barras de comparación */}
                <div className="space-y-2.5">
                  {/* Barra Ingresos */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-gray-500 font-medium">Ingresos</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatMoney(m.ingresos)}</span>
                    </div>
                    <div className="w-full bg-gray-200/70 dark:bg-gray-700 h-3 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${pctIngresos}%` }}
                      />
                    </div>
                  </div>

                  {/* Barra Egresos */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-gray-500 font-medium">Egresos</span>
                      <span className="font-bold text-rose-600 dark:text-rose-400">{formatMoney(m.egresos)}</span>
                    </div>
                    <div className="w-full bg-gray-200/70 dark:bg-gray-700 h-3 rounded-full overflow-hidden">
                      <div 
                        className="bg-rose-500 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${pctEgresos}%` }}
                      />
                    </div>
                  </div>

                  {/* Barra Ganancia Neta */}
                  <div className="pt-1 border-t border-gray-200/60 dark:border-gray-700/60">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-gray-700 dark:text-gray-200 font-bold">Ganancia neta</span>
                      <span className="font-black text-[#173865] dark:text-blue-300 text-sm">
                        {formatMoney(m.ganancia)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200/70 dark:bg-gray-700 h-3.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-[#173865] dark:bg-blue-500 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${pctGanancia}%` }}
                      />
                    </div>
                  </div>
                </div>

                {m.varGanancia !== null && (
                  <div className="mt-3 pt-2 text-[11px] text-gray-500 flex items-center justify-between border-t border-gray-100 dark:border-gray-700/50">
                    <span>Var. vs mes anterior:</span>
                    <strong className={m.varGanancia >= 0 ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'}>
                      {m.varGanancia >= 0 ? '▲ +' : '▼ '}{m.varGanancia.toFixed(1)}%
                    </strong>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recuadro Informativo Rápido: Retroalimentación y Palancas de Ingresos */}
      <div className="bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/20 dark:from-gray-900 dark:to-gray-800 border border-blue-100 dark:border-gray-800 p-5 rounded-3xl shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                Retroalimentación financiera mensual y palancas de crecimiento
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Acciones clave detectadas en tus números para aumentar los ingresos y superar las ganancias del mes
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
            Enfoque activo
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="bg-white/80 dark:bg-gray-800/80 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm space-y-1.5">
            <div className="flex items-center gap-2 text-rose-700">
              <DollarSign className="w-4 h-4" />
              <span className="text-xs font-bold">1. Acelerar cobranza</span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
              Existen <strong>{formatMoney(deudaTotalClientes)}</strong> pendientes de cobro en {pedidosConDeudaCount} {pedidosConDeudaCount === 1 ? 'pedido' : 'pedidos'}. Cobrar estos saldos inyecta capital líquido inmediato sin nuevos costes.
            </p>
          </div>

          <div className="bg-white/80 dark:bg-gray-800/80 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-700">
              <TrendingUp className="w-4 h-4" />
              <span className="text-xs font-bold">2. Foco en alto margen</span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
              Las plantillas de stickers y DTF dejan márgenes netos superiores al 65%. Ofrece promociones por paquetes a clientes recurrentes para asegurar recurrencia.
            </p>
          </div>

          <div className="bg-white/80 dark:bg-gray-800/80 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm space-y-1.5">
            <div className="flex items-center gap-2 text-cyan-700">
              <Truck className="w-4 h-4" />
              <span className="text-xs font-bold">3. Rutas consolidadas</span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
              Tus gastos de gasolina y recolecciones suman {formatMoney(recolecciones.reduce((acc, r) => acc + (parseFloat(r.totalGasto || r.total_gasto) || 0), 0))}. Agrupar entregas e insumos en 2 días fijos a la semana recortará costos operativos.
            </p>
          </div>

          <div className="bg-white/80 dark:bg-gray-800/80 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm space-y-1.5">
            <div className="flex items-center gap-2 text-purple-700">
              <CreditCard className="w-4 h-4" />
              <span className="text-xs font-bold">4. Financiamiento a MSI</span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
              Reserva compras a Meses Sin Intereses exclusivamente para maquinaria productiva con retorno asegurado, protegiendo el efectivo en caja para insumos diarios.
            </p>
          </div>
        </div>
      </div>

      {/* Panorama Financiero: Conciliación, Auditoría, KPIs y Maquinaria */}
      <div className="pt-2">
        <PanoramaFinancieroView
          movimientos={movimientos}
          saldos={saldos}
          pedidos={pedidos}
          recolecciones={recolecciones}
          onOpenEgreso={onOpenEgreso}
          onOpenIngreso={onOpenIngreso}
        />
      </div>
    </div>
  );
}
