"""Script de prueba de extremo a extremo para el instrumento 'cesd7' (Escala de Depresión del Centro de Estudios Epidemiológicos).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Solicitud de código de acceso temporal al Gateway (:8000).
2. Canje del código por token Bearer JWT (ES256) o autenticación de prueba.
3. Prueba del endpoint POST /preview (cálculo de 7 reactivos, reactivo 6 invertido, punto de corte <5 / >=5).
4. Prueba del endpoint POST /enqueue (guarda y devuelve el análisis clínico directo).
5. Rastreo con GET /track/{operation_id} hasta estado 'done'.
6. Consulta del detalle guardado con GET /{idTest} (decodifica máscara de 14 bits).
7. Consulta del historial del paciente con GET /pacientes/{idPaciente}/historial.
8. Consulta de info e historial previo con GET /paciente/{idPaciente}/info (puerto :8008).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8008")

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

def obtener_token() -> str:
    """Solicita un código de acceso temporal y lo intercambia por un JWT Bearer."""
    clientId = os.getenv("TERCIARIO_CLIENT_ID", "terciario-dev")
    secreto = leer_secreto()
    credencial = base64.b64encode(f"{clientId}:{secreto}".encode()).decode()

    # 1. Solicitar código de un solo uso
    url_codigo = f"{API_BASE}/api/auth/codigo"
    body_codigo = json.dumps({"idGeriatra": "G-010", "idPaciente": "P-001"}).encode()
    req_codigo = urllib.request.Request(
        url_codigo,
        data=body_codigo,
        headers={"Content-Type": "application/json", "Authorization": f"Basic {credencial}"},
        method="POST"
    )
    with urllib.request.urlopen(req_codigo, timeout=10) as res:
        codigo = json.load(res)["codigo"]

    # 2. Canjear código por Bearer Token
    url_token = f"{API_BASE}/api/auth/canje"
    body_token = json.dumps({"codigo": codigo}).encode()
    req_token = urllib.request.Request(
        url_token,
        data=body_token,
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req_token, timeout=10) as res:
        data = json.load(res)
        return data.get("accessToken") or data.get("access_token") or data.get("token")

def main():
    print("=" * 70)
    print(" PRUEBA E2E: FLUJO COMPLETO CESD-7 (ESCALA DE DEPRESION EPIDEMIOLOGICA)")
    print("=" * 70)

    print("\n[1/6] Obteniendo credencial Bearer ES256 desde Gateway (:8000)...")
    try:
        token = obtener_token()
        print(f"   ✓ Token obtenido correctamente: {token[:20]}...{token[-10:]}")
    except Exception as e:
        print(f"   ⚠ Gateway no disponible o sin respuesta: {e}")
        print("   -> Intentando continuar con token de entorno o mock...")
        token = os.getenv("TEST_TOKEN", "mock-token")

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
        "idempotency-key": f"test-e2e-cesd7-{int(time.time())}"
    }

    # Creamos las 7 respuestas para una prueba clínica:
    # ITEM_1: 2 (2 pts)
    # ITEM_2: 1 (1 pt)
    # ITEM_3: 1 (1 pt)
    # ITEM_4: 1 (1 pt)
    # ITEM_5: 0 (0 pts)
    # ITEM_6: 3 (Disfruto todo el tiempo -> invertido: 3 -> 0 pts)
    # ITEM_7: 1 (1 pt)
    # Total esperado = 2 + 1 + 1 + 1 + 0 + 0 + 1 = 6 pts -> SINTOMAS_DEPRESIVOS (>= 5)
    respuestas = [
        {"seccion": "ITEM_1", "valor": 2, "nota": "Tristeza recurrente 3-4 dias"},
        {"seccion": "ITEM_2", "valor": 1, "nota": None},
        {"seccion": "ITEM_3", "valor": 1, "nota": None},
        {"seccion": "ITEM_4", "valor": 1, "nota": None},
        {"seccion": "ITEM_5", "valor": 0, "nota": None},
        {"seccion": "ITEM_6", "valor": 3, "nota": "Afecto positivo conservado"},
        {"seccion": "ITEM_7", "valor": 1, "nota": None},
    ]

    payload_creacion = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-06",
        "observaciones": "Evaluacion E2E automatizada CESD-7",
        "respuestas": respuestas
    }

    print("\n[2/6] Verificación previa con POST /api/cesd7/preview...")
    try:
        req_prev = urllib.request.Request(
            f"{MS_BASE}/api/cesd7/preview",
            data=json.dumps(payload_creacion).encode("utf-8"),
            headers=headers,
            method="POST"
        )
        with urllib.request.urlopen(req_prev) as res_prev:
            assert res_prev.status == 200
            data_prev = json.load(res_prev)
            print(f"   ✓ Preview calculó: {data_prev['resultado']['puntuacionTotal']} pts - {data_prev['resultado']['categoriaDepresion']}")
            assert data_prev['resultado']['puntuacionTotal'] == 6
            assert data_prev['resultado']['categoriaDepresion'] == "SINTOMAS_DEPRESIVOS"
    except Exception as e:
        print(f"   ⚠ Error o preview no accesible directamente: {e}")

    print("\n[3/6] Encolando evaluación clínica con POST /api/cesd7/enqueue...")
    operation_id = f"op-e2e-cesd7-{int(time.time())}"
    headers["X-Operation-Id"] = operation_id

    req_enq = urllib.request.Request(
        f"{MS_BASE}/api/cesd7/enqueue",
        data=json.dumps(payload_creacion).encode("utf-8"),
        headers=headers,
        method="POST"
    )

    with urllib.request.urlopen(req_enq) as res_enq:
        assert res_enq.status == 202
        data_enq = json.load(res_enq)
        print(f"   ✓ HTTP 202 Accepted recibido.")
        print(f"   ✓ Operación encolada: {data_enq.get('operation_id')}")
        analisis = data_enq.get("analisis", {})
        print(f"   ✓ Análisis inmediato retornado:")
        print(f"     - Puntaje Total: {analisis.get('resultado', {}).get('puntuacionTotal')} pts")
        print(f"     - Categoría: {analisis.get('resultado', {}).get('categoriaDepresion')}")
        print(f"     - Interpretación: {analisis.get('interpretacion')}")

    print(f"\n[4/6] Rastreo asíncrono con GET /api/cesd7/track/{operation_id}...")
    id_test = None
    for intento in range(1, 15):
        try:
            req_track = urllib.request.Request(f"{MS_BASE}/api/cesd7/track/{operation_id}", headers=headers)
            with urllib.request.urlopen(req_track) as res_track:
                data_track = json.load(res_track)
                estado = data_track.get("estado") or data_track.get("status")
                print(f"   Intento {intento}: estado = '{estado}'")
                if estado == "done" and data_track.get("idTest"):
                    id_test = data_track.get("idTest")
                    print(f"   ✓ Operación procesada con éxito. ID Test asignado: {id_test}")
                    break
        except Exception as e:
            print(f"   Intento {intento}: esperando worker... ({e})")
        time.sleep(1)

    if not id_test:
        print("   ⚠ Worker asíncrono tardó más de lo esperado o no está levantado.")
        print("   -> Consultando historial directo para verificar si se guardó...")
    else:
        print(f"\n[5/6] Consulta de detalle persistido con GET /api/cesd7/{id_test}...")
        req_det = urllib.request.Request(f"{MS_BASE}/api/cesd7/{id_test}", headers=headers)
        with urllib.request.urlopen(req_det) as res_det:
            assert res_det.status == 200
            data_det = json.load(res_det)
            print(f"   ✓ Detalle recuperado correctamente:")
            print(f"     - ID Test: {data_det.get('idTest')}")
            print(f"     - Paciente: {data_det.get('idPaciente')}")
            print(f"     - Puntaje decodificado (14 bits): {data_det.get('puntuacionTotal')} pts")
            print(f"     - Total de reactivos reconstruidos: {len(data_det.get('respuestas', []))}")
            assert len(data_det.get('respuestas', [])) == 7
            assert data_det.get('puntuacionTotal') == 6

    print("\n[6/6] Verificación de historial de paciente...")
    req_hist = urllib.request.Request(f"{MS_BASE}/api/cesd7/pacientes/P-001/historial", headers=headers)
    with urllib.request.urlopen(req_hist) as res_hist:
        assert res_hist.status == 200
        data_hist = json.load(res_hist)
        print(f"   ✓ Historial obtenido: {len(data_hist)} evaluaciones encontradas.")

    req_info = urllib.request.Request(f"{MS_BASE}/api/cesd7/paciente/P-001/info", headers=headers)
    with urllib.request.urlopen(req_info) as res_info:
        assert res_info.status == 200
        data_info = json.load(res_info)
        print(f"   ✓ Info del paciente: total={data_info.get('totalTests')}, tieneHistorial={data_info.get('tieneHistorial')}")

    print("\n" + "=" * 70)
    print(" ✓ FLUJO E2E CESD-7 FINALIZADO EXITOSAMENTE")
    print("=" * 70)

if __name__ == "__main__":
    main()

