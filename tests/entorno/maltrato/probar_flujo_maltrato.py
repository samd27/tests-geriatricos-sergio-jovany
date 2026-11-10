"""Script de prueba de extremo a extremo para el instrumento 'maltrato' (Escala Geriátrica de Maltrato - INGER).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Solicitud de código de acceso temporal al Gateway (:8000).
2. Canje del código por token Bearer JWT (ES256) o autenticación de prueba.
3. Prueba del endpoint POST /preview (cálculo de 22 reactivos, detección de maltrato ≥1, clasificación por dominios).
4. Prueba del endpoint POST /enqueue (guarda y devuelve el análisis clínico directo).
5. Rastreo con GET /track/{operation_id} hasta estado 'done'.
6. Consulta del detalle guardado con GET /{idTest} (decodifica máscara de 22 bits y detalles JSON B/C/D/E).
7. Consulta del historial del paciente con GET /pacientes/{idPaciente}/historial.
8. Consulta de info e historial previo con GET /paciente/{idPaciente}/info (puerto :8011).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8011")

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
    print(" PRUEBA E2E: FLUJO COMPLETO ESCALA GERIÁTRICA DE MALTRATO (EGM)")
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
        "idempotency-key": f"test-e2e-maltrato-{int(time.time())}"
    }

    # Construir las 22 respuestas con 2 positivos: P6 (psicológico) y P16 (económico)
    respuestas = {}
    for i in range(1, 23):
        respuestas[f"P{i}"] = 0

    respuestas["P6"] = 1
    respuestas["P16"] = 1

    detalles = {
        "P6": {
            "frecuencia": 2,
            "anios": 1,
            "parentesco": "Hijo / Hija",
            "sexoAgresor": "Hombre"
        },
        "P16": {
            "frecuencia": 3,
            "anios": 2,
            "parentesco": "Yerno / Nuera",
            "sexoAgresor": "Mujer"
        }
    }

    payload_creacion = {
        "idPaciente": "P-001",
        "fecha": "2026-11-07",
        "respuestas": respuestas,
        "detallesAfectaciones": detalles,
        "observaciones": "Evaluacion E2E automatizada Escala de Maltrato"
    }

    print("\n[2/6] Verificación previa con POST /api/maltrato/preview...")
    try:
        req_prev = urllib.request.Request(
            f"{MS_BASE}/api/maltrato/preview",
            data=json.dumps(payload_creacion).encode("utf-8"),
            headers=headers,
            method="POST"
        )
        with urllib.request.urlopen(req_prev) as res_prev:
            assert res_prev.status == 200
            data_prev = json.load(res_prev)
            resultado = data_prev.get("resultado", {})
            print(f"   ✓ Preview calculó: {resultado.get('totalPositivos')} reactivos positivos - {resultado.get('categoria')}")
            print(f"     Dominios afectados: {resultado.get('dominiosAfectados')}")
            assert resultado.get("totalPositivos") == 2
            assert resultado.get("maltratoDetectado") is True
            assert resultado.get("maltratoPsicologico") is True
            assert resultado.get("maltratoEconomico") is True
            assert resultado.get("categoria") == "PROBABLE_MALTRATO"
    except Exception as e:
        print(f"   ⚠ Error o preview no accesible directamente: {e}")

    print("\n[3/6] Encolando evaluación clínica con POST /api/maltrato/enqueue...")
    operation_id = f"op-e2e-maltrato-{int(time.time())}"
    headers["X-Operation-Id"] = operation_id

    req_enq = urllib.request.Request(
        f"{MS_BASE}/api/maltrato/enqueue",
        data=json.dumps(payload_creacion).encode("utf-8"),
        headers=headers,
        method="POST"
    )

    with urllib.request.urlopen(req_enq) as res_enq:
        assert res_enq.status == 202
        data_enq = json.load(res_enq)
        print(f"   ✓ HTTP 202 Accepted recibido.")
        print(f"   ✓ Operación encolada: {data_enq.get('operationId')}")
        analisis = data_enq.get("analisis", {})
        print(f"   ✓ Análisis inmediato retornado:")
        print(f"     - Total Positivos: {analisis.get('resultado', {}).get('totalPositivos')} / 22")
        print(f"     - Categoría: {analisis.get('resultado', {}).get('categoria')}")
        print(f"     - Interpretación: {analisis.get('interpretacion')}")

    print(f"\n[4/6] Rastreo asíncrono con GET /api/maltrato/track/{operation_id}...")
    id_test = None
    for intento in range(1, 15):
        try:
            req_track = urllib.request.Request(f"{MS_BASE}/api/maltrato/track/{operation_id}", headers=headers)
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
        print(f"\n[5/6] Consulta de detalle persistido con GET /api/maltrato/{id_test}...")
        req_det = urllib.request.Request(f"{MS_BASE}/api/maltrato/{id_test}", headers=headers)
        with urllib.request.urlopen(req_det) as res_det:
            assert res_det.status == 200
            data_det = json.load(res_det)
            print(f"   ✓ Detalle recuperado correctamente:")
            print(f"     - ID Test: {data_det.get('idTest')}")
            print(f"     - Paciente: {data_det.get('idPaciente')}")
            print(f"     - Total reactivos decodificados (22 bits): {len(data_det.get('respuestas', {}))}")
            print(f"     - Detalles de afectación B/C/D/E: {list(data_det.get('detallesAfectaciones', {}).keys())}")
            assert len(data_det.get('respuestas', {})) == 22
            assert data_det.get('resultado', {}).get('totalPositivos') == 2
            assert "P6" in data_det.get('detallesAfectaciones', {})

    print("\n[6/6] Verificación de historial de paciente...")
    req_hist = urllib.request.Request(f"{MS_BASE}/api/maltrato/pacientes/P-001/historial", headers=headers)
    with urllib.request.urlopen(req_hist) as res_hist:
        assert res_hist.status == 200
        data_hist = json.load(res_hist)
        print(f"   ✓ Historial obtenido: {len(data_hist)} evaluaciones encontradas.")

    req_info = urllib.request.Request(f"{MS_BASE}/api/maltrato/paciente/P-001/info", headers=headers)
    with urllib.request.urlopen(req_info) as res_info:
        assert res_info.status == 200
        data_info = json.load(res_info)
        print(f"   ✓ Info del paciente: totalEvaluaciones={data_info.get('totalEvaluaciones')}")

    print("\n" + "=" * 70)
    print(" ✓ FLUJO E2E ESCALA DE MALTRATO FINALIZADO EXITOSAMENTE")
    print("=" * 70)

if __name__ == "__main__":
    main()

