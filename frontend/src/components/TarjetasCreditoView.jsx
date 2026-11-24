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
  ArrowRight, 
  Check,
  ShoppingBag,
  Wrench,
  Package,
  Layers,
  HelpCircle,
  Info
} from 'lucide-react';
import { api } from '../api';

export default function TarjetasCreditoView({ onOpenEgreso }) {
  const [tarjetasData, setTarjetasData] = useState({
    tarjetas: [],
    resumenGlobal: { totalDeudaMSI: 0, totalPagarEsteMesMSI: 0, alertas: [] }
  });
  const [comprasMSI, setComprasMSI] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modales
  const [showModalMSI, setShowModalMSI] = useState(false);
  const [editingMSI, setEditingMSI] = useState(null);
  const [showModalTarjeta, setShowModalTarjeta] = useState(false);
  const [editingTarjeta, setEditingTarjeta] = useState(null);

  // Form State Compra MSI
  const [msiTarjetaId, setMsiTarjetaId] = useState('NU TDC');
  const [msiConcepto, setMsiConcepto] = useState('');
  const [msiCategoria, setMsiCategoria] = useState('Maquinaria y Equipo');
  const [msiMontoTotal, setMsiMontoTotal] = useState('');
  const [msiPlazoMeses, setMsiPlazoMeses] = useState('12');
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

  // Filtro de Compras MSI
  const [filterTarjeta, setFilterTarjeta] = useState('TODAS');
  const [filterEstado, setFilterEstado] = useState('ACTIVA'); // 'TODAS' | 'ACTIVA' | 'LIQUIDADA'

  const formatMoney = (val) => `$${(val || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tRes, mRes] = await Promise.all([
        api.getTarjetas(),
        api.getComprasMSI()
      ]);
      setTarjetasData(tRes);
      setComprasMSI(mRes);
    } catch (err) {
      console.error('Error al cargar datos de tarjetas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Cálculo automático de mensualidad
  const handleMontoTotalChange = (val, plazo) => {
    setMsiMontoTotal(val);
    const total = parseFloat(val) || 0;
    const p = parseInt(plazo || msiPlazoMeses) || 1;
    if (total > 0 && p > 0) {
      setMsiMontoMensual((total / p).toFixed(2));
    } else {
      setMsiMontoMensual('');
    }
  };

  const handlePlazoChange = (p) => {
    setMsiPlazoMeses(p);
    const total = parseFloat(msiMontoTotal) || 0;
    const pl = parseInt(p) || 1;
    if (total > 0 && pl > 0) {
      setMsiMontoMensual((total / pl).toFixed(2));
    }
  };

  // Abrir modal MSI
  const openModalMSI = (item = null) => {
    if (item) {
      setEditingMSI(item);
      setMsiTarjetaId(item.tarjetaId);
      setMsiConcepto(item.concepto);
      setMsiCategoria(item.categoria || 'Maquinaria y Equipo');
      setMsiMontoTotal(item.montoTotal);
      setMsiPlazoMeses(String(item.plazoMeses || 12));
      setMsiMontoMensual(item.montoMensual);
      setMsiMesesPagados(String(item.mesesPagados || 0));
      setMsiFechaInicio(item.fechaInicio || new Date().toISOString().split('T')[0]);
      setMsiNotas(item.notas || '');
    } else {
      setEditingMSI(null);
      setMsiTarjetaId(tarjetasData.tarjetas[0]?.id || 'NU TDC');
      setMsiConcepto('');
      setMsiCategoria('Maquinaria y Equipo');
      setMsiMontoTotal('');
      setMsiPlazoMeses('12');
      setMsiMontoMensual('');
      setMsiMesesPagados('0');
      setMsiFechaInicio(new Date().toISOString().split('T')[0]);
      setMsiNotas('');
    }
    setShowModalMSI(true);
  };

  // Guardar Compra MSI
  const handleSaveMSI = async (e) => {
    e.preventDefault();
    if (!msiConcepto.trim() || !msiMontoTotal) return;

    setSavingMSI(true);
    try {
      const total = parseFloat(msiMontoTotal) || 0;
      const plazo = parseInt(msiPlazoMeses) || 1;
      const mensual = parseFloat(msiMontoMensual) || round(total / plazo, 2);

      await api.saveCompraMSI({
        id: editingMSI ? editingMSI.id : null,
        tarjetaId: msiTarjetaId,
        concepto: msiConcepto.trim(),
        categoria: msiCategoria,
        montoTotal: total,
        plazoMeses: plazo,
        montoMensual: mensual,
        mesesPagados: parseInt(msiMesesPagados) || 0,
        fechaInicio: msiFechaInicio,
        estado: (parseInt(msiMesesPagados) || 0) >= plazo ? 'LIQUIDADA' : 'ACTIVA',
        notas: msiNotas.trim()
      });
      setShowModalMSI(false);
      await fetchData();
    } catch (err) {
      alert('Error al guardar compra a MSI: ' + (err.message || ''));
    } finally {
      setSavingMSI(false);
    }
  };

  // Abonar un mes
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

  // Eliminar Compra MSI
  const handleDeleteMSI = async (id, concepto) => {
    if (window.confirm(`¿Estás seguro de eliminar el registro de compra a MSI "${concepto}"?`)) {
      try {
        await api.deleteCompraMSI(id);
        await fetchData();
      } catch (err) {
        alert('Error al eliminar compra: ' + (err.message || ''));
      }
    }
  };

  // Abrir modal configurar tarjeta
  const openModalTarjeta = (t) => {
    setEditingTarjeta(t);
    setCfgId(t.id);
    setCfgNombre(t.nombre);
    setCfgBanco(t.banco || '');
    setCfgDiaCorte(String(t.diaCorte));
    setCfgDiaPago(String(t.diaPago));
    setCfgOffset(String(t.offsetPagoMes));
    setCfgColor(t.color || '#173865');
    setShowModalTarjeta(true);
  };

  // Guardar Tarjeta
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

  // Filtrado de Compras MSI
  const filteredCompras = comprasMSI.filter((c) => {
    const matchT = filterTarjeta === 'TODAS' || c.tarjetaId === filterTarjeta;
    const matchE = filterEstado === 'TODAS' || c.estado === filterEstado;
    return matchT && matchE;
  });

  return (
    <div className="space-y-6">
      {/* Alerta Destacada Si Hay Pagos Próximos */}
      {tarjetasData.resumenGlobal?.alertas?.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-3xl shadow-sm space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">
                ¡Atención! Pagos Próximos de Tarjetas de Crédito
              </h4>
              <p className="text-[11px] text-amber-700">
                Tienes tarjetas con fecha límite de pago cercana. Revisa los montos a liquidar para evitar recargos o cortes:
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
                    <span className="font-bold text-xs text-gray-900">{alerta.tarjetaNombre}</span>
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

      {/* Global Metrics Row (Deuda MSI, Pago Mes, Tarjetas) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {/* Total Deuda MSI */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-3xl shadow-sm hover:shadow-md hover:border-red-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
            Deuda Restante en MSI (Total)
          </span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-red-600">
              {formatMoney(tarjetasData.resumenGlobal?.totalDeudaMSI || 0)}
            </span>
            <div className="w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <span className="text-[11px] text-gray-400 block mt-1">
            Saldo insoluto diferido en compras activas
          </span>
        </div>

        {/* Total Pago Este Mes */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-3xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
            Compromiso a Pagar Este Mes
          </span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-[#173865] dark:text-blue-300">
              {formatMoney(tarjetasData.resumenGlobal?.totalPagarEsteMesMSI || 0)}
            </span>
            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <span className="text-[11px] text-gray-400 block mt-1">
            Suma de mensualidades fijas del corte actual
          </span>
        </div>

        {/* Tarjetas Monitoreadas */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-3xl shadow-sm hover:shadow-md hover:border-green-200 transition-all">
          <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
            Tarjetas Administradas
          </span>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100">
              {tarjetasData.tarjetas?.length || 0}
            </span>
            <div className="w-9 h-9 rounded-full bg-green-50 text-green-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            {tarjetasData.tarjetas?.map((t) => (
              <span 
                key={t.id} 
                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: `${t.color}15`, color: t.color }}
              >
                {t.nombre}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* SECCIÓN 1: TARJETAS DE CRÉDITO Y ASESOR FINANCIERO DE COMPRAS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#173865]" />
              <span>Tarjetas de Crédito y Asesor Inteligente de Compras</span>
            </h3>
            <p className="text-xs text-gray-400">
              Conoce tus fechas de corte y límites de pago para maximizar tu financiamiento y evitar descapitalizarte.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tarjetasData.tarjetas?.map((tarjeta) => {
            const isUrgente = tarjeta.estadoAlerta === 'URGENTE' || tarjeta.estadoAlerta === 'HOY';
            const isProximo = tarjeta.estadoAlerta === 'PROXIMO';

            return (
              <div 
                key={tarjeta.id}
                className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3"
              >
                {/* Header de la tarjeta */}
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
                        <h4 className="font-bold text-xs text-gray-900 dark:text-gray-100">{tarjeta.nombre}</h4>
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

                  {/* Fechas de Corte y Pago */}
                  <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 bg-gray-50/80 dark:bg-gray-800/80 rounded-2xl text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-gray-400 block">Día de Corte</span>
                      <span className="font-black text-gray-800 dark:text-gray-200">
                        Día {tarjeta.diaCorte}
                      </span>
                      <span className="text-[10px] text-gray-500 block">
                        Próx: {new Date(tarjeta.proximoCorte).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })} ({tarjeta.diasParaCorte}d)
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-gray-400 block">Fecha Límite Pago</span>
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

                  {/* Resumen de Deuda y Mensualidad */}
                  <div className="flex items-center justify-between mt-3 px-1">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Pago Mes (MSI)</span>
                      <span className="text-sm font-black text-gray-900 dark:text-gray-100">
                        {formatMoney(tarjeta.totalMesMSI)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Deuda Restante</span>
                      <span className="text-sm font-black text-red-600">
                        {formatMoney(tarjeta.deudaRestante)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Asesor Financiero / Semáforo de Compra Inteligente */}
                <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 rounded-2xl text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[#173865] dark:text-blue-300 font-bold text-[11px]">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Asesor de Compra Mina</span>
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

      {/* SECCIÓN 2: COMPRAS A MESES SIN INTERESES (MSI) */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm space-y-4 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#173865]" />
              <span>Registro de Compras a Meses Sin Intereses (MSI)</span>
            </h3>
            <p className="text-xs text-gray-400">
              Insumos, herramientas y maquinaria diferidos a pagos fijos mensuales.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filtro por Tarjeta */}
            <select
              value={filterTarjeta}
              onChange={(e) => setFilterTarjeta(e.target.value)}
              className="select-pill bg-gray-50 dark:bg-gray-800 text-xs font-semibold px-3 py-1.5 border border-gray-200 dark:border-gray-700"
            >
              <option value="TODAS">Todas las tarjetas</option>
              {tarjetasData.tarjetas?.map((t) => (
                <option key={t.id} value={t.id}>{t.nombre}</option>
              ))}
            </select>

            {/* Filtro por Estado */}
            <select
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value)}
              className="select-pill bg-gray-50 dark:bg-gray-800 text-xs font-semibold px-3 py-1.5 border border-gray-200 dark:border-gray-700"
            >
              <option value="ACTIVA">Solo Activas</option>
              <option value="LIQUIDADA">Liquidadas</option>
              <option value="TODAS">Todas</option>
            </select>

            {/* Botón Nueva Compra */}
            <button
              onClick={() => openModalMSI()}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#173865] hover:bg-blue-900 text-white text-xs font-bold rounded-full shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Registrar Compra a MSI</span>
            </button>
          </div>
        </div>

        {/* Tabla de Compras MSI */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[850px]">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100 dark:border-gray-800 text-[10px] uppercase font-bold tracking-wider">
                <th className="py-2.5 px-3">Concepto / Compra</th>
                <th className="py-2.5 px-2 text-center">Tarjeta</th>
                <th className="py-2.5 px-2 text-center">Categoría</th>
                <th className="py-2.5 px-2 text-center">Monto Total</th>
                <th className="py-2.5 px-2 text-center">Mensualidad</th>
                <th className="py-2.5 px-3 text-center min-w-[150px]">Progreso de Pago</th>
                <th className="py-2.5 px-2 text-right">Saldo Restante</th>
                <th className="py-2.5 px-2 text-center">Estado</th>
                <th className="py-2.5 px-2 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {filteredCompras.length > 0 ? (
                filteredCompras.map((compra) => {
                  const pct = Math.min(100, Math.round((compra.mesesPagados / compra.plazoMeses) * 100));
                  const isFinished = compra.estado === 'LIQUIDADA' || compra.mesesRestantes === 0;

                  return (
                    <tr key={compra.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-gray-900 dark:text-gray-100 text-xs">
                          {compra.concepto}
                        </div>
                        {compra.notas && (
                          <span className="text-[10px] text-gray-400 block mt-0.5">{compra.notas}</span>
                        )}
                        <span className="text-[10px] text-gray-400 block">
                          Inicio: {new Date(compra.fechaInicio).toLocaleDateString('es-MX')}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center">
                        <span 
                          className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                          style={{ backgroundColor: `${compra.tarjetaColor}15`, color: compra.tarjetaColor }}
                        >
                          {compra.tarjetaNombre}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                          {compra.categoria || 'Equipo'}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center font-bold text-gray-800 dark:text-gray-200">
                        {formatMoney(compra.montoTotal)}
                      </td>

                      <td className="py-3 px-2 text-center font-black text-[#173865] dark:text-blue-300">
                        {formatMoney(compra.montoMensual)}
                      </td>

                      <td className="py-3 px-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-gray-500 font-semibold">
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

                      <td className="py-3 px-2 text-right font-black text-red-600">
                        {formatMoney(compra.saldoRestante)}
                      </td>

                      <td className="py-3 px-2 text-center">
                        {isFinished ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">
                            Liquidada
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#173865] border border-blue-200">
                            Activa ({compra.mesesRestantes}m)
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-2 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {!isFinished && (
                            <button
                              type="button"
                              onClick={() => handleAbonarMes(compra.id, compra.concepto)}
                              className="px-2 py-1 bg-green-50 hover:bg-green-100 text-green-700 font-bold rounded-full text-[10px] flex items-center gap-1 transition-colors"
                              title="Registrar pago de 1 mensualidad"
                            >
                              <Check className="w-3 h-3" />
                              <span>Abonar Mes</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openModalMSI(compra)}
                            className="w-7 h-7 rounded-full bg-blue-50 hover:bg-blue-100 text-[#173865] flex items-center justify-center transition-colors"
                            title="Editar compra"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMSI(compra.id, compra.concepto)}
                            className="w-7 h-7 rounded-full bg-red-50 hover:bg-red-100 text-red-500 flex items-center justify-center transition-colors"
                            title="Eliminar compra"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-400">
                    <Clock className="w-8 h-8 mx-auto text-gray-300 mb-1.5" />
                    <p className="text-xs font-bold text-gray-500">No hay compras a meses registradas</p>
                    <p className="text-[11px] mt-0.5">Registra compras de equipo o insumos a MSI para monitorear mensualidades y saldos restantes.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: REGISTRAR / EDITAR COMPRA A MSI */}
      {showModalMSI && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setShowModalMSI(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-modal-in cursor-default max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 pb-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 text-base">
                    {editingMSI ? 'Editar Compra a MSI' : 'Registrar Compra a Meses Sin Intereses'}
                  </h3>
                  <span className="text-[11px] text-gray-400">Control de deuda diferida y mensualidades</span>
                </div>
              </div>
              <button onClick={() => setShowModalMSI(false)} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMSI} className="p-5 space-y-3.5 overflow-y-auto flex-1 text-xs">
              {/* Tarjeta de Origen */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Tarjeta de Crédito Utilizada *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {tarjetasData.tarjetas?.map((t) => (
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
                      <span className="text-xs block">{t.nombre}</span>
                      <span className="text-[10px] text-gray-400 block">Corte día {t.diaCorte}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Concepto */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Concepto / Descripción de la Compra *
                </label>
                <input
                  type="text"
                  required
                  value={msiConcepto}
                  onChange={(e) => setMsiConcepto(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                />
              </div>

              {/* Categoría */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Categoría
                </label>
                <select
                  value={msiCategoria}
                  onChange={(e) => setMsiCategoria(e.target.value)}
                  className="select-pill w-full bg-gray-50 dark:bg-gray-800 text-xs font-semibold px-4 py-2.5 border border-gray-200 dark:border-gray-700"
                >
                  <option value="Maquinaria y Equipo">Maquinaria y Equipo (Herramientas, Planchas, Máquinas)</option>
                  <option value="Insumos">Insumos (Tintas, Viniles, Lonas a mayoreo)</option>
                  <option value="Compras">Compras Generales (Sudaderas, Vasos, Muestras)</option>
                  <option value="Otros">Otros</option>
                </select>
              </div>

              {/* Monto Total y Plazo */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Monto Total de la Compra ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={msiMontoTotal}
                    onChange={(e) => handleMontoTotalChange(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Plazo a Meses *
                  </label>
                  <select
                    value={msiPlazoMeses}
                    onChange={(e) => handlePlazoChange(e.target.value)}
                    className="select-pill w-full bg-gray-50 dark:bg-gray-800 text-xs font-semibold px-4 py-2.5 border border-gray-200 dark:border-gray-700"
                  >
                    <option value="3">3 Meses Sin Intereses</option>
                    <option value="6">6 Meses Sin Intereses</option>
                    <option value="9">9 Meses Sin Intereses</option>
                    <option value="12">12 Meses Sin Intereses</option>
                    <option value="18">18 Meses Sin Intereses</option>
                    <option value="24">24 Meses Sin Intereses</option>
                  </select>
                </div>
              </div>

              {/* Mensualidad Calculada y Meses Pagados */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Pago Mensual ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={msiMontoMensual}
                    onChange={(e) => setMsiMontoMensual(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-bold text-[#173865] dark:text-blue-300 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Meses Pagados a la Fecha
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

              {/* Fecha de Inicio y Notas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Fecha de Compra
                  </label>
                  <input
                    type="date"
                    value={msiFechaInicio}
                    onChange={(e) => setMsiFechaInicio(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Notas u Observaciones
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
                  {savingMSI ? 'Guardando...' : editingMSI ? 'Actualizar Compra' : 'Guardar Compra a MSI'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURAR FECHAS DE CORTE Y PAGO DE TARJETA */}
      {showModalTarjeta && editingTarjeta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setShowModalTarjeta(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-modal-in cursor-default" onClick={(e) => e.stopPropagation()}>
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
                  Nombre de la Tarjeta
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
                    Día de Corte (del 1 al 31) *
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
                    Día Límite de Pago *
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
                <select
                  value={cfgOffset}
                  onChange={(e) => setCfgOffset(e.target.value)}
                  className="select-pill w-full bg-gray-50 text-xs font-semibold px-4 py-2.5 border border-gray-200"
                >
                  <option value="1">En el mes siguiente al corte (ej. Nu: corta 25 nov y paga 5 dic)</option>
                  <option value="0">En el mismo mes del corte (ej. MP: corta 7 y paga 17)</option>
                </select>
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
                  {savingTarjeta ? 'Guardando...' : 'Guardar Fechas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
