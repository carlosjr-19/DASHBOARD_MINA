from pydantic import BaseModel

from typing import List, Optional, Union

# --- INSUMOS Y MERMAS ---

class InsumoSchema(BaseModel):

    nombre: str

    detalle: Optional[str] = ""

    medida: Optional[str] = ""

    nota: Optional[str] = ""

    proveedor: Optional[str] = ""

    metodoPago: Optional[str] = "STOCK"

    cant: float = 1.0

    costoUnitario: float = 0.0

    costo: float = 0.0

class MermaSchema(BaseModel):

    material: str

    cant: float = 1.0

    motivo: Optional[str] = ""

    costoUnitario: float = 0.0

    metodoPago: Optional[str] = "STOCK"

class ProductoItemSchema(BaseModel):

    nombre: str

    proveedor: Optional[str] = ""

    cant: float = 1.0

    precioUnitario: float = 0.0

    costoUnitario: float = 0.0

    nota: Optional[str] = ""

    insumos: List[InsumoSchema] = []

    mermas: List[MermaSchema] = []

# --- PEDIDOS Y COTIZACIONES ---

class PedidoCreateSchema(BaseModel):

    id: str

    tipo: Optional[str] = "PEDIDO"

    fecha: Optional[str] = None

    cliente: str

    requiereFactura: bool = False

    tipoPersona: Optional[str] = "Fisica"

    subtotal: float = 0.0

    iva: float = 0.0

    retencionIsr: float = 0.0

    total: float = 0.0

    pagado: float = 0.0

    metodoPagoAnticipo: Optional[str] = "NU MINA"

    costoTotal: float = 0.0

    costoMermasTotal: float = 0.0

    ganancia: float = 0.0

    estatus: str = "Pendiente"

    facturaEstatus: Optional[str] = "-"

    facturaFecha: Optional[str] = None

    facturaArchivoData: Optional[str] = None

    facturaArchivoNombre: Optional[str] = None

    rfc: Optional[str] = None

    razonSocial: Optional[str] = None

    cp: Optional[str] = None

    regimenFiscal: Optional[str] = None

    usoCfdi: Optional[str] = None

    fechaEntrega: Optional[str] = None

    motivoCancelacion: Optional[str] = None

    cotizacionOrigen: Optional[str] = None

    convertidaAPedido: Optional[str] = None

    terminos: Optional[List[str]] = []

    productos: List[ProductoItemSchema] = []

# --- CLIENTES ---

class ClienteSchema(BaseModel):

    nombre: str

    rfc: Optional[str] = ""

    cp: Optional[str] = ""

    regimen: Optional[str] = ""

    usoCfdi: Optional[str] = ""

    correo: Optional[str] = ""

    telefono: Optional[str] = ""

    pedidos: Optional[int] = 0

    deuda: Optional[float] = 0.0

    ganancia: Optional[float] = 0.0

class ClienteProductoSchema(BaseModel):
    id: Optional[int] = None
    clienteNombre: str
    nombre: str
    detalle: Optional[str] = ""
    precioUnitario: float = 0.0
    cantPredeterminada: Optional[float] = 1.0
    totalPiezas: Optional[float] = 0.0
    totalPedidos: Optional[int] = 0
    historialPrecios: Optional[List[dict]] = []
    esRecurrente: Optional[bool] = True
    excluido: Optional[bool] = False

# --- INVENTARIO ---

class InsumoInventarioSchema(BaseModel):

    id: Optional[int] = None

    nombre: str

    detalle: Optional[str] = ""

    tipo: Optional[str] = "INSUMO" # INSUMO, COMPRA, MAQUINARIA

    categoria: Optional[str] = ""

    proveedor: Optional[str] = "Propio"

    precio: float = 0.0

    stock: float = 0.0

    alerta: Optional[float] = 5.0

    estado: Optional[str] = "Operativo" # Excelente, Operativo, Mantenimiento

    fechaAdquisicion: Optional[str] = None

    fecha_adquisicion: Optional[str] = None

    notas: Optional[str] = ""
    metodoPago: Optional[str] = "EFECTIVO"
    tipoPago: Optional[str] = "CONTADO"
    socioReembolso: Optional[str] = ""

    plazoMeses: Optional[int] = 0

    conIntereses: Optional[bool] = False

    montoIntereses: Optional[float] = 0.0

    tarjetaId: Optional[str] = ""

class AgregarStockSchema(BaseModel):
    cant: float
    precio: Optional[float] = None
    fecha: Optional[str] = None
    proveedor: Optional[str] = None
    metodoPago: Optional[str] = None
    socioReembolso: Optional[str] = ""
    notas: Optional[str] = None

# --- TARJETAS Y MSI ---

class TarjetaCreditoSchema(BaseModel):

    id: str # NU TDC, PLATA TDC, MERCADO PAGO

    nombre: str

    banco: Optional[str] = ""

    diaCorte: int

    diaPago: int

    offsetPagoMes: Optional[int] = 1 # 1: mes siguiente, 0: mismo mes

    limiteCredito: Optional[float] = 0.0

    color: Optional[str] = "#173865"

    activa: Optional[bool] = True

class CompraMSISchema(BaseModel):

    id: Optional[int] = None

    tarjetaId: str

    concepto: str

    categoria: Optional[str] = "Maquinaria y Equipo"

    montoTotal: float

    plazoMeses: int = 12

    montoMensual: Optional[float] = None

    mesesPagados: Optional[int] = 0

    fechaInicio: Optional[str] = None

    estado: Optional[str] = "ACTIVA"

    notas: Optional[str] = ""

    conIntereses: Optional[bool] = False

    montoIntereses: Optional[float] = 0.0

    montoTotalConIntereses: Optional[float] = None

    origenInventarioId: Optional[int] = None

# --- MOVIMIENTO CAJA ---

class MovimientoCajaSchema(BaseModel):
    id: Optional[str] = None
    fecha: Optional[str] = None
    tipo: str # INGRESO o EGRESO
    cuenta: str # NU MINA, NU EMI, MERCADO PAGO, EFECTIVO, NU TDC, PLATA TDC
    monto: float
    detalle: str
    pedidoId: Optional[str] = None
    categoria: Optional[str] = "Otros"
    nota: Optional[str] = ""
    desgloseTdc: Optional[str] = ""
    socioReembolso: Optional[str] = ""
    reembolsado: Optional[bool] = False
    reembolsoFecha: Optional[str] = ""
    reembolsoMovimientoId: Optional[str] = ""
    esReembolsoPago: Optional[bool] = False
    reembolsoSocioDestino: Optional[str] = ""

class LiquidarReembolsoSchema(BaseModel):
    socio: str  # "NATHY" o "EMI"
    cuenta: str  # "NU MINA", "EFECTIVO", etc.
    monto: float
    fecha: Optional[str] = None
    nota: Optional[str] = ""
    movimientoIds: Optional[List[str]] = []

# --- RECOLECCION ---

class RecoleccionRepartoItem(BaseModel):

    pedidoId: str

    porcion: float

    itemsCount: Optional[int] = 1

class RecoleccionSchema(BaseModel):

    id: Optional[str] = None

    fecha: Optional[str] = None

    cuenta: Optional[str] = "NU MINA"

    cuentaGasolina: Optional[str] = "NU TDC"

    cuentaDesayuno: Optional[str] = "EFECTIVO"

    cuentaOtros: Optional[str] = "NU EMI"

    gastoGasolina: float = 0.0

    gastoDesayuno: float = 0.0

    gastoOtros: float = 0.0

    totalGasto: float = 0.0

    nota: Optional[str] = ""

    pedidosIds: List[str] = []

    reparto: Optional[List[RecoleccionRepartoItem]] = []

# --- CALCULADORA ---

class MaterialCalculadoraSchema(BaseModel):

    id: Optional[int] = None

    nombre: str

    proveedor: Optional[str] = "Propio"

    ancho: float = 100.0

    alto: float = 100.0

    costo: float = 0.0

    precioCliente: Optional[float] = 0.0

    precio_cliente: Optional[float] = 0.0

# --- PRODUCTO CATALOGO ---

class ProductoCatalogoSchema(BaseModel):

    id: Optional[int] = None

    nombre: str

    proveedor: Optional[str] = "Propio"

    costo: float = 0.0

    margen: float = 0.0

    precio: float = 0.0

    insumos: List[InsumoSchema] = []

# --- FACTURAS CFDI & RESICO ---

class FacturaCFDISchema(BaseModel):

    id: Optional[str] = None

    tipo: str # EMITIDA o RECIBIDA

    uuid: Optional[str] = ""

    serie: Optional[str] = ""

    folio: Optional[str] = ""

    fecha: Optional[str] = None

    rfcEmisor: Optional[str] = ""

    nombreEmisor: Optional[str] = ""

    rfcReceptor: Optional[str] = ""

    nombreReceptor: Optional[str] = ""

    usoCfdi: Optional[str] = ""

    metodoPago: Optional[str] = "PUE"

    formaPago: Optional[str] = "03"

    moneda: Optional[str] = "MXN"

    subtotal: float = 0.0

    descuento: float = 0.0

    ivaTrasladado: float = 0.0

    ivaRetenido: float = 0.0

    isrRetenido: float = 0.0

    total: float = 0.0

    categoria: Optional[str] = "Insumos"

    descripcion: Optional[str] = ""

    archivoNombre: Optional[str] = ""

    esDeducibleIva: Optional[bool] = True

    porcentajeDeducible: Optional[float] = 100.0

    comentarioContador: Optional[str] = ""

class FacturaXMLUploadSchema(BaseModel):

    tipo: Optional[str] = "AUTO" # EMITIDA, RECIBIDA o AUTO

    xmlContent: str

    archivoNombre: Optional[str] = "factura.xml"

# --- PENDIENTES ---

class ComentarioPendienteSchema(BaseModel):

    id: Optional[Union[str, int]] = None

    fecha: Optional[str] = None

    autor: Optional[str] = "Usuario"

    texto: str

    cancelado: Optional[bool] = False

class PendienteCreateSchema(BaseModel):

    id: Optional[int] = None

    titulo: Optional[str] = ""

    tags: Optional[List[str]] = []

    descripcion: Optional[str] = ""

    urgencia: Optional[str] = "Media"

    quien_pide: Optional[str] = ""

    para_quien: Optional[str] = ""

    de_quien_depende: Optional[str] = ""

    fecha_solicitud: Optional[str] = ""

    fecha_entrega: Optional[str] = ""

    estatus: Optional[str] = "Pendiente"

    comentarios: Optional[List[ComentarioPendienteSchema]] = []

class PendienteEstatusUpdate(BaseModel):

    estatus: str

class NuevoComentarioSchema(BaseModel):

    texto: str

    autor: Optional[str] = "Usuario"

    nuevoEstatus: Optional[str] = None

class CancelarMovimientoSchema(BaseModel):

    motivo: str

    canceladoPor: Optional[str] = "Nathy"

class ProveedorInsumoCreateSchema(BaseModel):
    id: Optional[int] = None
    proveedor: str
    contacto_telefono: Optional[str] = ""
    ubicacion: Optional[str] = "Ciudad de México"
    insumo_producto: Optional[str] = ""
    especificaciones: Optional[str] = ""
    costo_referencia: Optional[float] = 0.0
    comentarios: Optional[str] = ""

# --- TICKET EGRESO MULTIDESTINO ---

class PartidaTicketSchema(BaseModel):
    tipoDestino: str  # "PEDIDO", "INSUMO", "COMPRA", "HERRAMIENTA", "OPERATIVO"
    monto: float
    # Modalidad TDC por partida (solo aplica si el ticket se paga con TDC)
    modalidadTdc: Optional[str] = "CONTADO"  # "CONTADO", "MSI", "CON_INTERESES"
    plazoMeses: Optional[int] = 1
    montoIntereses: Optional[float] = 0.0
    # Para PEDIDO:
    pedidoId: Optional[str] = None
    productoId: Optional[int] = None
    productoNombre: Optional[str] = None
    detalleInsumo: Optional[str] = ""
    detalle: Optional[str] = ""
    medida: Optional[str] = ""
    nota: Optional[str] = ""
    proveedor: Optional[str] = ""
    costoUnitario: Optional[float] = None
    nombreInsumo: Optional[str] = None
    # Para INSUMO:
    insumoId: Optional[int] = None
    insumoNombre: Optional[str] = None
    proveedorInsumo: Optional[str] = None
    cant: Optional[float] = 1.0
    # Para COMPRA:
    articulo: Optional[str] = None
    motivo: Optional[str] = None
    # Para HERRAMIENTA:
    herramientaNombre: Optional[str] = None
    herramientaCategoria: Optional[str] = "Herramienta"
    # Para OPERATIVO:
    categoriaOperativa: Optional[str] = "Otros"
    conceptoOperativo: Optional[str] = None

class TicketMultidestinoSchema(BaseModel):
    montoTotal: float
    cuenta: str
    establecimiento: Optional[str] = ""
    socioReembolso: Optional[str] = ""
    fecha: Optional[str] = None
    editCompraMsiId: Optional[int] = None
    partidas: List[PartidaTicketSchema]


