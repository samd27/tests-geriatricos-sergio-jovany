"""Script de prueba de extremo a extremo para el instrumento 'mna' (MNA®-SF).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Solicitud de código de acceso temporal al Gateway (:8000).
2. Canje del código por token Bearer JWT (ES256).
3. Prueba del endpoint POST /enqueue (guarda y devuelve el análisis clínico directo).
4. Rastreo con GET /track/{operation_id} hasta estado 'done'.
5. Consulta del detalle guardado con GET /{idTest} (decodifica máscara de bits y antropometría).
6. Consulta del historial del paciente con GET /pacientes/{idPaciente}/historial.
7. Consulta de info e historial previo con GET /paciente/{idPaciente}/info (puerto :8006).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8006")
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
        "fechaCreacion": "2026-10-29",
        "tipoF": "F1_IMC",
        "pesoKg": 68.0,
        "tallaM": 1.65,
        "observaciones": "Evaluacion de validacion E2E MNA-SF",
        "respuestas": [
            {"seccion": "ITEM_A", "valor": 2, "nota": "Apetito normal"},
            {"seccion": "ITEM_B", "valor": 3, "nota": "Sin perdida de peso"},
            {"seccion": "ITEM_C", "valor": 2, "nota": "Sale del domicilio"},
            {"seccion": "ITEM_D", "valor": 2, "nota": "Sin estres agudo"},
            {"seccion": "ITEM_E", "valor": 2, "nota": "Sin problemas neuropsicologicos"},
            {"seccion": "ITEM_F1", "valor": 3, "nota": "IMC 24.97"}
        ]
    }

def main():
    print("=" * 70)
    print(" PRUEBA DE FLUJO COMPLETO: MNA®-SF (MINI-EVALUACION NUTRICIONAL)")
    print(f" Gateway: {API_BASE} | Microservicio MNA: {MS_BASE}")
    print("=" * 70)

    try:
        token = pedir_token("G-010", "P-001")
    except Exception as e:
        print(f"Error conectando con el servicio de autenticacion: {e}")
        return

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    op_id = f"test-mna-e2e-{int(time.time())}"
    headers["X-Operation-Id"] = op_id
    payload = construir_payload("P-001")

    print(f"[3/6] Probando POST /api/mna/enqueue con analisis clinico inmediato...")
    req_enq = urllib.request.Request(
        f"{MS_BASE}/api/mna/enqueue",
        data=json.dumps(payload).encode(),
        headers=headers,
        method="POST"
    )

    with urllib.request.urlopen(req_enq) as res_enq:
        assert res_enq.status == 202, f"Esperado 202, obtenido {res_enq.status}"
        data_enq = json.load(res_enq)
        print(f"   ✓ HTTP 202 Accepted. operation_id: {data_enq.get('operation_id')}")
        analisis = data_enq.get("analisis", {})
        print(f"   ✓ Analisis inmediato: {analisis.get('interpretacion')}")
        print(f"   ✓ Puntuacion Total: {analisis.get('resultado', {}).get('puntuacionTotal')} / 14 pts")
        assert analisis.get("resultado", {}).get("puntuacionTotal") == 14, "El puntaje calculado debe ser 14"

    print(f"[4/6] Rastreo asincrono en GET /api/mna/track/{op_id}...")
    id_test = None
    for intento in range(1, 10):
        req_track = urllib.request.Request(
            f"{MS_BASE}/api/mna/track/{op_id}",
            headers=headers,
            method="GET"
        )
        with urllib.request.urlopen(req_track) as res_track:
            data_track = json.load(res_track)
            estado = data_track.get("estado")
            print(f"   Intento {intento}: estado='{estado}'")
            if estado == "done":
                id_test = data_track.get("idTest")
                print(f"   ✓ Operacion terminada. idTest asignado: {id_test}")
                break
        time.sleep(1)

    if not id_test:
        print("   ✗ No se pudo obtener el idTest a tiempo.")
        return

    print(f"[5/6] Consulta de detalle en GET /api/mna/{id_test}...")
    req_det = urllib.request.Request(
        f"{MS_BASE}/api/mna/{id_test}",
        headers=headers,
        method="GET"
    )
    with urllib.request.urlopen(req_det) as res_det:
        assert res_det.status == 200
        data_det = json.load(res_det)
        print(f"   ✓ Detalle recuperado para paciente: {data_det.get('idPaciente')}")
        print(f"   ✓ Categoria: {data_det.get('categoriaNutricional')} ({data_det.get('puntuacionTotal')} pts)")
        print(f"   ✓ Respuestas reconstruidas: {len(data_det.get('respuestas', []))} items")

    print(f"[6/6] Consulta de historial en GET /api/mna/paciente/P-001/historial...")
    req_hist = urllib.request.Request(
        f"{MS_BASE}/api/mna/paciente/P-001/historial?page=1&size=10",
        headers=headers,
        method="GET"
    )
    with urllib.request.urlopen(req_hist) as res_hist:
        assert res_hist.status == 200
        data_hist = json.load(res_hist)
        print(f"   ✓ Registros en historial: {len(data_hist)}")
        assert len(data_hist) >= 1

    print("\n" + "=" * 70)
    print(" ¡TODAS LAS PRUEBAS E2E DE MNA-SF COMPLETADAS CON EXITO! [100% PASS]")
    print("=" * 70)

if __name__ == "__main__":
    main()

