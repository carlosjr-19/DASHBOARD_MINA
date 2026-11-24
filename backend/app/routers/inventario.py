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
        notas=item.notas or ""
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return {"status": "success", "id": nuevo.id}

@router.delete("/{item_id}")
def eliminar_inventario(item_id: int, db: Session = Depends(get_db)):
    db.query(models.InsumoInventario).filter(models.InsumoInventario.id == item_id).delete()
    db.commit()
    return {"status": "success"}
