from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import engine, Base, get_db
from ..models.all_models import ProveedorInsumo
from ..schemas.all_schemas import ProveedorInsumoCreateSchema

# Ensure table exists
Base.metadata.create_all(bind=engine)

router = APIRouter(prefix="/proveedores", tags=["proveedores"])

INITIAL_PROVEEDORES = [
    # Bunny Print (5648258173) - DTF y UV
    {
        "proveedor": "Bunny Print",
        "contacto_telefono": "5648258173",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "DTF textil",
        "especificaciones": "58 x 10 cm",
        "costo_referencia": 20.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Bunny Print",
        "contacto_telefono": "5648258173",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "DTF textil",
        "especificaciones": "58 x 40 cm",
        "costo_referencia": 80.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Bunny Print",
        "contacto_telefono": "5648258173",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "DTF textil",
        "especificaciones": "1/2 metro",
        "costo_referencia": 8.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Bunny Print",
        "contacto_telefono": "5648258173",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "DTF textil",
        "especificaciones": "1 metro",
        "costo_referencia": 200.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Bunny Print",
        "contacto_telefono": "5648258173",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "DTV UV",
        "especificaciones": "28 x 1 metro",
        "costo_referencia": 350.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Bunny Print",
        "contacto_telefono": "5648258173",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "DTV UV",
        "especificaciones": "28 x 30cm",
        "costo_referencia": 200.00,
        "comentarios": "-"
    },
    # Crazy transfer (5555193561) - Vinilos, Hojas y Transfer
    {
        "proveedor": "Crazy transfer",
        "contacto_telefono": "5555193561",
        "ubicacion": "Toluca",
        "insumo_producto": "Vinil sublimable glitter",
        "especificaciones": "1 metro x 60 cm",
        "costo_referencia": 38.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Crazy transfer",
        "contacto_telefono": "5555193561",
        "ubicacion": "Toluca",
        "insumo_producto": "Vinil textil",
        "especificaciones": "1 metro x 50 cm",
        "costo_referencia": 70.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Crazy transfer",
        "contacto_telefono": "5555193561",
        "ubicacion": "Toluca",
        "insumo_producto": "Hojas de sublimación",
        "especificaciones": "100 hojas",
        "costo_referencia": 105.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Crazy transfer",
        "contacto_telefono": "5555193561",
        "ubicacion": "Toluca",
        "insumo_producto": "Vinil textil sublimable básico",
        "especificaciones": "1 metro",
        "costo_referencia": 75.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Crazy transfer",
        "contacto_telefono": "5555193561",
        "ubicacion": "Toluca",
        "insumo_producto": "Vinil textil sublimable strech",
        "especificaciones": "1 metro",
        "costo_referencia": 130.00,
        "comentarios": "-"
    },
    {
        "proveedor": "Crazy transfer",
        "contacto_telefono": "5555193561",
        "ubicacion": "Toluca",
        "insumo_producto": "Transfer",
        "especificaciones": "60 x 1 m",
        "costo_referencia": 32.00,
        "comentarios": "-"
    },
    # Lonas y +
    {
        "proveedor": "Lonas y +",
        "contacto_telefono": "7221234567",
        "ubicacion": "Metepec",
        "insumo_producto": "Lona Frontlit 13oz (m²)",
        "especificaciones": "Por m² ojalado",
        "costo_referencia": 58.00,
        "comentarios": "Acabado brillante de alta resistencia"
    },
    # Kraken
    {
        "proveedor": "Kraken",
        "contacto_telefono": "5512345678",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "Metro DTF Textil",
        "especificaciones": "58 cm ancho",
        "costo_referencia": 180.00,
        "comentarios": "Entrega express"
    },
    # Yazbek
    {
        "proveedor": "Yazbek",
        "contacto_telefono": "5598765432",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "Playera Algodón Peso Completo",
        "especificaciones": "Tallas CH a XL",
        "costo_referencia": 75.00,
        "comentarios": "Precio especial mayoreo"
    },
    # ColorMake
    {
        "proveedor": "ColorMake",
        "contacto_telefono": "5544332211",
        "ubicacion": "Ciudad de México",
        "insumo_producto": "Taza Cerámica Blanca 11oz",
        "especificaciones": "Caja 36 pzas",
        "costo_referencia": 32.00,
        "comentarios": "Grado A para sublimación"
    }
]

def seed_proveedores_if_empty(db: Session):
    count = db.query(ProveedorInsumo).count()
    if count == 0:
        for item in INITIAL_PROVEEDORES:
            obj = ProveedorInsumo(
                proveedor=item["proveedor"],
                contacto_telefono=item["contacto_telefono"],
                ubicacion=item["ubicacion"],
                insumo_producto=item["insumo_producto"],
                especificaciones=item["especificaciones"],
                costo_referencia=item["costo_referencia"],
                comentarios=item["comentarios"]
            )
            db.add(obj)
        db.commit()

@router.get("")
def get_proveedores(
    q: Optional[str] = Query(None),
    proveedor: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ubicacion: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    seed_proveedores_if_empty(db)
    query = db.query(ProveedorInsumo)

    if q:
        term = f"%{q.strip().lower()}%"
        query = query.filter(
            (ProveedorInsumo.proveedor.ilike(term)) |
            (ProveedorInsumo.insumo_producto.ilike(term)) |
            (ProveedorInsumo.ubicacion.ilike(term)) |
            (ProveedorInsumo.especificaciones.ilike(term)) |
            (ProveedorInsumo.contacto_telefono.ilike(term))
        )

    if proveedor and proveedor.upper() != "TODOS":
        query = query.filter(ProveedorInsumo.proveedor.ilike(f"%{proveedor.strip()}%"))

    if insumo and insumo.upper() != "TODOS":
        query = query.filter(ProveedorInsumo.insumo_producto.ilike(f"%{insumo.strip()}%"))

    if ubicacion and ubicacion.upper() != "TODAS":
        query = query.filter(ProveedorInsumo.ubicacion.ilike(f"%{ubicacion.strip()}%"))

    items = query.order_by(ProveedorInsumo.proveedor.asc(), ProveedorInsumo.insumo_producto.asc()).all()
    return items

@router.post("")
def save_proveedor(data: ProveedorInsumoCreateSchema, db: Session = Depends(get_db)):
    if data.id:
        existing = db.query(ProveedorInsumo).filter(ProveedorInsumo.id == data.id).first()
        if not existing:
            raise HTTPException(status_code=404, detail="Proveedor no encontrado")
        existing.proveedor = data.proveedor.strip()
        existing.contacto_telefono = (data.contacto_telefono or "").strip()
        existing.ubicacion = (data.ubicacion or "Ciudad de México").strip()
        existing.insumo_producto = (data.insumo_producto or "").strip()
        existing.especificaciones = (data.especificaciones or "").strip()
        existing.costo_referencia = float(data.costo_referencia or 0.0)
        existing.comentarios = (data.comentarios or "").strip()
        db.commit()
        db.refresh(existing)
        return existing
    else:
        new_item = ProveedorInsumo(
            proveedor=data.proveedor.strip(),
            contacto_telefono=(data.contacto_telefono or "").strip(),
            ubicacion=(data.ubicacion or "Ciudad de México").strip(),
            insumo_producto=(data.insumo_producto or "").strip(),
            especificaciones=(data.especificaciones or "").strip(),
            costo_referencia=float(data.costo_referencia or 0.0),
            comentarios=(data.comentarios or "").strip()
        )
        db.add(new_item)
        db.commit()
        db.refresh(new_item)
        return new_item

@router.delete("/{id}")
def delete_proveedor(id: int, db: Session = Depends(get_db)):
    item = db.query(ProveedorInsumo).filter(ProveedorInsumo.id == id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    db.delete(item)
    db.commit()
    return {"status": "deleted", "id": id}
