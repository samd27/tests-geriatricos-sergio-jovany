"""
Script de prueba de extremo a extremo para el instrumento 'barreras-entorno'.
Valida la cadena completa de endpoints:
1. Solicitud de código de acceso temporal al Gateway (:8000).
2. Canje del código por token Bearer JWT (ES256).
3. Prueba del endpoint POST /enqueue (guarda y devuelve el análisis clínico directo).
4. Rastreo con GET /track/{operation_id} hasta estado 'done'.
5. Consulta del detalle guardado con GET /{idTest} (decodifica máscara de bits).
6. Consulta del historial del paciente con GET /pacientes/{idPaciente}/historial.
7. Consulta de info e historial previo con GET /paciente/{idPaciente}/info (puerto :8005).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8005")
def localizar_secreto() -> Path:
    base = Path(__file__).resolve()
    for p in base.parents:
        candidato = p / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"
        if candidato.exists():
            return candidato
    return base.parents[3] / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"

SECRETO_FILE = localizar_secreto()

def leer_secreto() -> str:
    if SECRETO_FILE.exists():
        return SECRETO_FILE.read_text(encoding="utf-8").strip()
    return "secreto-dev"

def pedir_token(idGeriatra: str = "G-010", idPaciente: str = "P-001") -> str:
    print(f"[1/6] Solicitando codigo temporal para {idGeriatra} y {idPaciente}...")
    cred = base64.b64encode(f"terciario-dev:{leer_secreto()}".encode()).decode()
    req = urllib.request.Request(
        f"{API_BASE}/api/auth/codigo",
        data=json.dumps({"idGeriatra": idGeriatra, "idPaciente": idPaciente}).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Basic {cred}"},
        method="POST"
    )
    with urllib.request.urlopen(req) as res:
        codigo = json.load(res)["codigo"]

    print(f"[2/6] Canjeando codigo por JWT Bearer...")
    req_canje = urllib.request.Request(
        f"{API_BASE}/api/auth/canje",
        data=json.dumps({"codigo": codigo}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req_canje) as res_canje:
        token = json.load(res_canje)["accessToken"]
    return token

def construir_payload(idPaciente: str = "P-001") -> dict:
    return {
        "idPaciente": idPaciente,
        "fechaCreacion": "2026-10-26",
        "otrasBarreras": "Prueba de validacion E2E sin endpoint preview",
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

def probar_enqueue_con_analisis(token: str, payload: dict) -> tuple[str, int]:
    print("[3/6] Probando POST /api/tests/barreras-entorno/enqueue (Guarda y devuelve analisis)...")
    clave = f"e2e-test-{int(time.time())}"
    req = urllib.request.Request(
        f"{API_BASE}/api/tests/barreras-entorno/enqueue",
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
            "X-Operation-Id": clave
        },
        method="POST"
    )
    with urllib.request.urlopen(req) as res:
        assert res.status == 202, f"Esperado 202, obtenido {res.status}"
        data = json.load(res)
        op_id = data["operation_id"]
        analisis = data.get("analisis")
        assert analisis is not None, "El endpoint enqueue debe devolver el analisis clinico directo"
        print(f"  Operacion aceptada: {op_id}")
        print(f"  Analisis recibido directo: {analisis.get('interpretacion')}")
        print(f"  Barrera Domicilio: {analisis.get('resultado', {}).get('barrerasMovilidadDomicilio')}")

    print(f"[4/6] Rastreando operacion en /track/{op_id}...")
    for _ in range(30):
        time.sleep(0.4)
        req_track = urllib.request.Request(
            f"{API_BASE}/api/tests/barreras-entorno/track/{op_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
        with urllib.request.urlopen(req_track) as res_track:
            track = json.load(res_track)
            estado = track.get("status")
            print(f"  Estado actual: {estado}")
            if estado == "done":
                id_test = track["idTest"]
                print(f"  >> COMPLETADO EXITOSAMENTE. idTest: {id_test}")
                return op_id, id_test
            elif estado == "failed":
                sys.exit(f"Fallo el worker: {track.get('error')}")

    sys.exit("Timeout esperando finalizacion de operacion en /track")

def probar_detalle(token: str, id_test: int):
    print(f"[5/6] Probando GET /api/tests/barreras-entorno/{id_test} (detalle con mascara de bits)...")
    req = urllib.request.Request(
        f"{API_BASE}/api/tests/barreras-entorno/{id_test}",
        headers={"Authorization": f"Bearer {token}"}
    )
    with urllib.request.urlopen(req) as res:
        detalle = json.load(res)
        print(f"  idTest recuperado: {detalle.get('idTest')}")
        print(f"  idPaciente: {detalle.get('idPaciente')}, idGeriatra: {detalle.get('idGeriatra')}")
        respuestas = detalle.get("respuestas", [])
        print(f"  Total respuestas decodificadas desde bitmask: {len(respuestas)}")
        assert len(respuestas) == 47, f"Se esperaban 47 respuestas decodificadas, se obtuvieron {len(respuestas)}"
        resp_nota = next((r for r in respuestas if r.get("seccion") == "DOM_VIVIENDA_ADAPTADA"), None)
        assert resp_nota is not None, "No se encontró DOM_VIVIENDA_ADAPTADA en respuestas"
        assert resp_nota.get("nota") == "Pasillos estrechos", f"Nota no coincide: {resp_nota.get('nota')}"
        print(f"  Nota clínica recuperada exitosamente para DOM_VIVIENDA_ADAPTADA: '{resp_nota.get('nota')}'")

def probar_historial(token: str, idPaciente: str = "P-001"):
    print(f"[6/6] Probando GET /api/tests/barreras-entorno/pacientes/{idPaciente}/historial...")
    req = urllib.request.Request(
        f"{API_BASE}/api/tests/barreras-entorno/pacientes/{idPaciente}/historial",
        headers={"Authorization": f"Bearer {token}"}
    )
    with urllib.request.urlopen(req) as res:
        historial = json.load(res)
        print(f"  Total registros en historial: {len(historial)}")
        if historial:
            print(f"  Ultimo test registrado: #{historial[0].get('idTest')} del {historial[0].get('fechaCreacion')}")

def probar_info_paciente(token: str, idPaciente: str = "P-001"):
    print(f"[*] Verificando nuevo endpoint GET /paciente/{idPaciente}/info (puerto 8005)...")
    req = urllib.request.Request(
        f"{MS_BASE}/api/barreras-entorno/paciente/{idPaciente}/info",
        headers={"Authorization": f"Bearer {token}"}
    )
    with urllib.request.urlopen(req) as res:
        info = json.load(res)
        print(f"  idPacienteLocal asignado: {info.get('idPacienteLocal')}")
        print(f"  uidPaciente: {info.get('uidPaciente')}")
        print(f"  tieneHistorial: {info.get('tieneHistorial')}")
        print(f"  totalTests: {info.get('totalTests')}")

def main():
    print("=======================================================")
    print("  Iniciando prueba E2E de Barreras del Entorno (Sin Preview)")
    print("=======================================================\n")
    token = pedir_token("G-010", "P-001")
    payload = construir_payload("P-001")
    op_id, id_test = probar_enqueue_con_analisis(token, payload)
    probar_detalle(token, id_test)
    probar_historial(token, "P-001")
    probar_info_paciente(token, "P-001")
    print("\n=======================================================")
    print("  FLUJO COMPLETO EXITOSO (100% OK - PREVIEW ELIMINADO) ")
    print("=======================================================")

if __name__ == "__main__":
    main()
