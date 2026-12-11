import React, { useState } from 'react';
import { 
  Boxes, 
  Search, 
  Plus, 
  AlertTriangle, 
  Trash2, 
  Edit3, 
  DollarSign, 
  CheckCircle2, 
  ChevronDown, 
  ChevronRight, 
  Clock, 
  X, 
  ShoppingBag, 
  Wrench, 
  Package, 
  Info, 
  CreditCard, 
  Sparkles, 
  Check,
  Cpu 
} from 'lucide-react';
import PillSelect from '../components/PillSelect';
import PillDatePicker from '../components/PillDatePicker';

export default function InventarioView({ 
  inventario = [], 
  onSaveInsumo, 
  onDeleteInsumo,
  onAgregarStock
}) {
  const [activeTab, setActiveTab] = useState('insumos'); // 'insumos' | 'compras' | 'maquinaria'
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMes, setFilterMes] = useState('TODOS');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [expandedItemId, setExpandedItemId] = useState(null);

  // Modal para agregar stock a insumo existente
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockItem, setStockItem] = useState(null);
  const [stockCant, setStockCant] = useState('');
  const [stockPrecio, setStockPrecio] = useState('');
  const getLocalTodayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const [stockFecha, setStockFecha] = useState(getLocalTodayISO);
  const [stockProveedor, setStockProveedor] = useState('');
  const [stockMetodoPago, setStockMetodoPago] = useState('EFECTIVO');
  const [stockSocioReembolso, setStockSocioReembolso] = useState('');
  const [stockNotas, setStockNotas] = useState('');
  const [stockLoading, setStockLoading] = useState(false);

  const openStockModal = (item) => {
    setStockItem(item);
    setStockCant('');
    setStockPrecio(item.precio !== undefined ? String(item.precio) : '');
    setStockFecha(new Date().toISOString().split('T')[0]);
    setStockProveedor(item.proveedor || '');
    setStockMetodoPago('EFECTIVO');
    setStockSocioReembolso('');
    setStockNotas('');
    setShowStockModal(true);
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    if (!stockItem || !stockCant || parseFloat(stockCant) <= 0) return;
    setStockLoading(true);
    try {
      if (onAgregarStock) {
        await onAgregarStock(stockItem.id, {
          cant: parseFloat(stockCant),
          precio: stockPrecio ? parseFloat(String(stockPrecio).replace(/,/g, '')) : null,
          fecha: stockFecha || new Date().toISOString().split('T')[0],
          proveedor: stockProveedor.trim(),
          metodoPago: stockMetodoPago,
          socioReembolso: stockSocioReembolso,
          notas: stockNotas.trim()
        });
      }
      setShowStockModal(false);
      setExpandedItemId(stockItem.id);
    } catch (err) {
      alert(err.message || 'Error al agregar stock');
    } finally {
      setStockLoading(false);
    }
  };

  const cleanMotivo = (motivo) => {
    if (!motivo) return 'Consumo en pedido';
    return motivo.replace(/\s*\(([^)]+)\)/g, ': $1');
  };

  const MESES_OPCIONES = [
    { value: 'TODOS', label: 'Todos los meses' },
    { value: '0', label: 'Enero' },
    { value: '1', label: 'Febrero' },
    { value: '2', label: 'Marzo' },
    { value: '3', label: 'Abril' },
    { value: '4', label: 'Mayo' },
    { value: '5', label: 'Junio' },
    { value: '6', label: 'Julio' },
    { value: '7', label: 'Agosto' },
    { value: '8', label: 'Septiembre' },
    { value: '9', label: 'Octubre' },
    { value: '10', label: 'Noviembre' },
    { value: '11', label: 'Diciembre' }
  ];

  const getItemMonth = (item) => {
    const raw = item.fechaAdquisicion || item.fecha || item.fechaCreacion;
    if (!raw) return null;
    const d = new Date(raw.includes('T') ? raw : `${raw}T00:00:00`);
    if (isNaN(d.getTime())) return null;
    return d.getMonth();
  };

  const isMesSelected = filterMes !== 'TODOS';
  const targetMesNum = isMesSelected ? parseInt(filterMes, 10) : null;
  const nombreMesSeleccionado = isMesSelected ? (MESES_OPCIONES.find(m => m.value === filterMes)?.label || '') : '';

  // Form State
  const [formTipo, setFormTipo] = useState('INSUMO');
  const [nombre, setNombre] = useState('');
  const [detalle, setDetalle] = useState('');
  const [categoria, setCategoria] = useState('Insumos');
  const [proveedor, setProveedor] = useState('');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('');
  const [alerta, setAlerta] = useState('5');
  const [estado, setEstado] = useState('Operativo');
  const [fechaAdquisicion, setFechaAdquisicion] = useState(() => new Date().toISOString().split('T')[0]);
  const [notas, setNotas] = useState('');
  const [loading, setLoading] = useState(false);

  const formatPrecioMX = (val) => {
    if (val === '' || val === null || val === undefined) return '';
    const num = parseFloat(String(val).replace(/,/g, ''));
    if (isNaN(num)) return String(val);
    return num.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  };

  const handlePrecioChange = (e) => {
    const raw = e.target.value;
    const clean = raw.replace(/[^0-9.]/g, '');
    const parts = clean.split('.');
    const sanitized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : clean;
    setPrecio(sanitized);
  };

  const handlePrecioBlur = () => {
    if (precio !== '') {
      setPrecio(formatPrecioMX(precio));
    }
  };

  const handlePrecioFocus = () => {
    if (precio) {
      setPrecio(String(precio).replace(/,/g, ''));
    }
  };

  // Campos de pago y vinculación con Tarjetas / MSI
  const METODOS_PAGO_OPCIONES = [
    { value: 'EFECTIVO', label: 'Efectivo' },
    { value: 'NU MINA', label: 'Nu Mina' },
    { value: 'NU EMI', label: 'Nu Emi' },
    { value: 'NU TDC', label: 'Nu TDC' },
    { value: 'PLATA TDC', label: 'Plata TDC' },
    { value: 'MERCADO PAGO', label: 'Mercado Pago TDC' }
  ];

  const normalizeMetodoPago = (val) => {
    if (!val) return 'EFECTIVO';
    const u = String(val).toUpperCase().trim();
    if (u.includes('PLATA')) return 'PLATA TDC';
    if (u.includes('NU TDC') || u.includes('TDC NU')) return 'NU TDC';
    if (u.includes('MERCADO PAGO') || u.includes('MP')) return 'MERCADO PAGO';
    if (u.includes('MINA')) return 'NU MINA';
    if (u.includes('EMI')) return 'NU EMI';
    if (u.includes('EFECTIVO') || u.includes('CASH')) return 'EFECTIVO';
    return u;
  };

  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [socioReembolso, setSocioReembolso] = useState('');
  const [tipoPago, setTipoPago] = useState('CONTADO'); // 'CONTADO' | 'MESES'
  const [conIntereses, setConIntereses] = useState(false);
  const [plazoMeses, setPlazoMeses] = useState('12');
  const [montoIntereses, setMontoIntereses] = useState('');
  const [tasaInteres, setTasaInteres] = useState('');

  // Normalizar y clasificar items
  const insumosList = inventario.filter(i => (!i.tipo || i.tipo.toUpperCase() === 'INSUMO'));
  const comprasList = inventario.filter(i => i.tipo && i.tipo.toUpperCase() === 'COMPRA');
  const herramientasList = inventario.filter(i => i.tipo && i.tipo.toUpperCase() === 'MAQUINARIA');

  // Filtrado por mes
  const insumosFiltradosMes = isMesSelected 
    ? insumosList.filter(i => getItemMonth(i) === targetMesNum)
    : insumosList;
  const comprasFiltradasMes = isMesSelected 
    ? comprasList.filter(i => getItemMonth(i) === targetMesNum)
    : comprasList;
  const herramientasFiltradasMes = isMesSelected 
    ? herramientasList.filter(i => getItemMonth(i) === targetMesNum)
    : herramientasList;

  // Items para la pestaña actual
  const currentItems = activeTab === 'insumos' 
    ? insumosFiltradosMes 
    : activeTab === 'compras' 
      ? comprasFiltradasMes 
      : herramientasFiltradasMes;

  // Filtrado por buscador y orden (más reciente primero en Compras y Herramientas)
  const filtered = currentItems
    .filter((i) => {
      const q = searchTerm.toLowerCase();
      return (
        (i.nombre || '').toLowerCase().includes(q) ||
        (i.proveedor || '').toLowerCase().includes(q) ||
        (i.categoria || '').toLowerCase().includes(q) ||
        (i.notas || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (activeTab === 'compras' || activeTab === 'maquinaria') {
        const fa = a.fechaAdquisicion || '';
        const fb = b.fechaAdquisicion || '';
        if (fb !== fa) return fb.localeCompare(fa);
        return (b.id || 0) - (a.id || 0);
      }
      return 0;
    });

  const formatMoney = (val) => { const n = Number(val) || 0; const dec = Math.abs(n % 1) > 0.001; return `$${n.toLocaleString('es-MX', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 })}`; };

  // Métricas dinámicas (totales globales si no hay mes seleccionado, o solo del mes seleccionado)
  const insumosCount = isMesSelected ? insumosFiltradosMes.length : insumosList.length;
  const insumosLowStock = insumosList.filter(i => (i.stock || 0) <= (i.alerta || 5)).length;
  const insumosStockMes = insumosFiltradosMes.reduce((acc, i) => acc + (parseFloat(i.stock) || 0), 0);
  const insumosTotalValue = (isMesSelected ? insumosFiltradosMes : insumosList)
    .reduce((acc, i) => acc + ((parseFloat(i.stock) || 0) * (parseFloat(i.precio) || 0)), 0);
  const insumosValoracionTotal = (isMesSelected ? insumosFiltradosMes : insumosList)
    .reduce((acc, i) => acc + (parseFloat(i.inversionHistorica) || ((parseFloat(i.stock) || 0) * (parseFloat(i.precio) || 0))), 0);

  const comprasCount = isMesSelected ? comprasFiltradasMes.length : comprasList.length;
  const comprasTotalStock = (isMesSelected ? comprasFiltradasMes : comprasList)
    .reduce((acc, i) => acc + (parseFloat(i.stock) || 0), 0);
  const comprasTotalValue = (isMesSelected ? comprasFiltradasMes : comprasList)
    .reduce((acc, i) => acc + ((parseFloat(i.stock) || 0) * (parseFloat(i.precio) || 0)), 0);

  const herramientasListToCalc = isMesSelected ? herramientasFiltradasMes : herramientasList;
  const herramientasSoloCount = herramientasListToCalc.filter(i => {
    const cat = (i.categoria || '').toLowerCase().trim();
    return cat === 'herramienta' || cat === 'herramientas' || (!cat.includes('equipo') && !cat.includes('maquinaria') && cat.includes('herramienta'));
  }).length;
  const equiposSoloCount = herramientasListToCalc.filter(i => {
    const cat = (i.categoria || '').toLowerCase().trim();
    return cat === 'equipo' || cat === 'equipos' || cat.includes('equipo') || cat.includes('maquinaria');
  }).length;
  const herramientasTotalValue = herramientasListToCalc
    .reduce((acc, i) => acc + ((parseFloat(i.stock) || 1) * (parseFloat(i.precio) || 0)), 0);

  const openAddModal = (item = null, defaultTipo = null) => {
    if (item) {
      setEditingItem(item);
      const t = item.tipo ? item.tipo.toUpperCase() : 'INSUMO';
      setFormTipo(t);
      setNombre(item.nombre || '');
      setDetalle(item.detalle || '');
      setCategoria(item.categoria || (t === 'MAQUINARIA' ? 'Herramienta' : t === 'COMPRA' ? 'Compras generales' : 'Insumos'));
      setProveedor(item.proveedor || '');
      const initTotal = (t === 'INSUMO' || t === 'COMPRA')
        ? (parseFloat(item.precio) || 0) * Math.max(1, parseFloat(item.stock) || 1)
        : (parseFloat(item.precio) || 0);
      setPrecio(item.precio !== undefined ? formatPrecioMX(initTotal) : '');
      setStock(item.stock !== undefined ? item.stock : '');
      setAlerta(item.alerta !== undefined ? item.alerta : '5');
      setEstado(item.estado || 'Operativo');
      setFechaAdquisicion(item.fechaAdquisicion || new Date().toISOString().split('T')[0]);
      setNotas(item.notas || '');
      setMetodoPago(normalizeMetodoPago(item.metodoPago));
      setTipoPago(item.tipoPago || 'CONTADO');
      setConIntereses(Boolean(item.conIntereses));
      setPlazoMeses(String(item.plazoMeses || 12));
      const mInteres = item.montoIntereses ? String(item.montoIntereses) : '';
      setMontoIntereses(mInteres);
      if (mInteres && item.precio) {
        setTasaInteres(((parseFloat(mInteres) / (parseFloat(String(item.precio).replace(/,/g, '')) || 1)) * 100).toFixed(1));
      } else {
        setTasaInteres('');
      }
    } else {
      const targetTipo = defaultTipo 
        ? defaultTipo.toUpperCase() 
        : activeTab === 'compras' 
          ? 'COMPRA' 
          : activeTab === 'maquinaria' 
            ? 'MAQUINARIA' 
            : 'INSUMO';
      setEditingItem(null);
      setFormTipo(targetTipo);
      setNombre('');
      setDetalle('');
      setCategoria(targetTipo === 'MAQUINARIA' ? 'Herramienta' : targetTipo === 'COMPRA' ? 'Compras generales' : 'Insumos');
      setProveedor('');
      setPrecio('');
      setStock(targetTipo === 'MAQUINARIA' ? '1' : '');
      setAlerta('5');
      setEstado('Operativo');
      setFechaAdquisicion(getLocalTodayISO());
      setNotas('');
      setMetodoPago('EFECTIVO');
      setSocioReembolso('');
      setTipoPago('CONTADO');
      setConIntereses(false);
      setPlazoMeses('12');
      setMontoIntereses('');
      setTasaInteres('');
    }
    setShowAddModal(true);
  };

  const isTDC = ['NU TDC', 'PLATA TDC', 'MERCADO PAGO'].includes(metodoPago);

  const getCleanPrecioNum = () => parseFloat(String(precio).replace(/,/g, '')) || 0;

  const handleTasaInteresChange = (val) => {
    setTasaInteres(val);
    const p = getCleanPrecioNum();
    if (p > 0 && val !== '') {
      const t = parseFloat(val) || 0;
      setMontoIntereses(((p * t) / 100).toFixed(2));
    } else if (val === '') {
      setMontoIntereses('');
    }
  };

  const handleMontoInteresesChange = (val) => {
    setMontoIntereses(val);
    const p = getCleanPrecioNum();
    if (p > 0 && val !== '') {
      const m = parseFloat(val) || 0;
      setTasaInteres(((m / p) * 100).toFixed(1));
    } else if (val === '') {
      setTasaInteres('');
    }
  };

  // Cálculo de mensualidad estimada en tiempo real
  const calcPrecioBase = getCleanPrecioNum();
  const calcInteres = conIntereses ? (parseFloat(montoIntereses) || 0) : 0;
  const calcTotalFinal = calcPrecioBase + calcInteres;
  const calcPlazoNum = Math.max(1, parseInt(plazoMeses) || 1);
  const calcPagoMensual = calcPlazoNum > 0 ? (calcTotalFinal / calcPlazoNum).toFixed(2) : '0.00';

  const handleSave = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    setLoading(true);
    try {
      const stockNum = parseFloat(stock) || (formTipo === 'COMPRA' ? 1 : 0);
      const precioIngresado = getCleanPrecioNum();
      const precioUnitarioFinal = (formTipo === 'INSUMO' || formTipo === 'COMPRA') && stockNum > 0
        ? Number((precioIngresado / stockNum).toFixed(2))
        : precioIngresado;

      await onSaveInsumo({
        id: editingItem ? editingItem.id : null,
        nombre: nombre.trim(),
        detalle: detalle.trim(),
        tipo: formTipo,
        categoria: formTipo === 'INSUMO' ? 'Insumos' : formTipo === 'COMPRA' ? 'Compras generales' : (categoria.trim() || 'Herramienta'),
        proveedor: proveedor.trim() || 'Propio',
        precio: precioUnitarioFinal,
        stock: stockNum,
        alerta: formTipo === 'INSUMO' ? (parseFloat(alerta) || 5) : 0,
        estado: estado || 'Operativo',
        fechaAdquisicion: fechaAdquisicion || new Date().toISOString().split('T')[0],
        notas: notas.trim(),
        metodoPago: metodoPago,
        socioReembolso: socioReembolso,
        tipoPago: isTDC ? tipoPago : 'CONTADO',
        plazoMeses: (isTDC && tipoPago === 'MESES') ? calcPlazoNum : 0,
        conIntereses: (isTDC && tipoPago === 'MESES') ? conIntereses : false,
        montoIntereses: (isTDC && tipoPago === 'MESES' && conIntereses) ? calcInteres : 0,
        tarjetaId: isTDC ? metodoPago : ''
      });
      setShowAddModal(false);
    } catch (err) {
      alert(err.message || 'Error al guardar item en inventario');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Selector de pestañas en pastillas: Insumo | Compras | Herramientas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-1.5 rounded-2xl shadow-sm flex flex-col sm:flex-row gap-1.5 w-full sm:w-max">
          <button
            type="button"
            onClick={() => setActiveTab('insumos')}
            className={`flex items-center justify-between sm:justify-start gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-bold transition-all w-full sm:w-auto ${
              activeTab === 'insumos'
                ? 'bg-[#173865] text-white shadow-md'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <Boxes className="w-3.5 h-3.5" />
              <span>Insumo</span>
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] ${
              activeTab === 'insumos' ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
            }`}>
              {insumosList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('compras')}
            className={`flex items-center justify-between sm:justify-start gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-bold transition-all w-full sm:w-auto ${
              activeTab === 'compras'
                ? 'bg-[#173865] text-white shadow-md'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Compras</span>
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] ${
              activeTab === 'compras' ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
            }`}>
              {comprasList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('maquinaria')}
            className={`flex items-center justify-between sm:justify-start gap-2 px-4 py-2.5 sm:py-2 rounded-xl text-xs font-bold transition-all w-full sm:w-auto ${
              activeTab === 'maquinaria'
                ? 'bg-[#173865] text-white shadow-md'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <Wrench className="w-3.5 h-3.5" />
              <span>Herramientas</span>
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] ${
              activeTab === 'maquinaria' ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
            }`}>
              {herramientasList.length}
            </span>
          </button>
        </div>

        {/* Info contextual */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-gray-500 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 px-3.5 py-1.5 rounded-full shadow-sm">
          <Info className="w-3.5 h-3.5 text-[#173865]" />
          {activeTab === 'insumos' && <span>Materiales directos vinculados al consumo en pedidos.</span>}
          {activeTab === 'compras' && <span>Artículos pagados de Mina no vinculados a pedidos específicos.</span>}
          {activeTab === 'maquinaria' && <span>Herramientas, maquinaria y equipos de trabajo de Mina.</span>}
        </div>
      </div>

      {/* Metrics Row Dinámica según Pestaña */}
      <div className={`grid gap-3 sm:gap-4 ${activeTab === 'compras' ? 'grid-cols-2' : activeTab === 'insumos' ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'}`}>
        {activeTab === 'insumos' && (
          <>
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Insumos (${nombreMesSeleccionado})` : 'Insumos registrados'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100">{insumosCount}</span>
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
                  <Boxes className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-red-200 transition-all">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Stock registrado (${nombreMesSeleccionado})` : 'Stock bajo / alertas'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className={`text-xl sm:text-2xl font-black ${isMesSelected ? 'text-gray-900 dark:text-gray-100' : 'text-red-600'}`}>
                  {isMesSelected ? `${insumosStockMes} un.` : insumosLowStock}
                </span>
                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${isMesSelected ? 'bg-blue-50 text-[#173865]' : 'bg-red-50 text-red-600'}`}>
                  {isMesSelected ? <Package className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-green-200 transition-all">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Valoración activa (${nombreMesSeleccionado})` : 'Valoración activa'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-base sm:text-xl font-black text-green-700 truncate">{formatMoney(insumosTotalValue)}</span>
                <div className="w-9 h-9 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Valoración total (${nombreMesSeleccionado})` : 'Valoración total'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-base sm:text-xl font-black text-[#173865] dark:text-blue-400 truncate">{formatMoney(insumosValoracionTotal)}</span>
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center shrink-0">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'compras' && (
          <>
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Artículos de compra (${nombreMesSeleccionado})` : 'Artículos de compra'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100">{comprasCount}</span>
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-green-200 transition-all">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Inversión en almacén (${nombreMesSeleccionado})` : 'Inversión en almacén'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-base sm:text-xl font-black text-green-700 truncate">{formatMoney(comprasTotalValue)}</span>
                <div className="w-9 h-9 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'maquinaria' && (
          <>
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Herramientas (${nombreMesSeleccionado})` : 'Herramientas'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100">{herramientasSoloCount}</span>
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
                  <Wrench className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-green-200 transition-all">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Equipos (${nombreMesSeleccionado})` : 'Equipos'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xl sm:text-2xl font-black text-green-600">
                  {equiposSoloCount}
                </span>
                <div className="w-9 h-9 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
                  <Cpu className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all col-span-2 sm:col-span-1">
              <span className="text-[11px] text-gray-500 uppercase font-bold tracking-wider block">
                {isMesSelected ? `Valor total (${nombreMesSeleccionado})` : 'Valor total'}
              </span>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-base sm:text-xl font-black text-[#173865] dark:text-blue-300 truncate">{formatMoney(herramientasTotalValue)}</span>
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center shrink-0">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Search & Month Filter & Add Action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-gray-900 p-3 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 pl-9 pr-4 py-2 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white transition"
            />
          </div>

          <div className="w-full sm:w-48 shrink-0">
            <PillSelect
              value={filterMes}
              onChange={setFilterMes}
              options={MESES_OPCIONES}
              buttonClassName="py-2 text-xs"
            />
          </div>
        </div>

        <button
          onClick={() => openAddModal(null, activeTab === 'compras' ? 'COMPRA' : activeTab === 'maquinaria' ? 'MAQUINARIA' : 'INSUMO')}
          className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#173865] hover:bg-blue-900 text-white text-xs font-bold rounded-full shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>
            {activeTab === 'insumos' && 'Agregar insumo'}
            {activeTab === 'compras' && 'Agregar compra'}
            {activeTab === 'maquinaria' && 'Agregar herramienta'}
          </span>
        </button>
      </div>

      {/* Items List Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <span className="text-sm font-bold text-gray-800 dark:text-gray-100">
            {activeTab === 'insumos' && (isMesSelected ? `Insumos registrados en ${nombreMesSeleccionado}` : 'Catálogo de insumos y materiales')}
            {activeTab === 'compras' && (isMesSelected ? `Compras de ${nombreMesSeleccionado}` : 'Compras')}
            {activeTab === 'maquinaria' && (isMesSelected ? `Herramientas y equipos de ${nombreMesSeleccionado}` : 'Herramientas y equipos')}
          </span>
        </div>

        <div className="overflow-x-auto lg:overflow-x-visible p-2 sm:p-4">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-100 dark:border-gray-800 text-[11px] uppercase font-bold tracking-wider">
                {activeTab === 'insumos' && (
                  <>
                    <th className="py-3 px-1.5 text-center w-7"></th>
                    <th className="py-3 px-2">Insumo</th>
                    <th className="py-3 px-2 text-center">Detalle</th>
                    <th className="py-3 px-2 text-center">Proveedor</th>
                    <th className="py-3 px-2 text-center">Costo unit.</th>
                    <th className="py-3 px-2 text-center">Stock</th>
                    <th className="py-3 px-2 text-center">Estado</th>
                    <th className="py-3 px-2 text-right">Valor total</th>
                    <th className="py-3 px-2 text-center">Acciones</th>
                  </>
                )}

                {activeTab === 'compras' && (
                  <>
                    <th className="py-3 px-3">Producto</th>
                    <th className="py-3 px-2 text-center">Proveedor</th>
                    <th className="py-3 px-2 text-center">Costo unit.</th>
                    <th className="py-3 px-2 text-center">Cantidad</th>
                    <th className="py-3 px-2 text-right">Valor total</th>
                    <th className="py-3 px-2 text-center">Fecha compra</th>
                    <th className="py-3 px-2 text-center">Acciones</th>
                  </>
                )}

                {activeTab === 'maquinaria' && (
                  <>
                    <th className="py-3 px-3">Herramienta</th>
                    <th className="py-3 px-2 text-center">Categoría</th>
                    <th className="py-3 px-2 text-center">Proveedor</th>
                    <th className="py-3 px-2 text-center">Condición</th>
                    <th className="py-3 px-2 text-center">Cantidad</th>
                    <th className="py-3 px-2 text-center">Costo</th>
                    <th className="py-3 px-2 text-center">Fecha compra</th>
                    <th className="py-3 px-2 text-center">Acciones</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {filtered.length > 0 ? (
                filtered.map((item) => {
                  const isLow = (item.stock || 0) <= (item.alerta || 5);
                  const isExpanded = expandedItemId === item.id;
                  const itemValue = (parseFloat(item.stock) || 1) * (parseFloat(item.precio) || 0);

                  // INSUMOS
                  if (activeTab === 'insumos') {
                    return (
                      <React.Fragment key={item.id}>
                        <tr 
                          onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                          className={`transition-colors cursor-pointer ${isExpanded ? 'bg-blue-50/40' : 'hover:bg-gray-50/70'}`}
                        >
                          <td className="py-3 px-2 text-center">
                            <button 
                              type="button" 
                              className="p-1 hover:text-[#173865] rounded-full text-gray-400 transition-colors"
                              onClick={(e) => { e.stopPropagation(); setExpandedItemId(isExpanded ? null : item.id); }}
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-[#173865]" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-gray-400" />
                              )}
                            </button>
                          </td>

                          <td className="py-3 px-2">
                            <div className="font-bold text-gray-800 dark:text-gray-100 text-sm">
                              {item.nombre}
                            </div>
                          </td>

                          <td className="py-3 px-2 text-center text-xs text-gray-500 dark:text-gray-400">
                            {item.detalle || '-'}
                          </td>

                          <td className="py-3 px-2 text-center">
                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                              {item.proveedor || 'Propio'}
                            </span>
                          </td>

                          <td className="py-3 px-2 text-center font-bold text-gray-600 dark:text-gray-300 text-sm">
                            {formatMoney(item.precio)}
                          </td>

                          <td className="py-3 px-2 text-center whitespace-nowrap">
                            <span className={`font-black text-xs px-2.5 py-1 rounded-lg border whitespace-nowrap inline-block ${isLow ? 'bg-red-50 text-red-600 border-red-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
                              {item.stock}
                            </span>
                          </td>

                          <td className="py-3 px-2 text-center">
                            {isLow ? (
                              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-100 text-red-800 border border-red-200 inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                Bajo
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-green-100 text-green-800 border border-green-200 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                Óptimo
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-2 text-right font-black text-gray-900 dark:text-gray-100 text-sm">
                            {formatMoney(itemValue)}
                          </td>

                          <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => openStockModal(item)}
                                className="w-8 h-8 rounded-full bg-green-50 hover:bg-green-100 text-green-700 flex items-center justify-center transition-colors"
                                title="Agregar stock"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => openAddModal(item)}
                                className="w-8 h-8 rounded-full bg-blue-50 hover:bg-blue-100 text-[#173865] flex items-center justify-center transition-colors"
                                title="Editar insumo"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={async () => {
                                  try {
                                    await onDeleteInsumo(item.id);
                                  } catch (err) {
                                    window.alert(err.message || 'No es posible eliminar este insumo.');
                                  }
                                }}
                                className="w-8 h-8 rounded-full bg-red-50 hover:bg-red-100 text-red-500 flex items-center justify-center transition-colors"
                                title="Eliminar insumo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-gray-50/70 border-b border-gray-100">
                            <td colSpan={9} className="p-3 pl-8 pr-4">
                              <div className="p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl text-xs space-y-2.5 shadow-sm">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold uppercase tracking-wider text-[#173865] flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5" />
                                    Historial de movimientos: {item.nombre}
                                  </span>
                                  <span className="text-[11px] text-gray-400 font-semibold">
                                    {item.usos?.length || 0} movimientos registrados
                                  </span>
                                </div>

                                {item.usos && item.usos.length > 0 ? (
                                  <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
                                    <table className="w-full text-left text-xs">
                                      <thead>
                                        <tr className="bg-gray-50 dark:bg-gray-800 text-gray-400 border-b border-gray-100 text-[10px] uppercase font-bold">
                                          <th className="py-2 px-3 text-center">Tipo</th>
                                          <th className="py-2 px-3 text-center">Fecha</th>
                                          <th className="py-2 px-3 text-center">Referencia</th>
                                          <th className="py-2 px-3">Motivo</th>
                                          <th className="py-2 px-3 text-right">Cantidad</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                                        {item.usos.map((uso, uIdx) => {
                                          const isIngreso = uso.tipo === 'INGRESO' || uso.tipo === 'COMPRA';
                                          return (
                                            <tr key={uIdx} className="hover:bg-gray-50 text-gray-700 dark:text-gray-300">
                                              <td className="py-2 px-3 text-center">
                                                <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase border ${
                                                  isIngreso
                                                    ? 'bg-green-100 text-green-700 border-green-200'
                                                    : uso.tipo === 'MERMA' 
                                                      ? 'bg-red-100 text-red-700 border-red-200' 
                                                      : 'bg-blue-50 text-[#173865] border-blue-200'
                                                }`}>
                                                  {uso.tipo}
                                                </span>
                                              </td>
                                              <td className="py-2 px-3 text-center text-gray-400 whitespace-nowrap">
                                                {uso.fecha ? new Date(uso.fecha).toLocaleDateString('es-MX') : '-'}
                                              </td>
                                              <td className="py-2 px-3 text-center font-bold text-gray-700 dark:text-gray-300">
                                                {uso.pedidoId || '-'}
                                              </td>
                                              <td className="py-2 px-3 text-gray-700 dark:text-gray-300 font-medium">
                                                {cleanMotivo(uso.motivo)}
                                              </td>
                                              <td className={`py-2 px-3 text-right font-bold whitespace-nowrap ${
                                                isIngreso ? 'text-green-700' : 'text-red-600'
                                              }`}>
                                                {isIngreso ? `+${uso.cant}` : `-${uso.cant}`} un.
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                ) : (
                                  <p className="text-xs text-gray-400 italic py-2 text-center">
                                    No hay registros de compras, consumo o merma aún para este insumo.
                                  </p>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  }

                  // COMPRAS
                  if (activeTab === 'compras') {
                    return (
                      <tr key={item.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-gray-800 dark:text-gray-100 text-sm">
                            {item.nombre}
                          </div>
                          {item.notas && (
                            <span className="text-[11px] text-gray-400 block mt-0.5">{item.notas}</span>
                          )}
                        </td>

                        <td className="py-3 px-2 text-center">
                          <span className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 inline-block">
                            {item.proveedor || 'Propio'}
                          </span>
                        </td>

                        <td className="py-3 px-2 text-center font-bold text-gray-600 dark:text-gray-300 text-sm">
                          {formatMoney(item.precio)}
                        </td>

                        <td className="py-3 px-2 text-center whitespace-nowrap">
                          <span className="font-black text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-[#173865] border border-blue-200 whitespace-nowrap inline-block">
                            {item.stock}
                          </span>
                        </td>

                        <td className="py-3 px-2 text-right font-black text-gray-900 dark:text-gray-100 text-sm">
                          {formatMoney(itemValue)}
                        </td>

                        <td className="py-3 px-2 text-center text-xs text-gray-500">
                          {item.fechaAdquisicion ? (
                            <div className="flex flex-col items-center leading-tight">
                              <span>{new Date(item.fechaAdquisicion).toLocaleDateString('es-MX')}</span>
                              {String(item.fechaAdquisicion).includes('T') && (
                                <span className="text-[10px] text-gray-400">
                                  {new Date(item.fechaAdquisicion).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              )}
                            </div>
                          ) : '-'}
                        </td>

                        <td className="py-3 px-2 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openAddModal(item)}
                              className="w-8 h-8 rounded-full bg-blue-50 hover:bg-blue-100 text-[#173865] flex items-center justify-center transition-colors"
                              title="Editar compra"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteInsumo(item.id)}
                              className="w-8 h-8 rounded-full bg-red-50 hover:bg-red-100 text-red-500 flex items-center justify-center transition-colors"
                              title="Eliminar compra"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  // HERRAMIENTAS
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-gray-800 dark:text-gray-100 text-sm flex items-center gap-2">
                          <Wrench className="w-3.5 h-3.5 text-[#173865]" />
                          <span>{item.nombre}</span>
                        </div>
                        {item.notas && (
                          <span className="text-[11px] text-gray-400 block mt-0.5">{item.notas}</span>
                        )}
                      </td>

                      <td className="py-3 px-2 text-center">
                        <span className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 inline-block">
                          {item.categoria || 'Herramienta'}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center">
                        <span className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 inline-block">
                          {item.proveedor || 'Propio'}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center">
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 ${
                          item.estado === 'Excelente' 
                            ? 'bg-green-50 text-green-800 border-green-200'
                            : item.estado === 'En Mantenimiento'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-blue-50 text-[#173865] border-blue-200'
                        }`}>
                          {item.estado || 'Operativo'}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center font-bold text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {item.stock || 1}
                      </td>

                      <td className="py-3 px-2 text-center font-bold text-gray-900 dark:text-gray-100 text-sm">
                        {formatMoney(item.precio)}
                      </td>

                      <td className="py-3 px-2 text-center text-xs text-gray-500">
                        {item.fechaAdquisicion ? (
                          <div className="flex flex-col items-center leading-tight">
                            <span>{new Date(item.fechaAdquisicion).toLocaleDateString('es-MX')}</span>
                            {String(item.fechaAdquisicion).includes('T') && (
                              <span className="text-[10px] text-gray-400">
                                {new Date(item.fechaAdquisicion).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                          </div>
                        ) : '-'}
                      </td>

                      <td className="py-3 px-2 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openAddModal(item)}
                            className="w-8 h-8 rounded-full bg-blue-50 hover:bg-blue-100 text-[#173865] flex items-center justify-center transition-colors"
                            title="Editar herramienta"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteInsumo(item.id)}
                            className="w-8 h-8 rounded-full bg-red-50 hover:bg-red-100 text-red-500 flex items-center justify-center transition-colors"
                            title="Eliminar herramienta"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-gray-400">
                    <Boxes className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                    <p className="text-sm font-bold text-gray-500">
                      {activeTab === 'insumos' && 'No hay insumos registrados'}
                      {activeTab === 'compras' && 'No hay compras registradas'}
                      {activeTab === 'maquinaria' && 'No hay herramientas registradas'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: AGREGAR O EDITAR (CON VINCULACIÓN A TDC Y MSI) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setShowAddModal(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-modal-in cursor-default max-h-[92vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 pb-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#173865] flex items-center justify-center">
                  {formTipo === 'INSUMO' && <Boxes className="w-4 h-4" />}
                  {formTipo === 'COMPRA' && <ShoppingBag className="w-4 h-4" />}
                  {formTipo === 'MAQUINARIA' && <Wrench className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 text-base">
                    {editingItem ? 'Editar registro' : 'Nuevo registro de inventario'}
                  </h3>
                  <span className="text-xs text-gray-400">
                    {formTipo === 'INSUMO' && 'Insumo de producción'}
                    {formTipo === 'COMPRA' && 'Compra de Mina'}
                    {formTipo === 'MAQUINARIA' && 'Herramientas y maquinaria'}
                  </span>
                </div>
              </div>
              <button onClick={() => setShowAddModal(false)} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 overflow-y-auto overflow-x-hidden flex-1 text-xs min-w-0">
              {/* Selector de Tipo en Pastillas (Solo 3: Insumo | Compras | Herramientas) */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Tipo de inventario
                </label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-full text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setFormTipo('INSUMO');
                      setCategoria('Insumos');
                    }}
                    className={`py-2 px-3 rounded-full transition-all text-center ${
                      formTipo === 'INSUMO'
                        ? 'bg-[#173865] text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                    }`}
                  >
                    Insumo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormTipo('COMPRA');
                      setCategoria('Compras generales');
                    }}
                    className={`py-2 px-3 rounded-full transition-all text-center ${
                      formTipo === 'COMPRA'
                        ? 'bg-[#173865] text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                    }`}
                  >
                    Compras
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormTipo('MAQUINARIA');
                      setCategoria('Herramienta');
                    }}
                    className={`py-2 px-3 rounded-full transition-all text-center ${
                      formTipo === 'MAQUINARIA'
                        ? 'bg-[#173865] text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                    }`}
                  >
                    Herramientas
                  </button>
                </div>
              </div>

              {/* Nombre y Fecha de compra en dos columnas tanto en móvil como en escritorio */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                    {formTipo === 'INSUMO' && 'Nombre del insumo'}
                    {formTipo === 'COMPRA' && 'Artículo / producto'}
                    {formTipo === 'MAQUINARIA' && 'Nombre herramienta'}
                  </label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                  />
                </div>

                <div className="min-w-0 w-full">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                    Fecha de compra
                  </label>
                  <PillDatePicker
                    value={fechaAdquisicion}
                    onChange={setFechaAdquisicion}
                    className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-between box-border"
                  />
                </div>
              </div>

              {/* CAMPOS ESPECÍFICOS SEGÚN EL TIPO DE INVENTARIO */}
              {formTipo === 'INSUMO' && (
                <>
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Detalle
                      </label>
                      <input
                        type="text"
                        value={detalle}
                        onChange={(e) => setDetalle(e.target.value)}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Proveedor o tienda
                      </label>
                      <input
                        type="text"
                        value={proveedor}
                        onChange={(e) => setProveedor(e.target.value)}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>
                  </div>

                  {/* Costo, cantidad y stock mínimo en una misma fila de tres columnas */}
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Costo total ($)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={precio}
                        onChange={handlePrecioChange}
                        onBlur={handlePrecioBlur}
                        onFocus={handlePrecioFocus}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Cantidad
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Alerta mín.
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={alerta}
                        onChange={(e) => setAlerta(e.target.value)}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>
                  </div>
                </>
              )}

              {formTipo === 'COMPRA' && (
                <>
                  <div>
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                      Proveedor o tienda
                    </label>
                    <input
                      type="text"
                      value={proveedor}
                      onChange={(e) => setProveedor(e.target.value)}
                      className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                    />
                  </div>

                  {/* Costo y cantidad en una misma fila de dos columnas */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Costo total ($)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={precio}
                        onChange={handlePrecioChange}
                        onBlur={handlePrecioBlur}
                        onFocus={handlePrecioFocus}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Cantidad
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>
                  </div>
                </>
              )}

              {formTipo === 'MAQUINARIA' && (
                <>
                  {/* Categoría y Proveedor en dos columnas */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Categoría
                      </label>
                      <PillSelect
                        value={categoria || 'Herramienta'}
                        onChange={(val) => setCategoria(val)}
                        options={[
                          { value: 'Herramienta', label: 'Herramienta' },
                          { value: 'Equipo', label: 'Equipo' }
                        ]}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-between box-border"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Proveedor o tienda
                      </label>
                      <input
                        type="text"
                        value={proveedor}
                        onChange={(e) => setProveedor(e.target.value)}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>
                  </div>

                  {/* Costo de adquisición y Cantidad en dos columnas */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Costo adquisición ($)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={precio}
                        onChange={handlePrecioChange}
                        onBlur={handlePrecioBlur}
                        onFocus={handlePrecioFocus}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Cantidad
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* SECCIÓN DE MÉTODO DE PAGO OCULTA: Inventario solo registra stock existente; compras nuevas se registran desde Egresos */}
              {false && (
              <div className="p-3.5 bg-blue-50/50 dark:bg-gray-800/60 border border-blue-100 dark:border-gray-700 rounded-2xl space-y-3">
                {/* Selector de Quién Pagó (Control de Reembolsos a Socios) */}
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                    ¿Quién realizó el pago?
                  </label>
                  <div className="grid grid-cols-3 gap-2 p-1 bg-white dark:bg-gray-900 rounded-full border border-gray-200 dark:border-gray-700 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setSocioReembolso('')}
                      className={`h-9 px-3 rounded-full transition-all text-center flex items-center justify-center truncate ${
                        !socioReembolso
                          ? 'bg-[#173865] text-white shadow-xs'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      Mina
                    </button>
                    <button
                      type="button"
                      onClick={() => setSocioReembolso('NATHY')}
                      className={`h-9 px-3 rounded-full transition-all text-center flex items-center justify-center truncate ${
                        socioReembolso === 'NATHY'
                          ? 'bg-pink-600 text-white shadow-xs'
                          : 'text-pink-700 bg-pink-50/50 hover:bg-pink-100'
                      }`}
                    >
                      Nathy
                    </button>
                    <button
                      type="button"
                      onClick={() => setSocioReembolso('EMI')}
                      className={`h-9 px-3 rounded-full transition-all text-center flex items-center justify-center truncate ${
                        socioReembolso === 'EMI'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-blue-700 bg-blue-50/50 hover:bg-blue-100'
                      }`}
                    >
                      Emi
                    </button>
                  </div>
                  {socioReembolso && (
                    <p className="mt-1 text-[11px] text-amber-700 font-medium pl-1">
                      Compromiso pendiente: Mina deberá reembolsar este gasto a <strong>{socioReembolso === 'NATHY' ? 'Nathy' : 'Emi'}</strong>.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                    ¿Con qué método se pagó?
                  </label>
                  <PillSelect
                    value={metodoPago}
                    onChange={(val) => setMetodoPago(val)}
                    options={METODOS_PAGO_OPCIONES}
                    className="h-10 w-full bg-white dark:bg-gray-900 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-between box-border"
                  />
                </div>

                {/* Si se pagó con TDC, preguntar si de contado o a meses */}
                {isTDC && (
                  <div className="space-y-3 pt-1 border-t border-blue-100 dark:border-gray-700">
                    <div>
                      <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                        Forma de pago con tarjeta
                      </label>
                      <div className="grid grid-cols-2 gap-2 p-1 bg-white dark:bg-gray-900 rounded-full border border-gray-200 dark:border-gray-700 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setTipoPago('CONTADO')}
                          className={`py-1.5 px-3 rounded-full transition-all text-center ${
                            tipoPago === 'CONTADO'
                              ? 'bg-[#173865] text-white shadow-xs'
                              : 'text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          De contado
                        </button>
                        <button
                          type="button"
                          onClick={() => setTipoPago('MESES')}
                          className={`py-1.5 px-3 rounded-full transition-all text-center ${
                            tipoPago === 'MESES'
                              ? 'bg-[#173865] text-white shadow-xs'
                              : 'text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          A meses
                        </button>
                      </div>
                    </div>

                    {tipoPago === 'MESES' && (
                      <div className="space-y-3 pt-2">
                        {/* Selector con o sin intereses */}
                        <div>
                          <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                            Modalidad de intereses
                          </label>
                          <div className="grid grid-cols-2 gap-2 p-1 bg-white dark:bg-gray-900 rounded-full border border-gray-200 dark:border-gray-700 text-xs font-bold">
                            <button
                              type="button"
                              onClick={() => {
                                setConIntereses(false);
                                setMontoIntereses('');
                              }}
                              className={`py-1.5 px-3 rounded-full transition-all text-center ${
                                !conIntereses
                                  ? 'bg-[#173865] text-white shadow-xs'
                                  : 'text-gray-600 dark:text-gray-300'
                              }`}
                            >
                              Sin intereses
                            </button>
                            <button
                              type="button"
                              onClick={() => setConIntereses(true)}
                              className={`py-1.5 px-3 rounded-full transition-all text-center ${
                                conIntereses
                                  ? 'bg-[#173865] text-white shadow-xs'
                                  : 'text-gray-600 dark:text-gray-300'
                              }`}
                            >
                              Con intereses
                            </button>
                          </div>
                        </div>

                        {/* Plazo en meses, Tasa e Interés */}
                        {conIntereses ? (
                          <div className="grid grid-cols-12 gap-2.5 items-end">
                            <div className="col-span-4 sm:col-span-3">
                              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 whitespace-nowrap truncate">
                                Plazo a meses
                              </label>
                              <div className="relative">
                                <input
                                  type="number"
                                  min="1"
                                  value={plazoMeses}
                                  onChange={(e) => setPlazoMeses(e.target.value)}
                                  className="h-10 w-full bg-white dark:bg-gray-900 text-xs font-bold text-gray-800 dark:text-gray-100 pl-3 pr-7 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] box-border"
                                />
                                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-gray-400 pointer-events-none">
                                  m
                                </span>
                              </div>
                            </div>

                            <div className="col-span-4 sm:col-span-4">
                              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 whitespace-nowrap truncate">
                                Tasa (%)
                              </label>
                              <div className="relative">
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0"
                                  value={tasaInteres}
                                  onChange={(e) => handleTasaInteresChange(e.target.value)}
                                  className="h-10 w-full bg-white dark:bg-gray-900 text-xs font-bold text-red-600 pl-3 pr-7 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] box-border"
                                />
                                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400 pointer-events-none">
                                  %
                                </span>
                              </div>
                            </div>

                            <div className="col-span-4 sm:col-span-5">
                              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 whitespace-nowrap truncate">
                                Interés ($)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={montoIntereses}
                                onChange={(e) => handleMontoInteresesChange(e.target.value)}
                                className="h-10 w-full bg-white dark:bg-gray-900 text-xs font-bold text-red-600 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] box-border"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="max-w-xs">
                            <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                              Plazo a meses
                            </label>
                            <div className="relative w-36">
                              <input
                                type="number"
                                min="1"
                                value={plazoMeses}
                                onChange={(e) => setPlazoMeses(e.target.value)}
                                className="h-10 w-full bg-white dark:bg-gray-900 text-xs font-bold text-gray-800 dark:text-gray-100 pl-4 pr-16 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] box-border"
                              />
                              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400 pointer-events-none">
                                meses
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
              )}

              {/* Notas */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  {formTipo === 'COMPRA' ? 'Notas o motivo de la compra' : 'Notas u observaciones'}
                </label>
                <textarea
                  rows="2"
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 py-2 sm:py-2.5 rounded-2xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white resize-none"
                />
              </div>

              {/* Botones de acción */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-[#173865] hover:bg-blue-900 text-white text-xs font-bold rounded-full shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50"
                >
                  {loading ? 'Guardando...' : editingItem ? 'Actualizar registro' : 'Guardar en inventario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AGREGAR STOCK A INSUMO */}
      {showStockModal && stockItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 dark:border-gray-800 space-y-4 animate-modal-in">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-green-50 text-green-700 flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-800 dark:text-gray-100">
                    Agregar stock: {stockItem.nombre}
                  </h3>
                  <p className="text-xs text-gray-400">
                    Stock actual: {stockItem.stock} un. | Costo unitario: {formatMoney(stockItem.precio)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStockModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 hover:text-gray-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStock} className="space-y-3.5">
              {/* Cantidad y Costo en dos columnas */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                    Cantidad a ingresar
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={stockCant}
                    onChange={(e) => setStockCant(e.target.value)}
                    className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                    Costo unitario ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={stockPrecio}
                    onChange={(e) => setStockPrecio(e.target.value)}
                    className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                  />
                </div>
              </div>

              {/* Fecha de compra y Proveedor en dos columnas */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="min-w-0 w-full">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                    Fecha de compra
                  </label>
                  <PillDatePicker
                    value={stockFecha}
                    onChange={setStockFecha}
                    className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-between box-border"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                    Proveedor o tienda
                  </label>
                  <input
                    type="text"
                    value={stockProveedor}
                    onChange={(e) => setStockProveedor(e.target.value)}
                    className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white box-border"
                  />
                </div>
              </div>

              {/* Selector de Quién Pagó (Control de Reembolsos a Socios) */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                  ¿Quién realizó el pago?
                </label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-white dark:bg-gray-900 rounded-full border border-gray-200 dark:border-gray-700 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setStockSocioReembolso('')}
                    className={`h-9 px-3 rounded-full transition-all text-center flex items-center justify-center truncate ${
                      !stockSocioReembolso
                        ? 'bg-[#173865] text-white shadow-xs'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    Mina
                  </button>
                  <button
                    type="button"
                    onClick={() => setStockSocioReembolso('NATHY')}
                    className={`h-9 px-3 rounded-full transition-all text-center flex items-center justify-center truncate ${
                      stockSocioReembolso === 'NATHY'
                        ? 'bg-pink-600 text-white shadow-xs'
                        : 'text-pink-700 bg-pink-50/50 hover:bg-pink-100'
                    }`}
                  >
                    Nathy
                  </button>
                  <button
                    type="button"
                    onClick={() => setStockSocioReembolso('EMI')}
                    className={`h-9 px-3 rounded-full transition-all text-center flex items-center justify-center truncate ${
                      stockSocioReembolso === 'EMI'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-blue-700 bg-blue-50/50 hover:bg-blue-100'
                    }`}
                  >
                    Emi
                  </button>
                </div>
                {stockSocioReembolso && (
                  <p className="mt-1 text-[11px] text-amber-700 font-medium pl-1">
                    Compromiso pendiente: Mina deberá reembolsar este stock a <strong>{stockSocioReembolso === 'NATHY' ? 'Nathy' : 'Emi'}</strong>.
                  </p>
                )}
              </div>

              {/* Método de pago / Cuenta */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1 truncate">
                  ¿Con qué método o cuenta se pagó?
                </label>
                <PillSelect
                  value={stockMetodoPago}
                  onChange={(val) => setStockMetodoPago(val)}
                  options={METODOS_PAGO_OPCIONES}
                  className="h-10 w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-between box-border"
                />
              </div>

              {/* Notas u observaciones */}
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Notas o motivo del reabastecimiento
                </label>
                <textarea
                  rows="2"
                  value={stockNotas}
                  onChange={(e) => setStockNotas(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-800 dark:text-gray-100 px-3.5 py-2 sm:py-2.5 rounded-2xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-[#173865] focus:bg-white resize-none"
                />
              </div>

              {/* Botones de acción */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowStockModal(false)}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={stockLoading}
                  className="px-6 py-2.5 bg-green-700 hover:bg-green-800 text-white text-xs font-bold rounded-full shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50"
                >
                  {stockLoading ? 'Guardando...' : 'Guardar stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
