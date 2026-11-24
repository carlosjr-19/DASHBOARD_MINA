from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import inspect
from typing import Optional, List
import datetime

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
            "motivo": m.motivo
        } for m in movs]

        resultado.append({
            "id": i.id,
            "nombre": i.nombre,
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
                    msi_existente.notas = f"Vinculado desde Inventario ({tipo_val})" + (f" - {item.notas}" if item.notas else "")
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
                        notas=f"Vinculado desde Inventario ({tipo_val})" + (f" - {item.notas}" if item.notas else ""),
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
    
    nuevo = models.InsumoInventario(
        nombre=item.nombre,
        tipo=tipo_val,
        categoria=item.categoria or "",
        proveedor=item.proveedor or "Propio",
        precio=item.precio,
        stock=item.stock,
        alerta=item.alerta or 5.0,
        estado=item.estado or "Operativo",
        fecha_adquisicion=fecha_val,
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
                notas=f"Vinculado desde Inventario ({tipo_val})" + (f" - {item.notas}" if item.notas else ""),
                con_intereses=con_int,
                monto_intereses=m_int if con_int else 0.0,
                monto_total_con_intereses=total_con_int,
                origen_inventario_id=nuevo.id
            )
            db.add(compra_msi)
            db.commit()
        except Exception as e_msi:
            print("Warning creating linked MSI purchase:", e_msi)

    return {"status": "success", "id": nuevo.id}

@router.delete("/{item_id}")
def eliminar_inventario(item_id: int, db: Session = Depends(get_db)):
    db.query(models.CompraMSI).filter(models.CompraMSI.origen_inventario_id == item_id).delete()
    db.query(models.InsumoInventario).filter(models.InsumoInventario.id == item_id).delete()
    db.commit()
    return {"status": "success"}
