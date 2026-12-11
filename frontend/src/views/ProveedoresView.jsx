import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Phone, 
  MapPin, 
  Edit3, 
  Trash2, 
  X, 
  Building2, 
  MessageCircle,
  ChevronDown,
  ChevronRight,
  Package,
  AlertTriangle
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

  // Estado para expandir/colapsar proveedores
  const [expandedProviders, setExpandedProviders] = useState({});

  // Modal State para Nuevo/Editar Producto e Insumo
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formProveedor, setFormProveedor] = useState('');
  const [formContacto, setFormContacto] = useState('');
  const [formUbicacion, setFormUbicacion] = useState('');
  const [formInsumo, setFormInsumo] = useState('');
  const [formMedidas, setFormMedidas] = useState(''); // Especificaciones
  const [formCosto, setFormCosto] = useState('');
  const [formComentarios, setFormComentarios] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal State para Editar Proveedor desde Afuera (nombre, contacto, ubicación)
  const [isEditGroupModalOpen, setIsEditGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupContacto, setEditGroupContacto] = useState('');
  const [editGroupUbicacion, setEditGroupUbicacion] = useState('');

  // Modal para ver comentario completo
  const [viewCommentItem, setViewCommentItem] = useState(null);

  // Dropdown de proveedores sugeridos estilo Nuevo Pedido
  const [openProviderDrop, setOpenProviderDrop] = useState(false);
  const providerDropRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (providerDropRef.current && !providerDropRef.current.contains(e.target)) {
        setOpenProviderDrop(false);
      }
    };
    if (openProviderDrop) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openProviderDrop]);

  // Mapeo de proveedores conocidos para autocompletar contacto y ubicación y listado alfabético
  const { knownProveedoresMap, knownProveedoresList } = useMemo(() => {
    const map = {};
    const list = [];
    (proveedores || []).forEach(p => {
      const key = (p.proveedor || '').trim();
      if (key && !map[key.toLowerCase()]) {
        const item = {
          proveedor: key,
          contacto: p.contacto_telefono || '',
          ubicacion: p.ubicacion || ''
        };
        map[key.toLowerCase()] = item;
        list.push(item);
      }
    });
    list.sort((a, b) => a.proveedor.localeCompare(b.proveedor, 'es', { sensitivity: 'base' }));
    return { knownProveedoresMap: map, knownProveedoresList: list };
  }, [proveedores]);

  // Lista filtrada reactivamente para el dropdown de proveedores
  const filteredProviders = useMemo(() => {
    const query = (formProveedor || '').trim().toLowerCase();
    if (!query) return knownProveedoresList;
    return knownProveedoresList.filter(p =>
      p.proveedor.toLowerCase().includes(query)
    );
  }, [knownProveedoresList, formProveedor]);

  // Al escribir o seleccionar un proveedor, autollenar contacto y ubicación
  const handleProveedorChange = (val) => {
    setFormProveedor(val);
    const matched = knownProveedoresMap[val.trim().toLowerCase()];
    if (matched) {
      if (matched.contacto) setFormContacto(matched.contacto);
      if (matched.ubicacion) setFormUbicacion(matched.ubicacion);
    }
  };

  // Toggle de acordeón por proveedor
  const toggleExpand = (provKey) => {
    setExpandedProviders(prev => ({
      ...prev,
      [provKey]: !prev[provKey]
    }));
  };

  // Extraer listas para filtros únicos
  const ubicacionesList = useMemo(() => {
    const set = new Set();
    proveedores.forEach(p => {
      if (p.ubicacion) set.add(p.ubicacion.trim());
    });
    return [
      { value: 'TODAS', label: 'Ubicación' },
      ...Array.from(set).sort().map(u => ({ value: u, label: u }))
    ];
  }, [proveedores]);

  const proveedoresList = useMemo(() => {
    const set = new Set();
    proveedores.forEach(p => {
      if (p.proveedor) set.add(p.proveedor.trim());
    });
    return [
      { value: 'TODOS', label: 'Proveedor' },
      ...Array.from(set).sort().map(p => ({ value: p, label: p }))
    ];
  }, [proveedores]);

  // Formato para teléfono limpio (solo dígitos, todo junto)
  const cleanPhone = (phone) => (phone || '').replace(/\D/g, '');

  // Formatear especificaciones: si son números ej. "50 x 30", formatear automáticamente a "50 cm x 30 cm"; si es texto, mostrar tal cual
  const formatMedidas = (input) => {
    if (!input) return '-';
    const trimmed = input.trim();
    if (!trimmed) return '-';

    const dimMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*(?:cm)?\s*[xX*]\s*(\d+(?:\.\d+)?)\s*(?:cm)?$/i);
    if (dimMatch) {
      const num1 = dimMatch[1];
      const num2 = dimMatch[2];
      return `${num1} cm x ${num2} cm`;
    }

    return trimmed;
  };

  const normalizeText = (txt) =>
    (txt || '')
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  // Filtrado reactivo inteligente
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

  // Agrupar los productos por proveedor
  const groupedProveedores = useMemo(() => {
    const groups = {};
    filtered.forEach(item => {
      const key = (item.proveedor || 'Sin proveedor').trim();
      const lowerKey = key.toLowerCase();
      if (!groups[lowerKey]) {
        groups[lowerKey] = {
          key: lowerKey,
          proveedor: key,
          contacto: item.contacto_telefono || '',
          ubicacion: item.ubicacion || '',
          items: []
        };
      }
      if (!groups[lowerKey].contacto && item.contacto_telefono) {
        groups[lowerKey].contacto = item.contacto_telefono;
      }
      if (!groups[lowerKey].ubicacion && item.ubicacion) {
        groups[lowerKey].ubicacion = item.ubicacion;
      }
      groups[lowerKey].items.push(item);
    });
    return Object.values(groups).sort((a, b) => a.proveedor.localeCompare(b.proveedor));
  }, [filtered]);

  const formatMoney = (val) => { const n = Number(val) || 0; const dec = Math.abs(n % 1) > 0.001; return `$${n.toLocaleString('es-MX', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 })}`; };

  // Abrir nuevo proveedor / producto
  const handleOpenNew = () => {
    setEditingItem(null);
    setFormProveedor('');
    setFormContacto('');
    setFormUbicacion('');
    setFormInsumo('');
    setFormMedidas('');
    setFormCosto('');
    setFormComentarios('');
    setOpenProviderDrop(false);
    setIsModalOpen(true);
  };

  // Abrir modal para añadir producto a un proveedor existente
  const handleOpenAddProductToGroup = (group) => {
    setEditingItem(null);
    setFormProveedor(group.proveedor || '');
    setFormContacto(group.contacto || '');
    setFormUbicacion(group.ubicacion || '');
    setFormInsumo('');
    setFormMedidas('');
    setFormCosto('');
    setFormComentarios('');
    setOpenProviderDrop(false);
    setIsModalOpen(true);
  };

  // Abrir modal para editar un producto individual
  const handleOpenEditItem = (item) => {
    setEditingItem(item);
    setFormProveedor(item.proveedor || '');
    setFormContacto(item.contacto_telefono || '');
    setFormUbicacion(item.ubicacion || '');
    setFormInsumo(item.insumo_producto || '');
    setFormMedidas(item.especificaciones || '');
    setFormCosto(item.costo_referencia ? String(item.costo_referencia) : '');
    setFormComentarios(item.comentarios && item.comentarios !== '-' ? item.comentarios : '');
    setOpenProviderDrop(false);
    setIsModalOpen(true);
  };

  // Guardar nuevo o editar producto individual
  const handleSave = async (e) => {
    e.preventDefault();
    if (!formProveedor.trim()) {
      alert('Por favor indica el nombre del proveedor');
      return;
    }

    const especificacionesFinal = formatMedidas(formMedidas);

    try {
      setSaving(true);
      await onSaveProveedor({
        id: editingItem ? editingItem.id : undefined,
        proveedor: formProveedor.trim(),
        contacto_telefono: formContacto.trim(),
        ubicacion: formUbicacion.trim(),
        insumo_producto: formInsumo.trim(),
        especificaciones: especificacionesFinal === '-' ? '' : especificacionesFinal,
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

  // Abrir modal para editar proveedor desde afuera (actualiza nombre, contacto y ubicación de sus productos)
  const handleOpenEditGroup = (group) => {
    setEditingGroup(group);
    setEditGroupName(group.proveedor || '');
    setEditGroupContacto(group.contacto || '');
    setEditGroupUbicacion(group.ubicacion || '');
    setIsEditGroupModalOpen(true);
  };

  const handleSaveEditGroup = async (e) => {
    e.preventDefault();
    if (!editGroupName.trim()) {
      alert('Por favor indica el nombre del proveedor');
      return;
    }

    try {
      setSaving(true);
      for (const item of editingGroup.items) {
        await onSaveProveedor({
          ...item,
          proveedor: editGroupName.trim(),
          contacto_telefono: editGroupContacto.trim(),
          ubicacion: editGroupUbicacion.trim()
        });
      }
      setIsEditGroupModalOpen(false);
      setEditingGroup(null);
    } catch (err) {
      console.error('Error al actualizar proveedor:', err);
      alert('Error al actualizar proveedor: ' + (err.message || ''));
    } finally {
      setSaving(false);
    }
  };

  // Eliminar proveedor completo desde afuera (con confirmación de que elimina todos sus productos)
  const handleDeleteGroup = async (group) => {
    const count = group.items.length;
    const confirmMsg = count === 1
      ? `¿Seguro que deseas eliminar al proveedor "${group.proveedor}" y su producto registrado? Esta acción no se puede deshacer.`
      : `¿Seguro que deseas eliminar al proveedor "${group.proveedor}" y sus ${count} productos asociados? Se eliminarán todos los productos que conllevan.`;

    if (window.confirm(confirmMsg)) {
      try {
        setSaving(true);
        for (const item of group.items) {
          await onDeleteProveedor(item.id);
        }
      } catch (err) {
        console.error('Error al eliminar grupo de proveedor:', err);
        alert('Error al eliminar proveedor: ' + (err.message || ''));
      } finally {
        setSaving(false);
      }
    }
  };

  // Eliminar un producto individual dentro del proveedor
  const handleDeleteIndividual = async (item) => {
    if (window.confirm(`¿Seguro que deseas eliminar el producto "${item.insumo_producto || 'Sin insumo'}" de ${item.proveedor}?`)) {
      try {
        await onDeleteProveedor(item.id);
      } catch (err) {
        console.error('Error al eliminar producto:', err);
        alert('Error al eliminar producto: ' + (err.message || ''));
      }
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Barra de Búsqueda completa arriba y Filtros con botón + abajo */}
      <div className="bg-white dark:bg-gray-900 p-3 sm:p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-2.5">
        {/* Barra de búsqueda completa que abarca todo el ancho */}
        <div className="relative w-full">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:ring-2 focus:ring-[#173865]/20 focus:bg-white dark:focus:bg-gray-800 rounded-xl pl-9 pr-8 py-2 text-gray-800 dark:text-gray-100 focus:outline-none transition text-xs font-medium"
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

        {/* Fila inferior: Ubicación, Proveedor y a la derecha el botón + para no requerir scroll */}
        <div className="flex items-center gap-2 justify-between w-full">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {/* Pastilla directa de Ubicación */}
            <div className="min-w-0 flex-1 sm:flex-initial">
              <PillSelect
                value={filtroUbicacion}
                onChange={setFiltroUbicacion}
                options={ubicacionesList}
                menuMinWidth={180}
                className="w-full sm:w-auto px-3 py-2 text-xs font-bold justify-between"
              />
            </div>

            {/* Pastilla directa de Proveedor */}
            <div className="min-w-0 flex-1 sm:flex-initial">
              <PillSelect
                value={filtroProveedor}
                onChange={setFiltroProveedor}
                options={proveedoresList}
                menuMinWidth={180}
                className="w-full sm:w-auto px-3 py-2 text-xs font-bold justify-between"
              />
            </div>
          </div>

          {/* Botón con el símbolo de más a la derecha */}
          <button
            onClick={handleOpenNew}
            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-[#173865] hover:bg-blue-900 text-white rounded-xl text-xs font-bold shadow-sm hover:shadow transition-all active:scale-95 shrink-0"
            title="Añadir nuevo proveedor"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Nuevo proveedor</span>
          </button>
        </div>
      </div>

      {/* Contenido: Si se busca por producto o texto, mostrar directamente la lista de productos encontrados */}
      {searchTerm.trim() ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-4 sm:px-6 text-left whitespace-nowrap">Producto</th>
                  <th className="py-3.5 px-4 text-left whitespace-nowrap">Proveedor</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Contacto</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Ubicación</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Especificaciones</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Costo referencia</th>
                  <th className="py-3.5 px-3 text-center min-w-[140px]">Comentarios</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400">
                      No se encontraron productos que coincidan con la búsqueda.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const phoneDigits = cleanPhone(item.contacto_telefono);
                    return (
                      <tr key={item.id} className="hover:bg-blue-50/20 dark:hover:bg-gray-800/40 transition-colors">
                        {/* Producto */}
                        <td className="py-3.5 px-4 sm:px-6 font-bold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {item.insumo_producto || '-'}
                        </td>

                        {/* Proveedor */}
                        <td className="py-3.5 px-4 font-bold text-[#173865] dark:text-blue-400 whitespace-nowrap">
                          {item.proveedor || '-'}
                        </td>

                        {/* Contacto */}
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          {item.contacto_telefono ? (
                            <a
                              href={`tel:${phoneDigits}`}
                              className="inline-flex items-center justify-center gap-1.5 font-bold text-[#173865] hover:text-rose-600 hover:underline transition-colors group"
                              title="Tocar para llamar directamente"
                            >
                              <Phone className="w-3.5 h-3.5 text-rose-500 group-hover:scale-110 transition-transform shrink-0" />
                              <span>{phoneDigits || item.contacto_telefono}</span>
                            </a>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>

                        {/* Ubicación */}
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

                        {/* Especificaciones */}
                        <td className="py-3.5 px-3 text-center text-gray-600 dark:text-gray-400 whitespace-nowrap">
                          {formatMedidas(item.especificaciones)}
                        </td>

                        {/* Costo referencia */}
                        <td className="py-3.5 px-3 text-center font-black text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {item.costo_referencia ? formatMoney(item.costo_referencia) : '-'}
                        </td>

                        {/* Comentarios */}
                        <td className="py-3.5 px-3 text-center">
                          {item.comentarios && item.comentarios !== '-' ? (
                            <button
                              type="button"
                              onClick={() => setViewCommentItem(item)}
                              className="max-w-xs mx-auto block text-gray-600 dark:text-gray-300 hover:text-[#173865] hover:underline truncate cursor-pointer transition text-center text-[11px]"
                              title="Tocar para ver comentario completo"
                            >
                              {item.comentarios}
                            </button>
                          ) : (
                            <span className="text-gray-400 text-[11px]">-</span>
                          )}
                        </td>

                        {/* Acciones */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditItem(item)}
                              className="p-1.5 text-gray-400 hover:text-[#173865] hover:bg-blue-50 dark:hover:bg-gray-800 rounded-lg transition"
                              title="Editar este producto"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteIndividual(item)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-gray-800 rounded-lg transition"
                              title="Eliminar este producto"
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
      ) : (
        /* Tabla agrupada por proveedor con acordeón para productos */
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-4 sm:px-6 text-left">Proveedor</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Contacto</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Ubicación</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Productos</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                {groupedProveedores.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-400">
                      No se encontraron proveedores que coincidan con los filtros.
                    </td>
                  </tr>
                ) : (
                  groupedProveedores.map((group) => {
                    const isExpanded = !!expandedProviders[group.key];
                    const phoneDigits = cleanPhone(group.contacto);

                    return (
                      <React.Fragment key={group.key}>
                        {/* Fila principal del Proveedor (Afuera / Colapsado) */}
                        <tr className={`transition-colors ${
                          isExpanded 
                            ? 'bg-blue-50/30 dark:bg-blue-950/20' 
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/50'
                        }`}>
                          {/* Nombre del Proveedor con botón de desplegar */}
                          <td className="py-3.5 px-4 sm:px-6 font-bold text-gray-900 dark:text-gray-100 text-left">
                            <button
                              type="button"
                              onClick={() => toggleExpand(group.key)}
                              className="flex items-center gap-2.5 text-left group/prov focus:outline-none"
                              title={isExpanded ? 'Colapsar productos' : 'Desplegar productos'}
                            >
                              <span className="w-6 h-6 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 flex items-center justify-center shrink-0 group-hover/prov:bg-blue-100 group-hover/prov:text-[#173865] transition-colors">
                                {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                              </span>
                              <span className="font-bold text-sm text-gray-900 dark:text-gray-100 group-hover/prov:text-[#173865] transition-colors">
                                {group.proveedor}
                              </span>
                            </button>
                          </td>

                          {/* Contacto directo */}
                          <td className="py-3.5 px-3 text-center whitespace-nowrap">
                            {group.contacto ? (
                              <a
                                href={`tel:${phoneDigits}`}
                                className="inline-flex items-center justify-center gap-1.5 font-bold text-[#173865] hover:text-rose-600 hover:underline transition-colors group"
                                title="Tocar para llamar directamente"
                              >
                                <Phone className="w-3.5 h-3.5 text-rose-500 group-hover:scale-110 transition-transform shrink-0" />
                                <span>{phoneDigits || group.contacto}</span>
                              </a>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>

                          {/* Ubicación */}
                          <td className="py-3.5 px-3 text-center whitespace-nowrap text-gray-600 dark:text-gray-300">
                            {group.ubicacion ? (
                              <span className="inline-flex items-center justify-center gap-1">
                                <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                                <span>{group.ubicacion}</span>
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>

                          {/* Pastilla con cantidad de productos (clic para desplegar) */}
                          <td className="py-3.5 px-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleExpand(group.key)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                                isExpanded 
                                  ? 'bg-[#173865] text-white shadow-xs' 
                                  : 'bg-blue-50 text-[#173865] border border-blue-100 hover:bg-blue-100'
                              }`}
                              title="Tocar para desplegar o colapsar productos"
                            >
                              <Package className="w-3 h-3 shrink-0" />
                              <span>{group.items.length} {group.items.length === 1 ? 'producto' : 'productos'}</span>
                            </button>
                          </td>

                          {/* Acciones a nivel de Proveedor desde afuera */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenAddProductToGroup(group)}
                                className="p-1.5 text-[#173865] hover:bg-blue-50 dark:hover:bg-gray-800 rounded-lg transition"
                                title="Añadir producto a este proveedor"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditGroup(group)}
                                className="p-1.5 text-gray-400 hover:text-[#173865] hover:bg-blue-50 dark:hover:bg-gray-800 rounded-lg transition"
                                title="Editar datos del proveedor (nombre, contacto, ubicación)"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteGroup(group)}
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-gray-800 rounded-lg transition"
                                title="Eliminar proveedor y todos sus productos"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Fila Desplegada: Lista de Productos y Especificaciones de este Proveedor */}
                        {isExpanded && (
                          <tr className="bg-slate-50/80 dark:bg-gray-950/40">
                            <td colSpan={5} className="py-2.5 px-3 sm:px-6">
                              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-2 sm:p-3 shadow-2xs">
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                      <tr className="border-b border-gray-100 dark:border-gray-800 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                        <th className="py-2 px-3 text-left">Producto</th>
                                        <th className="py-2 px-3 text-center whitespace-nowrap">Especificaciones</th>
                                        <th className="py-2 px-3 text-center whitespace-nowrap">Costo referencia</th>
                                        <th className="py-2 px-3 text-center min-w-[160px]">Comentarios</th>
                                        <th className="py-2 px-3 text-center whitespace-nowrap">Acciones</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                      {group.items.map((prod) => (
                                        <tr key={prod.id} className="hover:bg-blue-50/20 dark:hover:bg-gray-800/40 transition-colors">
                                          {/* Producto */}
                                          <td className="py-2.5 px-3 font-semibold text-gray-900 dark:text-gray-100">
                                            {prod.insumo_producto || '-'}
                                          </td>

                                          {/* Especificaciones */}
                                          <td className="py-2.5 px-3 text-center text-gray-600 dark:text-gray-400 whitespace-nowrap">
                                            {formatMedidas(prod.especificaciones)}
                                          </td>

                                          {/* Costo de referencia */}
                                          <td className="py-2.5 px-3 text-center font-black text-gray-900 dark:text-gray-100 whitespace-nowrap">
                                            {prod.costo_referencia ? formatMoney(prod.costo_referencia) : '-'}
                                          </td>

                                          {/* Comentarios */}
                                          <td className="py-2.5 px-3 text-center">
                                            {prod.comentarios && prod.comentarios !== '-' ? (
                                              <button
                                                type="button"
                                                onClick={() => setViewCommentItem(prod)}
                                                className="max-w-xs mx-auto block text-gray-600 dark:text-gray-300 hover:text-[#173865] hover:underline truncate cursor-pointer transition text-center text-[11px]"
                                                title="Tocar para ver comentario completo"
                                              >
                                                {prod.comentarios}
                                              </button>
                                            ) : (
                                              <span className="text-gray-400 text-[11px]">-</span>
                                            )}
                                          </td>

                                          {/* Acciones individuales */}
                                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                            <div className="flex items-center justify-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() => handleOpenEditItem(prod)}
                                                className="p-1 text-gray-400 hover:text-[#173865] hover:bg-blue-50 dark:hover:bg-gray-800 rounded-md transition"
                                                title="Editar este producto"
                                              >
                                                <Edit3 className="w-3.5 h-3.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteIndividual(prod)}
                                                className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-gray-800 rounded-md transition"
                                                title="Eliminar este producto"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Registrar nuevo producto / proveedor (con autocompletado inteligente) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-md w-[92vw] sm:w-full p-5 sm:p-6 shadow-2xl border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-150 max-h-[85vh] sm:max-h-[90vh] flex flex-col my-auto">
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100 dark:border-gray-800 mb-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 text-[#173865] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                    {editingItem ? 'Editar producto de proveedor' : 'Registrar nuevo producto o proveedor'}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Datos de contacto, producto y precio de referencia
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 flex items-center justify-center transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 overflow-y-auto pr-1 flex-1">
              <div className="relative" ref={providerDropRef}>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Nombre del proveedor *
                </label>
                <input
                  type="text"
                  required
                  value={formProveedor}
                  onFocus={(e) => {
                    e.stopPropagation();
                    setOpenProviderDrop(true);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenProviderDrop(true);
                  }}
                  onChange={(e) => {
                    handleProveedorChange(e.target.value);
                    setOpenProviderDrop(true);
                  }}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-bold focus:outline-none transition"
                />

                {openProviderDrop && filteredProviders.length > 0 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-gray-900 rounded-2xl shadow-[0_14px_38px_-6px_rgba(23,56,101,0.22)] border border-gray-100 dark:border-gray-800 p-1.5 z-50 max-h-52 overflow-y-auto animate-modal-in"
                  >
                    {filteredProviders.map((p, i) => (
                      <div
                        key={p.proveedor || i}
                        onClick={() => {
                          handleProveedorChange(p.proveedor);
                          setOpenProviderDrop(false);
                        }}
                        className="px-4 py-2 rounded-xl hover:bg-[#eff4ff] dark:hover:bg-blue-950/40 hover:text-[#173865] dark:hover:text-blue-300 cursor-pointer text-xs font-bold text-gray-700 dark:text-gray-200 flex justify-between items-center transition-colors"
                      >
                        <span>{p.proveedor}</span>
                        {(p.contacto || p.ubicacion) && (
                          <span className="text-[11px] text-gray-400 font-normal">
                            {p.contacto || p.ubicacion}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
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
                {/* Especificaciones como texto libre */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                    Especificaciones
                  </label>
                  <input
                    type="text"
                    value={formMedidas}
                    onChange={(e) => setFormMedidas(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                  />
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
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-[#173865] hover:bg-blue-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition"
                >
                  {saving ? 'Guardando...' : (editingItem ? 'Guardar cambios' : 'Registrar producto')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Editar Proveedor desde Afuera (Actualiza datos de contacto y ubicación de todos sus productos) */}
      {isEditGroupModalOpen && editingGroup && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-md w-[92vw] sm:w-full p-5 sm:p-6 shadow-2xl border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-150 flex flex-col my-auto">
            <div className="flex items-center justify-between pb-3.5 border-b border-gray-100 dark:border-gray-800 mb-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 text-[#173865] flex items-center justify-center shrink-0">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                    Editar datos del proveedor
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Se actualizarán {editingGroup.items.length} {editingGroup.items.length === 1 ? 'producto asociado' : 'productos asociados'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditGroupModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 flex items-center justify-center transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditGroup} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Nombre del proveedor *
                </label>
                <input
                  type="text"
                  required
                  value={editGroupName}
                  onChange={(e) => setEditGroupName(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Contacto / Teléfono
                </label>
                <input
                  type="text"
                  value={editGroupContacto}
                  onChange={(e) => setEditGroupContacto(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                  Ubicación
                </label>
                <input
                  type="text"
                  value={editGroupUbicacion}
                  onChange={(e) => setEditGroupUbicacion(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsEditGroupModalOpen(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-[#173865] hover:bg-blue-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition"
                >
                  {saving ? 'Guardando...' : 'Guardar proveedor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para ver comentario completo */}
      {viewCommentItem && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 text-[#173865] flex items-center justify-center">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                    Comentario del producto
                  </h3>
                  <p className="text-xs text-gray-500">
                    {viewCommentItem.proveedor} • {viewCommentItem.insumo_producto}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewCommentItem(null)}
                className="w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 text-xs text-gray-700 dark:text-gray-300 leading-relaxed max-h-60 overflow-y-auto whitespace-pre-wrap">
              {viewCommentItem.comentarios}
            </div>
            <button
              onClick={() => setViewCommentItem(null)}
              className="w-full py-2.5 bg-[#173865] hover:bg-blue-900 text-white rounded-xl text-xs font-bold shadow-md transition"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
