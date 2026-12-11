from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import inspect
from typing import Optional, List
import datetime
import uuid

from ..database import get_db, engine
from ..models import all_models as models
from ..schemas import all_schemas as schemas

router = APIRouter(prefix="/inventario", tags=["inventario"])

def init_inventario_db():
    try:
        models.Base.metadata.create_all(bind=engine)
        col_names = [c["name"] for c in inspect(engine).get_columns("inventario")]
        with engine.connect() as conn:
            if "tipo" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN tipo VARCHAR DEFAULT 'INSUMO'")
            if "categoria" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN categoria VARCHAR DEFAULT ''")
            if "estado" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN estado VARCHAR DEFAULT 'Operativo'")
            if "fecha_adquisicion" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN fecha_adquisicion VARCHAR DEFAULT ''")
            if "notas" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN notas VARCHAR DEFAULT ''")
            if "metodo_pago" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN metodo_pago VARCHAR DEFAULT ''")
            if "tipo_pago" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN tipo_pago VARCHAR DEFAULT 'CONTADO'")
            if "plazo_meses" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN plazo_meses INTEGER DEFAULT 0")
            if "con_intereses" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN con_intereses BOOLEAN DEFAULT FALSE")
            if "monto_intereses" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN monto_intereses FLOAT DEFAULT 0.0")
            if "tarjeta_id" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN tarjeta_id VARCHAR DEFAULT ''")
            if "detalle" not in col_names:
                conn.exec_driver_sql("ALTER TABLE inventario ADD COLUMN detalle VARCHAR DEFAULT ''")
            conn.commit()

        mov_cols = [c["name"] for c in inspect(engine).get_columns("movimientos_inventario")]
        with engine.connect() as conn:
            if "proveedor" not in mov_cols:
                conn.exec_driver_sql("ALTER TABLE movimientos_inventario ADD COLUMN proveedor VARCHAR DEFAULT ''")
            if "costo_total" not in mov_cols:
                conn.exec_driver_sql("ALTER TABLE movimientos_inventario ADD COLUMN costo_total FLOAT DEFAULT 0.0")
            if "costo_unitario" not in mov_cols:
                conn.exec_driver_sql("ALTER TABLE movimientos_inventario ADD COLUMN costo_unitario FLOAT DEFAULT 0.0")
            if "cant_restante" not in mov_cols:
                conn.exec_driver_sql("ALTER TABLE movimientos_inventario ADD COLUMN cant_restante FLOAT DEFAULT 0.0")
            conn.commit()
    except Exception as e:
        print("Inventario DB migration warning:", e)

init_inventario_db()

@router.get("")
def listar_inventario(tipo: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.InsumoInventario)
    if tipo:
        query = query.filter(models.InsumoInventario.tipo == tipo.upper())
    items = query.order_by(models.InsumoInventario.nombre.asc()).all()
    resultado = []
    for i in items:
        item_tipo = getattr(i, "tipo", "INSUMO") or "INSUMO"
        movs = []
        if item_tipo == "INSUMO":
            movs = db.query(models.MovimientoInventario).filter(
                (models.MovimientoInventario.insumo_id == i.id) |
                (models.MovimientoInventario.insumo_nombre.ilike(i.nombre))
            ).order_by(models.MovimientoInventario.id.desc()).all()

        usos = [{
            "id": m.id,
            "pedidoId": m.pedido_id,
            "tipo": m.tipo,
            "cant": m.cant,
            "fecha": m.fecha,
            "motivo": m.motivo,
            "proveedor": getattr(m, "proveedor", "") or "",
            "costoTotal": round(float(getattr(m, "costo_total", 0.0) or 0.0), 2),
            "costoUnitario": round(float(getattr(m, "costo_unitario", 0.0) or 0.0), 2),
            "cantRestante": round(float(getattr(m, "cant_restante", 0.0) or 0.0), 2)
        } for m in movs]

        inversion_hist = 0.0
        if item_tipo == "INSUMO":
            ingresos_movs = [m for m in movs if (m.tipo or "").upper() in ("INGRESO", "COMPRA")]
            if ingresos_movs:
                inversion_hist = sum(
                    float(getattr(m, "costo_total", 0.0) or 0.0) or (float(m.cant or 0.0) * float(i.precio or 0.0))
                    for m in ingresos_movs
                )
            else:
                inversion_hist = float(i.stock or 0.0) * float(i.precio or 0.0)

        resultado.append({
            "id": i.id,
            "nombre": i.nombre,
            "detalle": getattr(i, "detalle", "") or "",
            "inversionHistorica": round(inversion_hist, 2),
            "tipo": item_tipo,
            "categoria": getattr(i, "categoria", "") or "",
            "proveedor": i.proveedor,
            "precio": i.precio,
            "stock": i.stock,
            "alerta": i.alerta,
            "estado": getattr(i, "estado", "Operativo") or "Operativo",
            "fechaAdquisicion": getattr(i, "fecha_adquisicion", "") or "",
            "notas": getattr(i, "notas", "") or "",
            "metodoPago": getattr(i, "metodo_pago", "") or "EFECTIVO",
            "tipoPago": getattr(i, "tipo_pago", "") or "CONTADO",
            "plazoMeses": getattr(i, "plazo_meses", 0) or 0,
            "conIntereses": bool(getattr(i, "con_intereses", False)),
            "montoIntereses": getattr(i, "monto_intereses", 0.0) or 0.0,
            "tarjetaId": getattr(i, "tarjeta_id", "") or "",
            "usos": usos
        })
    return resultado

@router.post("")
def guardar_inventario(item: schemas.InsumoInventarioSchema, db: Session = Depends(get_db)):
    tipo_val = (item.tipo or "INSUMO").upper()
    if tipo_val not in ["INSUMO", "COMPRA", "MAQUINARIA"]:
        tipo_val = "INSUMO"

    fecha_val = item.fechaAdquisicion or item.fecha_adquisicion or datetime.date.today().isoformat()

    if item.id:
        existente = db.query(models.InsumoInventario).filter(models.InsumoInventario.id == item.id).first()
        if existente:
            existente.nombre = item.nombre
            existente.detalle = (getattr(item, "detalle", "") or "").strip()
            existente.tipo = tipo_val
            existente.categoria = item.categoria or ""
            existente.proveedor = item.proveedor or "Propio"
            existente.precio = item.precio
            existente.stock = item.stock
            existente.alerta = item.alerta or 5.0
            existente.estado = item.estado or "Operativo"
            existente.fecha_adquisicion = fecha_val
            existente.notas = item.notas or ""
            existente.metodo_pago = item.metodoPago or ""
            existente.tipo_pago = item.tipoPago or "CONTADO"
            existente.plazo_meses = item.plazoMeses or 0
            existente.con_intereses = bool(item.conIntereses)
            existente.monto_intereses = item.montoIntereses or 0.0
            existente.tarjeta_id = item.tarjetaId or ""

            # Sincronizar con CompraMSI
            msi_existente = db.query(models.CompraMSI).filter(models.CompraMSI.origen_inventario_id == existente.id).first()
            if (item.tipoPago or "").upper() == "MESES" and item.tarjetaId and (item.plazoMeses or 0) > 0:
                plazo = max(1, item.plazoMeses or 1)
                cat_msi = "Herramientas" if tipo_val == "MAQUINARIA" else ("Compras generales" if tipo_val == "COMPRA" else "Insumos")
                con_int = bool(item.conIntereses)
                m_int = float(item.montoIntereses or 0.0)
                total_con_int = float(item.precio + (m_int if con_int else 0.0))
                m_mensual = round(total_con_int / plazo, 2)

                if msi_existente:
                    msi_existente.tarjeta_id = item.tarjetaId
                    msi_existente.concepto = item.nombre
                    msi_existente.categoria = cat_msi
                    msi_existente.monto_total = float(item.precio)
                    msi_existente.plazo_meses = plazo
                    msi_existente.monto_mensual = m_mensual
                    msi_existente.con_intereses = con_int
                    msi_existente.monto_intereses = m_int if con_int else 0.0
                    msi_existente.monto_total_con_intereses = total_con_int
                    msi_existente.fecha_inicio = fecha_val
                    msi_existente.notas = item.notas or ""
                else:
                    nuevo_msi = models.CompraMSI(
                        tarjeta_id=item.tarjetaId,
                        concepto=item.nombre,
                        categoria=cat_msi,
                        monto_total=float(item.precio),
                        plazo_meses=plazo,
                        monto_mensual=m_mensual,
                        meses_pagados=0,
                        fecha_inicio=fecha_val,
                        estado="ACTIVA",
                        notas=item.notas or "",
                        con_intereses=con_int,
                        monto_intereses=m_int if con_int else 0.0,
                        monto_total_con_intereses=total_con_int,
                        origen_inventario_id=existente.id
                    )
                    db.add(nuevo_msi)
            else:
                if msi_existente:
                    db.delete(msi_existente)

            db.commit()
            return {"status": "success", "id": existente.id}
    
    fecha_con_hora = fecha_val
    if len(str(fecha_con_hora or "").strip()) == 10:
        fecha_con_hora = f"{fecha_con_hora.strip()}T{datetime.datetime.now().strftime('%H:%M:%S')}"

    nuevo = models.InsumoInventario(
        nombre=item.nombre,
        detalle=(getattr(item, "detalle", "") or "").strip(),
        tipo=tipo_val,
        categoria=item.categoria or "",
        proveedor=item.proveedor or "Propio",
        precio=item.precio,
        stock=item.stock,
        alerta=item.alerta or 5.0,
        estado=item.estado or "Operativo",
        fecha_adquisicion=fecha_con_hora,
        notas=item.notas or "",
        metodo_pago=item.metodoPago or "",
        tipo_pago=item.tipoPago or "CONTADO",
        plazo_meses=item.plazoMeses or 0,
        con_intereses=bool(item.conIntereses),
        monto_intereses=item.montoIntereses or 0.0,
        tarjeta_id=item.tarjetaId or ""
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)

    # Si se pagó a meses con tarjeta de crédito, crear registro en Compras MSI automáticamente
    if (item.tipoPago or "").upper() == "MESES" and item.tarjetaId and (item.plazoMeses or 0) > 0:
        try:
            plazo = max(1, item.plazoMeses or 1)
            cat_msi = "Herramientas" if tipo_val == "MAQUINARIA" else ("Compras generales" if tipo_val == "COMPRA" else "Insumos")
            con_int = bool(item.conIntereses)
            m_int = float(item.montoIntereses or 0.0)
            total_con_int = float(item.precio + (m_int if con_int else 0.0))
            m_mensual = round(total_con_int / plazo, 2)

            compra_msi = models.CompraMSI(
                tarjeta_id=item.tarjetaId,
                concepto=item.nombre,
                categoria=cat_msi,
                monto_total=float(item.precio),
                plazo_meses=plazo,
                monto_mensual=m_mensual,
                meses_pagados=0,
                fecha_inicio=fecha_val,
                estado="ACTIVA",
                notas=item.notas or "",
                con_intereses=con_int,
                monto_intereses=m_int if con_int else 0.0,
                monto_total_con_intereses=total_con_int,
                origen_inventario_id=nuevo.id
            )
            db.add(compra_msi)
            db.commit()
        except Exception as e_msi:
            print("Warning creating linked MSI purchase:", e_msi)

    # Si fue pagado por socio (Nathy o Emi), registrar en Movimientos de Caja como pendiente de reembolso
    socio_reemb = (getattr(item, 'socioReembolso', '') or '').strip().upper()
    if socio_reemb in ["NATHY", "EMI"]:
        costo_total_item = round(float(item.precio or 0.0) * max(1.0, float(item.stock or 1.0)), 2)
        if costo_total_item > 0:
            cat_caja = "Herramientas" if tipo_val == "MAQUINARIA" else ("Compras generales" if tipo_val == "COMPRA" else "Insumos")
            mov_caja = models.MovimientoCaja(
                id=str(uuid.uuid4()),
                tipo="EGRESO",
                categoria=cat_caja,
                cuenta=f"BOLSILLO {socio_reemb}",
                monto=costo_total_item,
                detalle=f"COMPRA: {nuevo.nombre} ({nuevo.stock} un.)",
                fecha=fecha_val,
                pedido_id="",
                nota=item.notas or f"Pagado con dinero propio de {socio_reemb}",
                socio_reembolso=socio_reemb,
                reembolsado=False
            )
            db.add(mov_caja)
            db.commit()

    return {"status": "success", "id": nuevo.id}

@router.post("/{item_id}/agregar-stock")
def agregar_stock(item_id: int, payload: schemas.AgregarStockSchema, db: Session = Depends(get_db)):
    insumo = db.query(models.InsumoInventario).filter(models.InsumoInventario.id == item_id).first()
    if not insumo:
        raise HTTPException(status_code=404, detail="Insumo no encontrado")
    
    cant_val = float(payload.cant or 0.0)
    if cant_val <= 0:
        raise HTTPException(status_code=400, detail="La cantidad debe ser mayor a 0")
        
    fecha_val = payload.fecha or datetime.date.today().isoformat()
    precio_unit = float(payload.precio) if payload.precio is not None and payload.precio > 0 else float(insumo.precio or 0.0)
    
    # 1. Incrementar stock del insumo
    insumo.stock = round(float(insumo.stock or 0.0) + cant_val, 2)
    if payload.proveedor:
        insumo.proveedor = payload.proveedor
    if payload.precio is not None and payload.precio > 0:
        insumo.precio = precio_unit
        
    # 2. Registrar movimiento de inventario (tipo INGRESO con lote PEPS)
    motivo_texto = payload.notas.strip() if payload.notas else "Reabastecimiento de insumo"
    monto_total_lote = round(cant_val * precio_unit, 2)
    prov_lote = (payload.proveedor or insumo.proveedor or "Propio").strip()
    mov = models.MovimientoInventario(
        insumo_id=insumo.id,
        insumo_nombre=insumo.nombre,
        pedido_id="COMPRA",
        tipo="INGRESO",
        cant=cant_val,
        fecha=fecha_val,
        motivo=f"Ingreso de stock: {motivo_texto}",
        proveedor=prov_lote,
        costo_total=monto_total_lote,
        costo_unitario=round(precio_unit, 2),
        cant_restante=cant_val
    )
    db.add(mov)
    
    # 3. Registrar egreso en MovimientoCaja si se seleccionó método de pago o fue pagado por socio
    socio_reemb = (getattr(payload, 'socioReembolso', '') or '').strip().upper()
    metodo = (payload.metodoPago or "").strip()
    if socio_reemb in ["NATHY", "EMI"] or metodo:
        monto_total = round(cant_val * precio_unit, 2)
        if monto_total > 0:
            cta_final = f"BOLSILLO {socio_reemb}" if socio_reemb in ["NATHY", "EMI"] else metodo
            mov_caja = models.MovimientoCaja(
                id=str(uuid.uuid4()),
                tipo="EGRESO",
                categoria="Insumos",
                cuenta=cta_final,
                monto=monto_total,
                detalle=f"COMPRA STOCK: {insumo.nombre} - {cant_val} un.",
                fecha=fecha_val,
                pedido_id="",
                nota=motivo_texto,
                socio_reembolso=socio_reemb if socio_reemb in ["NATHY", "EMI"] else "",
                reembolsado=False
            )
            db.add(mov_caja)
            
    db.commit()
    db.refresh(insumo)
    return {"status": "success", "id": insumo.id, "nuevo_stock": insumo.stock}

@router.delete("/{item_id}")
def eliminar_inventario(item_id: int, db: Session = Depends(get_db)):
    movs_linked = db.query(models.MovimientoInventario).filter(
        models.MovimientoInventario.insumo_id == item_id
    ).all()
    pedidos_ids = sorted({
        str(m.pedido_id).strip()
        for m in movs_linked
        if m.pedido_id and (str(m.pedido_id).startswith("PMD-") or str(m.pedido_id).startswith("CMD-"))
    })
    if pedidos_ids:
        if len(pedidos_ids) == 1:
            msg = f"No es posible eliminar el insumo porque está vinculado al pedido {pedidos_ids[0]}"
        else:
            msg = f"No es posible eliminar el insumo porque está vinculado a los pedidos {' | '.join(pedidos_ids)}"
        raise HTTPException(status_code=400, detail=msg)

    db.query(models.MovimientoInventario).filter(models.MovimientoInventario.insumo_id == item_id).delete(synchronize_session=False)
    db.query(models.CompraMSI).filter(models.CompraMSI.origen_inventario_id == item_id).delete(synchronize_session=False)
    db.query(models.InsumoInventario).filter(models.InsumoInventario.id == item_id).delete(synchronize_session=False)
    db.commit()
    return {"status": "success"}
