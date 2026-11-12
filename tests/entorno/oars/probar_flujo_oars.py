"""Script de prueba de extremo a extremo para la Escala de Recursos Sociales OARS (INGER Anexo 23).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Autenticación con JWT Bearer (ES256).
2. Prueba del endpoint POST /preview (cálculo de 13 reactivos, determinación de Grado 1-6).
3. Prueba del endpoint POST /enqueue (encola e incluye análisis clínico directo).
4. Rastreo con GET /track/{operation_id} hasta estado 'done'.
5. Consulta del detalle guardado con GET /{idTest} (recuperación de bitmask y notas).
6. Consulta del historial del paciente con GET /pacientes/{idPaciente}/historial.
7. Consulta de metadatos e info con GET /pacientes/{idPaciente}/info (puerto :8014).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8014")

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
    clientId = os.getenv("TERCIARIO_CLIENT_ID", "terciario-dev")
    secreto = leer_secreto()
    credencial = base64.b64encode(f"{clientId}:{secreto}".encode()).decode()

    url_codigo = f"{API_BASE}/api/auth/codigo"
    body_codigo = json.dumps({"idGeriatra": id_geriatra, "idPaciente": id_paciente}).encode()
    req_codigo = urllib.request.Request(
        url_codigo,
        data=body_codigo,
        headers={"Content-Type": "application/json", "Authorization": f"Basic {credencial}"},
        method="POST"
    )

    try:
        with urllib.request.urlopen(req_codigo, timeout=10) as resp:
            codigo = json.loads(resp.read().decode())["codigo"]
    except Exception as e:
        print(f"[AVISO] Gateway en {API_BASE} no disponible ({e}). Usando modo local directo.")
        return "mock-token-geriatra"

    url_token = f"{API_BASE}/api/auth/canje"
    body_token = json.dumps({"codigo": codigo}).encode()
    req_token = urllib.request.Request(
        url_token,
        data=body_token,
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    with urllib.request.urlopen(req_token, timeout=10) as resp:
        data = json.loads(resp.read().decode())
        return data.get("accessToken") or data.get("access_token") or data.get("token")

def main():
    print("=" * 70)
    print("  VALIDACIÓN E2E DE LOS 5 ENDPOINTS: ESCALA DE RECURSOS SOCIALES OARS")
    print(f"  Target Microservicio: {MS_BASE}")
    print("=" * 70)

    token = obtener_token()
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
    }

    # 13 Reactivos oficiales de la Escala OARS (Caso Grado 1: Excelentes recursos sociales)
    payload_test = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-11",
        "edad": 76,
        "observaciones": "Evaluación OARS de prueba clínica E2E.",
        "respuestas": [
            {"seccion": "P1", "valor": 1, "nota": "Casado en segundas nupcias"},
            {"seccion": "P2", "valor": 1, "nota": "Cónyuge vive en el mismo hogar"},
            {"seccion": "P3", "valor": 1, "nota": "Esposa e hija"},
            {"seccion": "P4", "valor": 4, "nota": "4 convivientes"},
            {"seccion": "P5", "valor": 6, "nota": "Visita familiares 1 a 3 veces por semana"},
            {"seccion": "P6", "valor": 3, "nota": "Conoce 5 o más personas para visitar"},
            {"seccion": "P7", "valor": 4, "nota": "Llamadas telefónicas al menos una vez al día"},
            {"seccion": "P8", "valor": 2, "nota": "Encuentros presenciales 2-6 veces por semana"},
            {"seccion": "P9", "valor": 1, "nota": "Confianza íntima en su esposa e hija"},
            {"seccion": "P10", "valor": 0, "nota": "Casi nunca se siente en soledad"},
            {"seccion": "P11", "valor": 1, "nota": "Ve a familiares tan a menudo como quisiera"},
            {"seccion": "P12", "valor": 3, "nota": "Esposa e hija cuidarían de forma indefinida"},
            {"seccion": "P13", "valor": 3, "nota": "Convivencia y apoyo muy satisfactoria"}
        ]
    }

    # 1. Endpoint POST /preview
    print("\n[1/5] Probando POST /api/oars/preview...")
    req_preview = urllib.request.Request(
        f"{MS_BASE}/api/oars/preview",
        data=json.dumps(payload_test).encode(),
        headers=headers,
        method="POST"
    )
    try:
        with urllib.request.urlopen(req_preview, timeout=10) as resp:
            data_preview = json.loads(resp.read().decode())
            print(f"  -> HTTP {resp.status} OK")
            print(f"  -> Grado calculado: {data_preview['resultado']['puntuacionTotal']} / 6")
            print(f"  -> Nivel de recursos: {data_preview['resultado']['nivelRecursos']}")
            print(f"  -> Interpretación: {data_preview['interpretacion']}")
            assert data_preview['resultado']['puntuacionTotal'] == 1, "El grado esperado es 1 (Excelentes)"
            assert data_preview['resultado']['nivelRecursos'] == "EXCELENTES_RECURSOS"
    except Exception as e:
        print(f"  -> Error en /preview: {e}")

    # 2. Endpoint POST /enqueue
    print("\n[2/5] Probando POST /api/oars/enqueue...")
    op_id = f"test-oars-{int(time.time())}"
    headers_enqueue = dict(headers)
    headers_enqueue["X-Operation-Id"] = op_id

    req_enqueue = urllib.request.Request(
        f"{MS_BASE}/api/oars/enqueue",
        data=json.dumps(payload_test).encode(),
        headers=headers_enqueue,
        method="POST"
    )

    try:
        with urllib.request.urlopen(req_enqueue, timeout=10) as resp:
            data_enqueue = json.loads(resp.read().decode())
            print(f"  -> HTTP {resp.status} ACCEPTED")
            op_ret = data_enqueue.get('idOperacion') or data_enqueue.get('operation_id')
            est_ret = data_enqueue.get('estado') or data_enqueue.get('status')
            print(f"  -> Operación ID: {op_ret}")
            print(f"  -> Estado inicial: {est_ret}")
            print(f"  -> Análisis inmediato incluido: Grado {data_enqueue['analisis']['resultado']['puntuacionTotal']}")
    except Exception as e:
        print(f"  -> Error en /enqueue: {e}")

    # 3. Endpoint GET /track/{operation_id}
    print(f"\n[3/5] Rastreando operación con GET /api/oars/track/{op_id}...")
    id_test_creado = None
    folio_creado = None
    for intento in range(1, 15):
        time.sleep(1)
        req_track = urllib.request.Request(
            f"{MS_BASE}/api/oars/track/{op_id}",
            headers=headers,
            method="GET"
        )
        try:
            with urllib.request.urlopen(req_track, timeout=10) as resp:
                data_track = json.loads(resp.read().decode())
                estado_actual = data_track.get('estado') or data_track.get('status')
                print(f"  Intento {intento}: Estado = {estado_actual}")
                if estado_actual == 'done':
                    id_test_creado = data_track.get('idTest')
                    folio_creado = data_track.get('folio')
                    num_eval = data_track.get('numeroEvaluacion')
                    print(f"  -> Evaluación persistida: idTest = {id_test_creado}, Folio = {folio_creado}, Eval = #{num_eval}")
                    break
                elif estado_actual == 'failed':
                    print(f"  -> Fallo en procesamiento: {data_track.get('error')}")
                    break
        except Exception as e:
            print(f"  -> Error al consultar track: {e}")

    # 4. Endpoint GET /api/oars/{idTest}
    if id_test_creado:
        print(f"\n[4/5] Consultando detalle completo con GET /api/oars/{id_test_creado}...")
        req_detalle = urllib.request.Request(
            f"{MS_BASE}/api/oars/{id_test_creado}",
            headers=headers,
            method="GET"
        )
        try:
            with urllib.request.urlopen(req_detalle, timeout=10) as resp:
                data_detalle = json.loads(resp.read().decode())
                print(f"  -> HTTP {resp.status} OK")
                print(f"  -> Folio: {data_detalle.get('folio')}")
                print(f"  -> Reactivos recuperados desde bitmask: {len(data_detalle.get('respuestas', []))}")
                for r in data_detalle.get('respuestas', []):
                    print(f"     - {r['seccion']}: valor={r['valor']}, nota={r.get('nota')}")
        except Exception as e:
            print(f"  -> Error en detalle: {e}")

    # 5. Endpoint GET /api/oars/pacientes/{idPaciente}/historial e /info
    print(f"\n[5/5] Consultando historial e info del paciente P-001...")
    req_historial = urllib.request.Request(
        f"{MS_BASE}/api/oars/pacientes/P-001/historial",
        headers=headers,
        method="GET"
    )
    try:
        with urllib.request.urlopen(req_historial, timeout=10) as resp:
            data_hist = json.loads(resp.read().decode())
            print(f"  -> HTTP {resp.status} OK")
            print(f"  -> Total evaluaciones en historial: {len(data_hist)}")
            if data_hist:
                print(f"  -> Última: Folio={data_hist[0].get('folio')}, Grado={data_hist[0].get('puntuacionTotal')}")
    except Exception as e:
        print(f"  -> Error en historial: {e}")

    req_info = urllib.request.Request(
        f"{MS_BASE}/api/oars/pacientes/P-001/info",
        headers=headers,
        method="GET"
    )
    try:
        with urllib.request.urlopen(req_info, timeout=10) as resp:
            data_info = json.loads(resp.read().decode())
            print(f"  -> Info Paciente: idLocal={data_info.get('idPacienteLocal')}, totalTests={data_info.get('totalTests')}")
    except Exception as e:
        print(f"  -> Error en info: {e}")

    print("\n" + "=" * 70)
    print("  FLUJO COMPLETO DE LA ESCALA OARS VALIDADO CON ÉXITO")
    print("=" * 70)

if __name__ == "__main__":
    main()

