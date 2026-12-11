import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  AlertCircle, 
  DollarSign, 
  ShieldAlert, 
  ShieldCheck, 
  Wrench, 
  PieChart, 
  Layers, 
  Activity, 
  Truck, 
  Fuel, 
  HelpCircle, 
  Flame, 
  Sparkles, 
  ArrowUpRight, 
  ChevronRight, 
  Check, 
  RefreshCw,
  ShoppingBag,
  Package
} from 'lucide-react';

export default function PanoramaFinancieroView({
  movimientos = [],
  saldos = {},
  pedidos = [],
  recolecciones = [],
  onOpenEgreso,
  onOpenIngreso
}) {
  const [selectedAuditFilter, setSelectedAuditFilter] = useState('TODAS'); // 'TODAS' | 'DESCUADRES' | 'FUGA_GASTO' | 'MAQUINARIA'
  const [expandedSection, setExpandedSection] = useState('conciliacion'); // 'conciliacion' | 'kpis' | 'maquinaria'

  const formatMoney = (val) => { const n = Number(val) || 0; const dec = Math.abs(n % 1) > 0.001; return `$${n.toLocaleString('es-MX', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 })}`; };

  // 1. CÁLCULOS GENERALES DE INGRESOS, EGRESOS Y SALUD FINANCIERA
  const finanzasStats = useMemo(() => {
    const movsValidos = movimientos.filter(m => !m.cancelado);
    const ingresos = movsValidos.filter(m => m.tipo === 'INGRESO');
    const egresos = movsValidos.filter(m => m.tipo === 'EGRESO');

    const totalIngresos = ingresos.reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0);
    const totalEgresos = egresos.reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0);
    const flujoNeto = totalIngresos - totalEgresos;

    // Saldo total en cuentas bancarias y efectivo
    const saldoTotalCuentas = Object.values(saldos).reduce((acc, s) => acc + (parseFloat(s) || 0), 0);

    // Gastos Operativos específicos (Gasolina, Alimentos, Rutas, etc.)
    const gastosGasolina = egresos.filter(m => (m.categoria || '').toLowerCase().includes('gasolina'))
      .reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0);
    const gastosAlimentos = egresos.filter(m => (m.categoria || '').toLowerCase().includes('alimento'))
      .reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0);
    const totalGastosRutasRec = recolecciones.reduce((acc, r) => acc + (parseFloat(r.totalGasto || r.total_gasto) || 0), 0);
    const totalGastosOperativos = gastosGasolina + gastosAlimentos + totalGastosRutasRec;

    // Mermas registradas en movimientos
    const egresosMermas = egresos.filter(m => (m.detalle || '').toLowerCase().includes('merma') || (m.categoria || '').toLowerCase().includes('merma'));
    const totalMermasCaja = egresosMermas.reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0);

    // Costo de insumos de pedidos
    const totalInsumosPedidos = pedidos.reduce((acc, p) => acc + (parseFloat(p.costo_insumos || p.costoInsumos) || 0), 0);
    const totalVentasPedidos = pedidos.reduce((acc, p) => acc + (parseFloat(p.total) || 0), 0);
    const totalCobradoPedidos = pedidos.reduce((acc, p) => acc + (parseFloat(p.pagado) || 0), 0);
    const totalPendienteCobro = pedidos.reduce((acc, p) => acc + Math.max(0, (parseFloat(p.total) || 0) - (parseFloat(p.pagado) || 0)), 0);

    // Margen operativo y ratio de salud
    const margenBrutoPct = totalIngresos > 0 ? (((totalIngresos - totalEgresos) / totalIngresos) * 100) : 0;
    const ratioGastoOperativo = totalIngresos > 0 ? ((totalGastosOperativos / totalIngresos) * 100) : 0;

    return {
      totalIngresos,
      totalEgresos,
      flujoNeto,
      saldoTotalCuentas,
      gastosGasolina,
      gastosAlimentos,
      totalGastosRutasRec,
      totalGastosOperativos,
      totalMermasCaja,
      egresosMermasCount: egresosMermas.length,
      totalInsumosPedidos,
      totalVentasPedidos,
      totalCobradoPedidos,
      totalPendienteCobro,
      margenBrutoPct,
      ratioGastoOperativo
    };
  }, [movimientos, saldos, pedidos, recolecciones]);

  // 2. MOTOR DE AUDITORÍA Y CONCILIACIÓN DE DISCREPANCIAS
  const auditoriaInconsistencias = useMemo(() => {
    const alertas = [];

    pedidos.forEach(p => {
      const pId = p.id;
      const movsP = movimientos.filter(m => !m.cancelado && (m.pedido_id === pId || (m.detalle && m.detalle.includes(pId))));
      const cobrosMovs = movsP.filter(m => m.tipo === 'INGRESO');
      const totalCobradoMovs = cobrosMovs.reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0);
      const pagadoEnPedido = parseFloat(p.pagado) || 0;
      const totalPed = parseFloat(p.total) || 0;
      const estatus = p.estatus || 'Pendiente';

      // Discrepancia 1: El monto pagado en el pedido no cuadra con los ingresos reales en movimientos de caja
      const dif = Math.abs(pagadoEnPedido - totalCobradoMovs);
      if (dif > 0.05) {
        alertas.push({
          id: `dif-cobro-${pId}`,
          tipo: 'DESCUADRE_COBRO',
          severidad: 'ALTA',
          titulo: `Descuadre en cobros del pedido ${pId} (${p.cliente})`,
          detalle: `El pedido registra $${pagadoEnPedido.toFixed(2)} pagados, pero en movimientos de caja hay cobros por $${totalCobradoMovs.toFixed(2)} (Diferencia: $${dif.toFixed(2)}).`,
          sugerencia: 'Verifica si se omitió registrar un anticipo/abono en caja o si el monto del pedido fue modificado sin asentar el movimiento bancario.',
          pedidoId: pId
        });
      }

      // Discrepancia 2: Pedido activo o en producción con saldo pagado = 0 pero con egresos de insumos desembolsados
      const egresosInsumosMovs = movsP.filter(m => m.tipo === 'EGRESO');
      const totalEgresoInsumos = egresosInsumosMovs.reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0);
      if (pagadoEnPedido === 0 && totalEgresoInsumos > 0) {
        alertas.push({
          id: `riesgo-liquidez-${pId}`,
          tipo: 'RIESGO_LIQUIDEZ',
          severidad: 'CRITICA',
          titulo: `Insumos desembolsados sin anticipo en ${pId} (${p.cliente})`,
          detalle: `Se han pagado $${totalEgresoInsumos.toFixed(2)} en insumos para este pedido, pero el cliente tiene $0.00 cobrados de anticipo.`,
          sugerencia: 'Regla de salud financiera: No desembolsar insumos sin haber asegurado al menos el 50% de anticipo en caja.',
          pedidoId: pId
        });
      }

      // Discrepancia 3: Pedido en producción o terminado con adeudo elevado
      if ((estatus === 'En Producción' || estatus === 'Terminado' || estatus === 'Entregado') && (totalPed - pagadoEnPedido) > 0) {
        const saldoPend = totalPed - pagadoEnPedido;
        if (saldoPend > 2000) {
          alertas.push({
            id: `saldo-elevado-${pId}`,
            tipo: 'DEUDA_CLIENTE',
            severidad: 'MEDIA',
            titulo: `Saldo pendiente relevante en ${pId} (${p.cliente})`,
            detalle: `El pedido está ${estatus} con una deuda pendiente de ${formatMoney(saldoPend)} sobre el total de ${formatMoney(totalPed)}.`,
            sugerencia: 'Programar cobro contra-entrega o emitir recordatorio de saldo al cliente.',
            pedidoId: pId
          });
        }
      }
    });

    // Discrepancia 4: Egresos clasificados en "Otros" que claramente son insumos o mermas
    const egresosMalClasificados = movimientos.filter(m => 
      !m.cancelado && 
      m.tipo === 'EGRESO' && 
      (m.categoria === 'Otros' || !m.categoria) && 
      ((m.detalle || '').toLowerCase().includes('insumo') || (m.detalle || '').toLowerCase().includes('merma'))
    );

    if (egresosMalClasificados.length > 0) {
      const montoTotalMal = egresosMalClasificados.reduce((acc, m) => acc + (parseFloat(m.monto) || 0), 0);
      alertas.push({
        id: 'clasificacion-otros',
        tipo: 'CLASIFICACION_CONTABLE',
        severidad: 'MEDIA',
        titulo: `${egresosMalClasificados.length} egresos de insumos catalogados como "Otros"`,
        detalle: `Se detectaron ${formatMoney(montoTotalMal)} en egresos con descripción de insumos/mermas pero registrados en la categoría 'Otros'. Esto distorsiona la gráfica de gastos por categoría.`,
        sugerencia: 'Asegurar que al registrar insumos directos se seleccione la categoría correspondiente para tener reportes limpios.',
        count: egresosMalClasificados.length
      });
    }

    // Discrepancia 5: Fuga de dinero en mermas
    if (finanzasStats.totalMermasCaja > 100) {
      alertas.push({
        id: 'fuga-mermas',
        tipo: 'FUGA_OPERATIVA',
        severidad: 'MEDIA',
        titulo: `Fuga operativa por mermas en caja (${formatMoney(finanzasStats.totalMermasCaja)})`,
        detalle: `Se han absorbido ${formatMoney(finanzasStats.totalMermasCaja)} directamente en efectivo por piezas rotas en plancha (tazas) o ajustes de navaja en plotter.`,
        sugerencia: 'Revisar parámetros de temperatura en prensa térmica y calibración de plotter para no desperdiciar blancos ni vinil.',
        monto: finanzasStats.totalMermasCaja
      });
    }

    return alertas;
  }, [pedidos, movimientos, finanzasStats]);

  // 3. ANÁLISIS DE VENTAS POR PRODUCTO Y RECOMENDACIÓN DE MAQUINARIA
  const analisisMaquinaria = useMemo(() => {
    const productosMap = {};

    pedidos.forEach(p => {
      const prods = p.productos || [];
      prods.forEach(pr => {
        const nom = (pr.nombre || '').trim();
        if (!nom) return;
        if (!productosMap[nom]) {
          productosMap[nom] = { nombre: nom, cantidad: 0, totalVentas: 0, numPedidos: 0 };
        }
        const cant = parseFloat(pr.cant) || 1;
        const pu = parseFloat(pr.precioUnitario || pr.precio_unitario) || 0;
        productosMap[nom].cantidad += cant;
        productosMap[nom].totalVentas += (cant * pu);
        productosMap[nom].numPedidos += 1;
      });
    });

    const ranking = Object.values(productosMap).sort((a, b) => b.totalVentas - a.totalVentas);

    // Identificar familias de productos
    const dtfVentas = ranking.filter(r => r.nombre.toLowerCase().includes('dtf') || r.nombre.toLowerCase().includes('sudadera') || r.nombre.toLowerCase().includes('playera') || r.nombre.toLowerCase().includes('tote'))
      .reduce((acc, r) => acc + r.totalVentas, 0);

    const sublimacionVentas = ranking.filter(r => r.nombre.toLowerCase().includes('taza') || r.nombre.toLowerCase().includes('sublimad'))
      .reduce((acc, r) => acc + r.totalVentas, 0);

    const granFormatoVentas = ranking.filter(r => r.nombre.toLowerCase().includes('lona') || r.nombre.toLowerCase().includes('banner'))
      .reduce((acc, r) => acc + r.totalVentas, 0);

    const vinilStickersVentas = ranking.filter(r => r.nombre.toLowerCase().includes('vinil') || r.nombre.toLowerCase().includes('sticker') || r.nombre.toLowerCase().includes('señalética'))
      .reduce((acc, r) => acc + r.totalVentas, 0);

    return {
      ranking: ranking.slice(0, 8),
      familias: {
        dtf: dtfVentas,
        sublimacion: sublimacionVentas,
        granFormato: granFormatoVentas,
        vinilStickers: vinilStickersVentas
      }
    };
  }, [pedidos]);

  // Semáforo de salud financiera
  const nivelSalud = useMemo(() => {
    if (auditoriaInconsistencias.some(a => a.severidad === 'CRITICA')) return { texto: 'Atención Requerida', color: 'text-red-700 bg-red-100 border-red-200', score: 68 };
    if (auditoriaInconsistencias.length > 2) return { texto: 'Saludable con Observaciones', color: 'text-amber-800 bg-amber-100 border-amber-200', score: 84 };
    return { texto: 'Finanzas Saludables', color: 'text-green-800 bg-green-100 border-green-200', score: 96 };
  }, [auditoriaInconsistencias]);

  return (
    <div className="space-y-6 animate-modal-in">
      {/* HEADER DE SALUD FINANCIERA & SCORECARD */}
      <div className="bg-gradient-to-br from-white to-blue-50/40 dark:from-gray-900 dark:to-gray-800/40 border border-blue-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#173865] animate-pulse" />
              <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-gray-100">
                Panorama Financiero &amp; Diagnóstico de Salubridad
              </h2>
            </div>
            <p className="text-xs text-gray-500 font-medium">
              Auditoría integral de operaciones, control de fugas operativas, conciliación y estrategia de inversión.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className={`px-4 py-1.5 rounded-xl border text-xs font-black flex items-center gap-2 ${nivelSalud.color}`}>
              {nivelSalud.score >= 90 ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
              <span>{nivelSalud.texto} ({nivelSalud.score}/100)</span>
            </div>
          </div>
        </div>

        {/* 4 KPIs CLAVE DE SALUD FINANCIERA */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-4">
          <div className="bg-white dark:bg-gray-900 p-3.5 sm:p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-gray-400 block tracking-wider">
              Margen Operativo Bruto
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl sm:text-2xl font-black text-green-600">
                {finanzasStats.margenBrutoPct.toFixed(1)}%
              </span>
            </div>
            <span className="text-[11px] text-gray-500 font-medium mt-1 block">
              Flujo neto positivo de {formatMoney(finanzasStats.flujoNeto)}
            </span>
          </div>

          <div className="bg-white dark:bg-gray-900 p-3.5 sm:p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-gray-400 block tracking-wider">
              Ratio de Gastos Operativos
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className={`text-xl sm:text-2xl font-black ${finanzasStats.ratioGastoOperativo > 20 ? 'text-amber-600' : 'text-[#173865] dark:text-blue-300'}`}>
                {finanzasStats.ratioGastoOperativo.toFixed(1)}%
              </span>
            </div>
            <span className="text-[11px] text-gray-500 font-medium mt-1 block">
              {formatMoney(finanzasStats.totalGastosOperativos)} en rutas y viáticos
            </span>
          </div>

          <div className="bg-white dark:bg-gray-900 p-3.5 sm:p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-gray-400 block tracking-wider">
              Saldo Líquido en Cuentas
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100">
                {formatMoney(finanzasStats.saldoTotalCuentas)}
              </span>
            </div>
            <span className="text-[11px] text-gray-500 font-medium mt-1 block">
              Capital disponible inmediato
            </span>
          </div>

          <div className="bg-white dark:bg-gray-900 p-3.5 sm:p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-gray-400 block tracking-wider">
              Cuentas por Cobrar (Deuda Clientes)
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl sm:text-2xl font-black text-red-600">
                {formatMoney(finanzasStats.totalPendienteCobro)}
              </span>
            </div>
            <span className="text-[11px] text-gray-500 font-medium mt-1 block">
              Cobrado: {formatMoney(finanzasStats.totalCobradoPedidos)}
            </span>
          </div>
        </div>
      </div>

      {/* TABS SECUNDARIOS DE PANORAMA: Uno abajo del otro */}
      <div className="flex flex-col gap-2 w-full">
        <button
          type="button"
          onClick={() => setExpandedSection('conciliacion')}
          className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all w-full ${
            expandedSection === 'conciliacion'
              ? 'bg-[#173865] text-white shadow-md'
              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Auditoría &amp; Conciliación</span>
          </div>
          <span className={`px-2 py-0.5 rounded-md text-[10px] ${
            expandedSection === 'conciliacion' ? 'bg-white/20 text-white' : 'bg-red-100 text-red-700 font-bold'
          }`}>
            {auditoriaInconsistencias.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setExpandedSection('gastos_fugas')}
          className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all w-full ${
            expandedSection === 'gastos_fugas'
              ? 'bg-[#173865] text-white shadow-md'
              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center gap-2">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Fugas y gastos operativos</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setExpandedSection('maquinaria')}
          className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all w-full ${
            expandedSection === 'maquinaria'
              ? 'bg-[#173865] text-white shadow-md'
              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center gap-2">
            <Wrench className="w-3.5 h-3.5 text-blue-500" />
            <span>Estrategia de maquinaria</span>
          </div>
          <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-md">
            Inversión
          </span>
        </button>
      </div>

      {/* SECCIÓN 1: AUDITORÍA & CONCILIACIÓN AUTOMÁTICA */}
      {expandedSection === 'conciliacion' && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Casos de Conciliación e Inconsistencias Detectadas</span>
              </h3>
              <p className="text-xs text-gray-500">
                El sistema analizó las operaciones, pedidos, movimientos de caja y cobros para encontrar importes que no cuadran.
              </p>
            </div>
            <div className="text-xs font-bold text-gray-400">
              {auditoriaInconsistencias.length} alertas detectadas
            </div>
          </div>

          {auditoriaInconsistencias.length > 0 ? (
            <div className="space-y-3">
              {auditoriaInconsistencias.map((al, idx) => {
                const isCritica = al.severidad === 'CRITICA';
                const isAlta = al.severidad === 'ALTA';

                return (
                  <div
                    key={idx}
                    className={`p-4 rounded-2xl border transition-all ${
                      isCritica
                        ? 'bg-red-50/50 border-red-200 text-red-950'
                        : isAlta
                          ? 'bg-orange-50/50 border-orange-200 text-orange-950'
                          : 'bg-amber-50/40 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="space-y-2.5">
                      {/* Estatus afuera / arriba en su propia fila */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            isCritica ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'
                          }`}>
                            <AlertTriangle className="w-3 h-3" />
                          </div>
                          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                            Caso de conciliación
                          </span>
                        </div>
                        <span className={`text-[10px] uppercase font-black px-2.5 py-0.5 rounded-lg shrink-0 ${
                          isCritica ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          {al.severidad}
                        </span>
                      </div>

                      {/* Título y detalle aprovechando todo el ancho */}
                      <div className="w-full space-y-1">
                        <h4 className="font-bold text-xs sm:text-sm text-gray-900 dark:text-gray-100 leading-snug">
                          {al.titulo}
                        </h4>
                        <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                          {al.detalle}
                        </p>
                      </div>

                      {/* Acción recomendada a todo el ancho */}
                      <div className="flex items-start gap-2 text-[11px] font-medium text-blue-900 dark:text-blue-300 bg-white/80 dark:bg-gray-800/80 p-2.5 rounded-xl border border-blue-100 dark:border-gray-700 w-full">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                        <span className="leading-relaxed"><strong>Acción recomendada:</strong> {al.sugerencia}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center bg-green-50/60 rounded-2xl border border-green-200 text-green-900">
              <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <h4 className="font-bold text-sm">¡Todas las operaciones cuadradas al 100%!</h4>
              <p className="text-xs text-green-700 mt-1">
                No se detectaron discrepancias entre pedidos, movimientos de caja ni saldos registrados.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SECCIÓN 2: CONTROL DE FUGAS & GASTOS OPERATIVOS */}
      {expandedSection === 'gastos_fugas' && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="border-b border-gray-100 dark:border-gray-800 pb-3">
            <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Control de Fugas Operativas &amp; Optimización de Costos</span>
            </h3>
            <p className="text-xs text-gray-500">
              Análisis de gastos recurrentes por combustible, alimentos y mermas en los que se debe poner atención para proteger la utilidad.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Tarjeta Gasolina */}
            <div className="p-4 bg-cyan-50/50 border border-cyan-100 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-900 flex items-center gap-1.5">
                  <Fuel className="w-4 h-4 text-cyan-600" />
                  Gasolina y Transporte
                </span>
                <span className="font-black text-sm text-cyan-950">
                  {formatMoney(finanzasStats.gastosGasolina)}
                </span>
              </div>
              <p className="text-[11px] text-cyan-800">
                Combustible erogado en recolecciones de insumos y entregas a clientes.
              </p>
              <div className="pt-2 border-t border-cyan-200/60 text-[10px] text-cyan-900 font-semibold">
                Consejo: Agrupar compras de DTF y playeras en 1 solo viaje semanal reduce este gasto en un 40%.
              </div>
            </div>

            {/* Tarjeta Alimentos / Viáticos */}
            <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-purple-600" />
                  Alimentos &amp; Viáticos en Ruta
                </span>
                <span className="font-black text-sm text-purple-950">
                  {formatMoney(finanzasStats.gastosAlimentos)}
                </span>
              </div>
              <p className="text-[11px] text-purple-800">
                Desayunos y consumos durante rutas de abastecimiento de material.
              </p>
              <div className="pt-2 border-t border-purple-200/60 text-[10px] text-purple-900 font-semibold">
                Consejo: Fijar un tope de viáticos de $100 MXN por recolección para evitar desbordar el costo por pedido.
              </div>
            </div>

            {/* Tarjeta Mermas */}
            <div className="p-4 bg-red-50/50 border border-red-100 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-red-900 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-red-600" />
                  Pérdidas por Merma Directa
                </span>
                <span className="font-black text-sm text-red-950">
                  {formatMoney(finanzasStats.totalMermasCaja)}
                </span>
              </div>
              <p className="text-[11px] text-red-800">
                {finanzasStats.egresosMermasCount} incidentes registrados (rotura en prensas térmicas y desajustes de plotter).
              </p>
              <div className="pt-2 border-t border-red-200/60 text-[10px] text-red-900 font-semibold">
                Consejo: Realizar pruebas con material de sacrificio antes de producciones masivas.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECCIÓN 3: ESTRATEGIA DE ADQUISICIÓN DE MAQUINARIA & ROI */}
      {expandedSection === 'maquinaria' && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="border-b border-gray-100 dark:border-gray-800 pb-3">
            <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#173865]" />
              <span>Análisis de Ventas Reales &amp; Recomendación Estratégica de Maquinaria</span>
            </h3>
            <p className="text-xs text-gray-500">
              Evaluamos qué productos generan más facturación en Mina para determinar qué máquina conviene comprar para internalizar producción y maximizar margen.
            </p>
          </div>

          {/* Gráfico y Distribución de Familias de Productos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase text-gray-400 tracking-wider">
                Top Productos Más Vendidos en Mina Design
              </h4>
              <div className="space-y-2">
                {analisisMaquinaria.ranking.map((prod, pIdx) => {
                  const pct = (prod.totalVentas / (finanzasStats.totalVentasPedidos || 1)) * 100;

                  return (
                    <div key={pIdx} className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-gray-900 dark:text-gray-100 truncate pr-2">
                          #{pIdx + 1} {prod.nombre}
                        </span>
                        <span className="font-black text-[#173865] dark:text-blue-300 shrink-0">
                          {formatMoney(prod.totalVentas)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-gray-400">
                        <span>{prod.cantidad} unidades vendidas en {prod.numPedidos} pedidos</span>
                        <span className="font-bold">{pct.toFixed(1)}% de ventas</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-[#173865] h-full rounded-full" style={{ width: `${Math.min(100, pct * 2)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PROPUESTAS Y ROI DE MAQUINARIA */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase text-gray-400 tracking-wider">
                Recomendaciones Financieras con Retorno de Inversión (ROI)
              </h4>

              {/* RECOMENDACIÓN 1: IMPRESORA DTF TEXTIL */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50/80 to-indigo-50/80 border border-blue-200 dark:border-blue-900/40 text-xs space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-[#173865] text-white flex items-center justify-center font-bold text-xs">
                      1
                    </span>
                    <div>
                      <h5 className="font-black text-sm text-[#173865] dark:text-blue-200">
                        Impresora de DTF Textil A3 / Roll-to-Roll
                      </h5>
                      <span className="text-[10px] text-blue-600 font-bold uppercase">Prioridad Alta • Mayor Impacto en Margen</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-green-100 text-green-800 text-[10px] font-black">
                    ROI: 7-9 meses
                  </span>
                </div>

                <p className="text-gray-700 text-xs leading-relaxed">
                  <strong>Diagnóstico Financiero:</strong> Más del <strong>45% de las ventas totales</strong> provienen de sudaderas y playeras DTF ($14,000+ MXN). Actualmente se compra el metro impreso a maquila externa (Kraken) a <strong>$180.00/metro</strong>.
                </p>

                <div className="grid grid-cols-2 gap-2 bg-white/90 p-2.5 rounded-xl border border-blue-100 text-center text-[11px]">
                  <div>
                    <span className="text-gray-400 block font-bold">Costo Maquila Externa</span>
                    <strong className="text-red-600 font-black text-xs">$180.00 / metro</strong>
                  </div>
                  <div>
                    <span className="text-gray-400 block font-bold">Costo Producción Propia</span>
                    <strong className="text-green-700 font-black text-xs">~$58.00 / metro</strong>
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-blue-100/60 text-blue-900 text-[11px] font-semibold">
                  Ahorro neto proyectado de <strong>$122.00 por cada metro impreso</strong>. Con un consumo estimado de 30 metros al mes, el ahorro es de <strong>~$3,660 MXN/mes</strong>, además de eliminar tiempos de espera de recolección en ruta.
                </div>
              </div>

              {/* RECOMENDACIÓN 2: PLOTTER DE CORTE CON LECTOR ÓPTICO */}
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 text-xs space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-gray-700 text-white flex items-center justify-center font-bold text-xs">
                      2
                    </span>
                    <div>
                      <h5 className="font-bold text-sm text-gray-900">
                        Plotter de Corte con Lector Óptico de Registro
                      </h5>
                      <span className="text-[10px] text-gray-500 font-bold uppercase">Inversión Accesible • Reducción Inmediata de Mermas</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-[#173865] text-[10px] font-black">
                    Inversión Baja
                  </span>
                </div>

                <p className="text-gray-600 text-xs leading-relaxed">
                  <strong>Diagnóstico:</strong> Hay alta demanda de stickers holográficos, etiquetas kraft y señalética en vinil (150+ piezas). Las mermas registradas ocurren por desajustes manuales de navaja.
                </p>

                <div className="p-2 rounded-xl bg-white border border-gray-200 text-gray-700 text-[11px]">
                  Permite corte automatizado a registro sin desalineación, reduciendo el desperdicio de vinil a cero y permitiendo entregar paquetes de stickers en minutos.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
