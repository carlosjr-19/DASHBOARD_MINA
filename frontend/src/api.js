// Centralized API client for MINA DESIGN ERP
const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = {
  // Auth
  async login(email, password) {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Error al iniciar sesión');
    }
    return res.json();
  },

  // Pedidos & Cotizaciones
  async getPedidos() {
    const res = await fetch(`${BASE_URL}/pedidos`);
    if (!res.ok) throw new Error('Error al cargar pedidos');
    return res.json();
  },

  async savePedido(pedidoData) {
    const res = await fetch(`${BASE_URL}/pedidos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pedidoData)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Error al guardar el pedido');
    }
    return res.json();
  },

  async updateEstatus(id, estatus, motivoCancelacion = null, fechaEntrega = null) {
    const res = await fetch(`${BASE_URL}/pedidos/${id}/estatus`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estatus, motivoCancelacion, fechaEntrega })
    });
    if (!res.ok) throw new Error('Error al actualizar estatus');
    return res.json();
  },

  async updateFactura(id, facturaData) {
    const res = await fetch(`${BASE_URL}/pedidos/${id}/factura`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(facturaData)
    });
    if (!res.ok) throw new Error('Error al actualizar factura');
    return res.json();
  },

  async deletePedido(id) {
    const res = await fetch(`${BASE_URL}/pedidos/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar pedido');
    return res.json();
  },

  // Inventario
  async getInventario() {
    const res = await fetch(`${BASE_URL}/inventario`);
    if (!res.ok) throw new Error('Error al cargar inventario');
    return res.json();
  },

  async saveInsumo(insumo) {
    const res = await fetch(`${BASE_URL}/inventario`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(insumo)
    });
    if (!res.ok) throw new Error('Error al guardar insumo');
    return res.json();
  },

  async agregarStockInsumo(id, data) {
    const res = await fetch(`${BASE_URL}/inventario/${id}/agregar-stock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Error al agregar stock');
    }
    return res.json();
  },

  async deleteInsumo(id) {
    const res = await fetch(`${BASE_URL}/inventario/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) {
      let msg = 'Error al eliminar insumo';
      try {
        const err = await res.json();
        if (err && err.detail) msg = err.detail;
      } catch (_) {}
      throw new Error(msg);
    }
    return res.json();
  },

  // Finanzas / Movimientos de Caja
  async getMovimientos() {
    const res = await fetch(`${BASE_URL}/finanzas/movimientos`);
    if (!res.ok) throw new Error('Error al cargar movimientos');
    return res.json();
  },

  async getSaldos() {
    const res = await fetch(`${BASE_URL}/finanzas/saldos`);
    if (!res.ok) throw new Error('Error al cargar saldos');
    return res.json();
  },

  async addMovimiento(movimiento) {
    const res = await fetch(`${BASE_URL}/finanzas/movimientos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(movimiento)
    });
    if (!res.ok) throw new Error('Error al guardar movimiento');
    return res.json();
  },

  async deleteMovimiento(id) {
    const res = await fetch(`${BASE_URL}/finanzas/movimientos/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar movimiento');
    return res.json();
  },

  async cancelMovimiento(id, data) {
    const res = await fetch(`${BASE_URL}/finanzas/movimientos/${id}/cancelar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Error al cancelar movimiento');
    }
    return res.json();
  },

  async revertirMovimiento(id) {
    const res = await fetch(`${BASE_URL}/finanzas/movimientos/${id}/revertir`, {
      method: 'PUT'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Error al revertir movimiento');
    }
    return res.json();
  },

  // Control de Reembolsos a Socios (Nathy y Emi)
  async getReembolsosResumen() {
    const res = await fetch(`${BASE_URL}/finanzas/reembolsos/resumen`);
    if (!res.ok) throw new Error('Error al obtener resumen de reembolsos');
    return res.json();
  },

  async liquidarReembolso(data) {
    const res = await fetch(`${BASE_URL}/finanzas/reembolsos/liquidar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Error al liquidar reembolso');
    }
    return res.json();
  },

  // Ticket Egreso Múltiple (Multidestino)
  async addTicketEgresoMultiple(data) {
    const res = await fetch(`${BASE_URL}/finanzas/ticket-egreso-multiple`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Error al guardar ticket de egreso múltiple');
    }
    return res.json();
  },

  // Recolecciones
  async getRecolecciones() {
    const res = await fetch(`${BASE_URL}/finanzas/recolecciones`);
    if (!res.ok) throw new Error('Error al cargar recolecciones');
    return res.json();
  },

  async saveRecoleccion(data) {
    const res = await fetch(`${BASE_URL}/finanzas/recolecciones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Error al registrar recolección');
    return res.json();
  },

  async deleteRecoleccion(id) {
    const res = await fetch(`${BASE_URL}/finanzas/recolecciones/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar recolección');
    return res.json();
  },

  // Calculadora de Área
  async getMaterialesCalculadora() {
    const res = await fetch(`${BASE_URL}/calculadora/materiales`);
    if (!res.ok) throw new Error('Error al cargar materiales');
    return res.json();
  },

  async saveMaterialCalculadora(material) {
    const res = await fetch(`${BASE_URL}/calculadora/materiales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(material)
    });
    if (!res.ok) throw new Error('Error al guardar material');
    return res.json();
  },

  async deleteMaterialCalculadora(id) {
    const res = await fetch(`${BASE_URL}/calculadora/materiales/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar material');
    return res.json();
  },

  // Clientes
  async getClientes() {
    const res = await fetch(`${BASE_URL}/clientes`);
    if (!res.ok) throw new Error('Error al cargar clientes');
    return res.json();
  },

  async saveCliente(cliente) {
    const res = await fetch(`${BASE_URL}/clientes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cliente)
    });
    if (!res.ok) throw new Error('Error al guardar cliente');
    return res.json();
  },

  async deleteCliente(nombre) {
    const res = await fetch(`${BASE_URL}/clientes/${encodeURIComponent(nombre)}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar cliente');
    return res.json();
  },

  // Historial y Catálogo de Productos del Cliente
  async getClienteProductos(nombre) {
    const res = await fetch(`${BASE_URL}/clientes/${encodeURIComponent(nombre)}/productos`);
    if (!res.ok) throw new Error('Error al cargar productos del cliente');
    return res.json();
  },

  async saveClienteProducto(nombre, producto) {
    const res = await fetch(`${BASE_URL}/clientes/${encodeURIComponent(nombre)}/productos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(producto)
    });
    if (!res.ok) throw new Error('Error al guardar producto del cliente');
    return res.json();
  },

  async deleteClienteProducto(nombre, prodNombre) {
    const res = await fetch(`${BASE_URL}/clientes/${encodeURIComponent(nombre)}/productos/${encodeURIComponent(prodNombre)}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar producto del cliente');
    return res.json();
  },

  // Catálogo de Productos y Servicios
  async getCatalogo() {
    const res = await fetch(`${BASE_URL}/catalogo`);
    if (!res.ok) throw new Error('Error al cargar catálogo de productos');
    return res.json();
  },

  async saveProductoCatalogo(producto) {
    const res = await fetch(`${BASE_URL}/catalogo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(producto)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Error al guardar producto en catálogo');
    }
    return res.json();
  },

  async deleteProductoCatalogo(id) {
    const res = await fetch(`${BASE_URL}/catalogo/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar producto del catálogo');
    return res.json();
  },
// Pendientes
  async getPendientes() {
    const res = await fetch(`${BASE_URL}/pendientes`);
    if (!res.ok) throw new Error('Error al cargar pendientes');
    return res.json();
  },

  async savePendiente(pendiente) {
    const res = await fetch(`${BASE_URL}/pendientes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pendiente)
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const msg = typeof data.detail === 'string'
        ? data.detail
        : Array.isArray(data.detail)
          ? data.detail.map(d => `${d.loc ? d.loc.slice(-1)[0] + ': ' : ''}${d.msg || JSON.stringify(d)}`).join(', ')
          : (data.message || 'Error al guardar pendiente');
      throw new Error(msg);
    }
    return res.json();
  },

  async updateEstatusPendiente(id, estatus) {
    const res = await fetch(`${BASE_URL}/pendientes/${id}/estatus`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estatus })
    });
    if (!res.ok) throw new Error('Error al actualizar estatus de pendiente');
    return res.json();
  },

  async addComentarioPendiente(id, comentarioData) {
    const res = await fetch(`${BASE_URL}/pendientes/${id}/comentarios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(comentarioData)
    });
    if (!res.ok) throw new Error('Error al agregar comentario');
    return res.json();
  },

  async toggleCancelarComentario(id, comentarioId) {
    const res = await fetch(`${BASE_URL}/pendientes/${id}/comentarios/${comentarioId}/toggle-cancelar`, {
      method: 'PUT'
    });
    if (!res.ok) throw new Error('Error al cambiar estado de cancelación del comentario');
    return res.json();
  },

  async deletePendiente(id) {
    const res = await fetch(`${BASE_URL}/pendientes/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar pendiente');
    return res.json();
  },

  // Tarjetas de Crédito y Meses Sin Intereses (MSI)
  async getTarjetas() {
    const res = await fetch(`${BASE_URL}/finanzas/tarjetas`);
    if (!res.ok) throw new Error('Error al cargar tarjetas de crédito');
    return res.json();
  },

  async saveTarjeta(tarjeta) {
    const res = await fetch(`${BASE_URL}/finanzas/tarjetas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tarjeta)
    });
    if (!res.ok) throw new Error('Error al guardar tarjeta');
    return res.json();
  },

  async getComprasMSI() {
    const res = await fetch(`${BASE_URL}/finanzas/compras-msi`);
    if (!res.ok) throw new Error('Error al cargar compras a MSI');
    return res.json();
  },

  async saveCompraMSI(compra) {
    const res = await fetch(`${BASE_URL}/finanzas/compras-msi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(compra)
    });
    if (!res.ok) throw new Error('Error al guardar compra a MSI');
    return res.json();
  },

  async abonarMesMSI(id) {
    const res = await fetch(`${BASE_URL}/finanzas/compras-msi/${id}/abonar-mes`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error('Error al registrar abono del mes');
    return res.json();
  },

  async deleteCompraMSI(id) {
    const res = await fetch(`${BASE_URL}/finanzas/compras-msi/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar compra a MSI');
    return res.json();
  },

  // Proveedores
  async getProveedores(filters = {}) {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.proveedor) params.set('proveedor', filters.proveedor);
    if (filters.insumo) params.set('insumo', filters.insumo);
    if (filters.ubicacion) params.set('ubicacion', filters.ubicacion);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${BASE_URL}/proveedores${qs}`);
    if (!res.ok) throw new Error('Error al cargar proveedores');
    return res.json();
  },

  async saveProveedor(item) {
    const res = await fetch(`${BASE_URL}/proveedores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    if (!res.ok) throw new Error('Error al guardar proveedor');
    return res.json();
  },

  async deleteProveedor(id) {
    const res = await fetch(`${BASE_URL}/proveedores/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar proveedor');
    return res.json();
  },
};
