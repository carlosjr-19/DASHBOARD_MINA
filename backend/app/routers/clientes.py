import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.all_models import Cliente, ClienteProductoRecurrente, Pedido, PedidoProducto
from ..schemas.all_schemas import ClienteSchema, ClienteProductoSchema

router = APIRouter(prefix="/clientes", tags=["Clientes"])

@router.get("", response_model=List[ClienteSchema])
def get_clientes(db: Session = Depends(get_db)):
    clientes = db.query(Cliente).all()
    return [{
        "nombre": c.nombre,
        "rfc": c.rfc or "",
        "cp": c.cp or "",
        "regimen": c.regimen or "",
        "usoCfdi": c.uso_cfdi or "",
        "correo": c.correo or "",
        "telefono": c.telefono or "",
        "pedidos": c.pedidos_totales or 0,
        "deuda": c.deuda or 0.0,
        "ganancia": c.ganancia_total or 0.0
    } for c in clientes]

@router.post("", response_model=ClienteSchema)
def create_or_update_cliente(cliente_data: ClienteSchema, db: Session = Depends(get_db)):
    cliente = db.query(Cliente).filter(Cliente.nombre == cliente_data.nombre).first()
    if cliente:
        cliente.rfc = cliente_data.rfc or ""
        cliente.cp = cliente_data.cp or ""
        cliente.regimen = cliente_data.regimen or ""
        cliente.uso_cfdi = cliente_data.usoCfdi or ""
        cliente.correo = cliente_data.correo or ""
        cliente.telefono = cliente_data.telefono or ""
        if cliente_data.pedidos is not None:
            cliente.pedidos_totales = cliente_data.pedidos
        if cliente_data.deuda is not None:
            cliente.deuda = cliente_data.deuda
        if cliente_data.ganancia is not None:
            cliente.ganancia_total = cliente_data.ganancia
    else:
        cliente = Cliente(
            nombre=cliente_data.nombre,
            rfc=cliente_data.rfc or "",
            cp=cliente_data.cp or "",
            regimen=cliente_data.regimen or "",
            uso_cfdi=cliente_data.usoCfdi or "",
            correo=cliente_data.correo or "",
            telefono=cliente_data.telefono or "",
            pedidos_totales=cliente_data.pedidos or 0,
            deuda=cliente_data.deuda or 0.0,
            ganancia_total=cliente_data.ganancia or 0.0
        )
        db.add(cliente)
    db.commit()
    db.refresh(cliente)
    return {
        "nombre": cliente.nombre,
        "rfc": cliente.rfc or "",
        "cp": cliente.cp or "",
        "regimen": cliente.regimen or "",
        "usoCfdi": cliente.uso_cfdi or "",
        "correo": cliente.correo or "",
        "telefono": cliente.telefono or "",
        "pedidos": cliente.pedidos_totales or 0,
        "deuda": cliente.deuda or 0.0,
        "ganancia": cliente.ganancia_total or 0.0
    }

@router.delete("/{nombre}")
def delete_cliente(nombre: str, db: Session = Depends(get_db)):
    cliente = db.query(Cliente).filter(Cliente.nombre == nombre).first()
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente no encontrado")
    db.delete(cliente)
    db.commit()
    return {"message": "Cliente eliminado", "nombre": nombre}

# ============================================================
# Historial y Catálogo de Productos del Cliente
# ============================================================

@router.get("/{nombre}/productos", response_model=List[ClienteProductoSchema])
def get_cliente_productos(nombre: str, db: Session = Depends(get_db)):
    # 1. Registros explícitos guardados
    saved_items = db.query(ClienteProductoRecurrente).filter(
        ClienteProductoRecurrente.cliente_nombre == nombre
    ).all()
    excluded_names = {item.nombre.strip().lower() for item in saved_items if item.excluido}

    # 2. Pedidos históricos del cliente (excluyendo cancelados)
    pedidos_cliente = db.query(Pedido).filter(
        Pedido.cliente == nombre,
        Pedido.estatus != "Cancelado"
    ).all()

    prods_agg = {}
    for ped in pedidos_cliente:
        for prod in ped.productos:
            p_name = (prod.nombre or "").strip()
            if not p_name:
                continue
            key = p_name.lower()
            if key in excluded_names:
                continue

            pu = float(prod.precio_unitario or 0.0)
            c = float(prod.cant or 1.0)
            tot = pu * c
            fec = ped.fecha or ""
            det = (prod.nota or "").strip()

            if key not in prods_agg:
                prods_agg[key] = {
                    "nombre": p_name,
                    "detalle": det,
                    "precioUnitario": pu,
                    "totalPiezas": 0.0,
                    "totalPedidos": 0,
                    "historialPrecios": []
                }

            prods_agg[key]["totalPiezas"] += c
            prods_agg[key]["totalPedidos"] += 1
            if not prods_agg[key]["detalle"] and det:
                prods_agg[key]["detalle"] = det
            prods_agg[key]["precioUnitario"] = pu
            prods_agg[key]["historialPrecios"].append({
                "cant": c,
                "precio": pu,
                "total": tot,
                "fecha": fec,
                "pedidoId": ped.id
            })

    result = []
    # Incorporar ítems guardados en DB
    for item in saved_items:
        if item.excluido:
            continue
        key = item.nombre.strip().lower()
        hist = []
        try:
            hist = json.loads(item.historial_precios) if item.historial_precios else []
        except Exception:
            hist = []

        if key in prods_agg:
            agg = prods_agg.pop(key)
            result.append({
                "id": item.id,
                "clienteNombre": nombre,
                "nombre": item.nombre,
                "detalle": item.detalle or agg.get("detalle") or "",
                "precioUnitario": item.precio_unitario or agg.get("precioUnitario") or 0.0,
                "cantPredeterminada": item.cant_predeterminada or 1.0,
                "totalPiezas": max(item.total_piezas or 0.0, agg.get("totalPiezas") or 0.0),
                "totalPedidos": max(item.total_pedidos or 0, agg.get("totalPedidos") or 0),
                "historialPrecios": agg["historialPrecios"] if agg["historialPrecios"] else hist,
                "esRecurrente": item.es_recurrente,
                "excluido": False
            })
        else:
            result.append({
                "id": item.id,
                "clienteNombre": nombre,
                "nombre": item.nombre,
                "detalle": item.detalle or "",
                "precioUnitario": item.precio_unitario or 0.0,
                "cantPredeterminada": item.cant_predeterminada or 1.0,
                "totalPiezas": item.total_piezas or 0.0,
                "totalPedidos": item.total_pedidos or 0,
                "historialPrecios": hist,
                "esRecurrente": item.es_recurrente,
                "excluido": False
            })

    # Incorporar productos detectados en pedidos
    for key, agg in prods_agg.items():
        result.append({
            "id": None,
            "clienteNombre": nombre,
            "nombre": agg["nombre"],
            "detalle": agg["detalle"],
            "precioUnitario": agg["precioUnitario"],
            "cantPredeterminada": 1.0,
            "totalPiezas": agg["totalPiezas"],
            "totalPedidos": agg["totalPedidos"],
            "historialPrecios": agg["historialPrecios"],
            "esRecurrente": True,
            "excluido": False
        })

    return result

@router.post("/{nombre}/productos", response_model=ClienteProductoSchema)
def save_cliente_producto(nombre: str, data: ClienteProductoSchema, db: Session = Depends(get_db)):
    item = db.query(ClienteProductoRecurrente).filter(
        ClienteProductoRecurrente.cliente_nombre == nombre,
        ClienteProductoRecurrente.nombre == data.nombre
    ).first()

    hist_str = json.dumps(data.historialPrecios or [])

    if item:
        item.detalle = data.detalle or ""
        item.precio_unitario = data.precioUnitario
        item.cant_predeterminada = data.cantPredeterminada or 1.0
        item.es_recurrente = data.esRecurrente if data.esRecurrente is not None else True
        item.excluido = False
        if data.totalPiezas:
            item.total_piezas = data.totalPiezas
        if data.totalPedidos:
            item.total_pedidos = data.totalPedidos
        if data.historialPrecios:
            item.historial_precios = hist_str
    else:
        item = ClienteProductoRecurrente(
            cliente_nombre=nombre,
            nombre=data.nombre,
            detalle=data.detalle or "",
            precio_unitario=data.precioUnitario,
            cant_predeterminada=data.cantPredeterminada or 1.0,
            total_piezas=data.totalPiezas or 0.0,
            total_pedidos=data.totalPedidos or 1,
            historial_precios=hist_str,
            es_recurrente=data.esRecurrente if data.esRecurrente is not None else True,
            excluido=False
        )
        db.add(item)
    db.commit()
    db.refresh(item)
    return {
        "id": item.id,
        "clienteNombre": item.cliente_nombre,
        "nombre": item.nombre,
        "detalle": item.detalle or "",
        "precioUnitario": item.precio_unitario or 0.0,
        "cantPredeterminada": item.cant_predeterminada or 1.0,
        "totalPiezas": item.total_piezas or 0.0,
        "totalPedidos": item.total_pedidos or 0,
        "historialPrecios": json.loads(item.historial_precios or "[]"),
        "esRecurrente": item.es_recurrente,
        "excluido": item.excluido
    }

@router.delete("/{nombre}/productos/{prod_nombre}")
def delete_cliente_producto(nombre: str, prod_nombre: str, db: Session = Depends(get_db)):
    item = db.query(ClienteProductoRecurrente).filter(
        ClienteProductoRecurrente.cliente_nombre == nombre,
        ClienteProductoRecurrente.nombre == prod_nombre
    ).first()

    if item:
        item.excluido = True
    else:
        item = ClienteProductoRecurrente(
            cliente_nombre=nombre,
            nombre=prod_nombre,
            detalle="",
            precio_unitario=0.0,
            cant_predeterminada=1.0,
            total_piezas=0.0,
            total_pedidos=0,
            historial_precios="[]",
            es_recurrente=False,
            excluido=True
        )
        db.add(item)
    db.commit()
    return {"message": "Producto eliminado del historial del cliente", "nombre": prod_nombre}
