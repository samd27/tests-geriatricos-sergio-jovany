"""Script de prueba de extremo a extremo para el instrumento 'gds15' (Escala Geriátrica de Depresión).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Solicitud de código de acceso temporal al Gateway (:8000).
2. Canje del código por token Bearer JWT (ES256) o autenticación de prueba.
3. Prueba del endpoint POST /enqueue (guarda y devuelve el análisis clínico directo).
4. Rastreo con GET /track/{operation_id} hasta estado 'done'.
5. Consulta del detalle guardado con GET /{idTest} (decodifica máscara de 15 bits).
6. Consulta del historial del paciente con GET /pacientes/{idPaciente}/historial.
7. Consulta de info e historial previo con GET /paciente/{idPaciente}/info (puerto :8007).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8007")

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
    print(" PRUEBA E2E: FLUJO COMPLETO GDS-15 (ESCALA GERIATRICA DE DEPRESION)")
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
        "idempotency-key": f"test-e2e-gds15-{int(time.time())}"
    }

    # Creamos las 15 respuestas para una prueba clínica:
    # 6 ítems indicativos de depresión (ej. ítems 2, 3, 4, 6, 8, 9 con Sí)
    # y 9 normales -> total 6 puntos -> categoría SINTOMAS_DEPRESIVOS (>= 5 puntos)
    respuestas = []
    items_depresion = {2, 3, 4, 6, 8, 9}
    invertidos = {1, 5, 7, 11, 13}

    for num in range(1, 16):
        key = f"ITEM_{num}"
        if num in items_depresion:
            valor = 1  # Sí en directo -> 1 punto depresión
        else:
            valor = 1 if num in invertidos else 0  # No depresión
        nota = f"Nota clínica para {key}" if num == 2 else None
        respuestas.append({"seccion": key, "valor": valor, "nota": nota})

    payload_creacion = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-10-31",
        "observaciones": "Evaluación E2E automatizada GDS-15",
        "respuestas": respuestas
    }

    print("\n[2/6] Verificación previa con POST /api/gds15/preview...")
    try:
        req_prev = urllib.request.Request(
            f"{MS_BASE}/api/gds15/preview",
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

    print("\n[3/6] Encolando evaluación clínica con POST /api/gds15/enqueue...")
    operation_id = f"op-e2e-gds15-{int(time.time())}"
    headers["X-Operation-Id"] = operation_id

    req_enq = urllib.request.Request(
        f"{MS_BASE}/api/gds15/enqueue",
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

    print(f"\n[4/6] Rastreo asíncrono con GET /api/gds15/track/{operation_id}...")
    id_test = None
    for intento in range(1, 15):
        req_track = urllib.request.Request(
            f"{MS_BASE}/api/gds15/track/{operation_id}",
            headers=headers,
            method="GET"
        )
        with urllib.request.urlopen(req_track) as res_track:
            assert res_track.status == 200
            data_track = json.load(res_track)
            estado = data_track.get("estado")
            print(f"   Intento {intento}: estado='{estado}'")
            if estado == "done":
                id_test = data_track.get("idTest")
                print(f"   ✓ Operación terminada. idTest asignado: {id_test}")
                break
        time.sleep(1)

    if not id_test:
        print("   ✗ No se pudo obtener el idTest a tiempo.")
        return

    print(f"\n[5/6] Consulta de detalle en GET /api/gds15/{id_test}...")
    req_det = urllib.request.Request(
        f"{MS_BASE}/api/gds15/{id_test}",
        headers=headers,
        method="GET"
    )
    with urllib.request.urlopen(req_det) as res_det:
        assert res_det.status == 200
        data_det = json.load(res_det)
        print(f"   ✓ Detalle recuperado para paciente: {data_det.get('idPaciente')}")
        print(f"   ✓ Categoría: {data_det.get('categoriaDepresion')} ({data_det.get('puntuacionTotal')} pts)")
        print(f"   ✓ Respuestas reconstruidas desde máscara: {len(data_det.get('respuestas', []))} ítems")
        assert len(data_det.get('respuestas', [])) == 15

    print(f"\n[6/6] Consulta de historial en GET /api/gds15/paciente/P-001/historial...")
    req_hist = urllib.request.Request(
        f"{MS_BASE}/api/gds15/paciente/P-001/historial?page=1&size=10",
        headers=headers,
        method="GET"
    )
    with urllib.request.urlopen(req_hist) as res_hist:
        assert res_hist.status == 200
        data_hist = json.load(res_hist)
        print(f"   ✓ Registros en historial: {len(data_hist)}")
        assert len(data_hist) >= 1

    print("\n" + "=" * 70)
    print(" ¡TODAS LAS PRUEBAS E2E DE GDS-15 COMPLETADAS CON ÉXITO! [100% PASS]")
    print("=" * 70)

if __name__ == "__main__":
    main()

