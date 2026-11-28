import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Phone, 
  MapPin, 
  Edit3, 
  Trash2, 
  X, 
  Building2, 
  MessageCircle
} from 'lucide-react';
import PillSelect from '../components/PillSelect';

export default function ProveedoresView({
  proveedores = [],
  onSaveProveedor,
  onDeleteProveedor
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroUbicacion, setFiltroUbicacion] = useState('TODAS');
  const [filtroProveedor, setFiltroProveedor] = useState('TODOS');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formProveedor, setFormProveedor] = useState('');
  const [formContacto, setFormContacto] = useState('');
  const [formUbicacion, setFormUbicacion] = useState('Ciudad de México');
  const [formInsumo, setFormInsumo] = useState('');
  const [formAncho, setFormAncho] = useState('');
  const [formAlto, setFormAlto] = useState('');
  const [formCosto, setFormCosto] = useState('');
  const [formComentarios, setFormComentarios] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal para ver comentario completo
  const [viewCommentItem, setViewCommentItem] = useState(null);

  // Extraer listas para filtros únicos
  const ubicacionesList = useMemo(() => {
    const set = new Set();
    proveedores.forEach(p => {
      if (p.ubicacion) set.add(p.ubicacion.trim());
    });
    return ['TODAS', ...Array.from(set).sort()];
  }, [proveedores]);

  const proveedoresList = useMemo(() => {
    const set = new Set();
    proveedores.forEach(p => {
      if (p.proveedor) set.add(p.proveedor.trim());
    });
    return ['TODOS', ...Array.from(set).sort()];
  }, [proveedores]);

  // Formato para teléfono limpio (solo dígitos)
  const cleanPhone = (phone) => (phone || '').replace(/\D/g, '');

  // Formato de teléfono con espacios: primero lada y luego pares: ej. 55 25 25 26 24
  const formatPhoneWithSpaces = (phone) => {
    if (!phone) return '-';
    const digits = cleanPhone(phone);
    if (digits.length === 10) {
      return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
    }
    if (digits.length === 12 && digits.startsWith('52')) {
      const d = digits.slice(2);
      return `${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 6)} ${d.slice(6, 8)} ${d.slice(8, 10)}`;
    }
    return phone;
  };

  const normalizeText = (txt) =>
    (txt || '')
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  // Filtrado reactivo inteligente (búsqueda global de proveedor, ubicación, insumo, etc.)
  const filtered = useMemo(() => {
    const term = normalizeText(searchTerm.trim());
    return proveedores.filter(item => {
      const matchSearch = !term || (
        normalizeText(item.proveedor).includes(term) ||
        normalizeText(item.ubicacion).includes(term) ||
        normalizeText(item.insumo_producto).includes(term) ||
        normalizeText(item.especificaciones).includes(term) ||
        cleanPhone(item.contacto_telefono).includes(term) ||
        normalizeText(item.comentarios).includes(term)
      );

      const matchUbicacion = filtroUbicacion === 'TODAS' || 
        (item.ubicacion || '').toLowerCase() === filtroUbicacion.toLowerCase();

      const matchProveedor = filtroProveedor === 'TODOS' || 
        (item.proveedor || '').toLowerCase() === filtroProveedor.toLowerCase();

      return matchSearch && matchUbicacion && matchProveedor;
    });
  }, [proveedores, searchTerm, filtroUbicacion, filtroProveedor]);

  const formatMoney = (val) => `$${(parseFloat(val) || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const handleOpenNew = () => {
    setEditingItem(null);
    setFormProveedor('');
    setFormContacto('');
    setFormUbicacion('Ciudad de México');
    setFormInsumo('');
    setFormAncho('');
    setFormAlto('');
    setFormCosto('');
    setFormComentarios('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormProveedor(item.proveedor || '');
    setFormContacto(item.contacto_telefono || '');
    setFormUbicacion(item.ubicacion || 'Ciudad de México');
    setFormInsumo(item.insumo_producto || '');

    // Desglosar medidas en ancho y alto si vienen separadas por x
    let ancho = '';
    let alto = '';
    if (item.especificaciones) {
      const esp = item.especificaciones.trim();
      if (/[xX]/.test(esp)) {
        const parts = esp.split(/[xX]/);
        ancho = parts[0].replace(/cm/gi, '').trim();
        alto = parts[1].replace(/cm/gi, '').trim();
      } else {
        ancho = esp;
      }
    }
    setFormAncho(ancho);
    setFormAlto(alto);

    setFormCosto(item.costo_referencia ? String(item.costo_referencia) : '');
    setFormComentarios(item.comentarios && item.comentarios !== '-' ? item.comentarios : '');
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formProveedor.trim()) {
      alert('Por favor indica el nombre del proveedor');
      return;
    }

    // Componer medidas a partir de ancho y alto
    let especificaciones = '';
    if (formAncho.trim() && formAlto.trim()) {
      especificaciones = `${formAncho.trim()} cm x ${formAlto.trim()} cm`;
    } else if (formAncho.trim()) {
      especificaciones = formAncho.trim();
    } else if (formAlto.trim()) {
      especificaciones = formAlto.trim();
    }

    try {
      setSaving(true);
      await onSaveProveedor({
        id: editingItem ? editingItem.id : undefined,
        proveedor: formProveedor.trim(),
        contacto_telefono: formContacto.trim(),
        ubicacion: formUbicacion.trim(),
        insumo_producto: formInsumo.trim(),
        especificaciones: especificaciones.trim(),
        costo_referencia: parseFloat(formCosto) || 0,
        comentarios: formComentarios.trim() || '-'
      });
      setIsModalOpen(false);
      setEditingItem(null);
    } catch (err) {
      console.error('Error al guardar proveedor:', err);
      alert('Error al guardar proveedor: ' + (err.message || ''));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (window.confirm(`¿Seguro que deseas eliminar el registro de "${item.proveedor} - ${item.insumo_producto || 'Sin insumo'}"?`)) {
      try {
        await onDeleteProveedor(item.id);
      } catch (err) {
        console.error('Error al eliminar proveedor:', err);
        alert('Error al eliminar: ' + (err.message || ''));
      }
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Barra de Búsqueda, Filtros y Nuevo Proveedor en la misma fila */}
      <div className="bg-white dark:bg-gray-900 p-3 sm:p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-2.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Barra de búsqueda (más pequeña, aprox a la mitad) */}
          <div className="relative w-full lg:w-72 xl:w-80 shrink-0">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:ring-2 focus:ring-[#173865]/20 focus:bg-white dark:focus:bg-gray-800 rounded-full pl-9 pr-8 py-2 text-gray-800 dark:text-gray-100 focus:outline-none transition text-xs font-medium"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                title="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filtros a la derecha: Ubicación, Proveedor y Botón + Nuevo proveedor */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 justify-start lg:justify-end">
            {/* Ubicación */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 shrink-0">
                Ubicación:
              </span>
              <PillSelect
                value={filtroUbicacion}
                onChange={setFiltroUbicacion}
                options={ubicacionesList}
                menuMinWidth={200}
                className="min-w-[130px] px-3.5 py-1.5 text-xs font-bold"
              />
            </div>

            {/* Proveedor */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 shrink-0">
                Proveedor:
              </span>
              <PillSelect
                value={filtroProveedor}
                onChange={setFiltroProveedor}
                options={proveedoresList}
                menuMinWidth={220}
                className="min-w-[130px] px-3.5 py-1.5 text-xs font-bold"
              />
            </div>

            {/* Botón + Nuevo proveedor */}
            <button
              onClick={handleOpenNew}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#173865] hover:bg-blue-900 text-white rounded-full text-xs font-bold shadow-sm hover:shadow transition-all active:scale-95 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Nuevo proveedor</span>
            </button>
          </div>
        </div>

        {/* Limpiar filtros activos si hay alguno */}
        {(searchTerm || filtroUbicacion !== 'TODAS' || filtroProveedor !== 'TODOS') && (
          <div className="flex items-center gap-2 pt-1 text-xs flex-wrap">
            <span className="text-gray-400">Filtros aplicados:</span>
            {searchTerm && (
              <span className="bg-blue-50 text-[#173865] px-2.5 py-0.5 rounded-full font-semibold border border-blue-100 flex items-center gap-1">
                Búsqueda: {searchTerm}
                <button onClick={() => setSearchTerm('')}><X className="w-3 h-3" /></button>
              </span>
            )}
            {filtroUbicacion !== 'TODAS' && (
              <span className="bg-amber-50 text-amber-800 px-2.5 py-0.5 rounded-full font-semibold border border-amber-200 flex items-center gap-1">
                {filtroUbicacion}
                <button onClick={() => setFiltroUbicacion('TODAS')}><X className="w-3 h-3" /></button>
              </span>
            )}
            {filtroProveedor !== 'TODOS' && (
              <span className="bg-slate-100 text-slate-800 px-2.5 py-0.5 rounded-full font-semibold border border-slate-200 flex items-center gap-1">
                {filtroProveedor}
                <button onClick={() => setFiltroProveedor('TODOS')}><X className="w-3 h-3" /></button>
              </span>
            )}
            <button
              onClick={() => {
                setSearchTerm('');
                setFiltroUbicacion('TODAS');
                setFiltroProveedor('TODOS');
              }}
              className="text-gray-500 hover:text-red-600 underline font-semibold ml-2"
            >
              Restablecer todo
            </button>
          </div>
        )}
      </div>

      {/* Tabla de Proveedores con columnas centradas y ancho optimizado para comentarios */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                <th className="py-3.5 px-4 sm:px-6 text-left">Proveedor</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Contacto</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Ubicación</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Producto</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Medidas</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Costo referencia</th>
                <th className="py-3.5 px-4 text-center min-w-[200px]">Comentarios</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    No se encontraron proveedores que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const phoneDigits = cleanPhone(item.contacto_telefono);
                  return (
                    <tr 
                      key={item.id}
                      className="hover:bg-blue-50/20 dark:hover:bg-blue-950/10 transition-colors"
                    >
                      {/* Proveedor */}
                      <td className="py-3.5 px-4 sm:px-6 font-bold text-gray-900 dark:text-gray-100 text-left">
                        {item.proveedor}
                      </td>

                      {/* Contacto: centrado, con espacios y enlace de llamada directa */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {item.contacto_telefono ? (
                          <a
                            href={`tel:${phoneDigits}`}
                            className="inline-flex items-center justify-center gap-1.5 font-bold text-[#173865] hover:text-rose-600 hover:underline transition-colors group"
                            title="Tocar para llamar directamente"
                          >
                            <Phone className="w-3.5 h-3.5 text-rose-500 group-hover:scale-110 transition-transform shrink-0" />
                            <span>{formatPhoneWithSpaces(item.contacto_telefono)}</span>
                          </a>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>

                      {/* Ubicación: centrada */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap text-gray-600 dark:text-gray-300">
                        {item.ubicacion ? (
                          <span className="inline-flex items-center justify-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                            <span>{item.ubicacion}</span>
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>

                      {/* Producto: centrado */}
                      <td className="py-3.5 px-3 text-center font-semibold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        {item.insumo_producto || '-'}
                      </td>

                      {/* Medidas: centradas */}
                      <td className="py-3.5 px-3 text-center text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {item.especificaciones || '-'}
                      </td>

                      {/* Costo referencia: centrado */}
                      <td className="py-3.5 px-3 text-center font-black text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {item.costo_referencia ? formatMoney(item.costo_referencia) : '-'}
                      </td>

                      {/* Comentarios: centrado, columna más amplia y clic para abrir modal completo */}
                      <td className="py-3.5 px-4 text-center">
                        {item.comentarios && item.comentarios !== '-' ? (
                          <button
                            type="button"
                            onClick={() => setViewCommentItem(item)}
                            className="max-w-xs sm:max-w-sm md:max-w-md mx-auto block text-gray-600 dark:text-gray-300 hover:text-[#173865] dark:hover:text-blue-300 hover:underline truncate cursor-pointer transition text-center"
                            title="Tocar para ver comentario completo"
                          >
                            {item.comentarios}
                          </button>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>

                      {/* Acciones: centradas */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-gray-400 hover:text-[#173865] hover:bg-blue-50 dark:hover:bg-gray-800 rounded-lg transition"
                            title="Editar proveedor"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-gray-800 rounded-lg transition"
                            title="Eliminar registro"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Registrar nuevo proveedor / Editar proveedor */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#173865] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-gray-100">
                    {editingItem ? 'Editar proveedor' : 'Registrar nuevo proveedor'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Datos de contacto, producto y precio de referencia
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 flex items-center justify-center transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Nombre del proveedor *
                </label>
                <input
                  type="text"
                  required
                  value={formProveedor}
                  onChange={(e) => setFormProveedor(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Contacto
                  </label>
                  <input
                    type="text"
                    value={formContacto}
                    onChange={(e) => setFormContacto(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Ubicación
                  </label>
                  <input
                    type="text"
                    value={formUbicacion}
                    onChange={(e) => setFormUbicacion(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Producto
                </label>
                <input
                  type="text"
                  value={formInsumo}
                  onChange={(e) => setFormInsumo(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Medidas con campo para ancho y campo para alto */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Medidas
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type="text"
                        value={formAncho}
                        onChange={(e) => setFormAncho(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl pl-3 pr-12 py-2.5 text-xs font-medium focus:outline-none"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-bold pointer-events-none">
                        Ancho
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={formAlto}
                        onChange={(e) => setFormAlto(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl pl-3 pr-10 py-2.5 text-xs font-medium focus:outline-none"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-bold pointer-events-none">
                        Alto
                      </span>
                    </div>
                  </div>
                </div>

                {/* Costo de referencia con signo $ adelante */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Costo de referencia
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-gray-500 text-xs">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formCosto}
                      onChange={(e) => setFormCosto(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl pl-8 pr-4 py-2.5 text-xs font-medium focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Comentarios
                </label>
                <textarea
                  rows={2}
                  value={formComentarios}
                  onChange={(e) => setFormComentarios(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl p-3 text-xs font-medium focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-[#173865] hover:bg-blue-900 disabled:opacity-50 text-white rounded-full text-xs font-bold shadow-md transition"
                >
                  {saving ? 'Guardando...' : (editingItem ? 'Guardar cambios' : 'Registrar proveedor')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para ver comentario completo */}
      {viewCommentItem && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 text-[#173865] flex items-center justify-center">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                    {viewCommentItem.proveedor}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    {viewCommentItem.insumo_producto || 'Proveedor'} • {viewCommentItem.ubicacion || 'Sin ubicación'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewCommentItem(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                Comentarios
              </span>
              <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-gray-700/60 text-xs text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-wrap">
                {viewCommentItem.comentarios}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {viewCommentItem.contacto_telefono && (
                <a
                  href={`tel:${cleanPhone(viewCommentItem.contacto_telefono)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173865] hover:text-rose-600 transition"
                >
                  <Phone className="w-3.5 h-3.5 text-rose-500" />
                  <span>{formatPhoneWithSpaces(viewCommentItem.contacto_telefono)}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setViewCommentItem(null)}
                className="ml-auto px-5 py-2 bg-[#173865] hover:bg-blue-900 text-white rounded-full text-xs font-bold shadow-sm transition"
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
