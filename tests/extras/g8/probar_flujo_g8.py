"""Script de prueba de extremo a extremo para la Herramienta de Tamizaje G8 (Bellera et al. / Oncogeriatría).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Autenticación con JWT Bearer.
2. POST /preview (cálculo clínico de puntuación 0-17 y clasificación de vulnerabilidad en memoria).
3. POST /enqueue (encola e incluye análisis inmediato con HTTP 202).
4. GET /track/{operation_id} hasta estado 'done' (folio G8-XXXX y numeroEvaluacion).
5. GET /{idTest} (recuperación de la evaluación guardada).
6. GET /paciente/{idPaciente}/historial e /info (puerto :8017).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8017")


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
        print(f"[AVISO] Gateway en {API_BASE} no disponible ({error}). Usando mock token.")
        return "mock-token-geriatra"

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


def main():
    print("=" * 74)
    print("  VALIDACIÓN E2E: HERRAMIENTA DE TAMIZAJE G8")
    print(f"  Target Microservicio: {MS_BASE}")
    print("=" * 74)

    token = obtener_token()
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
    }

    # Caso clínico de prueba: Puntuación 9.0 / 17.0 -> VULNERABLE (≤ 14.0)
    payload_test = {
        "idPaciente": "P-001",
        "idGeriatra": "G-010",
        "edad": 76,
        "observaciones": "Evaluación G8 E2E: Paciente oncológico con pérdida moderada de peso y polifarmacia.",
        "respuestas": {
            "p1_edad": 1.0,             # 80 a 85 años (1 pt)
            "p2_ingesta": 1.0,          # Ha comido menos (1 pt)
            "p3_peso": 2.0,             # Pérdida entre 1 y 3 kg (2 pts)
            "p4_movilidad": 1.0,        # Autonomía en el interior (1 pt)
            "p5_neuropsicologico": 1.0, # Demencia leve o depresión (1 pt)
            "p6_imc": 2.0,              # IMC 21 a < 23 (2 pts)
            "p7_medicamentos": 0.0,     # Toma más de 3 medicamentos por día (0 pts)
            "p8_autopercepcion": 1.0    # No tan buena como otros (1 pt)
        }
    }

    # 1. Endpoint POST /preview
    print("\n[1/5] Probando POST /api/g8/preview...")
    req_preview = urllib.request.Request(
        f"{MS_BASE}/api/g8/preview",
        data=json.dumps(payload_test).encode(),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req_preview, timeout=10) as resp:
        data_preview = json.loads(resp.read().decode())
        print(f"  -> HTTP {resp.status} OK")
        res = data_preview["resultado"]
        print(f"  -> Puntuación Total: {res['puntuacionTotal']} / 17.0")
        print(f"  -> Nivel Riesgo: {res['nivelRiesgo']}")
        print(f"  -> Requiere VGI: {res['requiereVgiCompleta']}")
        print(f"  -> Interpretación: {data_preview['interpretacion']}")
        assert res["puntuacionTotal"] == 9.0
        assert res["nivelRiesgo"] == "VULNERABLE"
        assert res["requiereVgiCompleta"] is True

    # 2. Endpoint POST /enqueue
    print("\n[2/5] Probando POST /api/g8/enqueue...")
    op_id = f"test-g8-{int(time.time())}"
    headers_enqueue = dict(headers)
    headers_enqueue["X-Operation-Id"] = op_id

    req_enqueue = urllib.request.Request(
        f"{MS_BASE}/api/g8/enqueue",
        data=json.dumps(payload_test).encode(),
        headers=headers_enqueue,
        method="POST",
    )
    with urllib.request.urlopen(req_enqueue, timeout=10) as resp:
        data_enqueue = json.loads(resp.read().decode())
        print(f"  -> HTTP {resp.status} ACCEPTED")
        op_ret = data_enqueue.get("idOperacion") or data_enqueue.get("operation_id")
        est_ret = data_enqueue.get("estado") or data_enqueue.get("status")
        print(f"  -> Operación ID: {op_ret}, Estado: {est_ret}")
        assert data_enqueue["analisis"]["resultado"]["puntuacionTotal"] == 9.0

    # 3. Endpoint GET /track/{operation_id}
    print(f"\n[3/5] Consultando estado de operación: /api/g8/track/{op_id}...")
    id_test_creado = None
    folio_creado = None
    num_eval_creado = None

    for intento in range(1, 30):
        time.sleep(0.5)
        req_track = urllib.request.Request(
            f"{MS_BASE}/api/g8/track/{op_id}",
            headers=headers,
            method="GET",
        )
        with urllib.request.urlopen(req_track, timeout=10) as resp:
            data_track = json.loads(resp.read().decode())
            estado = data_track.get("estado")
            if estado == "done":
                id_test_creado = data_track.get("idTest")
                folio_creado = data_track.get("folio")
                num_eval_creado = data_track.get("numeroEvaluacion")
                print(f"  -> [Intento {intento}] Estado: DONE | idTest={id_test_creado}, folio={folio_creado}, eval={num_eval_creado}")
                break
            else:
                print(f"  -> [Intento {intento}] Estado: {estado}...")

    assert id_test_creado is not None, "El test no llegó a estado done en el tiempo límite"
    assert folio_creado is not None, "El test procesado debe contar con folio clínico"

    # 4. Endpoint GET /{idTest}
    print(f"\n[4/5] Consultando detalle del test guardado: /api/g8/{id_test_creado}...")
    req_detalle = urllib.request.Request(
        f"{MS_BASE}/api/g8/{id_test_creado}",
        headers=headers,
        method="GET",
    )
    with urllib.request.urlopen(req_detalle, timeout=10) as resp:
        data_detalle = json.loads(resp.read().decode())
        print(f"  -> HTTP {resp.status} OK")
        print(f"  -> Paciente: {data_detalle['idPaciente']}, Folio: {data_detalle['folio']}")
        print(f"  -> Puntuación: {data_detalle['puntuacionTotal']} / 17.0")
        print(f"  -> Clasificación: {data_detalle['clasificacionClinica']}")
        assert data_detalle["idPaciente"] == "P-001"
        assert data_detalle["puntuacionTotal"] == 9.0
        assert data_detalle["nivelRiesgo"] == "VULNERABLE"

    # 5. Endpoint GET /paciente/{idPaciente}/historial e /info
    print("\n[5/5] Consultando historial e información del paciente...")
    req_historial = urllib.request.Request(
        f"{MS_BASE}/api/g8/paciente/P-001/historial",
        headers=headers,
        method="GET",
    )
    with urllib.request.urlopen(req_historial, timeout=10) as resp:
        data_historial = json.loads(resp.read().decode())
        print(f"  -> Historial recuperado: {len(data_historial)} evaluaciones")
        assert len(data_historial) >= 1
        assert any(item["idTest"] == id_test_creado for item in data_historial)

    req_info = urllib.request.Request(
        f"{MS_BASE}/api/g8/paciente/P-001/info",
        headers=headers,
        method="GET",
    )
    with urllib.request.urlopen(req_info, timeout=10) as resp:
        data_info = json.loads(resp.read().decode())
        print(f"  -> Info Paciente P-001: tieneHistorial={data_info['tieneHistorial']}, totalTests={data_info['totalTests']}")
        assert data_info["tieneHistorial"] is True

    print("\n" + "=" * 74)
    print("  ¡TODAS LAS PRUEBAS E2E DE G8 COMPLETADAS EXITOSAMENTE!")
    print("=" * 74 + "\n")


if __name__ == "__main__":
    main()
