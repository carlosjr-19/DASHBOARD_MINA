import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Phone, 
  MapPin, 
  Tag, 
  DollarSign, 
  Edit3, 
  Trash2, 
  X, 
  Building2, 
  Layers, 
  MessageCircle,
  ExternalLink,
  Filter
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
  const [filtroInsumo, setFiltroInsumo] = useState('TODOS');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formProveedor, setFormProveedor] = useState('');
  const [formContacto, setFormContacto] = useState('');
  const [formUbicacion, setFormUbicacion] = useState('Ciudad de México');
  const [formInsumo, setFormInsumo] = useState('');
  const [formEspecificaciones, setFormEspecificaciones] = useState('');
  const [formCosto, setFormCosto] = useState('');
  const [formComentarios, setFormComentarios] = useState('');
  const [saving, setSaving] = useState(false);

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

  const insumosList = useMemo(() => {
    const set = new Set();
    proveedores.forEach(p => {
      if (p.insumo_producto) set.add(p.insumo_producto.trim());
    });
    return ['TODOS', ...Array.from(set).sort()];
  }, [proveedores]);

  // Filtrado reactivo inteligente
  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return proveedores.filter(item => {
      const matchSearch = !term || (
        (item.proveedor || '').toLowerCase().includes(term) ||
        (item.insumo_producto || '').toLowerCase().includes(term) ||
        (item.ubicacion || '').toLowerCase().includes(term) ||
        (item.especificaciones || '').toLowerCase().includes(term) ||
        (item.contacto_telefono || '').toLowerCase().includes(term) ||
        (item.comentarios || '').toLowerCase().includes(term)
      );

      const matchUbicacion = filtroUbicacion === 'TODAS' || 
        (item.ubicacion || '').toLowerCase() === filtroUbicacion.toLowerCase();

      const matchProveedor = filtroProveedor === 'TODOS' || 
        (item.proveedor || '').toLowerCase() === filtroProveedor.toLowerCase();

      const matchInsumo = filtroInsumo === 'TODOS' || 
        (item.insumo_producto || '').toLowerCase() === filtroInsumo.toLowerCase();

      return matchSearch && matchUbicacion && matchProveedor && matchInsumo;
    });
  }, [proveedores, searchTerm, filtroUbicacion, filtroProveedor, filtroInsumo]);

  const formatMoney = (val) => `$${(parseFloat(val) || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const handleOpenNew = () => {
    setEditingItem(null);
    setFormProveedor('');
    setFormContacto('');
    setFormUbicacion('Ciudad de México');
    setFormInsumo('');
    setFormEspecificaciones('');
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
    setFormEspecificaciones(item.especificaciones || '');
    setFormCosto(item.costo_referencia ? String(item.costo_referencia) : '');
    setFormComentarios(item.comentarios || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formProveedor.trim()) {
      alert('Por favor indica el nombre del proveedor');
      return;
    }

    try {
      setSaving(true);
      await onSaveProveedor({
        id: editingItem ? editingItem.id : undefined,
        proveedor: formProveedor.trim(),
        contacto_telefono: formContacto.trim(),
        ubicacion: formUbicacion.trim(),
        insumo_producto: formInsumo.trim(),
        especificaciones: formEspecificaciones.trim(),
        costo_referencia: parseFloat(formCosto) || 0,
        comentarios: formComentarios.trim()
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

  // Formato para teléfono limpio
  const cleanPhone = (phone) => (phone || '').replace(/\D/g, '');

  return (
    <div className="w-full space-y-5">
      {/* Header superior */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-gray-900 p-4 sm:p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
              Directorio de Proveedores
            </h2>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-slate-900 text-white shadow-sm">
              {filtered.length} {filtered.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Catálogo de proveedores, insumos, precios de referencia y ubicaciones
          </p>
        </div>

        <button
          onClick={handleOpenNew}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#173865] hover:bg-blue-900 text-white rounded-full text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Proveedor</span>
        </button>
      </div>

      {/* Barra de Búsqueda y Filtros */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Input Buscador */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:ring-2 focus:ring-[#173865]/20 focus:bg-white rounded-full pl-9 pr-8 py-2 text-gray-800 focus:outline-none transition text-xs font-medium"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filtro por Ubicación */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 shrink-0">
              Ubicación:
            </span>
            <PillSelect
              value={filtroUbicacion}
              onChange={setFiltroUbicacion}
              options={ubicacionesList}
              className="text-xs"
            />
          </div>

          {/* Filtro por Proveedor */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 shrink-0">
              Proveedor:
            </span>
            <PillSelect
              value={filtroProveedor}
              onChange={setFiltroProveedor}
              options={proveedoresList}
              className="text-xs"
            />
          </div>
        </div>

        {/* Limpiar filtros activos si hay alguno */}
        {(searchTerm || filtroUbicacion !== 'TODAS' || filtroProveedor !== 'TODOS') && (
          <div className="flex items-center gap-2 pt-1 text-xs">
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

      {/* Tabla de Proveedores exacta al diseño de la imagen */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                <th className="py-3.5 px-4 sm:px-6">Proveedor</th>
                <th className="py-3.5 px-4">Contacto / Teléfono</th>
                <th className="py-3.5 px-4">Ubicación</th>
                <th className="py-3.5 px-4">Insumo / Producto</th>
                <th className="py-3.5 px-4">Especificaciones</th>
                <th className="py-3.5 px-4 text-right">Costo Referencia</th>
                <th className="py-3.5 px-4">Comentarios</th>
                <th className="py-3.5 px-4 text-center">Acciones</th>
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
                      <td className="py-3.5 px-4 sm:px-6 font-bold text-gray-900 dark:text-gray-100">
                        {item.proveedor}
                      </td>

                      {/* Contacto / Teléfono con icono fucsia/rosado */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.contacto_telefono ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-rose-500 flex items-center justify-center">
                              <Phone className="w-3.5 h-3.5" />
                            </span>
                            <a
                              href={`https://wa.me/52${phoneDigits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-[#173865] hover:text-rose-600 hover:underline transition-colors"
                              title="Enviar WhatsApp o llamar"
                            >
                              {item.contacto_telefono}
                            </a>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>

                      {/* Ubicación */}
                      <td className="py-3.5 px-4 text-gray-600 dark:text-gray-300">
                        {item.ubicacion ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span>{item.ubicacion}</span>
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>

                      {/* Insumo / Producto */}
                      <td className="py-3.5 px-4 font-semibold text-gray-800 dark:text-gray-200">
                        {item.insumo_producto || '-'}
                      </td>

                      {/* Especificaciones */}
                      <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">
                        {item.especificaciones || '-'}
                      </td>

                      {/* Costo Referencia */}
                      <td className="py-3.5 px-4 font-black text-gray-900 dark:text-gray-100 text-right whitespace-nowrap">
                        {item.costo_referencia ? formatMoney(item.costo_referencia) : '-'}
                      </td>

                      {/* Comentarios */}
                      <td className="py-3.5 px-4 text-gray-500 max-w-xs truncate" title={item.comentarios}>
                        {item.comentarios || '-'}
                      </td>

                      {/* Acciones */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-gray-400 hover:text-[#173865] hover:bg-blue-50 dark:hover:bg-gray-800 rounded-lg transition"
                            title="Editar insumo o proveedor"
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

      {/* Modal Crear / Editar Proveedor */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 dark:border-gray-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#173865] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-gray-100">
                    {editingItem ? 'Editar Proveedor / Insumo' : 'Registrar Nuevo Proveedor'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Datos de contacto, insumo suministrado y precio de referencia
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
                  Nombre del Proveedor *
                </label>
                <input
                  type="text"
                  required
                  value={formProveedor}
                  onChange={(e) => setFormProveedor(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Contacto / Teléfono
                  </label>
                  <input
                    type="text"
                    value={formContacto}
                    onChange={(e) => setFormContacto(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Ubicación (Ciudad / Zona)
                  </label>
                  <input
                    type="text"
                    value={formUbicacion}
                    onChange={(e) => setFormUbicacion(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Insumo o Producto que Vende
                </label>
                <input
                  type="text"
                  value={formInsumo}
                  onChange={(e) => setFormInsumo(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Especificaciones / Medidas
                  </label>
                  <input
                    type="text"
                    value={formEspecificaciones}
                    onChange={(e) => setFormEspecificaciones(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Costo de Referencia ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formCosto}
                    onChange={(e) => setFormCosto(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Comentarios u Observaciones
                </label>
                <textarea
                  rows={2}
                  value={formComentarios}
                  onChange={(e) => setFormComentarios(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white rounded-2xl p-3 text-xs font-medium focus:outline-none resize-none"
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
                  {saving ? 'Guardando...' : (editingItem ? 'Guardar Cambios' : 'Registrar Proveedor')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
