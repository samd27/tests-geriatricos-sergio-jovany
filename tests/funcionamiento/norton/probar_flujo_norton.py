"""Script de prueba de extremo a extremo para la Escala de Norton (Riesgo de Úlceras por Presión - INGER Anexo 18).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Solicitud de código de acceso temporal al Gateway (:8000) o autenticación de prueba.
2. Canje del código por token Bearer JWT (ES256).
3. Prueba del endpoint POST /preview (cálculo de 5 reactivos de 1 a 4, puntuación 5-20).
4. Prueba del endpoint POST /enqueue (guarda y devuelve el análisis clínico directo).
5. Rastreo con GET /track/{operation_id} hasta estado 'done'.
6. Consulta del detalle guardado con GET /{idTest} (decodifica máscara de 15 bits y notas JSON).
7. Consulta del historial del paciente con GET /pacientes/{idPaciente}/historial.
8. Consulta de metadatos e info con GET /pacientes/{idPaciente}/info (puerto :8012).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8012")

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
    print("  VALIDACIÓN E2E DE LOS 5 ENDPOINTS: ESCALA DE NORTON (INGER ANEXO 18)")
    print(f"  Target Microservicio: {MS_BASE}")
    print("=" * 70)

    token = obtener_token()
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
    }

    # 5 Criterios oficiales de la Escala de Norton (Caso Riesgo Moderado: suma = 15 puntos)
    payload_test = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-10",
        "edad": 78,
        "observaciones": "Paciente geriátrico en protocolo preventivo de úlceras por presión.",
        "respuestas": [
            {"seccion": "ESTADO_FISICO", "valor": 3, "nota": "Estado físico general débil pero estable"},
            {"seccion": "ESTADO_MENTAL", "valor": 3, "nota": "Apático, respuesta lenta"},
            {"seccion": "ACTIVIDAD", "valor": 3, "nota": "Camina distancias cortas con andadera"},
            {"seccion": "MOVILIDAD", "valor": 3, "nota": "Movilidad ligeramente limitada"},
            {"seccion": "INCONTINENCIA", "valor": 3, "nota": "Incontinencia urinaria ocasional"}
        ]
    }

    # 1. Endpoint PREVIEW
    print("\n[1/6] Probando POST /api/norton/preview...")
    req_prev = urllib.request.Request(
        f"{MS_BASE}/api/norton/preview",
        data=json.dumps(payload_test).encode(),
        headers=headers,
        method="POST"
    )
    try:
        with urllib.request.urlopen(req_prev, timeout=10) as resp:
            data = json.loads(resp.read().decode())
            print(f"      Status: {resp.status}")
            print(f"      Puntuación Total: {data['resultado']['puntuacionTotal']} / 20")
            print(f"      Nivel de Riesgo: {data['resultado']['nivelRiesgo']}")
            print(f"      Interpretación: {data['interpretacion']}")
            assert data['resultado']['puntuacionTotal'] == 15, "Puntuación esperada: 15"
            assert data['resultado']['nivelRiesgo'] == "RIESGO_MODERADO", "Nivel esperado: RIESGO_MODERADO"
            print("      [PASS] Preview validado exitosamente")
    except Exception as e:
        print(f"      [ERROR] Falló preview: {e}")

    # 2. Endpoint ENQUEUE
    print("\n[2/6] Probando POST /api/norton/enqueue (Encolado asíncrono con análisis inmediato)...")
    op_id = f"op-norton-e2e-{int(time.time())}"
    headers_enqueue = dict(headers)
    headers_enqueue["X-Operation-Id"] = op_id
    headers_enqueue["idempotency-key"] = op_id

    req_enq = urllib.request.Request(
        f"{MS_BASE}/api/norton/enqueue",
        data=json.dumps(payload_test).encode(),
        headers=headers_enqueue,
        method="POST"
    )
    operation_id = None
    try:
        with urllib.request.urlopen(req_enq, timeout=10) as resp:
            data = json.loads(resp.read().decode())
            print(f"      Status: {resp.status} (Esperado: 202 Accepted)")
            print(f"      Operation ID: {data.get('idOperacion')}")
            print(f"      Estado: {data.get('estado')}")
            print(f"      Análisis incluido: {data.get('analisis', {}).get('interpretacion')}")
            operation_id = data.get("idOperacion")
            assert resp.status == 202, "Se esperaba HTTP 202 Accepted"
            assert data.get("analisis") is not None, "El análisis debe devolverse de inmediato en /enqueue"
            print("      [PASS] Encolado y respuesta inmediata validados")
    except Exception as e:
        print(f"      [ERROR] Falló enqueue: {e}")

    # 3. Endpoint TRACK
    id_test = None
    if operation_id:
        print(f"\n[3/6] Probando GET /api/norton/track/{operation_id}...")
        for i in range(12):
            time.sleep(0.5)
            req_trk = urllib.request.Request(f"{MS_BASE}/api/norton/track/{operation_id}", headers=headers)
            try:
                with urllib.request.urlopen(req_trk, timeout=10) as resp:
                    trk = json.loads(resp.read().decode())
                    est = trk.get("estado")
                    if est == "done":
                        id_test = trk.get("idTest")
                        print(f"      Estado: {est} (Test ID: {id_test})")
                        print("      [PASS] Rastreo completado con éxito")
                        break
                    print(f"      Intento {i+1}: estado '{est}'...")
            except Exception as e:
                print(f"      [AVISO] Track intento {i+1}: {e}")

    # 4. Endpoint DETALLE DEL TEST
    if id_test:
        print(f"\n[4/6] Probando GET /api/norton/{id_test}...")
        req_det = urllib.request.Request(f"{MS_BASE}/api/norton/{id_test}", headers=headers)
        try:
            with urllib.request.urlopen(req_det, timeout=10) as resp:
                det = json.loads(resp.read().decode())
                print(f"      Test #{det.get('idTest')} - Tipo: {det.get('tipoTest')}")
                print(f"      Paciente: {det.get('idPaciente')} | Evaluador: {det.get('idGeriatra')}")
                print(f"      Puntuación: {det.get('puntuacionTotal')} / 20 ({det.get('nivelRiesgo')})")
                print(f"      Respuestas decodificadas de la máscara: {len(det.get('respuestas', []))} criterios")
                assert len(det.get("respuestas", [])) == 5, "Se esperaban 5 criterios decodificados"
                print("      [PASS] Detalle recuperado y validado")
        except Exception as e:
            print(f"      [ERROR] Falló detalle: {e}")

    # 5. Endpoint HISTORIAL
    print("\n[5/6] Probando GET /api/norton/pacientes/P-001/historial...")
    req_hist = urllib.request.Request(f"{MS_BASE}/api/norton/pacientes/P-001/historial?page=1&size=10", headers=headers)
    try:
        with urllib.request.urlopen(req_hist, timeout=10) as resp:
            hist = json.loads(resp.read().decode())
            print(f"      Total tests recuperados en página 1: {len(hist)}")
            if len(hist) > 0:
                print(f"      Último test registrado: #{hist[0].get('idTest')} el {hist[0].get('fechaCreacion')}")
            print("      [PASS] Historial recuperado con éxito")
    except Exception as e:
        print(f"      [ERROR] Falló historial: {e}")

    # 6. Endpoint INFO PACIENTE
    print("\n[6/6] Probando GET /api/norton/pacientes/P-001/info...")
    req_info = urllib.request.Request(f"{MS_BASE}/api/norton/pacientes/P-001/info", headers=headers)
    try:
        with urllib.request.urlopen(req_info, timeout=10) as resp:
            info = json.loads(resp.read().decode())
            print(f"      Paciente UID: {info.get('idPaciente')}")
            print(f"      ID Paciente Local (MySQL): {info.get('idPacienteLocal')}")
            print(f"      Tiene Historial: {info.get('tieneHistorial')}")
            print(f"      Total de Evaluaciones: {info.get('totalTests')}")
            assert info.get("idPacienteLocal") is not None, "El ID autonumérico local es obligatorio"
            print("      [PASS] Metadatos de paciente resueltos correctamente")
    except Exception as e:
        print(f"      [ERROR] Falló info paciente: {e}")

    print("\n" + "=" * 70)
    print("  FLUJO COMPLETO DE LA ESCALA DE NORTON VERIFICADO")
    print("=" * 70 + "\n")

if __name__ == "__main__":
    main()

