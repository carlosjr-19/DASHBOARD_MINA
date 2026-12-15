import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Plus, 
  Calendar, 
  AlertTriangle, 
  AlertCircle, 
  CheckCircle2, 
  DollarSign, 
  Clock, 
  Edit3, 
  Trash2, 
  ChevronRight, 
  X, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck, 
  Check, 
  Percent, 
  Filter 
} from 'lucide-react';
import { api } from '../api';
import PillSelect from './PillSelect';
import PillDatePicker from './PillDatePicker';
import ModalMovimientoCaja from './ModalMovimientoCaja';

const MESES_NOMBRES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export default function TarjetasCreditoView({ onOpenEgreso, onRefreshGlobal, saldos = {}, pedidos = [], inventario = [] }) {
  const [tarjetasData, setTarjetasData] = useState({
    tarjetas: [],
    resumenGlobal: { totalDeudaMSI: 0, totalPagarEsteMesMSI: 0, alertas: [] }
  });
  const [comprasMSI, setComprasMSI] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modales
  const [showModalMSI, setShowModalMSI] = useState(false);
  const [editingMSI, setEditingMSI] = useState(null);
  const [editingTdcTicket, setEditingTdcTicket] = useState(null);
  const [showModalTarjeta, setShowModalTarjeta] = useState(false);
  const [editingTarjeta, setEditingTarjeta] = useState(null);

  // Modal Pagar Tarjeta
  const [showModalPagar, setShowModalPagar] = useState(false);
  const [tarjetaAPagar, setTarjetaAPagar] = useState(null);
  const [montoPago, setMontoPago] = useState('');
  const [tipoOpcionPago, setTipoOpcionPago] = useState('MENSUALIDAD'); // 'MENSUALIDAD' | 'TOTAL' | 'OTRO'
  const [cuentaPago, setCuentaPago] = useState('NU MINA');
  const [socioPago, setSocioPago] = useState(''); // '' (Mina), 'NATHY', 'EMI'
  const [fechaPago, setFechaPago] = useState(new Date().toISOString().split('T')[0]);
  const [notasPago, setNotasPago] = useState('');
  const [comprasSeleccionadasPago, setComprasSeleccionadasPago] = useState({});
  const [saldosCuentas, setSaldosCuentas] = useState(saldos);
  const [savingPago, setSavingPago] = useState(false);
  const [expandedCompras, setExpandedCompras] = useState({});

  // Form State Compra a Meses
  const [msiTarjetaId, setMsiTarjetaId] = useState('NU TDC');
  const [msiConcepto, setMsiConcepto] = useState('');
  const [msiCategoria, setMsiCategoria] = useState('Maquinaria y equipo');
  const [msiMontoTotal, setMsiMontoTotal] = useState('');
  const [msiConIntereses, setMsiConIntereses] = useState(false);
  const [msiPlazoMeses, setMsiPlazoMeses] = useState('12');
  const [msiMontoIntereses, setMsiMontoIntereses] = useState('');
  const [msiTasaInteres, setMsiTasaInteres] = useState('');
  const [msiMontoMensual, setMsiMontoMensual] = useState('');
  const [msiMesesPagados, setMsiMesesPagados] = useState('0');
  const [msiFechaInicio, setMsiFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [msiNotas, setMsiNotas] = useState('');
  const [savingMSI, setSavingMSI] = useState(false);

  // Form State Config Tarjeta
  const [cfgId, setCfgId] = useState('');
  const [cfgNombre, setCfgNombre] = useState('');
  const [cfgBanco, setCfgBanco] = useState('');
  const [cfgDiaCorte, setCfgDiaCorte] = useState('25');
  const [cfgDiaPago, setCfgDiaPago] = useState('5');
  const [cfgOffset, setCfgOffset] = useState('1');
  const [cfgColor, setCfgColor] = useState('#820AD1');
  const [savingTarjeta, setSavingTarjeta] = useState(false);

  // Filtros
  const [filterTarjeta, setFilterTarjeta] = useState('TODAS');
  const [filterEstado, setFilterEstado] = useState('ACTIVA'); // 'TODAS' | 'ACTIVA' | 'LIQUIDADA'
  const [filterMes, setFilterMes] = useState('TODOS'); // 'TODOS' | '0'..'11'

  const formatMoney = (val) => { const n = Number(val) || 0; const dec = Math.abs(n % 1) > 0.001; return `$${n.toLocaleString('es-MX', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 })}`; };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tRes, mRes, sRes] = await Promise.all([
        api.getTarjetas(),
        api.getComprasMSI(),
        api.getSaldos()
      ]);
      setTarjetasData(tRes);
      setComprasMSI(mRes);
      if (sRes) setSaldosCuentas(sRes);
    } catch (err) {
      console.error('Error al cargar datos de tarjetas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Recálculo automático de mensualidad
  const recalcMensualidad = (montoBase, conInt, intereses, plazo) => {
    const base = parseFloat(montoBase) || 0;
    const intMonto = conInt ? (parseFloat(intereses) || 0) : 0;
    const total = base + intMonto;
    const p = Math.max(1, parseInt(plazo) || 1);
    if (total > 0 && p > 0) {
      setMsiMontoMensual((total / p).toFixed(2));
    } else {
      setMsiMontoMensual('');
    }
  };

  const handleMontoBaseChange = (val) => {
    setMsiMontoTotal(val);
    if (msiTasaInteres && val !== '') {
      const base = parseFloat(val) || 0;
      const t = parseFloat(msiTasaInteres) || 0;
      const intCalculado = ((base * t) / 100).toFixed(2);
      setMsiMontoIntereses(intCalculado);
      recalcMensualidad(val, msiConIntereses, intCalculado, msiPlazoMeses);
    } else {
      recalcMensualidad(val, msiConIntereses, msiMontoIntereses, msiPlazoMeses);
    }
  };

  const handleTasaInteresChange = (val) => {
    setMsiTasaInteres(val);
    const base = parseFloat(msiMontoTotal) || 0;
    if (base > 0 && val !== '') {
      const t = parseFloat(val) || 0;
      const intCalculado = ((base * t) / 100).toFixed(2);
      setMsiMontoIntereses(intCalculado);
      recalcMensualidad(msiMontoTotal, msiConIntereses, intCalculado, msiPlazoMeses);
    } else if (val === '') {
      setMsiMontoIntereses('');
      recalcMensualidad(msiMontoTotal, msiConIntereses, 0, msiPlazoMeses);
    }
  };

  const handleInteresesChange = (val) => {
    setMsiMontoIntereses(val);
    const base = parseFloat(msiMontoTotal) || 0;
    if (base > 0 && val !== '') {
      setMsiTasaInteres(((parseFloat(val) / base) * 100).toFixed(1));
    } else if (val === '') {
      setMsiTasaInteres('');
    }
    recalcMensualidad(msiMontoTotal, msiConIntereses, val, msiPlazoMeses);
  };

  const handlePlazoChange = (val) => {
    setMsiPlazoMeses(val);
    recalcMensualidad(msiMontoTotal, msiConIntereses, msiMontoIntereses, val);
  };

  const handleToggleIntereses = (conInt) => {
    setMsiConIntereses(conInt);
    if (!conInt) {
      setMsiMontoIntereses('');
      setMsiTasaInteres('');
      recalcMensualidad(msiMontoTotal, false, 0, msiPlazoMeses);
    } else {
      recalcMensualidad(msiMontoTotal, true, msiMontoIntereses, msiPlazoMeses);
    }
  };

  // Abrir modal registrar o editar compra a meses
  const openModalMSI = (item = null) => {
    if (item) {
      setEditingMSI(item);
      setMsiTarjetaId(item.tarjetaId);
      setMsiConcepto(item.concepto);
      setMsiCategoria(item.categoria || 'Maquinaria y equipo');
      setMsiMontoTotal(String(item.montoTotal || ''));
      setMsiConIntereses(Boolean(item.conIntereses));
      const mInteres = item.montoIntereses ? String(item.montoIntereses) : '';
      setMsiMontoIntereses(mInteres);
      if (mInteres && item.montoTotal) {
        setMsiTasaInteres(((parseFloat(mInteres) / parseFloat(item.montoTotal)) * 100).toFixed(1));
      } else {
        setMsiTasaInteres('');
      }
      setMsiPlazoMeses(String(item.plazoMeses || 12));
      setMsiMontoMensual(String(item.montoMensual || ''));
      setMsiMesesPagados(String(item.mesesPagados || 0));
      setMsiFechaInicio(item.fechaInicio || new Date().toISOString().split('T')[0]);
      setMsiNotas(item.notas || '');
    } else {
      setEditingMSI(null);
      setMsiTarjetaId(tarjetasData.tarjetas[0]?.id || 'NU TDC');
      setMsiConcepto('');
      setMsiCategoria('Maquinaria y equipo');
      setMsiMontoTotal('');
      setMsiConIntereses(false);
      setMsiMontoIntereses('');
      setMsiTasaInteres('');
      setMsiPlazoMeses('12');
      setMsiMontoMensual('');
      setMsiMesesPagados('0');
      setMsiFechaInicio(new Date().toISOString().split('T')[0]);
      setMsiNotas('');
    }
    setShowModalMSI(true);
  };

  // Abrir modal Pagar Tarjeta
  const openModalPagar = (tarjeta) => {
    setTarjetaAPagar(tarjeta);
    const comprasTarjeta = comprasMSI.filter(
      (c) => c.tarjetaId === tarjeta.id && c.estado !== 'LIQUIDADA' && c.mesesRestantes > 0
    );
    const sel = {};
    comprasTarjeta.forEach((c) => {
      sel[c.id] = true;
    });
    setComprasSeleccionadasPago(sel);
    const sumMensual = comprasTarjeta.reduce((sum, c) => sum + (c.montoMensual || 0), 0);
    const montoDef = sumMensual > 0 ? sumMensual : (tarjeta.totalMesMSI || tarjeta.deudaRestante || 0);
    setMontoPago(String(montoDef.toFixed(2)));
    setTipoOpcionPago('MENSUALIDAD');
    setCuentaPago('NU MINA');
    setFechaPago(new Date().toISOString().split('T')[0]);
    setNotasPago(`Pago mensualidad ${tarjeta.nombre === 'Plata Card' ? 'Plata TDC' : tarjeta.nombre}`);
    setShowModalPagar(true);
  };

  const toggleCompraSeleccionada = (compraId) => {
    setComprasSeleccionadasPago((prev) => {
      const next = { ...prev, [compraId]: !prev[compraId] };
      if (tipoOpcionPago === 'MENSUALIDAD') {
        const comprasT = comprasMSI.filter(
          (c) => c.tarjetaId === tarjetaAPagar?.id && c.estado !== 'LIQUIDADA' && c.mesesRestantes > 0
        );
        const sum = comprasT.filter((c) => next[c.id]).reduce((s, c) => s + (c.montoMensual || 0), 0);
        setMontoPago(sum.toFixed(2));
      }
      return next;
    });
  };

  const handleConfirmarPagoTarjeta = async (e) => {
    e.preventDefault();
    const montoNum = parseFloat(montoPago);
    if (!montoNum || montoNum <= 0) {
      alert('Por favor ingresa un monto válido mayor a 0');
      return;
    }
    const saldoActual = saldosCuentas[cuentaPago] || 0;
    if (!socioPago && montoNum > saldoActual) {
      const continuar = window.confirm(
        `Atención: La cuenta seleccionada (${cuentaPago}) tiene un saldo de ${formatMoney(saldoActual)}, menor al monto a pagar (${formatMoney(montoNum)}). ¿Deseas registrar el pago de todos modos?`
      );
      if (!continuar) return;
    }

    setSavingPago(true);
    try {
      const nombreT = tarjetaAPagar.nombre === 'Plata Card' ? 'Plata TDC' : tarjetaAPagar.nombre;
      
      const comprasAbonar = comprasMSI.filter(
        (c) => c.tarjetaId === tarjetaAPagar.id && comprasSeleccionadasPago[c.id] && c.estado !== 'LIQUIDADA' && c.mesesRestantes > 0
      );

      const detalleEgreso = `Pago tarjeta ${nombreT}`.trim();

      // Empaquetar desglose estructurado de compras y cuotas cubiertas (incluyendo partidas internas si es ticket)
      const desgloseItems = comprasAbonar.map((c) => {
        const cuotaActual = (c.mesesPagados || 0) + 1;
        const totalCuotas = c.plazoMeses || 1;
        const partidasActivas = Array.isArray(c.desglosePartidas)
          ? c.desglosePartidas
              .filter((dp) => (c.mesesPagados || 0) < (dp.plazoMeses || 1))
              .map((dp) => {
                const plazoDp = dp.plazoMeses || 1;
                const cuotaDp = (c.mesesPagados || 0) + 1;
                const totalDp = (dp.monto || 0) + (dp.conIntereses ? (dp.montoIntereses || 0) : 0);
                const mensualDp = dp.montoMensual || (totalDp / plazoDp);
                return {
                  concepto: dp.concepto,
                  categoria: dp.categoria || dp.tag || 'General',
                  cuota: `${cuotaDp}/${plazoDp}`,
                  conIntereses: Boolean(dp.conIntereses),
                  montoMensual: Math.round(mensualDp * 100) / 100
                };
              })
          : [];
        return {
          compraId: c.id,
          concepto: c.concepto,
          categoria: c.categoria || 'General',
          cuota: `${cuotaActual}/${totalCuotas}`,
          cuotaActual,
          totalCuotas,
          montoMensual: c.montoMensual || 0,
          conIntereses: Boolean(c.conIntereses),
          liquidada: cuotaActual >= totalCuotas,
          partidas: partidasActivas
        };
      });

      await api.addMovimiento({
        tipo: 'EGRESO',
        cuenta: socioPago ? `BOLSILLO ${socioPago}` : cuentaPago,
        monto: montoNum,
        categoria: 'Pago de TDC',
        detalle: detalleEgreso,
        nota: '',
        socioReembolso: socioPago || '',
        desgloseTdc: JSON.stringify(desgloseItems),
        fecha: fechaPago
          ? new Date(`${fechaPago}T${new Date().toTimeString().slice(0, 8)}`).toISOString()
          : new Date().toISOString()
      });

      for (const c of comprasAbonar) {
        try {
          await api.abonarMesMSI(c.id);
        } catch (errAbono) {
          console.error(`Error al abonar mes a compra ${c.id}:`, errAbono);
        }
      }

      await fetchData();
      if (onRefreshGlobal) {
        await onRefreshGlobal();
      }

      setShowModalPagar(false);
      alert(`¡Pago de ${formatMoney(montoNum)} a ${nombreT} registrado con éxito! Se descontó de ${cuentaPago}.`);
    } catch (err) {
      alert('Error al registrar el pago de tarjeta: ' + (err.message || ''));
    } finally {
      setSavingPago(false);
    }
  };

  const handleSaveMSI = async (e) => {
    e.preventDefault();
    if (!msiConcepto.trim() || !msiMontoTotal) return;

    setSavingMSI(true);
    try {
      const base = parseFloat(msiMontoTotal) || 0;
      const plazo = Math.max(1, parseInt(msiPlazoMeses) || 1);
      const intMonto = msiConIntereses ? (parseFloat(msiMontoIntereses) || 0) : 0;
      const totalConInt = base + intMonto;
      const mensual = parseFloat(msiMontoMensual) || parseFloat((totalConInt / plazo).toFixed(2));

      await api.saveCompraMSI({
        id: editingMSI ? editingMSI.id : null,
        tarjetaId: msiTarjetaId,
        concepto: msiConcepto.trim(),
        categoria: msiCategoria,
        montoTotal: base,
        plazoMeses: plazo,
        montoMensual: mensual,
        mesesPagados: parseInt(msiMesesPagados) || 0,
        fechaInicio: msiFechaInicio,
        estado: (parseInt(msiMesesPagados) || 0) >= plazo ? 'LIQUIDADA' : 'ACTIVA',
        notas: msiNotas.trim(),
        conIntereses: msiConIntereses,
        montoIntereses: intMonto,
        montoTotalConIntereses: totalConInt
      });
      setShowModalMSI(false);
      await fetchData();
    } catch (err) {
      alert('Error al guardar compra: ' + (err.message || ''));
    } finally {
      setSavingMSI(false);
    }
  };

  const handleAbonarMes = async (id, concepto) => {
    if (window.confirm(`¿Confirmar abono de 1 mes pagado para "${concepto}"? Se actualizará el saldo restante.`)) {
      try {
        await api.abonarMesMSI(id);
        await fetchData();
      } catch (err) {
        alert('Error al abonar mes: ' + (err.message || ''));
      }
    }
  };

  const handleDeleteMSI = async (id, concepto, compraObj = null) => {
    const motivo = window.prompt(`Motivo de cancelación para "${concepto}":`);
    if (motivo === null) return;
    const motivoClean = motivo.trim();
    if (!motivoClean) {
      alert('Por favor escribe un motivo de cancelación.');
      return;
    }
    try {
      if (['ELIMINAR', 'BORRAR'].includes(motivoClean.toUpperCase())) {
        await api.deleteCompraMSI(id);
      } else if (compraObj) {
        await api.saveCompraMSI({
          id: compraObj.id,
          tarjetaId: compraObj.tarjetaId,
          concepto: compraObj.concepto,
          categoria: compraObj.categoria,
          montoTotal: compraObj.montoTotal,
          plazoMeses: compraObj.plazoMeses,
          montoMensual: compraObj.montoMensual,
          mesesPagados: compraObj.mesesPagados,
          fechaInicio: compraObj.fechaInicio,
          estado: 'CANCELADA',
          notas: `${compraObj.notas ? compraObj.notas + ' | ' : ''}Cancelado: ${motivoClean}`,
          conIntereses: compraObj.conIntereses,
          montoIntereses: compraObj.montoIntereses
        });
      }
      await fetchData();
      if (onRefreshGlobal) await onRefreshGlobal();
    } catch (err) {
      alert('Error al cancelar compra: ' + (err.message || ''));
    }
  };

  const openModalTarjeta = (t) => {
    setEditingTarjeta(t);
    setCfgId(t.id);
    setCfgNombre(t.nombre === 'Plata Card' ? 'Plata TDC' : t.nombre);
    setCfgBanco(t.banco || '');
    setCfgDiaCorte(String(t.diaCorte));
    setCfgDiaPago(String(t.diaPago));
    setCfgOffset(String(t.offsetPagoMes));
    setCfgColor(t.color || '#173865');
    setShowModalTarjeta(true);
  };

  const handleSaveTarjeta = async (e) => {
    e.preventDefault();
    setSavingTarjeta(true);
    try {
      await api.saveTarjeta({
        id: cfgId,
        nombre: cfgNombre,
        banco: cfgBanco,
        diaCorte: parseInt(cfgDiaCorte) || 1,
        diaPago: parseInt(cfgDiaPago) || 1,
        offsetPagoMes: parseInt(cfgOffset) || 0,
        color: cfgColor,
        activa: true
      });
      setShowModalTarjeta(false);
      await fetchData();
    } catch (err) {
      alert('Error al actualizar tarjeta: ' + (err.message || ''));
    } finally {
      setSavingTarjeta(false);
    }
  };

  // Filtrado de compras
  const filteredCompras = comprasMSI.filter((c) => {
    const matchT = filterTarjeta === 'TODAS' || c.tarjetaId === filterTarjeta;
    const matchE =
      filterEstado === 'TODAS' ||
      c.estado === filterEstado ||
      (filterEstado === 'ACTIVA' && c.estado === 'CANCELADA');
    
    // Filtro por mes de fecha de compra o cuota
    let matchM = true;
    if (filterMes !== 'TODOS' && c.fechaInicio) {
      const monthIdx = new Date(c.fechaInicio).getMonth();
      matchM = monthIdx === parseInt(filterMes);
    }

    return matchT && matchE && matchM;
  });

  // Métricas calculadas sobre la lista filtrada
  const deudaFiltrada = filteredCompras
    .filter(c => c.estado === 'ACTIVA')
    .reduce((sum, c) => sum + (c.saldoRestante || 0), 0);

  const pagoMesFiltrado = filteredCompras
    .filter(c => c.estado === 'ACTIVA')
    .reduce((sum, c) => sum + (c.montoMensual || 0), 0);

  const totalInteresesPagados = filteredCompras
    .reduce((sum, c) => sum + (c.conIntereses ? (c.montoIntereses || 0) : 0), 0);

  return (
    <div className="space-y-6">
      {/* Alerta destacada de pagos próximos */}
      {tarjetasData.resumenGlobal?.alertas?.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl shadow-sm space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">
                ¡Atención! Pagos próximos de tarjetas de crédito
              </h4>
              <p className="text-[11px] text-amber-700">
                Tienes tarjetas con fecha límite de pago cercana. Revisa los montos a liquidar:
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {tarjetasData.resumenGlobal.alertas.map((alerta, idx) => (
              <div 
                key={idx} 
                className="p-3 bg-white border border-amber-200/80 rounded-2xl shadow-xs flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span 
                      className="w-2.5 h-2.5 rounded-full" 
                      style={{ backgroundColor: alerta.color || '#173865' }} 
                    />
                    <span className="font-bold text-xs text-gray-900">
                      {alerta.tarjetaNombre === 'Plata Card' ? 'Plata TDC' : alerta.tarjetaNombre}
                    </span>
                  </div>
                  <span className="text-[11px] text-gray-500 block mt-0.5">
                    Vence: <strong>{new Date(alerta.fechaPago).toLocaleDateString('es-MX')}</strong> ({alerta.diasParaPago === 0 ? '¡Hoy!' : `en ${alerta.diasParaPago} días`})
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-black text-gray-900 block">{formatMoney(alerta.montoMes)}</span>
                  <span className="text-[10px] text-gray-400">Total mes</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Métricas Globales */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {/* Deuda restante */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-red-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
            {filterMes !== 'TODOS' ? `Deuda en ${MESES_NOMBRES[parseInt(filterMes)]}` : 'Deuda restante en compras'}
          </span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-red-600">
              {formatMoney(filterMes !== 'TODOS' ? deudaFiltrada : (tarjetasData.resumenGlobal?.totalDeudaMSI || 0))}
            </span>
            <div className="w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <span className="text-[11px] text-gray-400 block mt-1">
            Saldo pendiente en compras activas
          </span>
        </div>

        {/* Compromiso a pagar este mes */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
            {filterMes !== 'TODOS' ? `Compromiso en ${MESES_NOMBRES[parseInt(filterMes)]}` : 'Compromiso a pagar este mes'}
          </span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-[#173865] dark:text-blue-300">
              {formatMoney(filterMes !== 'TODOS' ? pagoMesFiltrado : (tarjetasData.resumenGlobal?.totalPagarEsteMesMSI || 0))}
            </span>
            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <span className="text-[11px] text-gray-400 block mt-1">
            Suma de mensualidades fijas del corte
          </span>
        </div>

        {/* Total pagado por intereses */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-amber-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
            Total en intereses
          </span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-amber-600">
              {formatMoney(totalInteresesPagados)}
            </span>
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <span className="text-[11px] text-gray-400 block mt-1">
            Costo financiero acumulado por compras con interés
          </span>
        </div>
      </div>

      {/* SECCIÓN 1: TARJETAS DE CRÉDITO Y ASESOR FINANCIERO */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#173865]" />
              <span>Tarjetas de crédito y asesor inteligente de compras</span>
            </h3>
            <p className="text-xs text-gray-400">
              Fechas de corte y días límite de pago para maximizar tu financiamiento y proteger tu liquidez.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tarjetasData.tarjetas?.map((tarjeta) => {
            const isUrgente = tarjeta.estadoAlerta === 'URGENTE' || tarjeta.estadoAlerta === 'HOY';
            const isProximo = tarjeta.estadoAlerta === 'PROXIMO';
            const nombreTarjeta = tarjeta.nombre === 'Plata Card' ? 'Plata TDC' : tarjeta.nombre;

            return (
              <div 
                key={tarjeta.id}
                className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-xs"
                        style={{ backgroundColor: tarjeta.color || '#173865' }}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-gray-900 dark:text-gray-100">{nombreTarjeta}</h4>
                        <span className="text-[10px] text-gray-400">{tarjeta.banco || 'TDC'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openModalTarjeta(tarjeta)}
                      className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                      title="Editar fechas de corte y pago"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Fechas de corte y pago */}
                  <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 bg-gray-50/80 dark:bg-gray-800/80 rounded-2xl text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-gray-400 block">Día de corte</span>
                      <span className="font-black text-gray-800 dark:text-gray-200">
                        Día {tarjeta.diaCorte}
                      </span>
                      <span className="text-[10px] text-gray-500 block">
                        Próx: {new Date(tarjeta.proximoCorte).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })} ({tarjeta.diasParaCorte}d)
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-gray-400 block">Fecha límite de pago</span>
                      <span className="font-black text-gray-800 dark:text-gray-200">
                        Día {tarjeta.diaPago}
                      </span>
                      <span className={`text-[10px] font-bold block ${
                        isUrgente ? 'text-red-600' : isProximo ? 'text-amber-600' : 'text-gray-500'
                      }`}>
                        Vence: {new Date(tarjeta.proximoPago).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })} ({tarjeta.diasParaPago}d)
                      </span>
                    </div>
                  </div>

                  {/* Resumen de mensualidad y deuda */}
                  <div className="flex items-center justify-between mt-3 px-1">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Pago mensual</span>
                      <span className="text-sm font-black text-gray-900 dark:text-gray-100">
                        {formatMoney(tarjeta.totalMesMSI)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Deuda restante</span>
                      <span className="text-sm font-black text-red-600">
                        {formatMoney(tarjeta.deudaRestante)}
                      </span>
                    </div>
                  </div>

                  {/* Botón Pagar Tarjeta */}
                  <button
                    type="button"
                    onClick={() => openModalPagar(tarjeta)}
                    className="w-full mt-3 py-2 px-3 bg-[#173865] hover:bg-blue-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>Pagar tarjeta</span>
                  </button>
                </div>

                {/* Asesor de compra inteligente */}
                <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 rounded-2xl text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[#173865] dark:text-blue-300 font-bold text-[11px]">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Asesor de compra Mina</span>
                  </div>
                  <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
                    {tarjeta.consejo}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECCIÓN 2: COMPRAS A MESES (CON FILTRO MENSUAL) */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm space-y-4 p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#173865]" />
              <span>Compras a meses e intereses</span>
            </h3>
            <p className="text-xs text-gray-400">
              Control de compras diferidas, intereses pagados y saldo pendiente por mes.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filtro por Mes */}
            <div className="w-40">
              <PillSelect
                value={filterMes}
                onChange={(val) => setFilterMes(val)}
                options={[
                  { value: 'TODOS', label: 'Todos los meses' },
                  ...MESES_NOMBRES.map((m, idx) => ({ value: String(idx), label: m }))
                ]}
              />
            </div>

            {/* Filtro por Tarjeta */}
            <div className="w-40">
              <PillSelect
                value={filterTarjeta}
                onChange={(val) => setFilterTarjeta(val)}
                options={[
                  { value: 'TODAS', label: 'Todas las tarjetas' },
                  ...tarjetasData.tarjetas.map((t) => ({ 
                    value: t.id, 
                    label: t.nombre === 'Plata Card' ? 'Plata TDC' : t.nombre 
                  }))
                ]}
              />
            </div>

            {/* Filtro por Estado */}
            <div className="w-32">
              <PillSelect
                value={filterEstado}
                onChange={(val) => setFilterEstado(val)}
                options={[
                  { value: 'ACTIVA', label: 'Activas' },
                  { value: 'LIQUIDADA', label: 'Liquidadas' },
                  { value: 'TODAS', label: 'Todas' }
                ]}
              />
            </div>
          </div>
        </div>

        {/* Tabla de Compras */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-xs min-w-[880px]">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100 dark:border-gray-800 text-[10px] uppercase font-bold tracking-wider">
                <th className="py-2.5 px-3 min-w-[200px]">Descripción de la compra</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap min-w-[100px]">Tarjeta</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap min-w-[120px]">Categoría</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap min-w-[110px]">Monto original</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap min-w-[100px]">Intereses</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap min-w-[100px]">Mensualidad</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap min-w-[160px]">Progreso de pago</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap min-w-[110px]">Saldo restante</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap min-w-[110px]">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {filteredCompras.length > 0 ? (
                filteredCompras.map((compra) => {
                  const pct = Math.min(100, Math.round((compra.mesesPagados / compra.plazoMeses) * 100));
                  const isCancelada = compra.estado === 'CANCELADA';
                  const isFinished = compra.estado === 'LIQUIDADA' || compra.mesesRestantes === 0 || isCancelada;
                  const nombreT = compra.tarjetaNombre === 'Plata Card' ? 'Plata TDC' : compra.tarjetaNombre;
                  const hasDesglose = Array.isArray(compra.desglosePartidas) && compra.desglosePartidas.length > 0;
                  const isExp = !!expandedCompras[compra.id];

                  return (
                    <React.Fragment key={compra.id}>
                    <tr
                      onClick={() => hasDesglose && setExpandedCompras(prev => ({ ...prev, [compra.id]: !prev[compra.id] }))}
                      className={`transition-colors ${hasDesglose ? 'cursor-pointer' : ''} ${
                        isCancelada
                          ? 'bg-gray-100/80 dark:bg-gray-800/40 opacity-55 line-through text-gray-400'
                          : isExp
                            ? 'bg-blue-50/30 hover:bg-gray-50/70'
                            : 'hover:bg-gray-50/70'
                      }`}
                    >
                      <td className="py-3 px-3 min-w-[200px]">
                        <div className="flex items-center gap-1.5 font-bold text-gray-900 dark:text-gray-100 text-xs">
                          {hasDesglose && (
                            <span className="text-[#173865] font-black text-[11px] inline-block w-3">
                              {isExp ? '▾' : '▸'}
                            </span>
                          )}
                          <span>{compra.concepto}</span>
                        </div>
                        {compra.notas && (
                          (() => {
                            const noteClean = compra.notas.replace(/^Vinculado desde Inventario \([^)]+\)(\s*-\s*)?/i, '').trim();
                            return noteClean ? (
                              <span className="text-[10px] text-gray-400 block mt-0.5">{noteClean}</span>
                            ) : null;
                          })()
                        )}
                        <span className="text-[10px] text-gray-400 block whitespace-nowrap">
                          Fecha: {new Date(compra.fechaInicio).toLocaleDateString('es-MX')}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center whitespace-nowrap">
                        <span 
                          className="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center justify-center border shadow-2xs"
                          style={{ 
                            backgroundColor: `${compra.tarjetaColor}12`, 
                            color: compra.tarjetaColor,
                            borderColor: `${compra.tarjetaColor}30`
                          }}
                        >
                          {nombreT}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center whitespace-nowrap">
                        <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 whitespace-nowrap inline-flex items-center justify-center shadow-2xs">
                          {compra.categoria || 'Maquinaria y equipo'}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        {formatMoney(compra.montoTotal)}
                      </td>

                      <td className="py-3 px-2 text-center whitespace-nowrap">
                        {compra.conIntereses ? (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap inline-block">
                            +{formatMoney(compra.montoIntereses)}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-green-50 text-green-700 whitespace-nowrap inline-block">
                            Sin interés
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-2 text-center font-black text-[#173865] dark:text-blue-300 whitespace-nowrap">
                        {formatMoney(compra.montoMensual)}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap min-w-[160px]">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-gray-500 font-semibold gap-2">
                            <span>{compra.mesesPagados} de {compra.plazoMeses} meses</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2 overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all ${
                                isFinished ? 'bg-green-500' : 'bg-[#173865]'
                              }`} 
                              style={{ width: `${pct}%` }} 
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-2 text-right font-black text-red-600 whitespace-nowrap">
                        {formatMoney(compra.saldoRestante)}
                      </td>

                      <td className="py-3 px-2 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {!isFinished && (
                            <button
                              type="button"
                              onClick={() => handleAbonarMes(compra.id, compra.concepto)}
                              className="w-7 h-7 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 font-bold border border-green-200 flex items-center justify-center transition-all shadow-2xs active:scale-90"
                              title="Abonar 1 mensualidad"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (Array.isArray(compra.desglosePartidas) && compra.desglosePartidas.length > 0) {
                                setEditingTdcTicket(compra);
                              } else {
                                openModalMSI(compra);
                              }
                            }}
                            className="w-7 h-7 rounded-full bg-blue-50 hover:bg-blue-100 text-[#173865] flex items-center justify-center transition-colors"
                            title="Editar compra"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDeleteMSI(compra.id, compra.concepto, compra); }}
                            className="w-7 h-7 rounded-full bg-gray-100 hover:bg-red-50 text-gray-500 hover:text-red-600 flex items-center justify-center transition-colors"
                            title="Cancelar compra"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {hasDesglose && isExp && (
                      <tr className="bg-blue-50/20 border-b border-gray-100">
                        <td colSpan={9} className="p-3 pl-8 pr-4">
                          <div className="rounded-2xl border border-blue-100 dark:border-gray-800 overflow-hidden bg-white dark:bg-gray-900 shadow-2xs">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="bg-gray-50/80 text-gray-400 border-b border-gray-100 text-[10px] uppercase font-bold tracking-wider">
                                  <th className="py-2 px-3">Concepto</th>
                                  <th className="py-2 px-3 text-center">Categoría</th>
                                  <th className="py-2 px-3 text-center">Monto</th>
                                  <th className="py-2 px-3 text-center">Interés</th>
                                  <th className="py-2 px-3 text-center">Mensualidad</th>
                                  <th className="py-2 px-3 text-center">Progreso</th>
                                  <th className="py-2 px-3 text-right">Saldo restante</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {compra.desglosePartidas.map((dp, dIdx) => {
                                  const plazoDp = dp.plazoMeses || 1;
                                  const pagadosDp = Math.min(plazoDp, compra.mesesPagados || 0);
                                  const mensualDp = dp.montoMensual || (dp.monto / plazoDp);
                                  const totalDp = (dp.monto || 0) + (dp.montoIntereses || 0);
                                  const saldoDp = Math.max(0, totalDp - (pagadosDp * mensualDp));
                                  return (
                                    <tr key={dIdx} className="hover:bg-gray-50/60 text-gray-700">
                                      <td className="py-2 px-3 font-bold text-gray-900 dark:text-gray-100">
                                        {dp.concepto}
                                        {dp.subdetalle && <span className="text-[10px] text-gray-400 font-normal block">{dp.subdetalle}</span>}
                                      </td>
                                      <td className="py-2 px-3 text-center">
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-600 border border-gray-200">
                                          {dp.categoria || dp.tag || 'General'}
                                        </span>
                                      </td>
                                      <td className="py-2 px-3 text-center font-bold font-comfortaa text-gray-800 dark:text-gray-200">
                                        {formatMoney(dp.monto)}
                                      </td>
                                      <td className="py-2 px-3 text-center">
                                        {dp.conIntereses && dp.montoIntereses > 0 ? (
                                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                            +{formatMoney(dp.montoIntereses)}
                                          </span>
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-green-50 text-green-700">
                                            Sin interés
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-2 px-3 text-center font-bold font-comfortaa text-gray-900 dark:text-gray-100">
                                        {formatMoney(mensualDp)}
                                      </td>
                                      <td className="py-2 px-3 min-w-[140px]">
                                        {(() => {
                                          const pctDp = Math.min(100, Math.round((pagadosDp / plazoDp) * 100));
                                          const doneDp = pagadosDp >= plazoDp;
                                          return (
                                            <div className="space-y-1">
                                              <div className="flex justify-between text-[10px] font-bold">
                                                <span className="text-gray-600 dark:text-gray-300">
                                                  {pagadosDp} de {plazoDp} {plazoDp === 1 ? 'mes' : 'meses'}
                                                </span>
                                                <span className={doneDp ? 'text-green-600' : 'text-gray-500'}>{pctDp}%</span>
                                              </div>
                                              <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                                                <div
                                                  className={`h-full rounded-full transition-all duration-300 ${doneDp ? 'bg-green-500' : 'bg-[#173865]'}`}
                                                  style={{ width: `${pctDp}%` }}
                                                />
                                              </div>
                                            </div>
                                          );
                                        })()}
                                      </td>
                                      <td className="py-2 px-3 text-right font-bold font-comfortaa text-red-600">
                                        {formatMoney(saldoDp)}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-gray-400">
                    <Clock className="w-8 h-8 mx-auto text-gray-300 mb-1.5" />
                    <p className="text-xs font-bold text-gray-500">No hay compras a meses registradas</p>
                    <p className="text-[11px] mt-0.5">Registra compras de equipo o insumos para monitorear mensualidades y saldos restantes.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: REGISTRAR O EDITAR COMPRA A MESES */}
      {showModalMSI && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setShowModalMSI(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-modal-in cursor-default max-h-[92vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 pb-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 text-base">
                    {editingMSI ? 'Editar compra a meses' : 'Registrar compra a meses'}
                  </h3>
                  <span className="text-[11px] text-gray-400">Control de deuda diferida y mensualidades</span>
                </div>
              </div>
              <button onClick={() => setShowModalMSI(false)} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMSI} className="p-5 space-y-3.5 overflow-y-auto overflow-x-hidden flex-1 text-xs min-w-0">
              {/* Tarjeta de crédito utilizada */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Tarjeta de crédito utilizada *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {tarjetasData.tarjetas?.map((t) => {
                    const tNombre = t.nombre === 'Plata Card' ? 'Plata TDC' : t.nombre;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setMsiTarjetaId(t.id)}
                        className={`p-2 rounded-2xl border text-center transition-all ${
                          msiTarjetaId === t.id
                            ? 'border-[#173865] bg-blue-50/70 text-[#173865] font-black shadow-xs'
                            : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <span className="text-xs block">{tNombre}</span>
                        <span className="text-[10px] text-gray-400 block">Corte día {t.diaCorte}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Descripción de la compra (sin concepto) */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Descripción de la compra *
                </label>
                <input
                  type="text"
                  required
                  value={msiConcepto}
                  onChange={(e) => setMsiConcepto(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                />
              </div>

              {/* Categoría (sin paréntesis) */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Categoría
                </label>
                <PillSelect
                  value={msiCategoria}
                  onChange={(val) => setMsiCategoria(val)}
                  options={[
                    { value: 'Maquinaria y equipo', label: 'Maquinaria y equipo' },
                    { value: 'Compras generales', label: 'Compras generales' },
                    { value: 'Insumos', label: 'Insumos' },
                    { value: 'Otros', label: 'Otros' }
                  ]}
                />
              </div>

              {/* Modalidad de intereses: Con intereses o Sin intereses */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Modalidad de intereses
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-full text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => handleToggleIntereses(false)}
                    className={`py-2 px-3 rounded-full transition-all text-center ${
                      !msiConIntereses
                        ? 'bg-[#173865] text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                    }`}
                  >
                    Sin intereses
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleIntereses(true)}
                    className={`py-2 px-3 rounded-full transition-all text-center ${
                      msiConIntereses
                        ? 'bg-[#173865] text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                    }`}
                  >
                    Con intereses
                  </button>
                </div>
              </div>

              {/* Monto total y Plazo en meses (input libre) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Monto total de la compra ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={msiMontoTotal}
                    onChange={(e) => handleMontoBaseChange(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Plazo a meses *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      required
                      value={msiPlazoMeses}
                      onChange={(e) => handlePlazoChange(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-bold text-gray-800 dark:text-gray-100 pl-4 pr-16 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                    />
                    <span className="absolute right-3.5 top-2.5 text-xs font-semibold text-gray-400">
                      meses
                    </span>
                  </div>
                </div>
              </div>

              {/* Si es con intereses: Tasa e Intereses */}
              {msiConIntereses && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-bold text-amber-900 dark:text-amber-200 block mb-1">
                        Tasa de interés (%)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={msiTasaInteres}
                          onChange={(e) => handleTasaInteresChange(e.target.value)}
                          className="w-full bg-white dark:bg-gray-900 text-xs font-bold text-red-600 pl-4 pr-7 py-2 rounded-full border border-amber-300 focus:outline-none focus:ring-2 focus:ring-[#173865]"
                        />
                        <span className="absolute right-2.5 top-2 text-xs font-semibold text-gray-400">
                          %
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-amber-900 dark:text-amber-200 block mb-1">
                        Intereses adicionales ($) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={msiMontoIntereses}
                        onChange={(e) => handleInteresesChange(e.target.value)}
                        className="w-full bg-white dark:bg-gray-900 text-xs font-bold text-red-600 px-4 py-2 rounded-full border border-amber-300 focus:outline-none focus:ring-2 focus:ring-[#173865]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-amber-800 dark:text-amber-300 pt-1 border-t border-amber-200/60">
                    <span>Monto base: <strong>{formatMoney(parseFloat(msiMontoTotal) || 0)}</strong></span>
                    <span>Interés: <strong>+{formatMoney(parseFloat(msiMontoIntereses) || 0)}</strong></span>
                    <span>Total final: <strong>{formatMoney((parseFloat(msiMontoTotal) || 0) + (parseFloat(msiMontoIntereses) || 0))}</strong></span>
                  </div>
                </div>
              )}

              {/* Pago mensual y Meses pagados */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Pago mensual
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={msiMontoMensual}
                    onChange={(e) => setMsiMontoMensual(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-black text-[#173865] dark:text-blue-300 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Meses pagados a la fecha
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={msiPlazoMeses}
                    value={msiMesesPagados}
                    onChange={(e) => setMsiMesesPagados(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                  />
                </div>
              </div>

              {/* Fecha y notas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0 w-full">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Fecha de compra
                  </label>
                  <PillDatePicker
                    value={msiFechaInicio}
                    onChange={setMsiFechaInicio}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700"
                  />
                </div>

                <div className="min-w-0 w-full">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Notas u observaciones
                  </label>
                  <input
                    type="text"
                    value={msiNotas}
                    onChange={(e) => setMsiNotas(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                  />
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowModalMSI(false)}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingMSI}
                  className="px-6 py-2.5 bg-[#173865] hover:bg-blue-900 text-white text-xs font-bold rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50"
                >
                  {savingMSI ? 'Guardando...' : editingMSI ? 'Actualizar compra' : 'Guardar compra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURAR FECHAS DE CORTE Y PAGO */}
      {showModalTarjeta && editingTarjeta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setShowModalTarjeta(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-modal-in cursor-default" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 pb-3 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: cfgColor }}
                >
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">
                    Configurar {cfgNombre}
                  </h3>
                  <span className="text-[11px] text-gray-400">Días de corte y límites de pago</span>
                </div>
              </div>
              <button onClick={() => setShowModalTarjeta(false)} className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTarjeta} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">
                  Nombre de la tarjeta
                </label>
                <input
                  type="text"
                  required
                  value={cfgNombre}
                  onChange={(e) => setCfgNombre(e.target.value)}
                  className="w-full bg-gray-50 text-xs font-medium text-gray-800 px-4 py-2.5 rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#173865]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">
                    Día de corte (del 1 al 31) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    value={cfgDiaCorte}
                    onChange={(e) => setCfgDiaCorte(e.target.value)}
                    className="w-full bg-gray-50 text-xs font-bold text-gray-800 px-4 py-2.5 rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#173865]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">
                    Día límite de pago *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    value={cfgDiaPago}
                    onChange={(e) => setCfgDiaPago(e.target.value)}
                    className="w-full bg-gray-50 text-xs font-bold text-gray-800 px-4 py-2.5 rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#173865]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">
                  ¿Cuándo se paga respecto al corte?
                </label>
                <PillSelect
                  value={cfgOffset}
                  onChange={(val) => setCfgOffset(val)}
                  options={[
                    { value: '1', label: 'En el mes siguiente al corte (ej. Nu: corta 25 nov y paga 5 dic)' },
                    { value: '0', label: 'En el mismo mes del corte (ej. MP: corta 7 y paga 17)' }
                  ]}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModalTarjeta(false)}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingTarjeta}
                  className="px-6 py-2.5 bg-[#173865] hover:bg-blue-900 text-white text-xs font-bold rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50"
                >
                  {savingTarjeta ? 'Guardando...' : 'Guardar fechas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PAGAR TARJETA DE CRÉDITO */}
      {showModalPagar && tarjetaAPagar && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer"
          onClick={() => setShowModalPagar(false)}
        >
          <div 
            className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-modal-in cursor-default max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 pb-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div 
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white shadow-xs"
                  style={{ backgroundColor: tarjetaAPagar.color || '#173865' }}
                >
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 text-base">
                    Pagar {tarjetaAPagar.nombre === 'Plata Card' ? 'Plata TDC' : tarjetaAPagar.nombre}
                  </h3>
                  <span className="text-xs text-gray-400">
                    Registrar abono o liquidación con descuento en cuenta de débito
                  </span>
                </div>
              </div>
              <button 
                onClick={() => setShowModalPagar(false)} 
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleConfirmarPagoTarjeta} className="p-5 space-y-4 overflow-y-auto overflow-x-hidden flex-1 text-xs min-w-0">
              {/* Opciones rápidas de monto */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1.5">
                  Monto a pagar *
                </label>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTipoOpcionPago('MENSUALIDAD');
                      const comprasT = comprasMSI.filter(c => c.tarjetaId === tarjetaAPagar.id && c.estado !== 'LIQUIDADA' && c.mesesRestantes > 0);
                      const sum = comprasT.filter(c => comprasSeleccionadasPago[c.id]).reduce((s, c) => s + (c.montoMensual || 0), 0);
                      setMontoPago(sum > 0 ? sum.toFixed(2) : (tarjetaAPagar.totalMesMSI || 0).toFixed(2));
                    }}
                    className={`py-2 px-3 rounded-xl border text-center transition-all cursor-pointer ${
                      tipoOpcionPago === 'MENSUALIDAD'
                        ? 'border-[#173865] bg-blue-50/70 text-[#173865] font-black'
                        : 'border-gray-200 bg-white dark:bg-gray-800 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Mensualidad del mes</span>
                    <span className="text-sm font-black block">{formatMoney(tarjetaAPagar.totalMesMSI || 0)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTipoOpcionPago('TOTAL');
                      setMontoPago((tarjetaAPagar.deudaRestante || 0).toFixed(2));
                    }}
                    className={`py-2 px-3 rounded-xl border text-center transition-all cursor-pointer ${
                      tipoOpcionPago === 'TOTAL'
                        ? 'border-[#173865] bg-blue-50/70 text-[#173865] font-black'
                        : 'border-gray-200 bg-white dark:bg-gray-800 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Deuda total</span>
                    <span className="text-sm font-black block text-red-600">{formatMoney(tarjetaAPagar.deudaRestante || 0)}</span>
                  </button>
                </div>

                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-gray-400 font-bold">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={montoPago}
                    onChange={(e) => {
                      setMontoPago(e.target.value);
                      setTipoOpcionPago('OTRO');
                    }}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-sm font-black text-gray-800 dark:text-gray-100 pl-8 pr-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865]"
                  />
                </div>
              </div>

              {/* Desglose de compras a meses incluidas */}
              {comprasMSI.filter(c => c.tarjetaId === tarjetaAPagar.id && c.estado !== 'LIQUIDADA' && c.mesesRestantes > 0).length > 0 && (
                <div className="space-y-1.5 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-800">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">
                    Desglose de compras a abonar este mes
                  </span>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {comprasMSI
                      .filter(c => c.tarjetaId === tarjetaAPagar.id && c.estado !== 'LIQUIDADA' && c.mesesRestantes > 0)
                      .map((c) => {
                        const isChecked = Boolean(comprasSeleccionadasPago[c.id]);
                        return (
                          <div 
                            key={c.id} 
                            onClick={() => toggleCompraSeleccionada(c.id)}
                            className={`p-2 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                              isChecked 
                                ? 'bg-white dark:bg-gray-900 border-blue-200 shadow-2xs' 
                                : 'bg-gray-50/50 dark:bg-gray-800/30 border-transparent opacity-60'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}}
                                className="w-4 h-4 rounded text-[#173865] focus:ring-0 cursor-pointer pointer-events-none"
                              />
                              <div className="min-w-0">
                                <span className="font-bold text-gray-800 dark:text-gray-200 block truncate">{c.concepto}</span>
                                <span className="text-[10px] text-gray-400 block">{c.mesesPagados} de {c.plazoMeses} meses ({c.mesesRestantes} restantes)</span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-black text-[#173865] dark:text-blue-300 block">{formatMoney(c.montoMensual)}</span>
                              <span className="text-[10px] text-gray-400 block">Resta {formatMoney(c.saldoRestante)}</span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Selector de Quién paga y Cuenta Origen de Pago */}
              <div>
                <div className="mb-2.5">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    ¿Quién paga esta tarjeta? *
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100 dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setSocioPago('')}
                      className={`py-1.5 px-2 rounded-full transition-all text-center ${
                        !socioPago ? 'bg-[#173865] text-white shadow-xs' : 'text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      Mina
                    </button>
                    <button
                      type="button"
                      onClick={() => setSocioPago('NATHY')}
                      className={`py-1.5 px-2 rounded-full transition-all text-center ${
                        socioPago === 'NATHY' ? 'bg-pink-600 text-white shadow-xs' : 'text-pink-700 bg-pink-50/50 hover:bg-pink-100'
                      }`}
                    >
                      Nathy
                    </button>
                    <button
                      type="button"
                      onClick={() => setSocioPago('EMI')}
                      className={`py-1.5 px-2 rounded-full transition-all text-center ${
                        socioPago === 'EMI' ? 'bg-blue-600 text-white shadow-xs' : 'text-blue-700 bg-blue-50/50 hover:bg-blue-100'
                      }`}
                    >
                      Emi
                    </button>
                  </div>
                </div>

                {!socioPago && (
                <>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  ¿Con qué cuenta se paga? *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {['NU MINA', 'NU EMI', 'MERCADO PAGO', 'EFECTIVO'].map((cta) => {
                    const s = saldosCuentas[cta] || 0;
                    const isSelected = cuentaPago === cta;
                    return (
                      <button
                        key={cta}
                        type="button"
                        onClick={() => setCuentaPago(cta)}
                        className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#173865] bg-blue-50/70 text-[#173865] font-black shadow-xs'
                            : 'border-gray-200 bg-white dark:bg-gray-800 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <span className="text-xs block font-bold truncate">{cta}</span>
                        <span className="text-[10px] text-gray-400 block font-semibold">{formatMoney(s)}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Previsualización del Saldo Restante */}
                {(() => {
                  const saldoActual = saldosCuentas[cuentaPago] || 0;
                  const montoNum = parseFloat(montoPago) || 0;
                  const saldoFinal = saldoActual - montoNum;
                  const suficiente = saldoFinal >= 0;

                  return (
                    <div className="mt-2 p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-gray-400 block font-bold">Saldo en {cuentaPago}:</span>
                        <span className="font-bold text-gray-700 dark:text-gray-300">{formatMoney(saldoActual)}</span>
                      </div>
                      <div className="text-center font-bold text-gray-400">
                        <span>- {formatMoney(montoNum)}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-gray-400 block font-bold">Saldo tras pago:</span>
                        <span className={`font-black ${suficiente ? 'text-green-600' : 'text-red-600'}`}>
                          {formatMoney(saldoFinal)}
                        </span>
                      </div>
                    </div>
                  );
                })()}
                </>
                )}
              </div>

              {/* Fecha de pago y notas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0 w-full">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Fecha de pago
                  </label>
                  <PillDatePicker
                    value={fechaPago}
                    onChange={setFechaPago}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700"
                  />
                </div>

                <div className="min-w-0 w-full">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Nota o referencia (opcional)
                  </label>
                  <input
                    type="text"
                    value={notasPago}
                    onChange={(e) => setNotasPago(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                  />
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowModalPagar(false)}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPago || !(parseFloat(montoPago) > 0)}
                  className="px-6 py-2.5 bg-[#173865] hover:bg-blue-900 text-white text-xs font-bold rounded-full shadow-md transition-all active:scale-95 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {savingPago ? (
                    <span>Registrando pago...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Confirmar pago ({formatMoney(parseFloat(montoPago) || 0)})</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editingTdcTicket && (
        <ModalMovimientoCaja
          tipo="EGRESO"
          pedidos={pedidos}
          inventario={inventario}
          initialTdcTicket={editingTdcTicket}
          onClose={() => setEditingTdcTicket(null)}
          onRefreshData={async () => {
            await fetchData();
            if (onRefreshGlobal) await onRefreshGlobal();
          }}
        />
      )}
    </div>
  );
}
