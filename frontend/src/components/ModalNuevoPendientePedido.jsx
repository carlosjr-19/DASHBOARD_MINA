import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  ListTodo, 
  Tag, 
  AlertCircle,
  Calendar,
  Check
} from 'lucide-react';

export default function ModalNuevoPendientePedido({
  isOpen,
  order,
  onClose,
  onSave
}) {
  if (!isOpen || !order) return null;

  const [formTitulo, setFormTitulo] = useState('');
  const [formDescripcion, setFormDescripcion] = useState('');
  const [formAutor, setFormAutor] = useState('Nathy');
  const [manualTags, setManualTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [formUrgencia, setFormUrgencia] = useState('Media');
  const [formFechaEntrega, setFormFechaEntrega] = useState('');
  const [saving, setSaving] = useState(false);

  const descRef = useRef(null);

  const handleDescChange = (e) => {
    setFormDescripcion(e.target.value);
  };

  useEffect(() => {
    if (descRef.current) {
      descRef.current.style.height = 'auto';
      descRef.current.style.height = `${Math.max(42, descRef.current.scrollHeight)}px`;
    }
  }, [formDescripcion]);

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^,|,$/g, '');
    if (clean && !manualTags.includes(clean) && clean.toUpperCase() !== order.id.toUpperCase()) {
      setManualTags(prev => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag();
    } else if (e.key === 'Backspace' && !tagInput && manualTags.length > 0) {
      setManualTags(prev => prev.slice(0, -1));
    }
  };

  const removeManualTag = (tToRemove) => {
    setManualTags(prev => prev.filter(t => t !== tToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formTitulo.trim() && !formDescripcion.trim()) {
      alert('Por favor escribe el título o descripción de la tarea');
      return;
    }

    let finalTags = [...manualTags];
    const pendingTag = tagInput.trim().replace(/^,|,$/g, '');
    if (pendingTag && !finalTags.includes(pendingTag) && pendingTag.toUpperCase() !== order.id.toUpperCase()) {
      finalTags.push(pendingTag);
    }

    // Asegurar que el código de pedido esté al inicio de los tags
    const allTags = [order.id, ...finalTags];
    const todayIso = new Date().toISOString().split('T')[0];

    try {
      setSaving(true);
      await onSave({
        pedido: order.id,
        id_pedido: order.id,
        titulo: formTitulo.trim() || formDescripcion.trim().slice(0, 45),
        descripcion: formDescripcion.trim(),
        tags: allTags,
        de_quien_depende: formAutor,
        urgencia: formUrgencia,
        fecha_solicitud: todayIso,
        fecha_entrega: formFechaEntrega || '',
        estatus: 'Pendiente',
        comentarios: formDescripcion.trim() ? [
          {
            id: `com-${Date.now()}`,
            autor: formAutor,
            fecha: new Date().toISOString().replace('T', ' ').slice(0, 16),
            texto: formDescripcion.trim()
          }
        ] : []
      });
      onClose();
    } catch (err) {
      console.error('Error al crear pendiente de pedido:', err);
      const errMsg = err?.message || (typeof err === 'string' ? err : JSON.stringify(err));
      alert('Error al crear pendiente: ' + errMsg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150 overflow-y-auto overflow-x-hidden">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-lg sm:max-w-xl p-5 sm:p-7 shadow-2xl border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-150 max-h-[90dvh] flex flex-col my-auto overflow-x-hidden min-w-0">
        {/* Cabecera del Modal */}
        <div className="flex items-center justify-between pb-3.5 border-b border-gray-100 dark:border-gray-800 mb-4 shrink-0 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <ListTodo className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-sm sm:text-base text-gray-900 dark:text-gray-100 truncate">
                Nuevo pendiente de pedido
              </h3>
              <p className="text-[11px] text-gray-500 truncate">
                Ligado automáticamente a {order.id} • {order.cliente}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 flex items-center justify-center transition shrink-0 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Formulario scrolleable sin scroll horizontal */}
        <form onSubmit={handleSubmit} className="space-y-3.5 overflow-y-auto overflow-x-hidden pr-0.5 flex-1 min-w-0 w-full">
          {/* Tarjeta resumen del pedido ligado */}
          <div className="p-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 rounded-2xl flex items-center justify-between text-xs min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-gray-500 font-medium">Pedido:</span>
              <span className="px-2.5 py-0.5 rounded-lg bg-[#173865] text-white text-[11px] font-black tracking-wide shadow-2xs">
                {order.id}
              </span>
            </div>
            <span className="font-bold text-gray-800 dark:text-gray-200 truncate ml-2 text-right">
              {order.cliente}
            </span>
          </div>

          {/* Título de la tarea */}
          <div className="min-w-0">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
              Título o tarea a realizar *
            </label>
            <input
              type="text"
              required
              value={formTitulo}
              onChange={(e) => setFormTitulo(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none min-w-0"
            />
          </div>

          {/* Descripción / Redactar lo que se necesita - Auto-expandible */}
          <div className="min-w-0">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
              Descripción o detalles de la tarea
            </label>
            <textarea
              ref={descRef}
              rows={1}
              value={formDescripcion}
              onChange={handleDescChange}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none resize-none overflow-hidden transition-[height] duration-75 block leading-relaxed min-w-0"
            />
          </div>

          {/* Quién lo escribió (Autor) */}
          <div className="min-w-0">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
              Quién lo escribió
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormAutor('Nathy')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                  formAutor === 'Nathy'
                    ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                    : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 hover:bg-gray-100'
                }`}
              >
                {formAutor === 'Nathy' && <Check className="w-3.5 h-3.5" />}
                <span>Nathy</span>
              </button>
              <button
                type="button"
                onClick={() => setFormAutor('Emi')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                  formAutor === 'Emi'
                    ? 'bg-[#173865] text-white border-[#173865] shadow-xs'
                    : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 hover:bg-gray-100'
                }`}
              >
                {formAutor === 'Emi' && <Check className="w-3.5 h-3.5" />}
                <span>Emi</span>
              </button>
            </div>
          </div>

          {/* Tags ligados: Etiqueta fija del pedido + tags manuales adicionales */}
          <div className="min-w-0">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
              Etiquetas del pendiente
            </label>
            <div className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus-within:border-[#173865] focus-within:bg-white dark:focus-within:bg-gray-800 rounded-2xl p-2.5 flex flex-wrap items-center gap-1.5 min-h-[44px] transition min-w-0">
              {/* Etiqueta fija del pedido */}
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#173865] text-white text-[11px] font-black tracking-wide shadow-2xs shrink-0">
                {order.id}
              </span>

              {/* Tags manuales ingresados */}
              {manualTags.map((tag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#173865] border border-blue-200 text-xs font-bold max-w-full truncate"
                >
                  <span className="truncate">{tag}</span>
                  <button
                    type="button"
                    onClick={() => removeManualTag(tag)}
                    className="hover:text-red-500 font-bold ml-0.5 shrink-0"
                  >
                    ×
                  </button>
                </span>
              ))}

              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                onBlur={handleAddTag}
                className="bg-transparent border-none text-xs font-medium text-gray-800 dark:text-gray-100 focus:outline-none flex-1 min-w-[70px] px-1 py-0.5"
              />
            </div>
            <p className="text-[10px] text-gray-400 mt-1 pl-1">
              Presiona Enter o coma para añadir tags adicionales (ej. DTF, Taller, Urgente).
            </p>
          </div>

          {/* Urgencia y Fecha de entrega */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
            <div className="min-w-0">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                Urgencia
              </label>
              <select
                value={formUrgencia}
                onChange={(e) => setFormUrgencia(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-800 dark:text-gray-200 focus:outline-none"
              >
                <option value="Baja">Baja</option>
                <option value="Media">Media</option>
                <option value="Alta">Alta</option>
              </select>
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 pl-1">
                Fecha de entrega (opcional)
              </label>
              <input
                type="date"
                value={formFechaEntrega}
                onChange={(e) => setFormFechaEntrega(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 focus:border-[#173865] focus:bg-white dark:focus:bg-gray-800 rounded-xl px-3 py-2 text-xs font-medium text-gray-800 dark:text-gray-200 focus:outline-none"
              />
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 bg-[#173865] hover:bg-blue-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition"
            >
              {saving ? 'Guardando...' : 'Crear pendiente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
