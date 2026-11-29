import React, { useState } from 'react';
import { 
  ListTodo, 
  Plus, 
  Search, 
  Clock, 
  CheckCircle2, 
  Calendar, 
  MessageSquare, 
  Edit3, 
  Trash2, 
  Send, 
  X, 
  Check,
  Tag as TagIcon,
  History,
  Hourglass,
  Ban,
  RotateCcw
} from 'lucide-react';
import PillSelect from '../components/PillSelect';
import PillDatePicker from '../components/PillDatePicker';

const ESTATUS_CONFIG = {
  'Pendiente': {
    label: 'Pendiente',
    dot: 'bg-yellow-500',
    badge: 'bg-yellow-100 text-yellow-800 border-yellow-200'
  },
  'En espera': {
    label: 'En espera',
    dot: 'bg-blue-500',
    badge: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  'Esperando': {
    label: 'En espera',
    dot: 'bg-blue-500',
    badge: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  'En Proceso': {
    label: 'En espera',
    dot: 'bg-blue-500',
    badge: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  'Atendido': {
    label: 'Atendido',
    dot: 'bg-cyan-500',
    badge: 'bg-cyan-100 text-cyan-800 border-cyan-200'
  },
  'Culminado': {
    label: 'Culminado',
    dot: 'bg-green-500',
    badge: 'bg-green-100 text-green-800 border-green-200'
  }
};

const ESTATUS_OPTIONS = ['Pendiente', 'En espera', 'Atendido', 'Culminado'];

export default function PendientesView({
  pendientes = [],
  onSavePendiente,
  onDeletePendiente,
  onUpdateEstatus,
  onAddComentario,
  onToggleCancelarComentario,
  user
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  
  // Modal Crear / Editar
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  // Form State
  const todayIso = new Date().toISOString().split('T')[0];
  const [formTitulo, setFormTitulo] = useState('');
  const [formDescripcion, setFormDescripcion] = useState('');
  const [formTags, setFormTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [formUrgencia, setFormUrgencia] = useState('Media');
  const [formFechaSolicitud, setFormFechaSolicitud] = useState(todayIso);
  const [formFechaEntrega, setFormFechaEntrega] = useState('');
  const [formEstatus, setFormEstatus] = useState('Pendiente');
  const [saving, setSaving] = useState(false);

  // Modal Bitácora / Seguimiento
  const [bitacoraItem, setBitacoraItem] = useState(null);
  const [expandedBitacoraTags, setExpandedBitacoraTags] = useState(false);
  const [nuevoComentarioTexto, setNuevoComentarioTexto] = useState('');
  const [comentarioNuevoEstatus, setComentarioNuevoEstatus] = useState('');
  const [comentarioAutor, setComentarioAutor] = useState('Nathy');
  const [savingComentario, setSavingComentario] = useState(false);

  // Estado para expandir tags en tarjetas
  const [expandedTagsItemIds, setExpandedTagsItemIds] = useState({});

  const toggleExpandedTags = (id) => {
    setExpandedTagsItemIds(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Normalizar estatus para filtros
  const normalizeStatus = (st) => {
    if (!st) return 'Pendiente';
    if (st === 'Esperando' || st === 'En Proceso') return 'En espera';
    return st;
  };

  // Filtered List
  const filtered = pendientes.filter((item) => {
    const term = searchTerm.toLowerCase();
    const itemTagsStr = (item.tags || []).join(' ').toLowerCase();
    const matchSearch = 
      (item.titulo || '').toLowerCase().includes(term) ||
      (item.descripcion || '').toLowerCase().includes(term) ||
      (item.deQuienDepende || '').toLowerCase().includes(term) ||
      itemTagsStr.includes(term);

    const normItemSt = normalizeStatus(item.estatus);
    const matchStatus = statusFilter === 'Todos' || normItemSt === statusFilter;

    return matchSearch && matchStatus;
  });

  // Metrics
  const totalCount = pendientes.length;
  const pendientesCount = pendientes.filter(p => normalizeStatus(p.estatus) === 'Pendiente').length;
  const enEsperaCount = pendientes.filter(p => normalizeStatus(p.estatus) === 'En espera').length;
  const atendidosCount = pendientes.filter(p => normalizeStatus(p.estatus) === 'Atendido').length;
  const culminadosCount = pendientes.filter(p => normalizeStatus(p.estatus) === 'Culminado').length;

  const handleOpenNew = () => {
    setEditingItem(null);
    setFormTitulo('');
    setFormDescripcion('');
    setFormTags([]);
    setTagInput('');
    setFormUrgencia('Media');
    setFormFechaSolicitud(todayIso);
    setFormFechaEntrega('');
    setFormEstatus('Pendiente');
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormTitulo(item.titulo || '');
    setFormDescripcion(item.descripcion || '');
    setFormTags(Array.isArray(item.tags) ? [...item.tags] : (item.deQuienDepende ? item.deQuienDepende.split(',').map(s => s.trim()).filter(Boolean) : []));
    setTagInput('');
    setFormUrgencia(item.urgencia || 'Media');
    setFormFechaSolicitud(item.fechaSolicitud || todayIso);
    setFormFechaEntrega(item.fechaEntrega || '');
    setFormEstatus(normalizeStatus(item.estatus));
    setIsFormModalOpen(true);
  };

  // Tag Handlers en Modal
  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTagFromInput();
    } else if (e.key === 'Backspace' && !tagInput && formTags.length > 0) {
      setFormTags(prev => prev.slice(0, -1));
    }
  };

  const addTagFromInput = () => {
    const clean = tagInput.trim().replace(/^,|,$/g, '');
    if (clean && !formTags.includes(clean)) {
      setFormTags(prev => [...prev, clean]);
    }
    setTagInput('');
  };

  const removeTag = (tagToRemove) => {
    setFormTags(prev => prev.filter(t => t !== tagToRemove));
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (!formTitulo.trim() && !formDescripcion.trim()) return;

    let currentTags = [...formTags];
    const pendingTag = tagInput.trim().replace(/^,|,$/g, '');
    if (pendingTag && !currentTags.includes(pendingTag)) {
      currentTags.push(pendingTag);
    }

    try {
      setSaving(true);
      await onSavePendiente({
        id: editingItem ? editingItem.id : undefined,
        titulo: formTitulo.trim() || formDescripcion.trim().slice(0, 40),
        descripcion: formDescripcion.trim(),
        tags: currentTags,
        de_quien_depende: currentTags.join(', '),
        urgencia: formUrgencia,
        fecha_solicitud: formFechaSolicitud || todayIso,
        fecha_entrega: formFechaEntrega || '',
        estatus: formEstatus,
        comentarios: editingItem ? editingItem.comentarios : []
      });
      setIsFormModalOpen(false);
      setEditingItem(null);
    } catch (err) {
      console.error('Error al guardar pendiente:', err);
      alert('Error al guardar pendiente: ' + (err.message || ''));
    } finally {
      setSaving(false);
    }
  };

  // Checkbox: toggle Culminado
  const handleToggleCheck = async (item) => {
    const isCulminado = normalizeStatus(item.estatus) === 'Culminado';
    const nuevo = isCulminado ? 'Pendiente' : 'Culminado';
    try {
      await onUpdateEstatus(item.id, nuevo);
    } catch (err) {
      console.error('Error al actualizar estatus:', err);
    }
  };

  const handleStatusChange = async (item, newStatus) => {
    try {
      await onUpdateEstatus(item.id, newStatus);
    } catch (err) {
      console.error('Error al cambiar estatus:', err);
    }
  };

  const handleDelete = async (item) => {
    if (window.confirm(`¿Seguro que deseas eliminar el pendiente "${item.titulo || item.descripcion}"?`)) {
      try {
        await onDeletePendiente(item.id);
        if (bitacoraItem && bitacoraItem.id === item.id) {
          setBitacoraItem(null);
        }
      } catch (err) {
        console.error('Error al eliminar pendiente:', err);
      }
    }
  };

  // Bitácora Handlers
  const handleOpenBitacora = (item) => {
    setBitacoraItem(item);
    setExpandedBitacoraTags(false);
    setNuevoComentarioTexto('');
    setComentarioNuevoEstatus(normalizeStatus(item.estatus));
    setComentarioAutor('Nathy');
  };

  const handleSaveBitacoraComentario = async (e) => {
    e.preventDefault();
    if (!nuevoComentarioTexto.trim() || !bitacoraItem) return;

    try {
      setSavingComentario(true);
      await onAddComentario(bitacoraItem.id, {
        texto: nuevoComentarioTexto.trim(),
        autor: comentarioAutor,
        nuevoEstatus: comentarioNuevoEstatus || undefined
      });

      const nuevo = {
        id: `com-${Date.now()}`,
        fecha: new Date().toISOString().replace('T', ' ').slice(0, 16),
        autor: comentarioAutor,
        texto: nuevoComentarioTexto.trim()
      };
      setBitacoraItem(prev => prev ? {
        ...prev,
        estatus: comentarioNuevoEstatus || prev.estatus,
        comentarios: [...(prev.comentarios || []), nuevo]
      } : null);

      setNuevoComentarioTexto('');
    } catch (err) {
      console.error('Error al agregar comentario:', err);
      alert('Error al guardar comentario en bitácora: ' + (err.message || ''));
    } finally {
      setSavingComentario(false);
    }
  };

  const handleToggleCancelComment = async (commentId, idx) => {
    if (!bitacoraItem) return;
    const targetKey = commentId !== undefined && commentId !== null ? commentId : idx;
    
    const updatedComentarios = (bitacoraItem.comentarios || []).map((c, i) => {
      const match = (commentId && c.id === commentId) || i === idx || (c.id === targetKey);
      if (match) {
        return {
          ...c,
          cancelado: !c.cancelado
        };
      }
      return c;
    });

    const updatedItem = {
      ...bitacoraItem,
      comentarios: updatedComentarios
    };

    setBitacoraItem(updatedItem);

    try {
      if (onToggleCancelarComentario && (commentId || idx !== undefined)) {
        await onToggleCancelarComentario(bitacoraItem.id, commentId || idx);
      } else if (onSavePendiente) {
        await onSavePendiente(updatedItem);
      }
    } catch (err) {
      console.error('Error al cambiar cancelación de comentario:', err);
      if (onSavePendiente) {
        try {
          await onSavePendiente(updatedItem);
        } catch (e2) {
          console.error('Fallback onSavePendiente también falló:', e2);
        }
      }
    }
  };

  return (
    <div className="w-full space-y-5">
      {/* Tarjetas de Resumen de Métricas (4 Estados Clave) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div 
          onClick={() => setStatusFilter(statusFilter === 'Pendiente' ? 'Todos' : 'Pendiente')}
          className={`cursor-pointer bg-white dark:bg-gray-900 border rounded-2xl p-4 transition-all flex items-center justify-between shadow-sm hover:shadow-md ${
            statusFilter === 'Pendiente' ? 'border-amber-400 ring-2 ring-amber-400/25 scale-[1.02]' : 'border-gray-100 hover:border-amber-200'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block mb-1">
              Activos
            </span>
            <span className="text-2xl font-black text-amber-600">{pendientesCount}</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter(statusFilter === 'En espera' ? 'Todos' : 'En espera')}
          className={`cursor-pointer bg-white dark:bg-gray-900 border rounded-2xl p-4 transition-all flex items-center justify-between shadow-sm hover:shadow-md ${
            statusFilter === 'En espera' ? 'border-blue-500 ring-2 ring-blue-500/20 scale-[1.02]' : 'border-gray-100 hover:border-blue-200'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block mb-1">
              En proceso
            </span>
            <span className="text-2xl font-black text-blue-600">{enEsperaCount}</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
            <Hourglass className="w-5 h-5" />
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter(statusFilter === 'Atendido' ? 'Todos' : 'Atendido')}
          className={`cursor-pointer bg-white dark:bg-gray-900 border rounded-2xl p-4 transition-all flex items-center justify-between shadow-sm hover:shadow-md ${
            statusFilter === 'Atendido' ? 'border-cyan-500 ring-2 ring-cyan-500/20 scale-[1.02]' : 'border-gray-100 hover:border-cyan-200'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-600 block mb-1">
              Atendidos
            </span>
            <span className="text-2xl font-black text-cyan-600">{atendidosCount}</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter(statusFilter === 'Culminado' ? 'Todos' : 'Culminado')}
          className={`cursor-pointer bg-white dark:bg-gray-900 border rounded-2xl p-4 transition-all flex items-center justify-between shadow-sm hover:shadow-md ${
            statusFilter === 'Culminado' ? 'border-green-500 ring-2 ring-green-500/20 scale-[1.02]' : 'border-gray-100 hover:border-green-200'
          }`}
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-green-600 block mb-1">
              Culminados
            </span>
            <span className="text-2xl font-black text-green-600">{culminadosCount}</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
            <Check className="w-5 h-5 stroke-[2.5]" />
          </div>
        </div>
      </div>

      {/* Barra de Búsqueda Compacta y Botón Nuevo Pendiente */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-gray-900 p-3 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm text-xs">
        <div className="relative flex items-center w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:ring-2 focus:ring-[#173865]/20 focus:bg-white rounded-full pl-9 pr-8 py-2 text-gray-800 focus:outline-none transition text-xs font-medium"
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')}
              className="absolute right-3 text-gray-400 hover:text-gray-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          onClick={handleOpenNew}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#173865] hover:bg-blue-900 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Nuevo Pendiente
        </button>
      </div>

      {/* Lista de Cuadros de Pendientes */}
      <div className="w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-x-auto shadow-sm">
        {/* Cabecera de columnas para versión web / escritorio */}
        {filtered.length > 0 && (
          <div className="hidden sm:grid grid-cols-[36px_minmax(0,6fr)_minmax(100px,1fr)_minmax(105px,1fr)_minmax(120px,1fr)_minmax(110px,1fr)] items-center gap-3 px-5 py-3 border-b border-gray-100 dark:border-gray-800 text-[11px] font-bold uppercase tracking-wider text-gray-400 bg-gray-50/50 dark:bg-gray-800/40 min-w-[650px] sm:min-w-0">
            <div className="text-center"></div>
            <div className="pl-1">Título</div>
            <div className="text-center">Fecha máxima</div>
            <div className="text-center">Tags</div>
            <div className="text-center">Estatus</div>
            <div className="text-center">Acciones</div>
          </div>
        )}

        {/* Contenido de filas */}
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <ListTodo className="w-10 h-10 mx-auto mb-2 text-gray-300" />
            <p className="text-sm font-bold text-gray-500">No hay pendientes que coincidan con la búsqueda.</p>
            <button
              onClick={handleOpenNew}
              className="mt-3 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-[#173865] rounded-xl text-xs font-bold transition-all"
            >
              Registrar nuevo pendiente
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {filtered.map((item) => {
              const normStatus = normalizeStatus(item.estatus);
              const isCulminado = normStatus === 'Culminado';
              const cfg = ESTATUS_CONFIG[normStatus] || ESTATUS_CONFIG['Pendiente'];
              const comentariosCount = (item.comentarios || []).length;
              const isOverdue = item.fechaEntrega && item.fechaEntrega < todayIso && !isCulminado;

              const itemTags = Array.isArray(item.tags) 
                ? item.tags 
                : (item.deQuienDepende ? item.deQuienDepende.split(',').map(s => s.trim()).filter(Boolean) : []);

              // Detectar número / código de pedido si existe
              let pedidoCode = item.pedido || item.idPedido || item.id_pedido || null;
              if (!pedidoCode) {
                const matchTag = itemTags.find(t => /^(PMD|CMD|COT)-\d+/i.test(t));
                if (matchTag) {
                  pedidoCode = matchTag.toUpperCase();
                } else {
                  const textMatch = ((item.titulo || '') + ' ' + (item.descripcion || '')).match(/\b((?:PMD|CMD|COT)-\d+)\b/i);
                  if (textMatch) pedidoCode = textMatch[1].toUpperCase();
                }
              }

              // Tags excluyendo el código de pedido para no duplicar
              const displayTags = itemTags.filter(t => t.toUpperCase() !== pedidoCode?.toUpperCase());
              const isTagsExpanded = !!expandedTagsItemIds[item.id];

              // Lista unificada de tags: Si hay código de pedido va primero, luego el resto
              const unifiedTags = [];
              if (pedidoCode) {
                unifiedTags.push({ name: pedidoCode, isOrder: true });
              }
              displayTags.forEach(t => {
                if (!unifiedTags.some(u => u.name.toUpperCase() === t.toUpperCase())) {
                  unifiedTags.push({ name: t, isOrder: false });
                }
              });

              return (
                <div 
                  key={item.id}
                  className={`p-3.5 sm:py-3 sm:px-5 transition-colors group ${
                    isCulminado 
                      ? 'bg-gray-50/60 opacity-70 hover:opacity-100' 
                      : 'hover:bg-blue-50/20 bg-white dark:bg-gray-900'
                  }`}
                >
                  {/* ========================================================= */}
                  {/* VERSIÓN ESCRITORIO / WEB (hidden sm:grid): 6 COLUMNAS */}
                  {/* ========================================================= */}
                  <div className="hidden sm:grid grid-cols-[36px_minmax(0,6fr)_minmax(100px,1fr)_minmax(105px,1fr)_minmax(120px,1fr)_minmax(110px,1fr)] items-center gap-3 w-full min-w-[650px] sm:min-w-0">
                    {/* 1. Columna: Checklist */}
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => handleToggleCheck(item)}
                        title={isCulminado ? "Desmarcar culminado" : "Marcar como culminado"}
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all shrink-0 ${
                          isCulminado 
                            ? 'bg-green-500 border-green-500 text-white shadow-xs' 
                            : 'border-gray-300 bg-white hover:border-[#173865]'
                        }`}
                      >
                        {isCulminado && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>
                    </div>

                    {/* 2. Columna: Título (con descripción abajo hasta en 2 líneas) */}
                    <div 
                      onClick={() => handleOpenBitacora(item)}
                      className="flex flex-col min-w-0 cursor-pointer group/title pr-2"
                      title="Clic para ver detalle y bitácora"
                    >
                      <h4 className={`text-sm font-bold tracking-tight line-clamp-2 leading-snug transition-colors ${
                        isCulminado 
                          ? 'line-through text-gray-400' 
                          : 'text-gray-900 dark:text-gray-100 group-hover/title:text-[#173865]'
                      }`}>
                        {item.titulo || item.descripcion}
                      </h4>
                      {item.descripcion && item.descripcion !== item.titulo && (
                        <p className={`text-xs font-normal line-clamp-2 mt-0.5 leading-snug break-words ${
                          isCulminado ? 'line-through text-gray-400' : 'text-gray-500 dark:text-gray-400'
                        }`}>
                          {item.descripcion}
                        </p>
                      )}
                    </div>

                    {/* 3. Columna: Fecha máxima (sin icono para garantizar una sola línea) */}
                    <div className="flex items-center justify-center text-center">
                      {item.fechaEntrega ? (
                        <span className={`inline-block whitespace-nowrap font-mono text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded-lg border ${
                          isOverdue 
                            ? 'text-red-600 bg-red-50 border-red-200' 
                            : 'text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border-gray-200/70 dark:border-gray-700/70'
                        }`}>
                          {item.fechaEntrega}
                        </span>
                      ) : (
                        <span className="text-gray-300 dark:text-gray-600 text-xs font-medium">-</span>
                      )}
                    </div>

                    {/* 4. Columna: Tags (solo un tag y si tiene más el + y la cantidad) */}
                    <div className="flex items-center justify-center gap-1.5 min-w-0">
                      {unifiedTags.length > 0 ? (
                        !isTagsExpanded ? (
                          <div className="flex items-center justify-center gap-1.5 min-w-0">
                            <span 
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold truncate max-w-[95px] border shadow-2xs ${
                                unifiedTags[0].isOrder
                                  ? 'bg-[#173865] text-white border-[#173865]'
                                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                              }`}
                              title={unifiedTags[0].name}
                            >
                              {unifiedTags[0].name}
                            </span>
                            {unifiedTags.length > 1 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleExpandedTags(item.id);
                                }}
                                className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-black bg-blue-50 text-[#173865] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer shrink-0"
                                title="Ver todos los tags"
                              >
                                +{unifiedTags.length - 1}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1 flex-wrap">
                            {unifiedTags.map((tagObj, idx) => (
                              <span 
                                key={idx}
                                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                  tagObj.isOrder
                                    ? 'bg-[#173865] text-white border-[#173865]'
                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                }`}
                              >
                                {tagObj.name}
                              </span>
                            ))}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleExpandedTags(item.id);
                              }}
                              className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-black bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-300 transition-colors cursor-pointer shrink-0"
                              title="Contraer tags"
                            >
                              −
                            </button>
                          </div>
                        )
                      ) : (
                        <span className="text-gray-300 dark:text-gray-600 text-xs font-medium">-</span>
                      )}
                    </div>

                    {/* 5. Columna: Estatus */}
                    <div className="flex items-center justify-center">
                      <PillSelect
                        value={normStatus}
                        onChange={(val) => handleStatusChange(item, val)}
                        options={ESTATUS_OPTIONS}
                        hasCustomColors
                        menuMinWidth={130}
                        className={`text-[11px] font-bold rounded-lg px-2.5 py-1 border shadow-xs transition-all whitespace-nowrap ${cfg.badge}`}
                      />
                    </div>

                    {/* 6. Columna: Acciones (comentarios, editar y borrar) centradas */}
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenBitacora(item)}
                        title="Abrir bitácora y comentarios"
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold border transition-all ${
                          comentariosCount > 0 
                            ? 'bg-blue-50 text-[#173865] border-blue-200 hover:bg-blue-100' 
                            : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{comentariosCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(item)}
                        title="Editar pendiente"
                        className="w-7 h-7 rounded-lg bg-blue-50 text-[#173865] hover:bg-blue-100 flex items-center justify-center transition-colors shadow-2xs"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        title="Eliminar pendiente"
                        className="w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-colors shadow-2xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* ========================================================= */}
                  {/* VERSIÓN MÓVIL (sm:hidden): INTOCADA COMO ESTABA */}
                  {/* ========================================================= */}
                  <div className="sm:hidden flex flex-col gap-2.5 w-full">
                    {/* Parte Superior: Checkbox + Pedido + Tags (1 tag o +X) + Status */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        {/* Checkbox para culminar */}
                        <button
                          type="button"
                          onClick={() => handleToggleCheck(item)}
                          title={isCulminado ? "Desmarcar culminado" : "Marcar como culminado"}
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all shrink-0 ${
                            isCulminado 
                              ? 'bg-green-500 border-green-500 text-white shadow-xs' 
                              : 'border-gray-300 bg-white hover:border-[#173865]'
                          }`}
                        >
                          {isCulminado && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>

                        {/* Número de pedido */}
                        {pedidoCode && (
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#173865] text-white text-[11px] font-black shrink-0 shadow-xs tracking-wide">
                            {pedidoCode}
                          </span>
                        )}

                        {/* Tags con opción +X expandible al dar clic */}
                        {displayTags.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {!isTagsExpanded ? (
                              <>
                                <span 
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 truncate max-w-[130px]"
                                  title={displayTags[0]}
                                >
                                  {displayTags[0]}
                                </span>
                                {displayTags.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleExpandedTags(item.id);
                                    }}
                                    className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-[#173865] border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                                    title="Ver todos los tags"
                                  >
                                    +{displayTags.length - 1}
                                  </button>
                                )}
                              </>
                            ) : (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {displayTags.map((tag, idx) => (
                                  <span 
                                    key={idx}
                                    className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700"
                                  >
                                    {tag}
                                  </span>
                                ))}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleExpandedTags(item.id);
                                  }}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-300 transition-colors cursor-pointer"
                                  title="Ocultar tags adicionales"
                                >
                                  −
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Status Pill Badge / Select */}
                      <div className="shrink-0 flex items-center gap-1.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold border ${cfg.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`}></span>
                          {normStatus}
                        </span>
                      </div>
                    </div>

                    {/* Cuerpo: Título & Texto Descripción (máximo 3 líneas de texto) */}
                    <div 
                      onClick={() => handleOpenBitacora(item)}
                      className="cursor-pointer group/card space-y-1"
                      title="Clic para ver detalle completo y bitácora"
                    >
                      <h4 className={`text-sm font-bold tracking-tight transition-colors ${
                        isCulminado 
                          ? 'line-through text-gray-400' 
                          : 'text-gray-900 dark:text-gray-100 group-hover/card:text-[#173865]'
                      }`}>
                        {item.titulo || item.descripcion}
                      </h4>

                      {item.descripcion && item.descripcion !== item.titulo && (
                        <p className={`text-xs font-normal leading-relaxed line-clamp-3 ${
                          isCulminado ? 'line-through text-gray-400' : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          {item.descripcion}
                        </p>
                      )}
                    </div>

                    {/* Pie de Tarjeta: Comentarios, Fecha y Acciones (Editar/Eliminar) */}
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800 gap-2">
                      <div className="flex items-center gap-3">
                        {/* Botón Comentarios / Bitácora */}
                        <button
                          type="button"
                          onClick={() => handleOpenBitacora(item)}
                          title="Abrir bitácora y comentarios"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                            comentariosCount > 0 
                              ? 'bg-blue-50 text-[#173865] border-blue-200 hover:bg-blue-100' 
                              : 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200'
                          }`}
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{comentariosCount}</span>
                        </button>

                        {/* Fecha Límite si existe */}
                        {item.fechaEntrega && (
                          <div className={`inline-flex items-center gap-1 text-[11px] font-mono ${
                            isOverdue ? 'text-red-600 font-bold' : 'text-gray-500'
                          }`}>
                            <Calendar className="w-3 h-3 text-gray-400" />
                            <span>{item.fechaEntrega}</span>
                          </div>
                        )}
                      </div>

                      {/* Botones de Acción */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          title="Editar pendiente"
                          className="w-7 h-7 rounded-full bg-blue-50 text-[#173865] hover:bg-blue-100 flex items-center justify-center transition-colors shadow-xs"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          title="Eliminar pendiente"
                          className="w-7 h-7 rounded-full bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-colors shadow-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL: BITÁCORA Y SEGUIMIENTO */}
      {bitacoraItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setBitacoraItem(null)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 rounded-2xl w-full max-w-2xl sm:max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90dvh] cursor-default animate-modal-in" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-white border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 text-[#173865] rounded-full flex items-center justify-center">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-900">
                    Bitácora de Seguimiento
                  </h3>
                  <p className="text-xs text-gray-500 truncate max-w-md font-medium">
                    {bitacoraItem.titulo || bitacoraItem.descripcion}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setBitacoraItem(null)}
                className="w-9 h-9 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tags e Info Actual - siempre en una sola línea protegida */}
            <div className="px-4 sm:px-6 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center justify-between text-xs gap-2 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
                <span className="text-gray-400 font-bold uppercase text-[10px] shrink-0">Tags:</span>
                {(bitacoraItem.tags || []).length > 0 ? (
                  expandedBitacoraTags ? (
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0 py-0.5">
                      {bitacoraItem.tags.map((t, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-white text-gray-700 rounded-lg text-[11px] font-semibold border border-gray-200 shrink-0">
                          {t}
                        </span>
                      ))}
                      <button
                        type="button"
                        onClick={() => setExpandedBitacoraTags(false)}
                        className="px-1.5 py-0.5 text-[10px] font-bold text-gray-400 hover:text-gray-600 underline shrink-0 cursor-pointer"
                        title="Contraer tags"
                      >
                        Menos
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      {/* Mostrar solo el primer tag */}
                      <span className="px-2 py-0.5 bg-white text-gray-700 rounded-lg text-[11px] font-semibold border border-gray-200 shrink-0 truncate max-w-[130px]">
                        {bitacoraItem.tags[0]}
                      </span>

                      {/* Contador de tags restantes (+N) */}
                      {bitacoraItem.tags.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setExpandedBitacoraTags(true)}
                          className="px-2 py-0.5 bg-blue-50 text-[#173865] hover:bg-blue-100 rounded-lg text-[10px] font-black border border-blue-200 shrink-0 cursor-pointer transition active:scale-95 shadow-2xs"
                          title="Tocar para ver todos los tags"
                        >
                          +{bitacoraItem.tags.length - 1}
                        </button>
                      )}
                    </div>
                  )
                ) : (
                  <span className="text-gray-400 italic text-[11px]">Sin tags</span>
                )}
              </div>

              {/* Botón de estatus protegido para que NUNCA se deforme ni haga salto de línea */}
              <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 ${ESTATUS_CONFIG[normalizeStatus(bitacoraItem.estatus)]?.badge || ''}`}>
                ● {normalizeStatus(bitacoraItem.estatus)}
              </span>
            </div>

            {/* Historial de Comentarios */}
            <div className="p-5 overflow-y-auto space-y-2 h-[220px] sm:h-[300px] max-h-[45vh]">
              {(!bitacoraItem.comentarios || bitacoraItem.comentarios.length === 0) ? (
                <div className="text-center py-8 text-gray-400 text-xs">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  Aún no hay comentarios en la bitácora. Registra el primer avance abajo.
                </div>
              ) : (
                bitacoraItem.comentarios.map((c, idx) => {
                  const isNathy = (c.autor || '').toLowerCase().includes('nathy');
                  const isCancelado = !!c.cancelado;
                  return (
                    <div 
                      key={c.id || idx} 
                      className={`flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs transition-all ${
                        isCancelado 
                          ? 'bg-gray-100/70 dark:bg-gray-800/40 border border-dashed border-gray-300 dark:border-gray-700 opacity-75' 
                          : 'bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/60 hover:border-blue-200'
                      }`}
                    >
                      {/* En móvil: autor y fecha arriba en una sola fila + botón cancelar a la derecha */}
                      <div className="flex items-center justify-between sm:justify-start gap-2 sm:contents">
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wide border flex-shrink-0 ${
                            isCancelado
                              ? 'bg-gray-200 text-gray-500 border-gray-300 dark:bg-gray-700 dark:text-gray-400 dark:border-gray-600'
                              : isNathy 
                                ? 'bg-rose-100 text-rose-700 border-rose-200' 
                                : 'bg-blue-100 text-[#173865] border-blue-200'
                          }`}>
                            {c.autor || 'Nathy'}
                          </span>

                          <span className="text-[11px] font-mono text-gray-400 flex-shrink-0">
                            {c.fecha || ''}
                          </span>
                        </div>

                        <span className="hidden sm:inline text-gray-300 font-bold flex-shrink-0">:</span>

                        {/* Botón cancelar visible en cabecera en móvil */}
                        <button
                          type="button"
                          onClick={() => handleToggleCancelComment(c.id, idx)}
                          className={`sm:hidden p-1 px-2 rounded-lg transition-colors ml-auto flex items-center gap-1 text-[11px] font-bold ${
                            isCancelado
                              ? 'text-blue-600 hover:bg-blue-50 bg-white border border-blue-200'
                              : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                          }`}
                          title={isCancelado ? "Reactivar comentario" : "Cancelar comentario"}
                        >
                          {isCancelado ? (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span className="text-[10px]">Reactivar</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span className="text-[10px]">Cancelar</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Texto del comentario: si está cancelado, tachado en gris */}
                      <div className={`w-full sm:flex-1 min-w-0 font-medium break-words whitespace-normal leading-relaxed pt-0.5 sm:pt-0 ${
                        isCancelado
                          ? 'line-through text-gray-400 italic'
                          : 'text-gray-800 dark:text-gray-200'
                      }`}>
                        {c.texto}
                      </div>

                      {/* Botón cancelar a la derecha en escritorio */}
                      <button
                        type="button"
                        onClick={() => handleToggleCancelComment(c.id, idx)}
                        className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-all flex-shrink-0 ${
                          isCancelado
                            ? 'text-blue-600 hover:bg-blue-50 bg-white dark:bg-gray-900 border border-blue-200'
                            : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                        }`}
                        title={isCancelado ? "Reactivar comentario" : "Cancelar comentario"}
                      >
                        {isCancelado ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span className="text-[10px]">Reactivar</span>
                          </>
                        ) : (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span className="text-[10px]">Cancelar</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Formulario para nuevo comentario */}
            <form onSubmit={handleSaveBitacoraComentario} className="p-5 bg-gray-50 border-t border-gray-100 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1 pl-2">
                  Escribir avance o nota de bitácora:
                </label>
                <input
                  type="text"
                  required
                  value={nuevoComentarioTexto}
                  onChange={(e) => setNuevoComentarioTexto(e.target.value)}
                  className="w-full bg-white border border-gray-200 focus:ring-2 focus:ring-[#173865] rounded-xl px-4 py-2 text-xs font-medium text-gray-800 focus:outline-none shadow-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 mb-1 pl-2">
                    Autor del comentario:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setComentarioAutor('Nathy')}
                      className={`h-[38px] px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center ${
                        comentarioAutor === 'Nathy'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                          : 'bg-white text-rose-600 border-gray-200 hover:border-rose-300'
                      }`}
                    >
                      Nathy
                    </button>
                    <button
                      type="button"
                      onClick={() => setComentarioAutor('Emi')}
                      className={`h-[38px] px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center ${
                        comentarioAutor === 'Emi'
                          ? 'bg-[#173865] text-white border-[#173865] shadow-md'
                          : 'bg-white text-[#173865] border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      Emi
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 mb-1 pl-2">
                    Cambiar estatus con este comentario:
                  </label>
                  <PillSelect
                    value={comentarioNuevoEstatus || normalizeStatus(bitacoraItem.estatus)}
                    onChange={setComentarioNuevoEstatus}
                    options={ESTATUS_OPTIONS}
                    className="w-full h-[38px] px-4 py-1 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBitacoraItem(null)}
                  className="px-5 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl text-xs font-bold transition-colors"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={savingComentario || !nuevoComentarioTexto.trim()}
                  className="flex items-center gap-1.5 px-5 py-2.5 bg-[#173865] hover:bg-blue-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  {savingComentario ? 'Guardando...' : 'Agregar a Bitácora'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREAR / EDITAR PENDIENTE */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-backdrop-in cursor-pointer" onClick={() => setIsFormModalOpen(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-100 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col cursor-default animate-modal-in" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-white border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 text-[#173865] rounded-full flex items-center justify-center">
                  <ListTodo className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-900">
                    {editingItem ? 'Editar Pendiente' : 'Nuevo Pendiente'}
                  </h3>
                  <p className="text-xs text-gray-400">
                    Ingresa el título, etiquetas (TAGS) y detalles del pendiente
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="w-9 h-9 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveForm} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 pl-2">
                  Título del Pendiente: *
                </label>
                <input
                  type="text"
                  required
                  value={formTitulo}
                  onChange={(e) => setFormTitulo(e.target.value)}
                  className="w-full bg-white border border-gray-200 focus:ring-2 focus:ring-[#173865] rounded-xl px-4 py-2.5 text-xs font-bold text-gray-800 shadow-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 pl-2">
                  Descripción corta o resumen:
                </label>
                <textarea
                  rows={2}
                  value={formDescripcion}
                  onChange={(e) => setFormDescripcion(e.target.value)}
                  className="w-full bg-white border border-gray-200 focus:ring-2 focus:ring-[#173865] rounded-xl p-3 text-xs font-medium text-gray-800 shadow-sm focus:outline-none"
                />
              </div>

              {/* INPUT DE TAGS INTERACTIVO */}
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1 pl-2 flex items-center gap-1.5">
                  <TagIcon className="w-3.5 h-3.5 text-[#173865]" />
                  TAGS:
                </label>

                <div className="w-full bg-white border border-gray-200 focus-within:ring-2 focus-within:ring-[#173865] rounded-xl p-2 flex flex-wrap items-center gap-1.5 min-h-[44px] shadow-sm transition">
                  {formTags.map((tag, idx) => (
                    <span 
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#173865] border border-blue-200 text-xs font-bold"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="text-blue-400 hover:text-red-600 ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}

                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    onBlur={addTagFromInput}
                    className="flex-1 min-w-[120px] bg-transparent text-xs font-medium text-gray-800 focus:outline-none px-2 py-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 pl-2">
                    Fecha Límite / Entrega:
                  </label>
                  <PillDatePicker
                    value={formFechaEntrega}
                    onChange={setFormFechaEntrega}
                    className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs font-bold text-gray-800 shadow-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 pl-2">
                    Estatus inicial:
                  </label>
                  <PillSelect
                    value={formEstatus}
                    onChange={setFormEstatus}
                    options={ESTATUS_OPTIONS}
                    className="w-full px-4 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-[#173865] hover:bg-blue-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all"
                >
                  {saving ? 'Guardando...' : (editingItem ? 'Guardar Cambios' : 'Crear Pendiente')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
