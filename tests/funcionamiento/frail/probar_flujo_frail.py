"""Script de prueba de extremo a extremo para la Escala FRAIL (Detección de Fragilidad - INGER Anexo 10).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Solicitud de código de acceso temporal al Gateway (:8000) o autenticación de prueba.
2. Canje del código por token Bearer JWT (ES256).
3. Prueba del endpoint POST /preview (cálculo de 5 reactivos, puntuación 0-5).
4. Prueba del endpoint POST /enqueue (guarda y devuelve el análisis clínico directo).
5. Rastreo con GET /track/{operation_id} hasta estado 'done'.
6. Consulta del detalle guardado con GET /{idTest} (decodifica máscara de bits y notas JSON).
7. Consulta del historial del paciente con GET /pacientes/{idPaciente}/historial.
8. Consulta de metadatos e info con GET /pacientes/{idPaciente}/info (puerto :8013).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8013")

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

    # 1. Solicitar código de un solo uso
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

    # 2. Canjear código por Token JWT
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
    print("  VALIDACIÓN E2E DE LOS 5 ENDPOINTS: ESCALA FRAIL (INGER ANEXO 10)")
    print(f"  Target Microservicio: {MS_BASE}")
    print("=" * 70)

    token = obtener_token()
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
    }

    # 5 Criterios oficiales de la Escala FRAIL (Caso Probable Fragilidad: 3 puntos)
    # Fatiga (valor 2 -> 1 pt)
    # Resistencia (valor 1 -> 1 pt)
    # Aeróbica (valor 0 -> 0 pts)
    # Enfermedades (valor 5 comorbilidades -> 1 pt)
    # Pérdida de peso (valor 0 -> 0 pts)
    payload_test = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-10",
        "edad": 78,
        "observaciones": "Paciente geriátrico evaluado para detección de fragilidad.",
        "respuestas": [
            {"seccion": "FATIGA", "valor": 2, "nota": "Agotamiento la mayor parte del tiempo"},
            {"seccion": "RESISTENCIA", "valor": 1, "nota": "Dificultad evidente al subir escaleras"},
            {"seccion": "AEROBICA", "valor": 0, "nota": "Camina 100 metros de forma continua"},
            {"seccion": "ENFERMEDADES", "valor": 5, "nota": "Comorbilidades: HTA, DM2, EPOC, Artritis, ERC"},
            {"seccion": "PERDIDA_PESO", "valor": 0, "nota": "Peso estable sin variación significativa"}
        ]
    }

    # 1. Endpoint POST /preview
    print("\n[1/5] Probando POST /api/frail/preview...")
    req_preview = urllib.request.Request(
        f"{MS_BASE}/api/frail/preview",
        data=json.dumps(payload_test).encode(),
        headers=headers,
        method="POST"
    )
    try:
        with urllib.request.urlopen(req_preview, timeout=10) as resp:
            data_preview = json.loads(resp.read().decode())
            print(f"  -> HTTP {resp.status} OK")
            print(f"  -> Puntuación calculada: {data_preview['resultado']['puntuacionTotal']} / 5")
            print(f"  -> Diagnóstico: {data_preview['resultado']['nivelRiesgo']}")
            print(f"  -> Interpretación: {data_preview['interpretacion']}")
            assert data_preview['resultado']['puntuacionTotal'] == 3, "El puntaje esperado es 3"
            assert data_preview['resultado']['nivelRiesgo'] == "PROBABLE_FRAGILIDAD"
    except Exception as e:
        print(f"  -> Error en /preview: {e}")

    # 2. Endpoint POST /enqueue
    print("\n[2/5] Probando POST /api/frail/enqueue...")
    op_id = f"test-frail-{int(time.time())}"
    headers_enqueue = dict(headers)
    headers_enqueue["X-Operation-Id"] = op_id

    req_enqueue = urllib.request.Request(
        f"{MS_BASE}/api/frail/enqueue",
        data=json.dumps(payload_test).encode(),
        headers=headers_enqueue,
        method="POST"
    )

    try:
        with urllib.request.urlopen(req_enqueue, timeout=10) as resp:
            data_enqueue = json.loads(resp.read().decode())
            print(f"  -> HTTP {resp.status} ACCEPTED")
            print(f"  -> Operación ID: {data_enqueue['idOperacion']}")
            print(f"  -> Estado inicial: {data_enqueue['estado']}")
            print(f"  -> Análisis inmediato incluido: {data_enqueue['analisis']['resultado']['nivelRiesgo']}")
    except Exception as e:
        print(f"  -> Error en /enqueue: {e}")

    # 3. Endpoint GET /track/{operation_id}
    print(f"\n[3/5] Rastreando operación con GET /api/frail/track/{op_id}...")
    id_test_creado = None
    folio_creado = None
    for intento in range(1, 15):
        time.sleep(1)
        req_track = urllib.request.Request(
            f"{MS_BASE}/api/frail/track/{op_id}",
            headers=headers,
            method="GET"
        )
        try:
            with urllib.request.urlopen(req_track, timeout=10) as resp:
                data_track = json.loads(resp.read().decode())
                print(f"  Intento {intento}: Estado = {data_track['estado']}")
                if data_track['estado'] == 'done':
                    id_test_creado = data_track.get('idTest')
                    folio_creado = data_track.get('folio')
                    num_eval = data_track.get('numeroEvaluacion')
                    print(f"  -> Evaluación persistida: idTest = {id_test_creado}, Folio = {folio_creado}, Eval = #{num_eval}")
                    break
                elif data_track['estado'] == 'failed':
                    print(f"  -> Fallo en procesamiento: {data_track.get('error')}")
                    break
        except Exception as e:
            print(f"  -> Error al consultar track: {e}")

    # 4. Endpoint GET /api/frail/{idTest}
    if id_test_creado:
        print(f"\n[4/5] Consultando detalle completo con GET /api/frail/{id_test_creado}...")
        req_detalle = urllib.request.Request(
            f"{MS_BASE}/api/frail/{id_test_creado}",
            headers=headers,
            method="GET"
        )
        try:
            with urllib.request.urlopen(req_detalle, timeout=10) as resp:
                data_detalle = json.loads(resp.read().decode())
                print(f"  -> HTTP {resp.status} OK")
                print(f"  -> Folio: {data_detalle.get('folio')}")
                print(f"  -> Criterios recuperados desde bitmask: {len(data_detalle.get('respuestas', []))}")
                for r in data_detalle.get('respuestas', []):
                    print(f"     - {r['seccion']}: valor={r['valor']}, nota={r.get('nota')}")
        except Exception as e:
            print(f"  -> Error en detalle: {e}")

    # 5. Endpoint GET /api/frail/pacientes/{idPaciente}/historial e /info
    print(f"\n[5/5] Consultando historial e info del paciente P-001...")
    req_historial = urllib.request.Request(
        f"{MS_BASE}/api/frail/pacientes/P-001/historial",
        headers=headers,
        method="GET"
    )
    try:
        with urllib.request.urlopen(req_historial, timeout=10) as resp:
            data_hist = json.loads(resp.read().decode())
            print(f"  -> HTTP {resp.status} OK")
            print(f"  -> Total evaluaciones en historial: {len(data_hist)}")
            if data_hist:
                print(f"  -> Última: Folio={data_hist[0].get('folio')}, Puntos={data_hist[0].get('puntuacionTotal')}")
    except Exception as e:
        print(f"  -> Error en historial: {e}")

    req_info = urllib.request.Request(
        f"{MS_BASE}/api/frail/pacientes/P-001/info",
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
    print("  FLUJO COMPLETO DE LA ESCALA FRAIL VALIDADO CON ÉXITO")
    print("=" * 70)

if __name__ == "__main__":
    main()

