from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import inspect
from typing import Optional, List, Dict, Any
from ..database import get_db, engine, SessionLocal
from ..models import all_models as models
from ..schemas import all_schemas as schemas
import datetime
import json

router = APIRouter(prefix="/finanzas", tags=["finanzas"])

CUENTAS_DEF = ["NU MINA", "NU EMI", "MERCADO PAGO", "EFECTIVO", "NU TDC", "PLATA TDC"]

# Ensure new columns and tables exist in SQLite safely
def init_finanzas_db():
    try:
        models.Base.metadata.create_all(bind=engine)
        # inspect() funciona igual en SQLite y PostgreSQL
        col_names = [c["name"] for c in inspect(engine).get_columns("movimientos_caja")]
        with engine.connect() as conn:
            if "categoria" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN categoria VARCHAR DEFAULT 'Otros'")
            if "nota" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN nota VARCHAR DEFAULT ''")
            if "cancelado" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN cancelado BOOLEAN DEFAULT FALSE")
            if "cancelado_motivo" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN cancelado_motivo VARCHAR DEFAULT ''")
            if "cancelado_por" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN cancelado_por VARCHAR DEFAULT ''")
            if "cancelado_fecha" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN cancelado_fecha VARCHAR DEFAULT ''")
            if "desglose_tdc" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN desglose_tdc TEXT DEFAULT ''")
            if "socio_reembolso" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN socio_reembolso VARCHAR DEFAULT ''")
            if "reembolsado" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN reembolsado BOOLEAN DEFAULT FALSE")
            if "reembolso_fecha" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN reembolso_fecha VARCHAR DEFAULT ''")
            if "reembolso_movimiento_id" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN reembolso_movimiento_id VARCHAR DEFAULT ''")
            if "es_reembolso_pago" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN es_reembolso_pago BOOLEAN DEFAULT FALSE")
            if "reembolso_socio_destino" not in col_names:
                conn.exec_driver_sql("ALTER TABLE movimientos_caja ADD COLUMN reembolso_socio_destino VARCHAR DEFAULT ''")
            conn.commit()

        # Compras MSI columns
        col_names_msi = [c["name"] for c in inspect(engine).get_columns("compras_msi")]
        with engine.connect() as conn:
            if "con_intereses" not in col_names_msi:
                conn.exec_driver_sql("ALTER TABLE compras_msi ADD COLUMN con_intereses BOOLEAN DEFAULT FALSE")
            if "monto_intereses" not in col_names_msi:
                conn.exec_driver_sql("ALTER TABLE compras_msi ADD COLUMN monto_intereses FLOAT DEFAULT 0.0")
            if "monto_total_con_intereses" not in col_names_msi:
                conn.exec_driver_sql("ALTER TABLE compras_msi ADD COLUMN monto_total_con_intereses FLOAT DEFAULT 0.0")
            if "origen_inventario_id" not in col_names_msi:
                conn.exec_driver_sql("ALTER TABLE compras_msi ADD COLUMN origen_inventario_id INTEGER")
            if "desglose_partidas" not in col_names_msi:
                conn.exec_driver_sql("ALTER TABLE compras_msi ADD COLUMN desglose_partidas TEXT DEFAULT ''")
            conn.exec_driver_sql("UPDATE tarjetas_credito SET nombre = 'Plata TDC', color = '#ea580c' WHERE id = 'PLATA TDC' OR nombre = 'Plata Card'")
            conn.commit()

        # Seed Tarjetas iniciales si no existen
        with SessionLocal() as db_session:
            tarjetas_existentes = db_session.query(models.TarjetaCredito).count()
            if tarjetas_existentes == 0:
                defaults = [
                    models.TarjetaCredito(
                        id="NU TDC",
                        nombre="Nu TDC",
                        banco="Nu",
                        dia_corte=25,
                        dia_pago=5,
                        offset_pago_mes=1,
                        limite_credito=0.0,
                        color="#820AD1",
                        activa=True
                    ),
                    models.TarjetaCredito(
                        id="PLATA TDC",
                        nombre="Plata TDC",
                        banco="Plata",
                        dia_corte=1,
                        dia_pago=1,
                        offset_pago_mes=1,
                        limite_credito=0.0,
                        color="#1E293B",
                        activa=True
                    ),
                    models.TarjetaCredito(
                        id="MERCADO PAGO",
                        nombre="Mercado Pago TDC",
                        banco="Mercado Pago",
                        dia_corte=7,
                        dia_pago=17,
                        offset_pago_mes=0,
                        limite_credito=0.0,
                        color="#009EE3",
                        activa=True
                    ),
                ]
                db_session.add_all(defaults)
                db_session.commit()

    except Exception as e:
        print("Finanzas DB migration warning:", e)

init_finanzas_db()

@router.get("/movimientos")
def listar_movimientos(db: Session = Depends(get_db)):
    movs = db.query(models.MovimientoCaja).all()

    def _mov_sort_key(m):
        f = str(m.fecha or "").strip()
        if not f:
            return 0.0
        try:
            if f.endswith("Z"):
                dt = datetime.datetime.fromisoformat(f.replace("Z", "+00:00"))
                return dt.timestamp()
            dt = datetime.datetime.fromisoformat(f)
            return dt.timestamp()
        except Exception:
            try:
                dt = datetime.datetime.strptime(f[:10], "%Y-%m-%d")
                return dt.timestamp()
            except Exception:
                return 0.0

    movs.sort(key=_mov_sort_key, reverse=True)
    
    pedidos_cache = {}
    resultado = []
    insumos_agrupados = {}

    for m in movs:
        # Si es un egreso automático de insumo ligado a un pedido
        if m.tipo == "EGRESO" and m.pedido_id and getattr(m, "es_egreso_pedido", False):
            key = (m.pedido_id, m.cuenta)
            if key not in insumos_agrupados:
                if m.pedido_id not in pedidos_cache:
                    pedidos_cache[m.pedido_id] = db.query(models.Pedido).filter(models.Pedido.id == m.pedido_id).first()
                ped = pedidos_cache[m.pedido_id]
                cliente_nom = ped.cliente if ped else "Cliente"

                # Obtener desglose de insumos y mermas de este pedido que se pagaron con esta cuenta
                desglose = []
                if ped:
                    for prod in ped.productos:
                        for ins in prod.insumos:
                            if ins.metodo_pago == m.cuenta:
                                cant_i = float(getattr(ins, 'cant', 1.0) or 1.0)
                                cu_i = float(getattr(ins, 'costo_unitario', 0.0) or 0.0)
                                c_i = float(getattr(ins, 'costo', 0.0) or (cant_i * cu_i))
                                desglose.append({
                                    "insumo": ins.nombre,
                                    "nombre": ins.nombre,
                                    "producto": prod.nombre,
                                    "proveedor": ins.proveedor or "Propio",
                                    "costoReal": cu_i,
                                    "cant": cant_i,
                                    "costoTotal": c_i
                                })
                        for mer in prod.mermas:
                            if getattr(mer, 'metodo_pago', 'STOCK') == m.cuenta:
                                cant_m = float(getattr(mer, 'cant', 1.0) or 1.0)
                                cu_m = float(getattr(mer, 'costo_unitario', 0.0) or 0.0)
                                c_m = cant_m * cu_m
                                desglose.append({
                                    "insumo": f"[Merma] {mer.material}",
                                    "nombre": f"[Merma] {mer.material}",
                                    "producto": prod.nombre,
                                    "proveedor": "Propio",
                                    "costoReal": cu_m,
                                    "cant": cant_m,
                                    "costoTotal": c_m
                                })

                insumos_agrupados[key] = {
                    "id": f"GRP-{m.pedido_id}-{m.cuenta.replace(' ', '_')}",
                    "idsOriginales": [m.id],
                    "fecha": m.fecha,
                    "tipo": "EGRESO",
                    "cuenta": m.cuenta,
                    "monto": m.monto,
                    "motivo": f"Insumos | {m.pedido_id} | {cliente_nom}" if cliente_nom else f"Insumos | {m.pedido_id}",
                    "detalle": f"Insumos | {m.pedido_id} | {cliente_nom}" if cliente_nom else f"Insumos | {m.pedido_id}",
                    "categoria": "Insumos",
                    "nota": getattr(m, 'nota', '') or '',
                    "pedidoId": m.pedido_id,
                    "esGrupoInsumos": True,
                    "insumos": desglose,
                    "cancelado": bool(getattr(m, 'cancelado', False)),
                    "canceladoMotivo": getattr(m, 'cancelado_motivo', '') or '',
                    "canceladoPor": getattr(m, 'cancelado_por', '') or '',
                    "canceladoFecha": getattr(m, 'cancelado_fecha', '') or ''
                }
            else:
                insumos_agrupados[key]["idsOriginales"].append(m.id)
                insumos_agrupados[key]["monto"] += m.monto
        else:
            cat = getattr(m, 'categoria', None) or ("Cobro Pedido" if m.pedido_id and m.tipo == "INGRESO" else "Otros")
            
            # Desglose estructurado de TDC si existe
            desglose_tdc_list = []
            if getattr(m, 'desglose_tdc', None):
                try:
                    desglose_tdc_list = json.loads(m.desglose_tdc)
                except Exception:
                    desglose_tdc_list = []

            resultado.append({
                "id": m.id,
                "fecha": m.fecha,
                "tipo": m.tipo,
                "cuenta": m.cuenta,
                "monto": m.monto,
                "motivo": m.detalle,
                "detalle": m.detalle,
                "categoria": cat,
                "nota": getattr(m, 'nota', '') or '',
                "pedidoId": m.pedido_id,
                "esGrupoInsumos": False,
                "insumos": [],
                "desgloseTdc": desglose_tdc_list,
                "socioReembolso": getattr(m, 'socio_reembolso', '') or '',
                "reembolsado": bool(getattr(m, 'reembolsado', False)),
                "reembolsoFecha": getattr(m, 'reembolso_fecha', '') or '',
                "reembolsoMovimientoId": getattr(m, 'reembolso_movimiento_id', '') or '',
                "esReembolsoPago": bool(getattr(m, 'es_reembolso_pago', False)),
                "reembolsoSocioDestino": getattr(m, 'reembolso_socio_destino', '') or '',
                "cancelado": bool(getattr(m, 'cancelado', False)),
                "canceladoMotivo": getattr(m, 'cancelado_motivo', '') or '',
                "canceladoPor": getattr(m, 'cancelado_por', '') or '',
                "canceladoFecha": getattr(m, 'cancelado_fecha', '') or ''
            })

    # Añadir los grupos consolidados
    for grp in insumos_agrupados.values():
        resultado.append(grp)

    # Ordenar cronológicamente descendente
    resultado.sort(key=lambda x: x.get("fecha") or "", reverse=True)
    return resultado

@router.post("/movimientos")
def registrar_movimiento(m: schemas.MovimientoCajaSchema, db: Session = Depends(get_db)):
    mov_id = m.id or f"mov-{datetime.datetime.now().strftime('%Y%m%d%H%M%S')}"
    
    # Procesar desgloseTdc si viene como lista o string
    desglose_str = ""
    if hasattr(m, 'desgloseTdc') and m.desgloseTdc:
        if isinstance(m.desgloseTdc, str):
            desglose_str = m.desgloseTdc
        else:
            try:
                desglose_str = json.dumps(m.desgloseTdc)
            except Exception:
                desglose_str = ""

    socio_reemb = (getattr(m, 'socioReembolso', '') or '').strip().upper()
    if socio_reemb in ["MINA", "NINGUNO"]:
        socio_reemb = ""

    mov = models.MovimientoCaja(
        id=mov_id,
        fecha=m.fecha or datetime.date.today().isoformat(),
        tipo=m.tipo,
        cuenta=m.cuenta,
        monto=m.monto,
        detalle=m.detalle,
        pedido_id=m.pedidoId,
        categoria=m.categoria or "Otros",
        nota=m.nota or "",
        desglose_tdc=desglose_str,
        socio_reembolso=socio_reemb,
        reembolsado=bool(getattr(m, 'reembolsado', False)),
        reembolso_fecha=getattr(m, 'reembolsoFecha', '') or '',
        reembolso_movimiento_id=getattr(m, 'reembolsoMovimientoId', '') or '',
        es_reembolso_pago=bool(getattr(m, 'esReembolsoPago', False)),
        reembolso_socio_destino=(getattr(m, 'reembolsoSocioDestino', '') or '').strip().upper()
    )
    db.add(mov)

    # Si es abono a pedido, actualizar pedido y saldo deudor del cliente
    if m.pedidoId and m.tipo == "INGRESO":
        ped = db.query(models.Pedido).filter(models.Pedido.id == m.pedidoId).first()
        if ped:
            ped.pagado = (ped.pagado or 0.0) + m.monto
            if ped.cliente:
                cl = db.query(models.Cliente).filter(models.Cliente.nombre == ped.cliente).first()
                if cl:
                    cl.deuda = max(0.0, (cl.deuda or 0.0) - m.monto)

    db.commit()
    return {"status": "success", "id": mov_id}

@router.delete("/movimientos/{mov_id}")
def eliminar_movimiento(mov_id: str, db: Session = Depends(get_db)):
    # Si es un grupo unificado, eliminar todos los registros originales del grupo
    if mov_id.startswith("GRP-"):
        parts = mov_id.split("-")
        if len(parts) >= 3:
            ped_id = parts[1]
            cta = parts[2].replace("_", " ")
            db.query(models.MovimientoCaja).filter(
                models.MovimientoCaja.pedido_id == ped_id,
                models.MovimientoCaja.cuenta == cta,
                models.MovimientoCaja.es_egreso_pedido == True
            ).delete()
            db.commit()
            return {"status": "success", "id": mov_id}

    mov = db.query(models.MovimientoCaja).filter(models.MovimientoCaja.id == mov_id).first()
    if not mov:
        raise HTTPException(status_code=404, detail="Movimiento no encontrado")
    db.delete(mov)
    db.commit()
    return {"status": "success", "id": mov_id}

@router.put("/movimientos/{mov_id}/cancelar")
def cancelar_movimiento(mov_id: str, payload: schemas.CancelarMovimientoSchema, db: Session = Depends(get_db)):
    now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    motivo_clean = (payload.motivo or "").strip()
    autor_clean = payload.canceladoPor or "Nathy"
    es_borrado_secreto = motivo_clean.upper() in ["ELIMINAR", "BORRAR"]

    if mov_id.startswith("GRP-"):
        rest = mov_id[4:]
        if "-" in rest:
            ped_id, cta_raw = rest.rsplit("-", 1)
            cta = cta_raw.replace("_", " ")
            movs = db.query(models.MovimientoCaja).filter(
                models.MovimientoCaja.pedido_id == ped_id,
                models.MovimientoCaja.cuenta == cta,
                models.MovimientoCaja.es_egreso_pedido == True
            ).all()
            if not movs:
                raise HTTPException(
                    status_code=404,
                    detail=f"No se encontró el movimiento agrupado para el pedido {ped_id}. Si ya fue editado, revisa o elimina el insumo directamente dentro de Pedidos → {ped_id}."
                )
            if es_borrado_secreto:
                for m in movs:
                    db.delete(m)
                # También eliminar los insumos ligados en ese pedido con ese método de pago
                db.query(models.PedidoInsumo).filter(
                    models.PedidoInsumo.pedido_id == ped_id,
                    models.PedidoInsumo.metodo_pago == cta
                ).delete(synchronize_session=False)
                db.commit()
                return {"status": "deleted", "id": mov_id}
            for m in movs:
                m.cancelado = True
                m.cancelado_motivo = motivo_clean
                m.cancelado_por = autor_clean
                m.cancelado_fecha = now_str
            db.commit()
            return {"status": "success", "id": mov_id}

    mov = db.query(models.MovimientoCaja).filter(models.MovimientoCaja.id == mov_id).first()
    if not mov:
        raise HTTPException(
            status_code=404,
            detail="Movimiento no encontrado. Si pertenecía a un pedido o tarjeta, recarga la página o elimínalo desde Pedidos / TDC."
        )

    # Si era un abono a pedido, descontar de pedido.pagado y reponer cliente.deuda
    if mov.pedido_id and mov.tipo == "INGRESO":
        ped = db.query(models.Pedido).filter(models.Pedido.id == mov.pedido_id).first()
        if ped:
            ped.pagado = max(0.0, (ped.pagado or 0.0) - mov.monto)
            if ped.cliente:
                cl = db.query(models.Cliente).filter(models.Cliente.nombre == ped.cliente).first()
                if cl:
                    cl.deuda = (cl.deuda or 0.0) + mov.monto

    # Si era pago de reembolso a socio, desmarcar los gastos cubiertos para que vuelvan a estar pendientes
    if getattr(mov, "es_reembolso_pago", False):
        movs_cubiertos = db.query(models.MovimientoCaja).filter(
            models.MovimientoCaja.reembolso_movimiento_id == mov.id
        ).all()
        for mc in movs_cubiertos:
            mc.reembolsado = False
            mc.reembolso_fecha = ""
            mc.reembolso_movimiento_id = ""

    if es_borrado_secreto:
        # Si era ticket multidestino / con desglose, revertir insumos de pedidos, stock, compras o herramientas vinculados
        raw_desg = getattr(mov, "desglose_tdc", "") or ""
        if raw_desg:
            try:
                partidas_desg = json.loads(raw_desg)
                if isinstance(partidas_desg, list):
                    for pt in partidas_desg:
                        td = (pt.get("tipoDestino") or "").upper()
                        if td == "PEDIDO":
                            p_id = pt.get("pedidoId") or str(pt.get("tag", "")).replace("Pedido ", "").strip()
                            nom_i = (pt.get("nombreInsumo") or pt.get("concepto") or "").strip()
                            if p_id and nom_i:
                                ins_del = db.query(models.PedidoInsumo).filter(
                                    models.PedidoInsumo.pedido_id == p_id,
                                    models.PedidoInsumo.nombre.like(f"{nom_i}%")
                                ).first()
                                if ins_del:
                                    db.delete(ins_del)
                        elif td == "INSUMO":
                            nom_i = (pt.get("concepto") or "").strip()
                            cant_i = float(pt.get("cant", 0.0) or 0.0)
                            if nom_i and cant_i > 0:
                                inv_i = db.query(models.InsumoInventario).filter(
                                    models.InsumoInventario.nombre.ilike(nom_i),
                                    models.InsumoInventario.tipo == "INSUMO"
                                ).first()
                                if inv_i:
                                    inv_i.stock = max(0.0, round(float(inv_i.stock or 0.0) - cant_i, 2))
                                    mov_inv_del = db.query(models.MovimientoInventario).filter(
                                        models.MovimientoInventario.insumo_id == inv_i.id,
                                        models.MovimientoInventario.tipo == "INGRESO",
                                        models.MovimientoInventario.cant == cant_i
                                    ).order_by(models.MovimientoInventario.id.desc()).first()
                                    if mov_inv_del:
                                        db.delete(mov_inv_del)
                        elif td in ("COMPRA", "HERRAMIENTA"):
                            nom_c = (pt.get("concepto") or "").strip()
                            tipo_c = "COMPRA" if td == "COMPRA" else "MAQUINARIA"
                            if nom_c:
                                inv_c = db.query(models.InsumoInventario).filter(
                                    models.InsumoInventario.nombre.ilike(nom_c),
                                    models.InsumoInventario.tipo == tipo_c
                                ).order_by(models.InsumoInventario.id.desc()).first()
                                if inv_c:
                                    db.delete(inv_c)
            except Exception:
                pass
        db.delete(mov)
        db.commit()
        return {"status": "deleted", "id": mov_id}

    mov.cancelado = True
    mov.cancelado_motivo = motivo_clean
    mov.cancelado_por = autor_clean
    mov.cancelado_fecha = now_str

    db.commit()
    return {"status": "success", "id": mov_id}

@router.put("/movimientos/{mov_id}/revertir")
def revertir_movimiento(mov_id: str, db: Session = Depends(get_db)):
    if mov_id.startswith("GRP-"):
        parts = mov_id.split("-")
        if len(parts) >= 3:
            ped_id = parts[1]
            cta = parts[2].replace("_", " ")
            movs = db.query(models.MovimientoCaja).filter(
                models.MovimientoCaja.pedido_id == ped_id,
                models.MovimientoCaja.cuenta == cta,
                models.MovimientoCaja.es_egreso_pedido == True
            ).all()
            if not movs:
                raise HTTPException(status_code=404, detail="Movimiento no encontrado")
            for m in movs:
                m.cancelado = False
                m.cancelado_motivo = None
                m.cancelado_por = None
                m.cancelado_fecha = None
            db.commit()
            return {"status": "success", "id": mov_id}

    mov = db.query(models.MovimientoCaja).filter(models.MovimientoCaja.id == mov_id).first()
    if not mov:
        raise HTTPException(status_code=404, detail="Movimiento no encontrado")

    mov.cancelado = False
    mov.cancelado_motivo = None
    mov.cancelado_por = None
    mov.cancelado_fecha = None

    # Si era un abono a pedido, restaurar en pedido.pagado y cliente.deuda
    if mov.pedido_id and mov.tipo == "INGRESO":
        ped = db.query(models.Pedido).filter(models.Pedido.id == mov.pedido_id).first()
        if ped:
            ped.pagado = (ped.pagado or 0.0) + mov.monto
            if ped.cliente:
                cl = db.query(models.Cliente).filter(models.Cliente.nombre == ped.cliente).first()
                if cl:
                    cl.deuda = max(0.0, (cl.deuda or 0.0) - mov.monto)

    db.commit()
    return {"status": "success", "id": mov_id}

@router.get("/saldos")
def obtener_saldos(db: Session = Depends(get_db)):
    movs = db.query(models.MovimientoCaja).all()
    saldos = {c: 0.0 for c in CUENTAS_DEF}
    for m in movs:
        if getattr(m, "cancelado", False):
            continue
        # Si fue un gasto personal pagado por socio que aún no se le reembolsa, no afecta saldos reales de cuentas de Mina
        if getattr(m, "socio_reembolso", "") and not getattr(m, "reembolsado", False):
            continue
        if m.cuenta in saldos:
            if m.tipo == "INGRESO":
                saldos[m.cuenta] += m.monto
            elif m.tipo == "EGRESO":
                saldos[m.cuenta] -= m.monto
    return saldos

# --- ENDPOINTS DE CONTROL DE REEMBOLSOS A SOCIOS (NATHY Y EMI) ---

@router.get("/reembolsos/resumen")
def resumen_reembolsos_socios(db: Session = Depends(get_db)):
    socios = ["NATHY", "EMI"]
    resumen = {}
    for s in socios:
        gastos_pend = db.query(models.MovimientoCaja).filter(
            models.MovimientoCaja.socio_reembolso == s,
            models.MovimientoCaja.reembolsado == False,
            models.MovimientoCaja.cancelado == False
        ).order_by(models.MovimientoCaja.fecha.desc()).all()

        total_pend = sum(float(g.monto or 0.0) for g in gastos_pend)

        pagos_hist = db.query(models.MovimientoCaja).filter(
            models.MovimientoCaja.es_reembolso_pago == True,
            models.MovimientoCaja.reembolso_socio_destino == s,
            models.MovimientoCaja.cancelado == False
        ).order_by(models.MovimientoCaja.fecha.desc()).all()

        resumen[s] = {
            "socio": s,
            "totalPendiente": round(total_pend, 2),
            "cantidadGastos": len(gastos_pend),
            "gastosPendientes": [
                {
                    "id": g.id,
                    "fecha": g.fecha,
                    "monto": float(g.monto or 0.0),
                    "detalle": g.detalle,
                    "categoria": g.categoria,
                    "nota": g.nota,
                    "cuenta": g.cuenta
                } for g in gastos_pend
            ],
            "historialPagos": [
                {
                    "id": p.id,
                    "fecha": p.fecha,
                    "monto": float(p.monto or 0.0),
                    "cuenta": p.cuenta,
                    "detalle": p.detalle,
                    "nota": p.nota
                } for p in pagos_hist
            ]
        }
    return resumen

@router.post("/reembolsos/liquidar")
def liquidar_reembolso_socio(payload: schemas.LiquidarReembolsoSchema, db: Session = Depends(get_db)):
    socio_upper = (payload.socio or "").strip().upper()
    if socio_upper not in ["NATHY", "EMI"]:
        raise HTTPException(status_code=400, detail="Socio inválido. Debe ser NATHY o EMI")
    
    if payload.monto <= 0:
        raise HTTPException(status_code=400, detail="El monto debe ser mayor a 0")
        
    fecha_pago = payload.fecha or datetime.date.today().isoformat()
    mov_id = f"reemb-{datetime.datetime.now().strftime('%Y%m%d%H%M%S')}"

    # 1. Crear egreso oficial en MovimientoCaja
    egreso = models.MovimientoCaja(
        id=mov_id,
        fecha=fecha_pago,
        tipo="EGRESO",
        cuenta=payload.cuenta,
        monto=float(payload.monto),
        detalle=f"REEMBOLSO DE GASTOS A {socio_upper}",
        categoria="Reembolso a Socios",
        nota=payload.nota or f"Liquidación de gastos personales de {socio_upper}",
        es_reembolso_pago=True,
        reembolso_socio_destino=socio_upper
    )
    db.add(egreso)

    # 2. Marcar los movimientos pendientes como reembolsados
    if payload.movimientoIds and len(payload.movimientoIds) > 0:
        movs_a_marcar = db.query(models.MovimientoCaja).filter(
            models.MovimientoCaja.id.in_(payload.movimientoIds)
        ).all()
        for m in movs_a_marcar:
            m.reembolsado = True
            m.reembolso_fecha = fecha_pago
            m.reembolso_movimiento_id = mov_id
    else:
        # Si no se mandaron IDs específicos, marcar por orden cronológico los gastos pendientes del socio hasta cubrir el monto
        pendientes = db.query(models.MovimientoCaja).filter(
            models.MovimientoCaja.socio_reembolso == socio_upper,
            models.MovimientoCaja.reembolsado == False,
            models.MovimientoCaja.cancelado == False
        ).order_by(models.MovimientoCaja.fecha.asc()).all()
        
        acumulado = 0.0
        for m in pendientes:
            m.reembolsado = True
            m.reembolso_fecha = fecha_pago
            m.reembolso_movimiento_id = mov_id
            acumulado += float(m.monto or 0.0)
            if acumulado >= payload.monto:
                break

    db.commit()
    return {"status": "success", "id": mov_id, "socio": socio_upper, "monto": payload.monto}

# --- TICKET DE EGRESO MULTIDESTINO ---

@router.post("/ticket-egreso-multiple")
def registrar_ticket_egreso_multiple(payload: schemas.TicketMultidestinoSchema, db: Session = Depends(get_db)):
    if not payload.partidas or len(payload.partidas) == 0:
        raise HTTPException(status_code=400, detail="El ticket debe contener al menos una partida")
    
    suma_partidas = round(sum(float(p.monto or 0.0) for p in payload.partidas), 2)
    monto_total = round(float(payload.montoTotal or 0.0), 2)

    # Validar que coincida al centavo
    if abs(suma_partidas - monto_total) > 0.01:
        raise HTTPException(
            status_code=400, 
            detail=f"La suma de las partidas (${suma_partidas:,.2f}) no coincide con el total del ticket (${monto_total:,.2f})"
        )

    fecha_raw = (payload.fecha or datetime.date.today().isoformat()).strip()
    now_dt = datetime.datetime.now()
    if len(fecha_raw) == 10:
        fecha_val = f"{fecha_raw}T{now_dt.strftime('%H:%M:%S')}"
    else:
        fecha_val = fecha_raw
    now_str = now_dt.strftime("%Y%m%d%H%M%S")
    mov_id = f"ticket-{now_str}"

    # Generar número consecutivo de ticket (001, 002, ...) revisando tanto Movimientos de Caja como TDC
    import re
    max_ticket_num = 0
    for (det,) in db.query(models.MovimientoCaja.detalle).filter(models.MovimientoCaja.categoria == "Ticket Multidestino").all():
        m = re.search(r"(?:TICKET|TDC|TD)[-\s]+(\d+)", str(det or "").upper())
        if m:
            max_ticket_num = max(max_ticket_num, int(m.group(1)))
    for (conc,) in db.query(models.CompraMSI.concepto).all():
        m = re.search(r"(?:TICKET|TDC|TD)[-\s]+(\d+)", str(conc or "").upper())
        if m:
            max_ticket_num = max(max_ticket_num, int(m.group(1)))
    tickets_caja_count = db.query(models.MovimientoCaja).filter(models.MovimientoCaja.categoria == "Ticket Multidestino").count()
    tickets_tdc_count = db.query(models.CompraMSI).filter(models.CompraMSI.concepto.like("Ticket %")).count()
    siguiente_num = max(max_ticket_num, tickets_caja_count + tickets_tdc_count) + 1
    ticket_num_str = f"{siguiente_num:03d}"

    edit_compra_id = getattr(payload, "editCompraMsiId", None)
    compra_edit = None
    if edit_compra_id:
        compra_edit = db.query(models.CompraMSI).filter(models.CompraMSI.id == edit_compra_id).first()
        if compra_edit and getattr(compra_edit, "desglose_partidas", ""):
            try:
                old_dps = json.loads(compra_edit.desglose_partidas or "[]")
                for odp in old_dps:
                    if odp.get("tipoDestino") == "PEDIDO":
                        old_pid = odp.get("pedidoId")
                        if not old_pid and str(odp.get("tag", "")).startswith("Pedido "):
                            old_pid = str(odp.get("tag", "")).replace("Pedido ", "").strip()
                        old_nom = (odp.get("nombreInsumo") or odp.get("concepto") or "").strip()
                        if old_pid and old_nom:
                            prev_ins = db.query(models.PedidoInsumo).filter(
                                models.PedidoInsumo.pedido_id == old_pid,
                                models.PedidoInsumo.nombre == old_nom
                            ).first()
                            if prev_ins:
                                db.delete(prev_ins)
            except Exception:
                pass
            m_old = re.search(r"(?:TICKET|TDC|TD)[-\s]+(\d+)", str(compra_edit.concepto or "").upper())
            if m_old:
                ticket_num_str = m_old.group(1)

    socio_reemb = (payload.socioReembolso or "").strip().upper()
    if socio_reemb in ["MINA", "NINGUNO"]:
        socio_reemb = ""

    lugar = (payload.establecimiento or "").strip()
    if len(payload.partidas) == 1:
        p0 = payload.partidas[0]
        td0 = (p0.tipoDestino or "").upper()
        cat_map = {
            "INSUMO": "Insumo",
            "COMPRA": "Compras",
            "HERRAMIENTA": "Herramienta",
            "PEDIDO": "Pedido",
            "OPERATIVO": (getattr(p0, "categoriaOperativo", "") or "Gasto Operativo").strip()
        }
        categoria_ticket = cat_map.get(td0, "Egreso")
        if lugar and lugar.lower() != "ticket de compra":
            detalle_ticket = f"{categoria_ticket} | {lugar}"
        else:
            detalle_ticket = categoria_ticket
    else:
        categoria_ticket = "Ticket Multidestino"
        if lugar and lugar.lower() != "ticket de compra":
            detalle_ticket = f"TD {ticket_num_str} | {lugar.upper()} | {len(payload.partidas)} PARTIDAS"
        else:
            detalle_ticket = f"TD {ticket_num_str} | {len(payload.partidas)} PARTIDAS"

    cta_upper = (payload.cuenta or "").strip().upper()
    es_tdc = (not socio_reemb) and (cta_upper in ["NU TDC", "PLATA TDC", "MP TDC", "MERCADO PAGO TDC"])
    ticket_code = f"TDC-{ticket_num_str}" if es_tdc else f"TD-{ticket_num_str}"
    es_multidestino = len(payload.partidas) > 1

    desglose_lista = []

    # 1. Procesar cada partida y alimentar los módulos correspondientes
    for idx, p in enumerate(payload.partidas, 1):
        monto_p = round(float(p.monto or 0.0), 2)
        if monto_p <= 0:
            continue

        item_desglose = {
            "num": idx,
            "tipoDestino": p.tipoDestino,
            "monto": monto_p,
            "modalidadTdc": (getattr(p, "modalidadTdc", "CONTADO") or "CONTADO").upper(),
            "plazoMeses": max(1, int(getattr(p, "plazoMeses", 1) or 1)),
            "montoIntereses": round(float(getattr(p, "montoIntereses", 0.0) or 0.0), 2)
        }

        # CASO A: INSUMO DE PEDIDO
        if p.tipoDestino == "PEDIDO" and p.pedidoId:
            ped = db.query(models.Pedido).filter(models.Pedido.id == p.pedidoId).first()
            if ped:
                prod = None
                if p.productoId:
                    prod = db.query(models.PedidoProducto).filter(models.PedidoProducto.id == p.productoId).first()
                if not prod and p.productoNombre and ped.productos:
                    target_pnom = p.productoNombre.strip().lower()
                    for cand in ped.productos:
                        if (cand.nombre or "").strip().lower() == target_pnom:
                            prod = cand
                            break
                if not prod and ped.productos:
                    prod = ped.productos[0]

                prod_id = prod.id if prod else None
                prod_nom = prod.nombre if prod else "General"
                nombre_ins = (p.nombreInsumo or "Insumo ticket").strip()
                nombre_ins_con_ticket = f"{nombre_ins} | {ticket_code}"
                cant_p = float(p.cant or 1.0)
                if cant_p <= 0:
                    cant_p = 1.0
                cu_p = round(monto_p / cant_p, 2)
                det_p = (getattr(p, "detalle", "") or "").strip()
                med_p = (getattr(p, "medida", "") or "").strip()
                nota_p = (getattr(p, "nota", "") or "").strip()
                prov_p = (getattr(p, "proveedor", "") or "").strip() or lugar or "General"

                # Crear insumo dentro del pedido
                nuevo_ins = models.PedidoInsumo(
                    pedido_id=ped.id,
                    producto_id=prod_id,
                    nombre=nombre_ins_con_ticket,
                    detalle=det_p,
                    medida=med_p,
                    nota=nota_p,
                    proveedor=prov_p,
                    metodo_pago=payload.cuenta or "TICKET",
                    cant=cant_p,
                    costo_unitario=cu_p,
                    costo=monto_p
                )
                db.add(nuevo_ins)
                item_desglose["tag"] = ped.id
                item_desglose["concepto"] = nombre_ins
                item_desglose["subdetalle"] = f"{ped.id} {ped.cliente} | Producto: {prod_nom}"
                item_desglose["pedidoId"] = ped.id
                item_desglose["productoNombre"] = prod_nom
                item_desglose["nombreInsumo"] = nombre_ins
                item_desglose["detalle"] = det_p
                item_desglose["medida"] = med_p
                item_desglose["nota"] = nota_p
                item_desglose["proveedor"] = prov_p
                item_desglose["cant"] = cant_p
                item_desglose["costoUnitario"] = cu_p
            else:
                item_desglose["tag"] = f"Pedido {p.pedidoId}"
                item_desglose["concepto"] = p.nombreInsumo or "Insumo"
                item_desglose["subdetalle"] = "-"

        # CASO B: INSUMO / STOCK ALMACÉN (con lote PEPS)
        elif p.tipoDestino == "INSUMO":
            cant_ins = float(p.cant or 1.0)
            prov_ins = (getattr(p, "proveedorInsumo", None) or lugar or "Propio").strip()
            cu_ins = round(monto_p / max(1.0, cant_ins), 2)
            if p.insumoId:
                insumo = db.query(models.InsumoInventario).filter(models.InsumoInventario.id == p.insumoId).first()
                if insumo:
                    insumo.stock = round(float(insumo.stock or 0.0) + cant_ins, 2)
                    mov_inv = models.MovimientoInventario(
                        insumo_id=insumo.id,
                        insumo_nombre=insumo.nombre,
                        pedido_id="TICKET",
                        tipo="INGRESO",
                        cant=cant_ins,
                        fecha=fecha_val,
                        motivo=f"Ingreso por ticket {ticket_num_str}",
                        proveedor=prov_ins,
                        costo_total=monto_p,
                        costo_unitario=cu_ins,
                        cant_restante=cant_ins
                    )
                    db.add(mov_inv)
                    item_desglose["tag"] = "Insumo Almacén"
                    item_desglose["concepto"] = insumo.nombre
                    cant_txt = str(int(cant_ins)) if float(cant_ins).is_integer() else str(cant_ins)
                    item_desglose["subdetalle"] = f"+{cant_txt} un. a stock"
            else:
                nom_ins = (p.insumoNombre or "Insumo nuevo").strip()
                existente_ins = db.query(models.InsumoInventario).filter(models.InsumoInventario.nombre == nom_ins).first()
                if existente_ins:
                    existente_ins.stock = round(float(existente_ins.stock or 0.0) + cant_ins, 2)
                    mov_inv = models.MovimientoInventario(
                        insumo_id=existente_ins.id,
                        insumo_nombre=existente_ins.nombre,
                        pedido_id="TICKET",
                        tipo="INGRESO",
                        cant=cant_ins,
                        fecha=fecha_val,
                        motivo=f"Ingreso por ticket {ticket_num_str}",
                        proveedor=prov_ins,
                        costo_total=monto_p,
                        costo_unitario=cu_ins,
                        cant_restante=cant_ins
                    )
                    db.add(mov_inv)
                    item_desglose["tag"] = "Insumo Almacén"
                    item_desglose["concepto"] = existente_ins.nombre
                    cant_txt = str(int(cant_ins)) if float(cant_ins).is_integer() else str(cant_ins)
                    item_desglose["subdetalle"] = f"+{cant_txt} un. a stock"
                else:
                    nuevo_ins_inv = models.InsumoInventario(
                        nombre=nom_ins,
                        detalle=(getattr(p, "detalleInsumo", "") or "").strip(),
                        tipo="INSUMO",
                        categoria="Insumos",
                        proveedor=prov_ins,
                        precio=cu_ins,
                        stock=cant_ins,
                        alerta=5.0,
                        estado="Operativo",
                        fecha_adquisicion=fecha_val,
                        notas=f"Comprado en ticket {ticket_num_str}"
                    )
                    db.add(nuevo_ins_inv)
                    db.flush()
                    mov_inv = models.MovimientoInventario(
                        insumo_id=nuevo_ins_inv.id,
                        insumo_nombre=nuevo_ins_inv.nombre,
                        pedido_id="TICKET",
                        tipo="INGRESO",
                        cant=cant_ins,
                        fecha=fecha_val,
                        motivo=f"Ingreso inicial por ticket {ticket_num_str}",
                        proveedor=prov_ins,
                        costo_total=monto_p,
                        costo_unitario=cu_ins,
                        cant_restante=cant_ins
                    )
                    db.add(mov_inv)
                    item_desglose["tag"] = "Insumo Almacén (Nuevo)"
                    item_desglose["concepto"] = nom_ins
                    cant_txt = str(int(cant_ins)) if float(cant_ins).is_integer() else str(cant_ins)
                    item_desglose["subdetalle"] = f"{cant_txt} un."

        # CASO C: COMPRAS MINA
        elif p.tipoDestino == "COMPRA":
            cant_c = float(p.cant or 1.0)
            nom_art = (p.articulo or "Artículo").strip()
            existente_c = db.query(models.InsumoInventario).filter(models.InsumoInventario.nombre == nom_art).first()
            if existente_c:
                existente_c.stock = round(float(existente_c.stock or 0.0) + cant_c, 2)
                existente_c.precio = round(monto_p / max(1.0, cant_c), 2)
                existente_c.fecha_adquisicion = fecha_val
            else:
                nueva_compra = models.InsumoInventario(
                    nombre=nom_art,
                    tipo="COMPRA",
                    categoria="Compras generales",
                    proveedor=lugar,
                    precio=round(monto_p / max(1.0, cant_c), 2),
                    stock=cant_c,
                    estado="Operativo",
                    fecha_adquisicion=fecha_val,
                    notas=(p.motivo or f"Ticket {lugar}").strip()
                )
                db.add(nueva_compra)
            item_desglose["tag"] = "Compras Mina"
            item_desglose["concepto"] = nom_art
            item_desglose["subdetalle"] = f"Motivo: {p.motivo or 'General'}"

        # CASO D: HERRAMIENTAS Y EQUIPO
        elif p.tipoDestino == "HERRAMIENTA":
            cant_h = float(p.cant or 1.0)
            nom_h = (p.herramientaNombre or "Herramienta").strip()
            cat_h = p.herramientaCategoria or "Herramienta"
            existente_h = db.query(models.InsumoInventario).filter(models.InsumoInventario.nombre == nom_h).first()
            if existente_h:
                existente_h.stock = round(float(existente_h.stock or 0.0) + cant_h, 2)
                existente_h.precio = round(monto_p / max(1.0, cant_h), 2)
                existente_h.fecha_adquisicion = fecha_val
            else:
                nueva_herramienta = models.InsumoInventario(
                    nombre=nom_h,
                    tipo="MAQUINARIA",
                    categoria=cat_h,
                    proveedor=lugar,
                    precio=round(monto_p / max(1.0, cant_h), 2),
                    stock=cant_h,
                    estado="Operativo",
                    fecha_adquisicion=fecha_val,
                    notas=f"Ticket {lugar}"
                )
                db.add(nueva_herramienta)
            item_desglose["tag"] = f"Herramientas ({cat_h})"
            item_desglose["concepto"] = nom_h
            cant_h_txt = str(int(cant_h)) if float(cant_h).is_integer() else str(cant_h)
            item_desglose["subdetalle"] = f"{cant_h_txt} un."

        # CASO E: OPERATIVO / OTROS
        else:
            cat_op = p.categoriaOperativa or "Otros"
            con_op = (p.conceptoOperativo or "Gasto operativo").strip()
            item_desglose["tag"] = f"Gasto ({cat_op})"
            item_desglose["concepto"] = con_op
            item_desglose["subdetalle"] = cat_op

        desglose_lista.append(item_desglose)

    # 2. Si es pago con TDC (y pagó Mina), registrar en pestaña TDC (1 sola compra general con todas las partidas adentro) y NO en Movimientos de Caja aún
    cta_upper = (payload.cuenta or "").strip().upper()
    es_tdc = (not socio_reemb) and (cta_upper in ["NU TDC", "PLATA TDC", "MP TDC", "MERCADO PAGO TDC"])

    if es_tdc:
        tarjeta_id_db = "MERCADO PAGO" if cta_upper in ["MP TDC", "MERCADO PAGO TDC"] else cta_upper
        concepto_base = f"TDC {ticket_num_str} | {lugar}" if (lugar and lugar.lower() != "ticket de compra") else f"TDC {ticket_num_str}"

        partidas_enriquecidas = []
        suma_intereses = 0.0
        suma_mensualidad = 0.0
        max_plazo = 1

        for d in desglose_lista:
            m_p = round(float(d.get("monto", 0.0)), 2)
            mod_p = d.get("modalidadTdc", "CONTADO")
            plazo_p = max(1, int(d.get("plazoMeses", 1) or 1)) if mod_p != "CONTADO" else 1
            con_int_p = mod_p == "CON_INTERESES"
            m_int_p = round(float(d.get("montoIntereses", 0.0)), 2) if con_int_p else 0.0
            total_p = round(m_p + m_int_p, 2)
            mensual_p = round(total_p / plazo_p, 2)
            td_p = d.get("tipoDestino", "")
            cat_p = "Insumos" if td_p in ["INSUMO", "PEDIDO"] else ("Herramientas" if td_p == "HERRAMIENTA" else "Compras generales")

            suma_intereses += m_int_p
            suma_mensualidad += mensual_p
            if plazo_p > max_plazo:
                max_plazo = plazo_p

            partidas_enriquecidas.append({
                **d,
                "categoria": cat_p,
                "plazoMeses": plazo_p,
                "conIntereses": con_int_p,
                "montoIntereses": m_int_p,
                "montoMensual": mensual_p,
                "mesesPagados": 0,
                "saldoRestante": total_p
            })

        suma_intereses = round(suma_intereses, 2)
        total_con_int = round(monto_total + suma_intereses, 2)
        suma_mensualidad = round(suma_mensualidad, 2)
        resumen_notas = f"{len(partidas_enriquecidas)} partidas"
        cat_general = partidas_enriquecidas[0]["categoria"] if len(partidas_enriquecidas) == 1 else "Ticket Multidestino"

        if compra_edit:
            compra_edit.tarjeta_id = tarjeta_id_db
            compra_edit.concepto = concepto_base
            compra_edit.categoria = cat_general
            compra_edit.monto_total = monto_total
            compra_edit.plazo_meses = max_plazo
            compra_edit.monto_mensual = suma_mensualidad
            compra_edit.fecha_inicio = fecha_val
            compra_edit.notas = resumen_notas
            compra_edit.con_intereses = suma_intereses > 0
            compra_edit.monto_intereses = suma_intereses
            compra_edit.monto_total_con_intereses = total_con_int
            compra_edit.desglose_partidas = json.dumps(partidas_enriquecidas)
        else:
            db.add(models.CompraMSI(
                tarjeta_id=tarjeta_id_db,
                concepto=concepto_base,
                categoria=cat_general,
                monto_total=monto_total,
                plazo_meses=max_plazo,
                monto_mensual=suma_mensualidad,
                meses_pagados=0,
                fecha_inicio=fecha_val,
                estado="ACTIVA",
                notas=resumen_notas,
                con_intereses=suma_intereses > 0,
                monto_intereses=suma_intereses,
                monto_total_con_intereses=total_con_int,
                desglose_partidas=json.dumps(partidas_enriquecidas)
            ))

        db.commit()
        return {
            "status": "success",
            "id": mov_id,
            "registradoEnTDC": True,
            "tarjetaId": tarjeta_id_db,
            "montoTotal": total_con_int,
            "partidasCount": len(partidas_enriquecidas),
            "desglose": partidas_enriquecidas
        }

    # Si es cuenta de dinero real o reembolso a socio, registrar el UNICO movimiento en Movimientos de Caja
    cta_final = f"BOLSILLO {socio_reemb}" if socio_reemb else payload.cuenta
    mov_caja = models.MovimientoCaja(
        id=mov_id,
        fecha=fecha_val,
        tipo="EGRESO",
        cuenta=cta_final,
        monto=monto_total,
        detalle=detalle_ticket,
        categoria=categoria_ticket,
        nota="",
        desglose_tdc=json.dumps(desglose_lista),
        socio_reembolso=socio_reemb,
        reembolsado=False
    )
    db.add(mov_caja)
    db.commit()

    return {
        "status": "success",
        "id": mov_id,
        "registradoEnTDC": False,
        "montoTotal": monto_total,
        "partidasCount": len(desglose_lista),
        "desglose": desglose_lista
    }

# --- ENDPOINTS DE RECOLECCIONES ---

@router.get("/recolecciones")
def listar_recolecciones(db: Session = Depends(get_db)):
    recs = db.query(models.Recoleccion).order_by(models.Recoleccion.fecha.desc()).all()
    resultado = []
    for r in recs:
        peds = []
        for rp in r.pedidos:
            ped_obj = db.query(models.Pedido).filter(models.Pedido.id == rp.pedido_id).first()
            peds.append({
                "pedidoId": rp.pedido_id,
                "cliente": ped_obj.cliente if ped_obj else "",
                "porcion": rp.porcion,
                "fecha": rp.fecha
            })

        resultado.append({
            "id": r.id,
            "fecha": r.fecha,
            "cuenta": r.cuenta,
            "gastoGasolina": r.gasto_gasolina,
            "gastoDesayuno": r.gasto_desayuno,
            "gastoOtros": r.gasto_otros,
            "totalGasto": r.total_gasto,
            "numPedidos": r.num_pedidos,
            "porcionPorPedido": r.porcion_por_pedido,
            "nota": r.nota or "",
            "pedidos": peds
        })
    return resultado

@router.post("/recolecciones")
def registrar_recoleccion(data: schemas.RecoleccionSchema, db: Session = Depends(get_db)):
    existing = db.query(models.Recoleccion).all()
    nums = []
    for r in existing:
        try:
            nums.append(int(r.id.split("-")[1]))
        except Exception:
            pass
    next_num = max(nums) + 1 if nums else (len(existing) + 1)
    rec_id = f"REC-{str(next_num).zfill(3)}"

    pedidos_ids = data.pedidosIds or []
    total_gasto = float(data.totalGasto or (data.gastoGasolina + data.gastoDesayuno + data.gastoOtros))
    
    # Reparto proporcional o equitativo
    reparto_items = data.reparto or []
    if not reparto_items and pedidos_ids:
        num_peds = max(1, len(pedidos_ids))
        p_eq = round(total_gasto / num_peds, 2)
        reparto_items = [{"pedidoId": pid, "porcion": p_eq} for pid in pedidos_ids]

    num_peds = len(reparto_items) or 1
    promedio_porcion = round(total_gasto / num_peds, 2) if num_peds > 0 else total_gasto

    cuenta_principal = data.cuentaGasolina or data.cuenta or "NU MINA"

    rec = models.Recoleccion(
        id=rec_id,
        fecha=data.fecha or datetime.date.today().isoformat(),
        cuenta=cuenta_principal,
        gasto_gasolina=data.gastoGasolina,
        gasto_desayuno=data.gastoDesayuno,
        gasto_otros=data.gastoOtros,
        total_gasto=total_gasto,
        num_pedidos=num_peds,
        porcion_por_pedido=promedio_porcion,
        nota=data.nota or ""
    )
    db.add(rec)
    db.flush()

    for item in reparto_items:
        pid = item.pedidoId if hasattr(item, "pedidoId") else item.get("pedidoId")
        porc = item.porcion if hasattr(item, "porcion") else item.get("porcion", promedio_porcion)
        rp = models.RecoleccionPedido(
            recoleccion_id=rec_id,
            pedido_id=pid,
            porcion=float(porc),
            fecha=rec.fecha
        )
        db.add(rp)

    # Registrar egresos separados por cuenta para cuadrar reembolsos y tarjetas
    cta_gas = data.cuentaGasolina or data.cuenta or "NU TDC"
    cta_des = data.cuentaDesayuno or data.cuenta or "EFECTIVO"
    cta_otr = data.cuentaOtros or data.cuenta or "NU EMI"

    if data.gastoGasolina > 0:
        mov_gas = models.MovimientoCaja(
            id=f"EGR-{rec_id}-GAS",
            fecha=rec.fecha,
            tipo="EGRESO",
            cuenta=cta_gas,
            monto=data.gastoGasolina,
            detalle=f"Recolección {rec_id} | Gasolina",
            pedido_id=None,
            es_egreso_pedido=False,
            categoria="Gasolina",
            nota=data.nota or ""
        )
        db.add(mov_gas)

    if data.gastoDesayuno > 0:
        mov_des = models.MovimientoCaja(
            id=f"EGR-{rec_id}-DES",
            fecha=rec.fecha,
            tipo="EGRESO",
            cuenta=cta_des,
            monto=data.gastoDesayuno,
            detalle=f"Recolección {rec_id} | Alimentos",
            pedido_id=None,
            es_egreso_pedido=False,
            categoria="Alimentos",
            nota=data.nota or ""
        )
        db.add(mov_des)

    if data.gastoOtros > 0:
        mov_otr = models.MovimientoCaja(
            id=f"EGR-{rec_id}-OTR",
            fecha=rec.fecha,
            tipo="EGRESO",
            cuenta=cta_otr,
            monto=data.gastoOtros,
            detalle=f"Recolección {rec_id} | Otros",
            pedido_id=None,
            es_egreso_pedido=False,
            categoria="Otros",
            nota=data.nota or ""
        )
        db.add(mov_otr)

    db.commit()
    return {"status": "success", "id": rec_id, "numPedidos": num_peds}

@router.delete("/recolecciones/{rec_id}")
def eliminar_recoleccion(rec_id: str, db: Session = Depends(get_db)):
    rec = db.query(models.Recoleccion).filter(models.Recoleccion.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recolección no encontrada")
    db.query(models.MovimientoCaja).filter(models.MovimientoCaja.id.like(f"EGR-{rec_id}%")).delete(synchronize_session=False)
    db.delete(rec)
    db.commit()
    return {"status": "success", "id": rec_id}


# ==========================================
# --- CONTABILIDAD RESICO & FACTURAS CFDI ---
# ==========================================
import xml.etree.ElementTree as ET

# Tabla Mensual RESICO Personas Físicas (LISR Art. 113-E)
TABLA_RESICO_MENSUAL = [
    (25000.00, 0.0100),     # Hasta $25,000 -> 1.0%
    (50000.00, 0.0110),     # Hasta $50,000 -> 1.1%
    (83333.33, 0.0150),     # Hasta $83,333.33 -> 1.5%
    (208333.33, 0.0200),    # Hasta $208,333.33 -> 2.0%
    (3500000.00, 0.0250)    # Más de $208,333.33 -> 2.5%
]

def calcular_tasa_resico(ingresos_del_mes: float):
    if ingresos_del_mes <= 0:
        return 0.0100, 0.0
    for tope, tasa in TABLA_RESICO_MENSUAL:
        if ingresos_del_mes <= tope:
            return tasa, round(ingresos_del_mes * tasa, 2)
    return 0.0250, round(ingresos_del_mes * 0.0250, 2)


def parse_cfdi_xml_content(xml_text: str, default_tipo: str = "AUTO"):
    root = ET.fromstring(xml_text.strip())

    def get_attr(elem, attr, default=""):
        return elem.attrib.get(attr, default) if elem is not None else default

    subtotal = float(get_attr(root, "SubTotal", "0") or "0")
    total = float(get_attr(root, "Total", "0") or "0")
    descuento = float(get_attr(root, "Descuento", "0") or "0")
    moneda = get_attr(root, "Moneda", "MXN")
    serie = get_attr(root, "Serie", "")
    folio = get_attr(root, "Folio", "")
    fecha_raw = get_attr(root, "Fecha", "")
    fecha = fecha_raw.split("T")[0] if "T" in fecha_raw else fecha_raw[:10]
    forma_pago = get_attr(root, "FormaPago", "03")
    metodo_pago = get_attr(root, "MetodoPago", "PUE")

    rfc_emisor, nombre_emisor = "", ""
    rfc_receptor, nombre_receptor = "", ""
    uso_cfdi = ""

    for child in root:
        tag = child.tag.split("}")[-1]
        if tag == "Emisor":
            rfc_emisor = get_attr(child, "Rfc", "")
            nombre_emisor = get_attr(child, "Nombre", "")
        elif tag == "Receptor":
            rfc_receptor = get_attr(child, "Rfc", "")
            nombre_receptor = get_attr(child, "Nombre", "")
            uso_cfdi = get_attr(child, "UsoCFDI", "")

    uuid = ""
    for elem in root.iter():
        tag = elem.tag.split("}")[-1]
        if tag == "TimbreFiscalDigital":
            uuid = get_attr(elem, "UUID", "")

    iva_trasladado = 0.0
    iva_retenido = 0.0
    isr_retenido = 0.0
    conceptos_text = []

    for elem in root.iter():
        tag = elem.tag.split("}")[-1]
        if tag == "Concepto":
            desc = get_attr(elem, "Descripcion", "")
            if desc:
                conceptos_text.append(desc)
        elif tag == "Traslado":
            impuesto = get_attr(elem, "Impuesto", "")
            importe = float(get_attr(elem, "Importe", "0") or "0")
            if impuesto in ["002", "IVA", "02"]:
                iva_trasladado += importe
        elif tag == "Retencion":
            impuesto = get_attr(elem, "Impuesto", "")
            importe = float(get_attr(elem, "Importe", "0") or "0")
            if impuesto in ["001", "ISR", "01"]:
                isr_retenido += importe
            elif impuesto in ["002", "IVA", "02"]:
                iva_retenido += importe

    descripcion = " | ".join(conceptos_text[:3]) if conceptos_text else "Factura CFDI"

    categoria = "Insumos"
    desc_lower = descripcion.lower()
    if any(k in desc_lower for k in ["gasolina", "combustible", "magna", "premium", "diesel", "estacion"]):
        categoria = "Gasolina"
    elif any(k in desc_lower for k in ["alimento", "restaurante", "consumo", "comida", "cafe", "desayuno", "cena"]):
        categoria = "Alimentos"
    elif any(k in desc_lower for k in ["luz", "cfe", "internet", "telefonia", "telmex", "totalplay", "servicio"]):
        categoria = "Servicios"
    elif any(k in desc_lower for k in ["lona", "vinil", "dtf", "tinta", "papel", "acrilico", "gorra", "playera", "rollo", "impresion", "maquila"]):
        categoria = "Insumos"

    tipo = default_tipo
    if tipo == "AUTO" or not tipo:
        rfc_e_clean = (rfc_emisor or "").upper().strip()
        rfc_r_clean = (rfc_receptor or "").upper().strip()
        nom_e_clean = (nombre_emisor or "").upper()
        nom_r_clean = (nombre_receptor or "").upper()

        if rfc_e_clean.startswith("VIHN") or "VILLARROEL" in nom_e_clean or "MINA" in nom_e_clean:
            tipo = "EMITIDA"
        elif rfc_r_clean.startswith("VIHN") or "VILLARROEL" in nom_r_clean or "MINA" in nom_r_clean:
            tipo = "RECIBIDA"
        else:
            tipo = "RECIBIDA"

    porcentaje_deducible = 100.0
    es_deducible = True
    comentario = ""

    if tipo == "RECIBIDA":
        if categoria == "Alimentos":
            porcentaje_deducible = 8.5
            comentario = "⚖️ RESICO (LISR Art. 28 Fracc. XX): Consumo en restaurantes dentro de 50 km sólo permite acreditar el 8.5% de IVA si se pagó con tarjeta/transferencia. Si fue viaje de trabajo comprobado fuera de 50 km con hospedaje, aplica al 100% como viático."
        elif categoria == "Gasolina":
            if forma_pago == "01":
                es_deducible = False
                porcentaje_deducible = 0.0
                comentario = "🚨 ALERTA SAT (Art. 27 Fracc. III LISR): La gasolina pagada en EFECTIVO NO es acreditable para IVA ni deducible, sin importar el monto. Debe pagarse siempre con tarjeta, transferencia o monedero electrónico."
            else:
                comentario = "✅ Gasolina 100% acreditable para IVA pagada con medio bancario autorizado."
        elif categoria == "Insumos":
            comentario = "✅ Insumo indispensable para tu taller gráfico: 100% acreditable para IVA."
        else:
            comentario = "✅ Gasto con CFDI para acreditar IVA en tu declaración mensual."
    else:
        if isr_retenido > 0:
            comentario = f"📌 Retención de ISR 1.25% (${isr_retenido:.2f}): Retenido por Persona Moral. Se resta directamente a tu favor contra el ISR a pagar en tu declaración mensual."
        else:
            comentario = "📌 Factura emitida a cliente. Genera IVA trasladado (16%) y acumula base para el cálculo de ISR RESICO."

    return {
        "uuid": uuid,
        "serie": serie,
        "folio": folio,
        "fecha": fecha,
        "rfcEmisor": rfc_emisor,
        "nombreEmisor": nombre_emisor,
        "rfcReceptor": rfc_receptor,
        "nombreReceptor": nombre_receptor,
        "usoCfdi": uso_cfdi,
        "metodoPago": metodo_pago,
        "formaPago": forma_pago,
        "moneda": moneda,
        "subtotal": round(subtotal, 2),
        "descuento": round(descuento, 2),
        "ivaTrasladado": round(iva_trasladado, 2),
        "ivaRetenido": round(iva_retenido, 2),
        "isrRetenido": round(isr_retenido, 2),
        "total": round(total, 2),
        "categoria": categoria,
        "descripcion": descripcion[:250],
        "tipo": tipo,
        "esDeducibleIva": es_deducible,
        "porcentajeDeducible": porcentaje_deducible,
        "comentarioContador": comentario
    }


@router.get("/facturas")
def listar_facturas(tipo: Optional[str] = None, year: Optional[int] = None, month: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(models.FacturaCFDI)
    if tipo:
        query = query.filter(models.FacturaCFDI.tipo == tipo.upper())
    
    facturas = query.order_by(models.FacturaCFDI.fecha.desc()).all()
    resultado = []
    for f in facturas:
        if year or month:
            try:
                dt = datetime.datetime.strptime(f.fecha, "%Y-%m-%d")
                if year and dt.year != year:
                    continue
                if month and dt.month != month:
                    continue
            except:
                pass

        resultado.append({
            "id": f.id,
            "tipo": f.tipo,
            "uuid": f.uuid,
            "serie": f.serie,
            "folio": f.folio,
            "fecha": f.fecha,
            "rfcEmisor": f.rfc_emisor,
            "nombreEmisor": f.nombre_emisor,
            "rfcReceptor": f.rfc_receptor,
            "nombreReceptor": f.nombre_receptor,
            "usoCfdi": f.uso_cfdi,
            "metodoPago": f.metodo_pago,
            "formaPago": f.forma_pago,
            "moneda": f.moneda,
            "subtotal": f.subtotal,
            "descuento": f.descuento,
            "ivaTrasladado": f.iva_trasladado,
            "ivaRetenido": f.iva_retenido,
            "isrRetenido": f.isr_retenido,
            "total": f.total,
            "categoria": f.categoria,
            "descripcion": f.descripcion,
            "archivoNombre": f.archivo_nombre,
            "esDeducibleIva": f.es_deducible_iva,
            "porcentajeDeducible": f.porcentaje_deducible,
            "comentarioContador": f.comentario_contador
        })
    return resultado


@router.post("/facturas")
def guardar_factura_manual(data: schemas.FacturaCFDISchema, db: Session = Depends(get_db)):
    fac_id = data.id or data.uuid or f"FAC-{int(datetime.datetime.now().timestamp() * 1000)}"
    
    # Comentario y deducibilidad automática si no viene especificado
    pct = data.porcentajeDeducible if data.porcentajeDeducible is not None else 100.0
    es_ded = data.esDeducibleIva if data.esDeducibleIva is not None else True
    coment = data.comentarioContador or ""

    if data.tipo == "RECIBIDA":
        if data.categoria == "Alimentos" and not coment:
            pct = 8.5
            coment = "⚖️ RESICO (LISR Art. 28 Fracc. XX): Consumo en restaurantes permite acreditar máx 8.5% de IVA pagando con tarjeta o transferencia."
        elif data.categoria == "Gasolina" and data.formaPago == "01":
            es_ded = False
            pct = 0.0
            coment = "🚨 ALERTA SAT: Gasolina pagada en efectivo NO permite acreditar IVA ni deducir."

    nueva = models.FacturaCFDI(
        id=fac_id,
        tipo=data.tipo.upper(),
        uuid=data.uuid or fac_id,
        serie=data.serie or "",
        folio=data.folio or "",
        fecha=data.fecha or datetime.date.today().isoformat(),
        rfc_emisor=data.rfcEmisor or "",
        nombre_emisor=data.nombreEmisor or "",
        rfc_receptor=data.rfcReceptor or "",
        nombre_receptor=data.nombreReceptor or "",
        uso_cfdi=data.usoCfdi or "",
        metodo_pago=data.metodoPago or "PUE",
        forma_pago=data.formaPago or "03",
        moneda=data.moneda or "MXN",
        subtotal=float(data.subtotal or 0.0),
        descuento=float(data.descuento or 0.0),
        iva_trasladado=float(data.ivaTrasladado or 0.0),
        iva_retenido=float(data.ivaRetenido or 0.0),
        isr_retenido=float(data.isrRetenido or 0.0),
        total=float(data.total or 0.0),
        categoria=data.categoria or "Insumos",
        descripcion=data.descripcion or "",
        archivo_nombre=data.archivoNombre or "",
        es_deducible_iva=es_ded,
        porcentaje_deducible=pct,
        comentario_contador=coment
    )
    db.merge(nueva)
    db.commit()
    return {"status": "success", "id": fac_id}


@router.post("/facturas/upload-xml")
def subir_y_parsear_xml(data: schemas.FacturaXMLUploadSchema, db: Session = Depends(get_db)):
    try:
        parsed = parse_cfdi_xml_content(data.xmlContent, default_tipo=data.tipo or "AUTO")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error al procesar el archivo XML del CFDI: {str(e)}")

    fac_id = parsed["uuid"] or f"CFDI-{int(datetime.datetime.now().timestamp() * 1000)}"

    factura = models.FacturaCFDI(
        id=fac_id,
        tipo=parsed["tipo"],
        uuid=parsed["uuid"] or fac_id,
        serie=parsed["serie"],
        folio=parsed["folio"],
        fecha=parsed["fecha"],
        rfc_emisor=parsed["rfcEmisor"],
        nombre_emisor=parsed["nombreEmisor"],
        rfc_receptor=parsed["rfcReceptor"],
        nombre_receptor=parsed["nombreReceptor"],
        uso_cfdi=parsed["usoCfdi"],
        metodo_pago=parsed["metodoPago"],
        forma_pago=parsed["formaPago"],
        moneda=parsed["moneda"],
        subtotal=parsed["subtotal"],
        descuento=parsed["descuento"],
        iva_trasladado=parsed["ivaTrasladado"],
        iva_retenido=parsed["ivaRetenido"],
        isr_retenido=parsed["isrRetenido"],
        total=parsed["total"],
        categoria=parsed["categoria"],
        descripcion=parsed["descripcion"],
        archivo_nombre=data.archivoNombre or "factura.xml",
        es_deducible_iva=parsed["esDeducibleIva"],
        porcentaje_deducible=parsed["porcentajeDeducible"],
        comentario_contador=parsed["comentarioContador"]
    )
    db.merge(factura)
    db.commit()

    try:
        dt = datetime.datetime.strptime(parsed["fecha"][:10], "%Y-%m-%d")
        fac_year = dt.year
        fac_month = dt.month
    except:
        fac_year = datetime.date.today().year
        fac_month = datetime.date.today().month

    return {
        "status": "success", 
        "factura": parsed, 
        "id": fac_id,
        "year": fac_year,
        "month": fac_month
    }


@router.delete("/facturas/{factura_id}")
def eliminar_factura(factura_id: str, db: Session = Depends(get_db)):
    fac = db.query(models.FacturaCFDI).filter(models.FacturaCFDI.id == factura_id).first()
    if not fac:
        raise HTTPException(status_code=404, detail="Factura no encontrada")
    db.delete(fac)
    db.commit()
    return {"status": "success", "id": factura_id}


@router.get("/resico/resumen")
def resumen_resico_mensual(year: Optional[int] = None, month: Optional[int] = None, db: Session = Depends(get_db)):
    current_year = year or datetime.date.today().year
    current_month = month or datetime.date.today().month

    meses_nombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
    meses_completos = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]

    # Inicializar comparativa anual mes a mes
    comparativa_meses = []
    for m in range(1, 13):
        comparativa_meses.append({
            "mes": m,
            "mesNombre": meses_nombres[m - 1],
            "mesCompleto": meses_completos[m - 1],
            "ventas": 0.0,
            "gastos": 0.0,
            "gananciaNeta": 0.0,
            "ivaTrasladado": 0.0,
            "ivaAcreditable": 0.0,
            "numEmitidas": 0,
            "numRecibidas": 0
        })

    # Cargar todas las facturas del año
    facturas_todas = db.query(models.FacturaCFDI).all()
    has_facturas = len(facturas_todas) > 0

    facturas_mes_activo = []

    for f in facturas_todas:
        try:
            dt = datetime.datetime.strptime(f.fecha[:10], "%Y-%m-%d")
        except:
            continue
        
        if dt.year == current_year:
            idx = dt.month - 1
            if f.tipo == "EMITIDA":
                comparativa_meses[idx]["ventas"] += f.subtotal
                comparativa_meses[idx]["ivaTrasladado"] += f.iva_trasladado
                comparativa_meses[idx]["numEmitidas"] += 1
            else:
                comparativa_meses[idx]["gastos"] += f.subtotal
                pct = (f.porcentaje_deducible or 100.0) / 100.0 if f.es_deducible_iva else 0.0
                comparativa_meses[idx]["ivaAcreditable"] += (f.iva_trasladado * pct)
                comparativa_meses[idx]["numRecibidas"] += 1

        if dt.year == current_year and dt.month == current_month:
            facturas_mes_activo.append(f)

    # Cálculo mensual estricto basado únicamente en Comprobantes Fiscales CFDI (Facturas Emitidas vs Facturas Recibidas)
    for item in comparativa_meses:
        item["ventas"] = round(item["ventas"], 2)
        item["gastos"] = round(item["gastos"], 2)
        item["gananciaNeta"] = round(item["ventas"] - item["gastos"], 2)
        item["ivaTrasladado"] = round(item["ivaTrasladado"], 2)
        item["ivaAcreditable"] = round(item["ivaAcreditable"], 2)

    # --- CALCULO FISCAL DETALLADO DEL MES SELECCIONADO ---
    mes_data = comparativa_meses[current_month - 1]
    ventas_mes = mes_data["ventas"]
    gastos_mes = mes_data["gastos"]
    ganancia_neta_mes = mes_data["gananciaNeta"]

    # Sumar retenciones reales registradas en facturas del mes
    ret_isr_mes = sum(f.isr_retenido for f in facturas_mes_activo if f.tipo == "EMITIDA")
    ret_iva_mes = sum(f.iva_retenido for f in facturas_mes_activo if f.tipo == "EMITIDA")

    # 1. CÁLCULO DE ISR RESICO
    tasa_resico, isr_determinado = calcular_tasa_resico(ventas_mes)
    isr_neto_pagar = max(0.0, round(isr_determinado - ret_isr_mes, 2))
    isr_saldo_favor = max(0.0, round(ret_isr_mes - isr_determinado, 2)) if ret_isr_mes > isr_determinado else 0.0

    # 2. CÁLCULO DE IVA RESICO
    iva_trasladado_mes = mes_data["ivaTrasladado"]
    iva_acreditable_mes = mes_data["ivaAcreditable"]
    iva_neto_pagar = max(0.0, round(iva_trasladado_mes - iva_acreditable_mes - ret_iva_mes, 2))
    iva_saldo_favor = max(0.0, round((iva_acreditable_mes + ret_iva_mes) - iva_trasladado_mes, 2)) if (iva_acreditable_mes + ret_iva_mes) > iva_trasladado_mes else 0.0

    # Desglose de Gastos por Categoría con análisis fiscal
    gastos_por_categoria = {}
    for f in facturas_mes_activo:
        if f.tipo == "RECIBIDA":
            cat = f.categoria or "Otros"
            if cat not in gastos_por_categoria:
                gastos_por_categoria[cat] = {"total": 0.0, "acreditable": 0.0, "ivaAcreditable": 0.0, "count": 0}
            gastos_por_categoria[cat]["total"] += f.subtotal
            pct = (f.porcentaje_deducible or 100.0) / 100.0 if f.es_deducible_iva else 0.0
            gastos_por_categoria[cat]["acreditable"] += (f.subtotal * pct)
            gastos_por_categoria[cat]["ivaAcreditable"] += (f.iva_trasladado * pct)
            gastos_por_categoria[cat]["count"] += 1

    consejos_contador = [
        {
            "tipo": "RESICO_REGLA_ORO",
            "titulo": "Regla de Oro en ISR RESICO (Personas Físicas)",
            "descripcion": "Tus compras y gastos NO restan la base gravable para el ISR. El SAT te otorga una tasa preferencial fija de entre 1.0% y 2.5% directa sobre tus ingresos brutos cobrados. No te preocupes por 'deducir para bajar el ISR', ¡esa tasa baja ya es tu beneficio!"
        },
        {
            "tipo": "IVA_ACREDITAMIENTO",
            "titulo": "Para el IVA tus gastos SÍ son indispensables",
            "descripcion": "Aunque en ISR no resten la base, tus compras de insumos y servicios con CFDI son 100% vitales para acreditar el IVA (16%). Cada peso de IVA pagado a tus proveedores resta directamente al IVA que cobraste a tus clientes, reduciendo lo que pagarás al SAT."
        },
        {
            "tipo": "ALIMENTOS",
            "titulo": "Alimentos y Consumo en Restaurantes (Art. 28 Fracc. XX LISR)",
            "descripcion": "Si vas a comer a un restaurante dentro de tu localidad (50 km), el SAT solo permite deducir/acreditar el 8.5% del consumo y requiere pago electrónico forzoso (tarjeta o transferencia). Si es un viaje fuera de los 50 km de tu domicilio fiscal, comprueba también hospedaje o transporte para que aplique al 100% como viático."
        },
        {
            "tipo": "GASOLINA",
            "titulo": "Gasolina y Combustibles (Art. 27 Fracc. III LISR)",
            "descripcion": "¡Cuidado extremo! La gasolina pagada en EFECTIVO es 0% deducible y 0% acreditable de IVA, sin importar si es de $50 o $1,000 pesos. Págala siempre con tarjeta de débito, crédito o monedero autorizado a nombre del contribuyente."
        },
        {
            "tipo": "RETENCION_PM",
            "titulo": "Retención de 1.25% de ISR por Personas Morales",
            "descripcion": "Cuando le emitas una factura a una empresa (S.A., S. de R.L., S.A.S.), ellos te retendrán el 1.25% de ISR. En tu declaración mensual resta ese importe a tu favor contra el ISR determinado."
        }
    ]

    return {
        "year": current_year,
        "month": current_month,
        "mesNombre": meses_completos[current_month - 1],
        "comparativaAnual": comparativa_meses,
        "hasFacturasRegistradas": has_facturas,
        "kpis": {
            "ventasFacturadas": round(ventas_mes, 2),
            "gastosFacturados": round(gastos_mes, 2),
            "gananciaNeta": round(ganancia_neta_mes, 2),
            "margenPorcentaje": round((ganancia_neta_mes / ventas_mes * 100.0), 1) if ventas_mes > 0 else 0.0,
            "totalImpuestosEstimados": round(isr_neto_pagar + iva_neto_pagar, 2)
        },
        "isrResico": {
            "baseGravable": round(ventas_mes, 2),
            "tasaPorcentaje": round(tasa_resico * 100.0, 2),
            "isrDeterminado": round(isr_determinado, 2),
            "retencionIsr": round(ret_isr_mes, 2),
            "isrNetoPagar": round(isr_neto_pagar, 2),
            "isrSaldoFavor": round(isr_saldo_favor, 2)
        },
        "ivaResico": {
            "ivaTrasladado": round(iva_trasladado_mes, 2),
            "ivaAcreditable": round(iva_acreditable_mes, 2),
            "retencionIva": round(ret_iva_mes, 2),
            "ivaNetoPagar": round(iva_neto_pagar, 2),
            "ivaSaldoFavor": round(iva_saldo_favor, 2)
        },
        "gastosCategorias": gastos_por_categoria,
        "numFacturasMes": len(facturas_mes_activo),
        "consejosContador": consejos_contador
    }




# ============================================================
# TARJETAS DE CRÉDITO Y COMPRAS A MESES SIN INTERESES (MSI)
# ============================================================
import calendar

def calcular_fechas_tarjeta(dia_corte: int, dia_pago: int, offset_pago_mes: int, ref_date: datetime.date = None):
    if ref_date is None:
        ref_date = datetime.date.today()

    year = ref_date.year
    month = ref_date.month

    # 1. Próximo corte y último corte
    max_day_this_month = calendar.monthrange(year, month)[1]
    corte_this_month = datetime.date(year, month, min(dia_corte, max_day_this_month))

    if ref_date <= corte_this_month:
        proximo_corte = corte_this_month
        prev_month = 12 if month == 1 else month - 1
        prev_year = year - 1 if month == 1 else year
        max_day_prev = calendar.monthrange(prev_year, prev_month)[1]
        ultimo_corte = datetime.date(prev_year, prev_month, min(dia_corte, max_day_prev))
    else:
        next_month = 1 if month == 12 else month + 1
        next_year = year + 1 if month == 12 else year
        max_day_next = calendar.monthrange(next_year, next_month)[1]
        proximo_corte = datetime.date(next_year, next_month, min(dia_corte, max_day_next))
        ultimo_corte = corte_this_month

    # 2. Fecha límite de pago para el periodo actual
    target_pago_month = ultimo_corte.month + offset_pago_mes
    target_pago_year = ultimo_corte.year
    while target_pago_month > 12:
        target_pago_month -= 12
        target_pago_year += 1
    max_day_pago = calendar.monthrange(target_pago_year, target_pago_month)[1]
    proximo_pago = datetime.date(target_pago_year, target_pago_month, min(dia_pago, max_day_pago))

    if ref_date > proximo_pago:
        target_pago_month2 = proximo_corte.month + offset_pago_mes
        target_pago_year2 = proximo_corte.year
        while target_pago_month2 > 12:
            target_pago_month2 -= 12
            target_pago_year2 += 1
        max_day_pago2 = calendar.monthrange(target_pago_year2, target_pago_month2)[1]
        proximo_pago = datetime.date(target_pago_year2, target_pago_month2, min(dia_pago, max_day_pago2))

    dias_para_corte = (proximo_corte - ref_date).days
    dias_para_pago = (proximo_pago - ref_date).days

    if dias_para_pago < 0:
        estado_alerta = "VENCIDO"
    elif dias_para_pago == 0:
        estado_alerta = "HOY"
    elif dias_para_pago <= 3:
        estado_alerta = "URGENTE"
    elif dias_para_pago <= 7:
        estado_alerta = "PROXIMO"
    else:
        estado_alerta = "TRANQUILO"

    pago_diferido_month = proximo_corte.month + offset_pago_mes + 1
    pago_diferido_year = proximo_corte.year
    while pago_diferido_month > 12:
        pago_diferido_month -= 12
        pago_diferido_year += 1
    max_diferido = calendar.monthrange(pago_diferido_year, pago_diferido_month)[1]
    fecha_pago_diferido = datetime.date(pago_diferido_year, pago_diferido_month, min(dia_pago, max_diferido))
    dias_financiamiento = (fecha_pago_diferido - ref_date).days

    meses_nombres = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
    f_corte_str = f"{proximo_corte.day} de {meses_nombres[proximo_corte.month - 1]}"
    f_pago_str = f"{proximo_pago.day} de {meses_nombres[proximo_pago.month - 1]}"
    f_diferido_str = f"{fecha_pago_diferido.day} de {meses_nombres[fecha_pago_diferido.month - 1]}"

    if dias_para_corte <= 4:
        consejo = f"¡Atención! Corte en {dias_para_corte} día(s) ({f_corte_str}). Si compras hoy, vence el {f_pago_str}. Si esperas a después del corte, pagarás hasta el {f_diferido_str} ({dias_financiamiento} días de crédito)."
    else:
        consejo = f"Corte en {dias_para_corte} días ({f_corte_str}). Tu próximo pago vence el {f_pago_str} (en {dias_para_pago} días)."

    return {
        "proximoCorte": proximo_corte.isoformat(),
        "diasParaCorte": dias_para_corte,
        "proximoPago": proximo_pago.isoformat(),
        "diasParaPago": dias_para_pago,
        "estadoAlerta": estado_alerta,
        "fechaPagoDiferido": fecha_pago_diferido.isoformat(),
        "diasFinanciamiento": dias_financiamiento,
        "consejo": consejo
    }


@router.get("/tarjetas")
def listar_tarjetas_credito(db: Session = Depends(get_db)):
    tarjetas = db.query(models.TarjetaCredito).order_by(models.TarjetaCredito.nombre.asc()).all()
    resultado = []
    
    total_deuda_todas = 0.0
    total_mes_todas = 0.0
    alertas_activas = []

    for t in tarjetas:
        calcs = calcular_fechas_tarjeta(t.dia_corte, t.dia_pago, t.offset_pago_mes)
        
        # Compras a MSI asociadas
        msi_items = db.query(models.CompraMSI).filter(
            models.CompraMSI.tarjeta_id == t.id,
            models.CompraMSI.estado == "ACTIVA"
        ).all()

        total_mes_msi = 0.0
        deuda_restante = 0.0
        for m in msi_items:
            raw_dp = getattr(m, "desglose_partidas", "") or ""
            dp_list = []
            if raw_dp:
                try:
                    dp_list = json.loads(raw_dp)
                except Exception:
                    dp_list = []
            if dp_list:
                for dp in dp_list:
                    plazo_dp = max(1, int(dp.get("plazoMeses", 1) or 1))
                    pagados_dp = min(plazo_dp, m.meses_pagados)
                    monto_dp = float(dp.get("monto", 0.0) or 0.0)
                    int_dp = float(dp.get("montoIntereses", 0.0) or 0.0) if dp.get("conIntereses") else 0.0
                    total_dp = round(monto_dp + int_dp, 2)
                    mensual_dp = round(total_dp / plazo_dp, 2)
                    deuda_restante += round(max(0.0, total_dp - (pagados_dp * mensual_dp)), 2)
                    if pagados_dp < plazo_dp:
                        total_mes_msi += mensual_dp
            else:
                total_eff = float(getattr(m, "monto_total_con_intereses", 0.0) or m.monto_total or 0.0)
                total_mes_msi += m.monto_mensual
                deuda_restante += max(0.0, total_eff - (m.meses_pagados * m.monto_mensual))

        total_deuda_todas += deuda_restante
        total_mes_todas += total_mes_msi

        if calcs["estadoAlerta"] in ["URGENTE", "HOY", "VENCIDO"]:
            alertas_activas.append({
                "tarjetaId": t.id,
                "tarjetaNombre": t.nombre,
                "estadoAlerta": calcs["estadoAlerta"],
                "diasParaPago": calcs["diasParaPago"],
                "fechaPago": calcs["proximoPago"],
                "montoMes": round(total_mes_msi, 2),
                "deudaRestante": round(deuda_restante, 2),
                "color": t.color
            })

        resultado.append({
            "id": t.id,
            "nombre": t.nombre,
            "banco": t.banco,
            "diaCorte": t.dia_corte,
            "diaPago": t.dia_pago,
            "offsetPagoMes": t.offset_pago_mes,
            "limiteCredito": t.limite_credito,
            "color": t.color,
            "activa": t.activa,
            "proximoCorte": calcs["proximoCorte"],
            "diasParaCorte": calcs["diasParaCorte"],
            "proximoPago": calcs["proximoPago"],
            "diasParaPago": calcs["diasParaPago"],
            "estadoAlerta": calcs["estadoAlerta"],
            "consejo": calcs["consejo"],
            "diasFinanciamiento": calcs["diasFinanciamiento"],
            "fechaPagoDiferido": calcs["fechaPagoDiferido"],
            "totalMesMSI": round(total_mes_msi, 2),
            "deudaRestante": round(deuda_restante, 2),
            "comprasActivas": len(msi_items)
        })

    return {
        "tarjetas": resultado,
        "resumenGlobal": {
            "totalDeudaMSI": round(total_deuda_todas, 2),
            "totalPagarEsteMesMSI": round(total_mes_todas, 2),
            "alertas": alertas_activas
        }
    }


@router.post("/tarjetas")
def guardar_tarjeta_credito(tarjeta: schemas.TarjetaCreditoSchema, db: Session = Depends(get_db)):
    t = db.query(models.TarjetaCredito).filter(models.TarjetaCredito.id == tarjeta.id).first()
    if t:
        t.nombre = tarjeta.nombre
        t.banco = tarjeta.banco or ""
        t.dia_corte = tarjeta.diaCorte
        t.dia_pago = tarjeta.diaPago
        t.offset_pago_mes = tarjeta.offsetPagoMes if tarjeta.offsetPagoMes is not None else 1
        t.limite_credito = tarjeta.limiteCredito or 0.0
        t.color = tarjeta.color or "#173865"
        t.activa = tarjeta.activa if tarjeta.activa is not None else True
        db.commit()
        return {"status": "success", "id": t.id}

    nueva = models.TarjetaCredito(
        id=tarjeta.id,
        nombre=tarjeta.nombre,
        banco=tarjeta.banco or "",
        dia_corte=tarjeta.diaCorte,
        dia_pago=tarjeta.diaPago,
        offset_pago_mes=tarjeta.offsetPagoMes if tarjeta.offsetPagoMes is not None else 1,
        limite_credito=tarjeta.limiteCredito or 0.0,
        color=tarjeta.color or "#173865",
        activa=tarjeta.activa if tarjeta.activa is not None else True
    )
    db.add(nueva)
    db.commit()
    return {"status": "success", "id": nueva.id}


@router.get("/compras-msi")
def listar_compras_msi(db: Session = Depends(get_db)):
    items = db.query(models.CompraMSI).order_by(models.CompraMSI.id.desc()).all()
    resultado = []
    for c in items:
        meses_rest = max(0, c.plazo_meses - c.meses_pagados)
        total_eff = float(getattr(c, "monto_total_con_intereses", 0.0) or c.monto_total or 0.0)
        desglose_partidas_list = []
        raw_dp = getattr(c, "desglose_partidas", "") or ""
        if raw_dp:
            try:
                desglose_partidas_list = json.loads(raw_dp)
            except Exception:
                desglose_partidas_list = []

        if desglose_partidas_list:
            saldo_rest = 0.0
            mensual_actual = 0.0
            for dp in desglose_partidas_list:
                plazo_dp = max(1, int(dp.get("plazoMeses", 1) or 1))
                pagados_dp = min(plazo_dp, c.meses_pagados)
                monto_dp = float(dp.get("monto", 0.0) or 0.0)
                int_dp = float(dp.get("montoIntereses", 0.0) or 0.0) if dp.get("conIntereses") else 0.0
                total_dp = round(monto_dp + int_dp, 2)
                mensual_dp = round(total_dp / plazo_dp, 2)
                s_dp = round(max(0.0, total_dp - (pagados_dp * mensual_dp)), 2)
                saldo_rest += s_dp
                if pagados_dp < plazo_dp:
                    mensual_actual += mensual_dp
            saldo_rest = round(saldo_rest, 2)
            mensual_mostrar = round(mensual_actual, 2)
        else:
            saldo_rest = round(max(0.0, total_eff - (c.meses_pagados * c.monto_mensual)), 2)
            mensual_mostrar = round(c.monto_mensual, 2)

        resultado.append({
            "id": c.id,
            "tarjetaId": c.tarjeta_id,
            "tarjetaNombre": c.tarjeta.nombre if c.tarjeta else c.tarjeta_id,
            "tarjetaColor": c.tarjeta.color if c.tarjeta else "#173865",
            "concepto": c.concepto,
            "categoria": c.categoria,
            "montoTotal": round(c.monto_total, 2),
            "plazoMeses": c.plazo_meses,
            "montoMensual": mensual_mostrar,
            "mesesPagados": c.meses_pagados,
            "mesesRestantes": meses_rest,
            "saldoRestante": saldo_rest,
            "fechaInicio": c.fecha_inicio,
            "estado": c.estado,
            "notas": c.notas or "",
            "conIntereses": bool(getattr(c, "con_intereses", False)),
            "montoIntereses": round(float(getattr(c, "monto_intereses", 0.0) or 0.0), 2),
            "montoTotalConIntereses": round(total_eff, 2),
            "origenInventarioId": getattr(c, "origen_inventario_id", None),
            "desglosePartidas": desglose_partidas_list
        })
    return resultado


@router.post("/compras-msi")
def guardar_compra_msi(item: schemas.CompraMSISchema, db: Session = Depends(get_db)):
    # Calcular monto mensual si no viene
    plazo = max(1, item.plazoMeses or 1)
    con_int = bool(item.conIntereses)
    m_int = float(item.montoIntereses or 0.0) if con_int else 0.0
    total_efectivo = float(item.montoTotal) + m_int
    m_mensual = round(item.montoMensual or (total_efectivo / plazo), 2)
    f_inicio = item.fechaInicio or datetime.date.today().isoformat()

    if item.id:
        c = db.query(models.CompraMSI).filter(models.CompraMSI.id == item.id).first()
        if c:
            c.tarjeta_id = item.tarjetaId
            c.concepto = item.concepto
            c.categoria = item.categoria or "Maquinaria y Equipo"
            c.monto_total = item.montoTotal
            c.plazo_meses = plazo
            c.monto_mensual = m_mensual
            c.meses_pagados = item.mesesPagados or 0
            c.fecha_inicio = f_inicio
            c.estado = "LIQUIDADA" if (item.mesesPagados or 0) >= plazo else (item.estado or "ACTIVA")
            c.notas = item.notas or ""
            c.con_intereses = con_int
            c.monto_intereses = m_int
            c.monto_total_con_intereses = total_efectivo
            db.commit()
            return {"status": "success", "id": c.id}

    nueva = models.CompraMSI(
        tarjeta_id=item.tarjetaId,
        concepto=item.concepto,
        categoria=item.categoria or "Maquinaria y Equipo",
        monto_total=item.montoTotal,
        plazo_meses=plazo,
        monto_mensual=m_mensual,
        meses_pagados=item.mesesPagados or 0,
        fecha_inicio=f_inicio,
        estado="LIQUIDADA" if (item.mesesPagados or 0) >= plazo else "ACTIVA",
        notas=item.notas or "",
        con_intereses=con_int,
        monto_intereses=m_int,
        monto_total_con_intereses=total_efectivo
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return {"status": "success", "id": nueva.id}


@router.post("/compras-msi/{compra_id}/abonar-mes")
def abonar_mes_msi(compra_id: int, db: Session = Depends(get_db)):
    c = db.query(models.CompraMSI).filter(models.CompraMSI.id == compra_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Compra a MSI no encontrada")
    
    c.meses_pagados += 1
    if c.meses_pagados >= c.plazo_meses:
        c.estado = "LIQUIDADA"
    db.commit()
    return {
        "status": "success", 
        "mesesPagados": c.meses_pagados, 
        "mesesRestantes": max(0, c.plazo_meses - c.meses_pagados),
        "estado": c.estado
    }


@router.delete("/compras-msi/{compra_id}")
def eliminar_compra_msi(compra_id: int, db: Session = Depends(get_db)):
    db.query(models.CompraMSI).filter(models.CompraMSI.id == compra_id).delete()
    db.commit()
    return {"status": "success"}
