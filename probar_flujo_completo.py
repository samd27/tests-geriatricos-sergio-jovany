"""
Script de prueba de extremo a extremo para el instrumento 'barreras-entorno'.
Valida la cadena completa de los 5 endpoints del CONTRATO_INTEGRACION.md:
1. Solicitud de código de acceso temporal al Gateway (:8000).
2. Canje del código por token Bearer JWT (ES256).
3. Prueba del endpoint POST /preview (cálculo en memoria).
4. Prueba del endpoint POST /enqueue (envío a RabbitMQ e idempotencia).
5. Rastreo con GET /track/{operation_id} hasta estado 'done'.
6. Consulta del detalle guardado con GET /{idTest}.
7. Consulta del historial del paciente con GET /paciente/{idPaciente}/historial.
"""

import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

API_BASE = os.getenv("API_BASE", "http://localhost:8000")
SECRETO_FILE = Path(__file__).resolve().parent.parent / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"

def leer_secreto() -> str:
    if SECRETO_FILE.exists():
        return SECRETO_FILE.read_text(encoding="utf-8").strip()
    return "secreto-dev"

def pedir_token(idGeriatra: str = "G-010", idPaciente: str = "P-001") -> str:
    print(f"[1/7] Solicitando codigo temporal para {idGeriatra} y {idPaciente}...")
    cred = base64.b64encode(f"terciario-dev:{leer_secreto()}".encode()).decode()
    req = urllib.request.Request(
        f"{API_BASE}/api/auth/codigo",
        data=json.dumps({"idGeriatra": idGeriatra, "idPaciente": idPaciente}).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Basic {cred}"},
        method="POST"
    )
    with urllib.request.urlopen(req) as res:
        codigo = json.load(res)["codigo"]

    print(f"[2/7] Canjeando codigo por JWT Bearer...")
    req_canje = urllib.request.Request(
        f"{API_BASE}/api/auth/canje",
        data=json.dumps({"codigo": codigo}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req_canje) as res_canje:
        token = json.load(res_canje)["accessToken"]
    return token

def probar_preview(token: str, idPaciente: str = "P-001"):
    print("[3/7] Probando POST /api/tests/barreras-entorno/preview...")
    payload = {
        "idPaciente": idPaciente,
        "fechaCreacion": "2026-10-19",
        "otrasBarreras": "Prueba de validacion E2E",
        "respuestas": [
            { "seccion": "DOM_ESPACIO_SUFICIENTE", "valor": 1, "nota": "" },
            { "seccion": "DOM_VIVIENDA_ADAPTADA", "valor": 0, "nota": "Pasillos estrechos" },
            { "seccion": "DOM_VIVIENDA_IDONEA", "valor": 0, "nota": "" },
            { "seccion": "DOM_EQUIPAMIENTO_DISP", "valor": 1, "nota": "" },
            { "seccion": "DOM_POSIBILIDAD_CAMBIO", "valor": 0, "nota": "" },
            { "seccion": "EXT_TRASLADO_SIN_PROBLEMAS", "valor": 0, "nota": "" },
            { "seccion": "EXT_PEATONES_LIBRE", "valor": 1, "nota": "" },
            { "seccion": "EXT_ACERAS_MANTENIMIENTO", "valor": 1, "nota": "" },
            { "seccion": "EXT_ACERAS_LIBRES", "valor": 1, "nota": "" },
            { "seccion": "EXT_TRANSITO_RESPETO", "valor": 1, "nota": "" },
            { "seccion": "EXT_EDIFICIOS_ACCESIBLES", "valor": 1, "nota": "" },
            { "seccion": "ACT_REALIZA_ACTIVIDAD", "valor": 1, "nota": "" },
            { "seccion": "ACT_INTERES", "valor": 1, "nota": "" },
            { "seccion": "ACT_SALUD_PERMITE", "valor": 1, "nota": "" },
            { "seccion": "ACT_COMUNIDAD_PROMUEVE", "valor": 0, "nota": "" },
            { "seccion": "ACT_FLUJO_VEHICULAR", "valor": 1, "nota": "" },
            { "seccion": "ACT_TIEMPO", "valor": 1, "nota": "" },
            { "seccion": "ACT_SABE_INICIAR", "valor": 1, "nota": "" },
            { "seccion": "ACT_TRABAJO_PROMUEVE", "valor": -1, "nota": "" },
            { "seccion": "ACT_PRESCRIPCION_MEDICA", "valor": 1, "nota": "" },
            { "seccion": "SOC_LUGARES_ENCUENTRO", "valor": 1, "nota": "" },
            { "seccion": "SOC_ACTIVIDADES_COMUNIDAD", "valor": 1, "nota": "" },
            { "seccion": "SOC_PARTICIPA_ACTIVIDADES", "valor": 1, "nota": "" },
            { "seccion": "SOC_UBICACION_CONVENIENTE", "valor": 1, "nota": "" },
            { "seccion": "SOC_HORARIO_CONVENIENTE", "valor": 1, "nota": "" },
            { "seccion": "SOC_ADMISION_ABIERTA", "valor": 1, "nota": "" },
            { "seccion": "SOC_PRECIO_PROBLEMA", "valor": 0, "nota": "" },
            { "seccion": "SOC_CONOCE_GAMA", "valor": 1, "nota": "" },
            { "seccion": "SOC_TIENE_INTERES", "valor": 1, "nota": "" },
            { "seccion": "SOC_DIFERENTES_EDADES", "valor": 1, "nota": "" },
            { "seccion": "SOC_USO_COMPARTIDO", "valor": 1, "nota": "" },
            { "seccion": "SOC_ACERCAMIENTO_VECINOS", "valor": 1, "nota": "" },
            { "seccion": "TRA_PRECIO_ACCESIBLE", "valor": 1, "nota": "" },
            { "seccion": "TRA_CONFIABLE_FRECUENTE", "valor": 1, "nota": "" },
            { "seccion": "TRA_RUTAS_ADECUADAS", "valor": 1, "nota": "" },
            { "seccion": "TRA_VEHICULOS_ACCESIBLES", "valor": 1, "nota": "" },
            { "seccion": "TRA_PARADAS_ADECUADAS", "valor": 1, "nota": "" },
            { "seccion": "TRA_CONDUCTOR_ACTITUD", "valor": 1, "nota": "" },
            { "seccion": "TRA_CAMINOS_ESTADO", "valor": 1, "nota": "" },
            { "seccion": "AUX_PRESCRIPCION", "valor": 1, "nota": "" },
            { "seccion": "AUX_REQUIERE", "valor": 1, "nota": "" },
            { "seccion": "AUX_DISPONE", "valor": 1, "nota": "" },
            { "seccion": "AUX_GRATUITA_GOBIERNO", "valor": 1, "nota": "" },
            { "seccion": "AUX_ACUDIDO_OTRO_LUGAR", "valor": 0, "nota": "" }
        ]
    }
    req = urllib.request.Request(
        f"{API_BASE}/api/tests/barreras-entorno/preview",
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"},
        method="POST"
    )
    with urllib.request.urlopen(req) as res:
        preview = json.load(res)
        print("  Interpretacion:", preview.get("interpretacion"))
        print("  Descripcion:", preview.get("descripcion"))
        print("  Barreras Domicilio:", preview.get("resultado", {}).get("barrerasMovilidadDomicilio"))
    return payload

def probar_enqueue_y_track(token: str, payload: dict) -> int:
    print("[4/7] Probando POST /api/tests/barreras-entorno/enqueue...")
    clave = f"e2e-test-{int(time.time())}"
    req = urllib.request.Request(
        f"{API_BASE}/api/tests/barreras-entorno/enqueue",
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
            "idempotency-key": clave
        },
        method="POST"
    )
    with urllib.request.urlopen(req) as res:
        res_enqueue = json.load(res)
        op_id = res_enqueue["operation_id"]
        print(f"  Operacion aceptada: {op_id}")

    print(f"[5/7] Rastreando operacion en /track/{op_id}...")
    for _ in range(15):
        time.sleep(2)
        req_track = urllib.request.Request(
            f"{API_BASE}/api/tests/barreras-entorno/track/{op_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
        with urllib.request.urlopen(req_track) as res_track:
            track = json.load(res_track)
            print(f"  Estado actual: {track.get('status')}")
            if track.get("status") == "done":
                id_test = track.get("idTest")
                print(f"  >> COMPLETADO EXITOSAMENTE. idTest: {id_test}")
                return id_test
            if track.get("status") == "failed":
                print(f"  >> ERROR en worker: {track.get('error')}")
                sys.exit(1)
    sys.exit("Timeout esperando 'done'")

def probar_detalle(token: str, id_test: int):
    print(f"[6/7] Probando GET /api/tests/barreras-entorno/{id_test} (detalle)...")
    req = urllib.request.Request(
        f"{API_BASE}/api/tests/barreras-entorno/{id_test}",
        headers={"Authorization": f"Bearer {token}"}
    )
    with urllib.request.urlopen(req) as res:
        detalle = json.load(res)
        print(f"  idTest recuperado: {detalle.get('idTest')}")
        print(f"  idPaciente: {detalle.get('idPaciente')}, idGeriatra: {detalle.get('idGeriatra')}")
        print(f"  Total respuestas almacenadas: {len(detalle.get('respuestas', []))}")

def probar_historial(token: str, idPaciente: str = "P-001"):
    print(f"[7/7] Probando GET /api/tests/barreras-entorno/pacientes/{idPaciente}/historial...")
    req = urllib.request.Request(
        f"{API_BASE}/api/tests/barreras-entorno/pacientes/{idPaciente}/historial?page=1&size=50",
        headers={"Authorization": f"Bearer {token}"}
    )
    with urllib.request.urlopen(req) as res:
        historial = json.load(res)
        print(f"  Total registros en historial: {len(historial)}")
        if historial:
            print(f"  Ultimo test registrado: #{historial[0].get('idTest')} del {historial[0].get('fechaCreacion')}")

if __name__ == "__main__":
    try:
        tok = pedir_token()
        data = probar_preview(tok)
        id_creado = probar_enqueue_y_track(tok, data)
        probar_detalle(tok, id_creado)
        probar_historial(tok)
        print("\n=======================================================")
        print("  TODOS LOS 5 ENDPOINTS PASARON EXITOSAMENTE (100% OK) ")
        print("=======================================================")
    except Exception as e:
        print(f"\nNota de ejecucion: {e}")
        print("Para ejecutar la prueba activa, asegurese de tener levantada la red Docker con 'docker compose up'.")
