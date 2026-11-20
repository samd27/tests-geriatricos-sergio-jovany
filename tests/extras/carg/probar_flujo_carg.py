"""Script de prueba de extremo a extremo para la Evaluación Geriátrica Práctica (CARG / ASCO / SIOG).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Autenticación con JWT Bearer.
2. POST /preview (cálculo clínico multidimensional en memoria).
3. POST /enqueue (encola e incluye análisis inmediato con HTTP 202).
4. GET /track/{operation_id} hasta estado 'done' (folio CARG-XXXX y numeroEvaluacion).
5. GET /{idTest} (recuperación de la evaluación guardada).
6. GET /paciente/{idPaciente}/historial e /info (puerto :8018).
"""

import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

API_BASE = os.getenv("API_BASE", "http://localhost:8000")
MS_BASE = os.getenv("MS_BASE", "http://localhost:8018")


def localizar_secreto() -> Path:
    base = Path(__file__).resolve()
    for p in base.parents:
        candidato = p / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"
        if candidato.exists():
            return candidato
    return base.parents[2] / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"


ARCHIVO_SECRETO = localizar_secreto()


def leer_secreto() -> str:
    secreto = os.getenv("TERCIARIO_SECRETO", "").strip()
    if not secreto and ARCHIVO_SECRETO.exists():
        secreto = ARCHIVO_SECRETO.read_text(encoding="utf-8").strip()
    return secreto or "dev-secret-change-in-prod"


def obtener_token(id_geriatra: str = "G-010", id_paciente: str = "P-001") -> str:
    """Solicita un código de acceso temporal y lo intercambia por un JWT Bearer."""
    client_id = os.getenv("TERCIARIO_CLIENT_ID", "terciario-dev")
    secreto = leer_secreto()
    credencial = base64.b64encode(f"{client_id}:{secreto}".encode()).decode()

    url_codigo = f"{API_BASE}/api/auth/codigo"
    body_codigo = json.dumps({"idGeriatra": id_geriatra, "idPaciente": id_paciente}).encode()
    req_codigo = urllib.request.Request(
        url_codigo,
        data=body_codigo,
        headers={"Content-Type": "application/json", "Authorization": f"Basic {credencial}"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req_codigo, timeout=10) as resp:
            codigo = json.loads(resp.read().decode())["codigo"]
    except Exception as error:
        print(f"[AVISO] Gateway en {API_BASE} no disponible ({error}).")
        return ""

    url_token = f"{API_BASE}/api/auth/canje"
    body_token = json.dumps({"codigo": codigo}).encode()
    req_token = urllib.request.Request(
        url_token,
        data=body_token,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    with urllib.request.urlopen(req_token, timeout=10) as resp:
        data = json.loads(resp.read().decode())
        return data.get("accessToken") or data.get("access_token") or data.get("token")


def http_request(url: str, method: str = "GET", headers: dict = None, body: dict = None) -> tuple[int, dict]:
    hdrs = headers.copy() if headers else {}
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            status = resp.status
            content = resp.read().decode("utf-8")
            return status, json.loads(content) if content else {}
    except urllib.error.HTTPError as e:
        content = e.read().decode("utf-8")
        try:
            parsed = json.loads(content)
        except Exception:
            parsed = {"raw": content}
        return e.code, parsed


def main():
    print("=" * 70)
    print("INICIANDO SUITE DE VALIDACIÓN E2E - EVALUACIÓN GERIÁTRICA PRÁCTICA (CARG)")
    print("=" * 70)

    print("\n[PASO 1] Obteniendo token JWT...")
    token = obtener_token("G-010", "P-001")
    if not token:
        print("[ERROR] No se pudo obtener el token JWT.")
        sys.exit(1)
    print("Token obtenido con éxito.")

    auth_header = {"Authorization": f"Bearer {token}"}

    # Payload de prueba clínica
    payload_prueba = {
        "idPaciente": "P-001",
        "idGeriatra": "G-010",
        "fechaCreacion": "2026-11-20",
        "edad": 76,
        "observaciones": "Paciente evaluado para inicio de protocolo de quimioterapia adyuvante.",
        "respuestas": [
            {"seccion": "P1", "valor": 1, "nota": "Una caída en el baño hace 2 meses"},
            {"seccion": "P2", "valor": 1, "nota": "Fatiga moderada"},
            {"seccion": "P3", "valor": 1, "nota": "Usa pasamanos"},
            {"seccion": "P4", "valor": 0},
            {"seccion": "P5", "valor": 0},
            {"seccion": "P6", "valor": 0},
            {"seccion": "P7", "valor": 1},
            {"seccion": "P8", "valor": 0},
            {"seccion": "P9", "valor": 0},
            {"seccion": "P10", "valor": 0},
            {"seccion": "P11", "valor": 0},
            {"seccion": "P12", "valor": 0},
            {"seccion": "P13", "valor": 1},
            {"seccion": "P14", "valor": 1},
            {"seccion": "P15", "valor": 1},
            {"seccion": "P16_1", "valor": 0},
            {"seccion": "P16_2", "valor": 0},
            {"seccion": "P16_3", "valor": 0},
            {"seccion": "P16_4", "valor": 0},
            {"seccion": "P16_5", "valor": 0},
            {"seccion": "P17_1", "valor": 4},
            {"seccion": "P17_2", "valor": 5},
            {"seccion": "P17_3", "valor": 4},
            {"seccion": "P17_4", "valor": 4},
            {"seccion": "P17_5", "valor": 4},
            {"seccion": "P17_6", "valor": 4},
            {"seccion": "P17_7", "valor": 4},
            {"seccion": "P17_8", "valor": 5},
            {"seccion": "P18_1", "valor": 1},
            {"seccion": "P18_2", "valor": 2},
            {"seccion": "P18_3", "valor": 2},
            {"seccion": "P18_4", "valor": 1},
            {"seccion": "P19_5", "valor": 1},
            {"seccion": "P19_5_INT", "valor": 2},
            {"seccion": "P20_NUTRICION", "valor": 1},
            {"seccion": "P21_MARCHA", "valor": 4.5},
            {"seccion": "P22_PALABRAS", "valor": 3},
            {"seccion": "P22_RELOJ", "valor": 2},
        ],
    }

    # 1. POST /preview
    print("\n[PASO 2] Probando POST /api/carg/preview...")
    url_preview = f"{MS_BASE}/api/carg/preview"
    status, res_preview = http_request(url_preview, "POST", auth_header, payload_prueba)
    print(f"Status: {status}")
    if status == 200:
        res = res_preview.get("resultado", {})
        print(f"  Puntuación Total (Dominios Comprometidos): {res.get('dominiosComprometidos')}")
        print(f"  Nivel de Riesgo: {res.get('nivelRiesgo')}")
        print(f"  Interpretación: {res_preview.get('interpretacion')}")
        print("  POST /preview -> OK")
    else:
        print(f"[ERROR] POST /preview falló: {res_preview}")
        sys.exit(1)

    # 2. POST /enqueue
    print("\n[PASO 3] Probando POST /api/carg/enqueue...")
    op_id = f"test-carg-{int(time.time())}"
    headers_enqueue = auth_header.copy()
    headers_enqueue["X-Operation-Id"] = op_id
    url_enqueue = f"{MS_BASE}/api/carg/enqueue"
    status, res_enqueue = http_request(url_enqueue, "POST", headers_enqueue, payload_prueba)
    print(f"Status: {status}")
    if status == 202:
        print(f"  Operation ID: {res_enqueue.get('operation_id')}")
        print("  POST /enqueue -> OK (HTTP 202)")
    else:
        print(f"[ERROR] POST /enqueue falló: {res_enqueue}")
        sys.exit(1)

    # 3. GET /track/{operation_id}
    print("\n[PASO 4] Rastreando operación asíncrona GET /api/carg/track/{op_id}...")
    url_track = f"{MS_BASE}/api/carg/track/{op_id}"
    id_test_creado = None
    folio_creado = None
    for intento in range(1, 15):
        time.sleep(1)
        status, res_track = http_request(url_track, "GET", auth_header)
        estado = res_track.get("status")
        print(f"  Intento {intento}: status={estado}")
        if estado == "done":
            id_test_creado = res_track.get("idTest")
            folio_creado = res_track.get("folio")
            num_eval = res_track.get("numeroEvaluacion")
            print(f"  Test procesado: idTest={id_test_creado}, folio={folio_creado}, eval={num_eval}")
            break
        elif estado == "failed":
            print(f"[ERROR] Operación falló en background: {res_track.get('error')}")
            sys.exit(1)

    if not id_test_creado:
        print("[ERROR] Tiempo de espera agotado para el track.")
        sys.exit(1)
    print("  GET /track -> OK")

    # 4. GET /{idTest}
    print(f"\n[PASO 5] Consultando detalle del test GET /api/carg/{id_test_creado}...")
    url_detalle = f"{MS_BASE}/api/carg/{id_test_creado}"
    status, res_detalle = http_request(url_detalle, "GET", auth_header)
    print(f"Status: {status}")
    if status == 200:
        print(f"  Folio: {res_detalle.get('folio')}")
        print(f"  Paciente: {res_detalle.get('idPaciente')}")
        print(f"  Interpretación: {res_detalle.get('interpretacion')}")
        print("  GET /{idTest} -> OK")
    else:
        print(f"[ERROR] GET /{idTest} falló: {res_detalle}")
        sys.exit(1)

    # 5. GET /paciente/{idPaciente}/historial
    print(f"\n[PASO 6] Consultando historial del paciente GET /api/carg/paciente/P-001/historial...")
    url_historial = f"{MS_BASE}/api/carg/paciente/P-001/historial"
    status, res_historial = http_request(url_historial, "GET", auth_header)
    print(f"Status: {status}")
    if status == 200 and isinstance(res_historial, list):
        print(f"  Total evaluaciones históricas: {len(res_historial)}")
        print("  GET /paciente/historial -> OK")
    else:
        print(f"[ERROR] Historial falló: {res_historial}")
        sys.exit(1)

    # 6. GET /paciente/{idPaciente}/info
    print(f"\n[PASO 7] Consultando metadatos del paciente GET /api/carg/paciente/P-001/info...")
    url_info = f"{MS_BASE}/api/carg/paciente/P-001/info"
    status, res_info = http_request(url_info, "GET", auth_header)
    print(f"Status: {status}")
    if status == 200:
        print(f"  Tiene historial: {res_info.get('tieneHistorial')}, Total: {res_info.get('totalTests')}")
        print("  GET /paciente/info -> OK")
    else:
        print(f"[ERROR] Info paciente falló: {res_info}")
        sys.exit(1)

    print("\n" + "=" * 70)
    print("¡TODAS LAS PRUEBAS DEL MICROSERVICIO CARG PASARON SATISFACTORIAMENTE!")
    print("=" * 70)


if __name__ == "__main__":
    main()
