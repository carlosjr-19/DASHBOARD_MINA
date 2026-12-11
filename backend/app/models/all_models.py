from sqlalchemy import Column, Integer, String, Float, Boolean, Date, Text, ForeignKey, Enum

from sqlalchemy.orm import relationship

from ..database import Base

import datetime

class Pedido(Base):

    __tablename__ = "pedidos"

    id = Column(String, primary_key=True, index=True) # e.g. PMD-001, CMD-001

    tipo = Column(String, default="PEDIDO") # PEDIDO o COTIZACION

    fecha = Column(String, default=lambda: datetime.date.today().isoformat())

    cliente = Column(String, index=True)

    requiere_factura = Column(Boolean, default=False)

    tipo_persona = Column(String, default="Fisica")

    subtotal = Column(Float, default=0.0)

    iva = Column(Float, default=0.0)

    retencion_isr = Column(Float, default=0.0)

    total = Column(Float, default=0.0)

    pagado = Column(Float, default=0.0)

    metodo_pago_anticipo = Column(String, default="NU MINA")

    costo_insumos = Column(Float, default=0.0)

    costo_mermas = Column(Float, default=0.0)

    ganancia_neta = Column(Float, default=0.0)

    estatus = Column(String, default="Pendiente") # Pendiente, En Proceso, Terminado, Entregado, Cancelado, Cotización, Convertida

    factura_estatus = Column(String, default="-") # -, Pendiente, Generada

    factura_fecha = Column(String, nullable=True)

    factura_archivo_data = Column(Text, nullable=True)

    factura_archivo_nombre = Column(String, nullable=True)

    # Datos fiscales

    rfc = Column(String, nullable=True)

    razon_social = Column(String, nullable=True)

    cp = Column(String, nullable=True)

    regimen_fiscal = Column(String, nullable=True)

    uso_cfdi = Column(String, nullable=True)

    fecha_entrega = Column(String, nullable=True)

    motivo_cancelacion = Column(Text, nullable=True)

    cotizacion_origen = Column(String, nullable=True)

    convertida_a_pedido = Column(String, nullable=True)

    terminos = Column(Text, nullable=True)

    productos = relationship("PedidoProducto", back_populates="pedido", cascade="all, delete-orphan")

class PedidoProducto(Base):

    __tablename__ = "pedido_productos"

    id = Column(Integer, primary_key=True, autoincrement=True)

    pedido_id = Column(String, ForeignKey("pedidos.id"), index=True)

    nombre = Column(String)

    proveedor = Column(String, nullable=True)

    cant = Column(Float, default=1.0)

    precio_unitario = Column(Float, default=0.0)

    costo_unitario = Column(Float, default=0.0)

    nota = Column(String, nullable=True)

    pedido = relationship("Pedido", back_populates="productos")

    insumos = relationship("PedidoInsumo", back_populates="producto", cascade="all, delete-orphan")

    mermas = relationship("PedidoMerma", back_populates="producto", cascade="all, delete-orphan")

class PedidoInsumo(Base):

    __tablename__ = "pedido_insumos"

    id = Column(Integer, primary_key=True, autoincrement=True)

    producto_id = Column(Integer, ForeignKey("pedido_productos.id"), index=True)

    pedido_id = Column(String, index=True)

    nombre = Column(String)

    detalle = Column(String, nullable=True)

    medida = Column(String, default="")

    nota = Column(String, nullable=True)

    proveedor = Column(String, nullable=True)

    metodo_pago = Column(String, default="STOCK") # STOCK, NU MINA, NU EMI, MERCADO PAGO, EFECTIVO, NU TDC, PLATA TDC

    cant = Column(Float, default=1.0)

    costo_unitario = Column(Float, default=0.0)

    costo = Column(Float, default=0.0)

    producto = relationship("PedidoProducto", back_populates="insumos")

class PedidoMerma(Base):

    __tablename__ = "pedido_mermas"

    id = Column(Integer, primary_key=True, autoincrement=True)

    producto_id = Column(Integer, ForeignKey("pedido_productos.id"), index=True)

    material = Column(String)

    cant = Column(Float, default=1.0)

    motivo = Column(String, nullable=True)

    costo_unitario = Column(Float, default=0.0)

    metodo_pago = Column(String, default="STOCK")

    producto = relationship("PedidoProducto", back_populates="mermas")

class Cliente(Base):

    __tablename__ = "clientes"

    id = Column(Integer, primary_key=True, autoincrement=True)

    nombre = Column(String, unique=True, index=True)

    rfc = Column(String, default="")

    cp = Column(String, default="")

    regimen = Column(String, default="")

    uso_cfdi = Column(String, default="")

    correo = Column(String, default="")

    telefono = Column(String, default="")

    pedidos_totales = Column(Integer, default=0)

    deuda = Column(Float, default=0.0)

    ganancia_total = Column(Float, default=0.0)

class ClienteProductoRecurrente(Base):
    __tablename__ = "cliente_productos_recurrentes"

    id = Column(Integer, primary_key=True, autoincrement=True)
    cliente_nombre = Column(String, index=True)
    nombre = Column(String)
    detalle = Column(String, default="")
    precio_unitario = Column(Float, default=0.0)
    cant_predeterminada = Column(Float, default=1.0)
    total_piezas = Column(Float, default=0.0)
    total_pedidos = Column(Integer, default=0)
    historial_precios = Column(Text, default="[]")
    es_recurrente = Column(Boolean, default=True)
    excluido = Column(Boolean, default=False)

class InsumoInventario(Base):

    __tablename__ = "inventario"

    id = Column(Integer, primary_key=True, autoincrement=True)

    nombre = Column(String, index=True)

    detalle = Column(String, default="")

    tipo = Column(String, default="INSUMO") # INSUMO, COMPRA, MAQUINARIA

    categoria = Column(String, default="")

    proveedor = Column(String, default="Propio")

    precio = Column(Float, default=0.0)

    stock = Column(Float, default=0.0)

    alerta = Column(Float, default=5.0)

    estado = Column(String, default="Operativo") # Excelente, Operativo, Mantenimiento

    fecha_adquisicion = Column(String, default=lambda: datetime.date.today().isoformat())

    notas = Column(String, default="")

    metodo_pago = Column(String, default="EFECTIVO")

    tipo_pago = Column(String, default="CONTADO")

    plazo_meses = Column(Integer, default=0)

    con_intereses = Column(Boolean, default=False)

    monto_intereses = Column(Float, default=0.0)

    tarjeta_id = Column(String, default="")

    movimientos = relationship("MovimientoInventario", back_populates="insumo", cascade="all, delete-orphan")

class MovimientoInventario(Base):

    __tablename__ = "movimientos_inventario"

    id = Column(Integer, primary_key=True, autoincrement=True)

    insumo_id = Column(Integer, ForeignKey("inventario.id"), index=True, nullable=True)

    insumo_nombre = Column(String, index=True)

    pedido_id = Column(String, index=True)

    tipo = Column(String, default="CONSUMO") # CONSUMO o MERMA

    cant = Column(Float, default=0.0)

    fecha = Column(String, default=lambda: datetime.date.today().isoformat())

    motivo = Column(String, nullable=True)

    proveedor = Column(String, default="")
    costo_total = Column(Float, default=0.0)
    costo_unitario = Column(Float, default=0.0)
    cant_restante = Column(Float, default=0.0)

    insumo = relationship("InsumoInventario", back_populates="movimientos")

class MovimientoCaja(Base):

    __tablename__ = "movimientos_caja"

    id = Column(String, primary_key=True, index=True)

    fecha = Column(String, default=lambda: datetime.date.today().isoformat())

    tipo = Column(String, index=True) # INGRESO o EGRESO

    cuenta = Column(String, index=True) # NU MINA, NU EMI, MERCADO PAGO, EFECTIVO, NU TDC, PLATA TDC

    monto = Column(Float, default=0.0)

    detalle = Column(String)

    pedido_id = Column(String, nullable=True)

    es_egreso_pedido = Column(Boolean, default=False)

    categoria = Column(String, default="Otros")

    nota = Column(String, default="")

    cancelado = Column(Boolean, default=False)
    cancelado_motivo = Column(String, default="")
    cancelado_por = Column(String, default="")
    cancelado_fecha = Column(String, default="")

    # Desglose de TDC (compras a meses / cuotas pagadas en JSON)
    desglose_tdc = Column(String, default="")

    # Control de Reembolsos a Socios (Nathy / Emi)
    socio_reembolso = Column(String, default="")  # "NATHY", "EMI", o "" / "MINA"
    reembolsado = Column(Boolean, default=False)
    reembolso_fecha = Column(String, default="")
    reembolso_movimiento_id = Column(String, default="")
    es_reembolso_pago = Column(Boolean, default=False)
    reembolso_socio_destino = Column(String, default="")

class Recoleccion(Base):

    __tablename__ = "recolecciones"

    id = Column(String, primary_key=True, index=True) # REC-001

    fecha = Column(String, default=lambda: datetime.date.today().isoformat())

    cuenta = Column(String, index=True) # Cuenta de pago

    gasto_gasolina = Column(Float, default=0.0)

    gasto_desayuno = Column(Float, default=0.0)

    gasto_otros = Column(Float, default=0.0)

    total_gasto = Column(Float, default=0.0)

    num_pedidos = Column(Integer, default=1)

    porcion_por_pedido = Column(Float, default=0.0)

    nota = Column(String, default="")

    pedidos = relationship("RecoleccionPedido", back_populates="recoleccion", cascade="all, delete-orphan")

class RecoleccionPedido(Base):

    __tablename__ = "recoleccion_pedidos"

    id = Column(Integer, primary_key=True, autoincrement=True)

    recoleccion_id = Column(String, ForeignKey("recolecciones.id"), index=True)

    pedido_id = Column(String, ForeignKey("pedidos.id"), index=True)

    porcion = Column(Float, default=0.0)

    fecha = Column(String, default=lambda: datetime.date.today().isoformat())

    recoleccion = relationship("Recoleccion", back_populates="pedidos")

class MaterialCalculadora(Base):

    __tablename__ = "materiales_calculadora"

    id = Column(Integer, primary_key=True, autoincrement=True)

    nombre = Column(String)

    proveedor = Column(String, default="Propio")

    ancho = Column(Float, default=100.0)

    alto = Column(Float, default=100.0)

    costo = Column(Float, default=0.0)

    precio_cliente = Column(Float, default=0.0)

class ProductoCatalogo(Base):

    __tablename__ = "productos_catalogo"

    id = Column(Integer, primary_key=True, autoincrement=True)

    nombre = Column(String, unique=True)

    proveedor = Column(String, default="Propio")

    costo = Column(Float, default=0.0)

    margen = Column(Float, default=0.0)

    precio = Column(Float, default=0.0)

    insumos_json = Column(Text, default="[]") # JSON con los insumos predeterminados

class FacturaCFDI(Base):

    __tablename__ = "facturas_cfdi"

    id = Column(String, primary_key=True, index=True) # UUID o FAC-timestamp

    tipo = Column(String, index=True) # EMITIDA (Ingreso) o RECIBIDA (Gasto)

    uuid = Column(String, index=True, default="")

    serie = Column(String, default="")

    folio = Column(String, default="")

    fecha = Column(String, default=lambda: datetime.date.today().isoformat(), index=True)

    rfc_emisor = Column(String, default="")

    nombre_emisor = Column(String, default="")

    rfc_receptor = Column(String, default="")

    nombre_receptor = Column(String, default="")

    uso_cfdi = Column(String, default="")

    metodo_pago = Column(String, default="PUE") # PUE o PPD

    forma_pago = Column(String, default="03") # 01 Efectivo, 03 Transferencia, 04 Tarjeta, 28 Debito

    moneda = Column(String, default="MXN")

    subtotal = Column(Float, default=0.0)

    descuento = Column(Float, default=0.0)

    iva_trasladado = Column(Float, default=0.0) # IVA 16%

    iva_retenido = Column(Float, default=0.0) # Retención IVA

    isr_retenido = Column(Float, default=0.0) # Retención ISR 1.25%

    total = Column(Float, default=0.0)

    categoria = Column(String, default="Insumos") # Insumos, Gasolina, Alimentos, Servicios, Otros

    descripcion = Column(String, default="")

    archivo_nombre = Column(String, default="")

    es_deducible_iva = Column(Boolean, default=True)

    porcentaje_deducible = Column(Float, default=100.0) # 8.5 para Alimentos, 100 para Insumos

    comentario_contador = Column(Text, default="")

class Pendiente(Base):

    __tablename__ = "pendientes"

    id = Column(Integer, primary_key=True, autoincrement=True)

    titulo = Column(String, default="")

    tags = Column(String, default="")

    descripcion = Column(Text, nullable=False)

    urgencia = Column(String, default="Media") # Baja, Media, Alta, Urgente

    quien_pide = Column(String, default="")

    para_quien = Column(String, default="")

    de_quien_depende = Column(String, default="")

    fecha_solicitud = Column(String, default=lambda: datetime.date.today().isoformat())

    fecha_entrega = Column(String, default="")

    estatus = Column(String, default="Pendiente") # Pendiente, En Proceso, Atendido, Cancelado

    comentarios_json = Column(Text, default="[]")

    created_at = Column(String, default=lambda: datetime.datetime.now().isoformat())

    updated_at = Column(String, default=lambda: datetime.datetime.now().isoformat())

class TarjetaCredito(Base):

    __tablename__ = "tarjetas_credito"

    id = Column(String, primary_key=True, index=True) # e.g. "NU TDC", "PLATA TDC", "MERCADO PAGO"

    nombre = Column(String, index=True)

    banco = Column(String, default="")

    dia_corte = Column(Integer, default=1)

    dia_pago = Column(Integer, default=15)

    offset_pago_mes = Column(Integer, default=1) # 1 si paga al mes siguiente del corte, 0 si mismo mes

    limite_credito = Column(Float, default=0.0)

    color = Column(String, default="#173865")

    activa = Column(Boolean, default=True)

    compras_msi = relationship("CompraMSI", back_populates="tarjeta", cascade="all, delete-orphan")

class CompraMSI(Base):

    __tablename__ = "compras_msi"

    id = Column(Integer, primary_key=True, autoincrement=True)

    tarjeta_id = Column(String, ForeignKey("tarjetas_credito.id"), index=True)

    concepto = Column(String, nullable=False)

    categoria = Column(String, default="Maquinaria y Equipo") # Insumos, Maquinaria y Equipo, Compras, Otros

    monto_total = Column(Float, default=0.0)

    plazo_meses = Column(Integer, default=12)

    monto_mensual = Column(Float, default=0.0)

    meses_pagados = Column(Integer, default=0)

    fecha_inicio = Column(String, default=lambda: datetime.date.today().isoformat())

    estado = Column(String, default="ACTIVA") # ACTIVA, LIQUIDADA, CANCELADA

    notas = Column(String, default="")

    con_intereses = Column(Boolean, default=False)
    monto_intereses = Column(Float, default=0.0)
    monto_total_con_intereses = Column(Float, default=0.0)
    origen_inventario_id = Column(Integer, nullable=True, index=True)
    desglose_partidas = Column(String, default="")

    tarjeta = relationship("TarjetaCredito", back_populates="compras_msi")

class ProveedorInsumo(Base):
    __tablename__ = "proveedores_insumos"

    id = Column(Integer, primary_key=True, autoincrement=True)
    proveedor = Column(String, index=True, nullable=False) # e.g. "Bunny Print", "Crazy transfer"
    contacto_telefono = Column(String, default="") # e.g. "5648258173"
    ubicacion = Column(String, default="Ciudad de México") # e.g. "Ciudad de México", "Toluca", "Metepec"
    insumo_producto = Column(String, index=True, default="") # e.g. "DTF textil", "Vinil textil", "Hojas de sublimación"
    especificaciones = Column(String, default="") # e.g. "58 x 10 cm", "1 metro x 60 cm", "100 hojas"
    costo_referencia = Column(Float, default=0.0)
    comentarios = Column(String, default="")
    created_at = Column(String, default=lambda: datetime.datetime.now().isoformat())


