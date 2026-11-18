"""Script de prueba de extremo a extremo para el Inventario de Recursos Sociales
en Personas Mayores Díaz-Veiga (Guía INGER pp. 83 y 120, Anexo 24).
Valida la cadena completa de los 5 endpoints estandarizados:
1. Autenticación con JWT Bearer (ES256).
2. POST /preview (cálculo descriptivo con redes activas e inactivas).
3. POST /enqueue (encola e incluye análisis descriptivo inmediato).
4. GET /track/{operation_id} hasta estado 'done' (folio DV-XXXX y numeroEvaluacion).
5. GET /{idTest} (recuperación fiel del bitmask de 16 reactivos a 3 bits y notas).
6. GET /pacientes/{idPaciente}/historial e /info (puerto :8015).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8015")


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
    print("  VALIDACIÓN E2E: INVENTARIO DE RECURSOS SOCIALES DÍAZ-VEIGA (ANEXO 24)")
    print(f"  Target Microservicio: {MS_BASE}")
    print("=" * 74)

    token = obtener_token()
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}",
    }

    # Caso mixto: Viuda (sin cónyuge), con hijos, sin parientes próximos, con amigos -> 2 redes activas
    payload_test = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-12",
        "edad": 78,
        "observaciones": "Evaluación Díaz-Veiga E2E: viuda con apoyo activo de hijos y amistades.",
        "respuestas": [
            {"seccion": "P1", "valor": 3, "nota": "Viuda desde hace 6 años"},
            {"seccion": "P2", "valor": 1, "nota": "Dos hijos adultos"},
            {"seccion": "P3", "valor": 2, "nota": "Sin parientes cercanos adicionales"},
            {"seccion": "P4", "valor": 1, "nota": "Grupo de amigas de la colonia"},
            {"seccion": "P5", "valor": 0},
            {"seccion": "P6", "valor": 0},
            {"seccion": "P7", "valor": 0},
            {"seccion": "P8", "valor": 3, "nota": "Visita semanal"},
            {"seccion": "P9", "valor": 2, "nota": "Apoyo en traslados y compras"},
            {"seccion": "P10", "valor": 3, "nota": "Muy satisfecha"},
            {"seccion": "P11", "valor": 0},
            {"seccion": "P12", "valor": 0},
            {"seccion": "P13", "valor": 0},
            {"seccion": "P14", "valor": 2, "nota": "Reuniones quincenales"},
            {"seccion": "P15", "valor": 1, "nota": "Escucha y compañía"},
            {"seccion": "P16", "valor": 2, "nota": "Algo satisfecha"},
        ],
    }

    # 1. Endpoint POST /preview
    print("\n[1/5] Probando POST /api/diaz-veiga/preview...")
    req_preview = urllib.request.Request(
        f"{MS_BASE}/api/diaz-veiga/preview",
        data=json.dumps(payload_test).encode(),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req_preview, timeout=10) as resp:
        data_preview = json.loads(resp.read().decode())
        print(f"  -> HTTP {resp.status} OK")
        print(f"  -> Redes activas: {data_preview['resultado']['puntuacionTotal']} / 4")
        print(f"  -> Nivel descriptivo: {data_preview['resultado']['nivelRecursos']}")
        print(f"  -> Interpretación: {data_preview['interpretacion']}")
        assert data_preview["resultado"]["puntuacionTotal"] == 2
        assert data_preview["resultado"]["nivelRecursos"] == "DOS_REDES_ACTIVAS"

    # 2. Endpoint POST /enqueue
    print("\n[2/5] Probando POST /api/diaz-veiga/enqueue...")
    op_id = f"test-diaz-veiga-{int(time.time())}"
    headers_enqueue = dict(headers)
    headers_enqueue["X-Operation-Id"] = op_id

    req_enqueue = urllib.request.Request(
        f"{MS_BASE}/api/diaz-veiga/enqueue",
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
        assert data_enqueue["analisis"]["resultado"]["puntuacionTotal"] == 2

    # 3. Endpoint GET /track/{operation_id}
    print(f"\n[3/5] Rastreando operación con GET /api/diaz-veiga/track/{op_id}...")
    id_test_creado = None
    folio_creado = None
    for intento in range(1, 15):
        time.sleep(1)
        req_track = urllib.request.Request(
            f"{MS_BASE}/api/diaz-veiga/track/{op_id}",
            headers=headers,
            method="GET",
        )
        with urllib.request.urlopen(req_track, timeout=10) as resp:
            data_track = json.loads(resp.read().decode())
            estado_actual = data_track.get("estado") or data_track.get("status")
            print(f"  Intento {intento}: Estado = {estado_actual}")
            if estado_actual == "done":
                id_test_creado = data_track.get("idTest")
                folio_creado = data_track.get("folio")
                num_eval = data_track.get("numeroEvaluacion")
                print(f"  -> Persistido: idTest={id_test_creado}, Folio={folio_creado}, Eval=#{num_eval}")
                assert folio_creado and folio_creado.startswith("DV-")
                break
            if estado_actual == "failed":
                raise RuntimeError(f"Error en procesamiento async: {data_track.get('error')}")

    assert id_test_creado is not None, "La operación no finalizó en 'done' dentro del timeout"

    # 4. Endpoint GET /api/diaz-veiga/{idTest}
    print(f"\n[4/5] Consultando detalle completo con GET /api/diaz-veiga/{id_test_creado}...")
    req_detalle = urllib.request.Request(
        f"{MS_BASE}/api/diaz-veiga/{id_test_creado}",
        headers=headers,
        method="GET",
    )
    with urllib.request.urlopen(req_detalle, timeout=10) as resp:
        data_detalle = json.loads(resp.read().decode())
        respuestas_rec = data_detalle.get("respuestas", [])
        print(f"  -> HTTP {resp.status} OK, Folio: {data_detalle.get('folio')}, Reactivos={len(respuestas_rec)}")
        assert len(respuestas_rec) == 16
        mapa_rec = {r["seccion"]: r["valor"] for r in respuestas_rec}
        assert mapa_rec["ESTADO_CIVIL"] == 3
        assert mapa_rec["HIJOS_FRECUENCIA"] == 3
        assert mapa_rec["HIJOS_APOYO"] == 2
        assert mapa_rec["CONYUGE_FRECUENCIA"] == 0

    # 5. Endpoints GET /pacientes/{idPaciente}/historial e /info
    print("\n[5/5] Consultando historial e info del paciente P-001...")
    req_historial = urllib.request.Request(
        f"{MS_BASE}/api/diaz-veiga/pacientes/P-001/historial",
        headers=headers,
        method="GET",
    )
    with urllib.request.urlopen(req_historial, timeout=10) as resp:
        data_hist = json.loads(resp.read().decode())
        print(f"  -> HTTP {resp.status} OK, evaluaciones={len(data_hist)}")
        assert len(data_hist) >= 1

    req_info = urllib.request.Request(
        f"{MS_BASE}/api/diaz-veiga/pacientes/P-001/info",
        headers=headers,
        method="GET",
    )
    with urllib.request.urlopen(req_info, timeout=10) as resp:
        data_info = json.loads(resp.read().decode())
        print(f"  -> Info Paciente: idLocal={data_info.get('idPacienteLocal')}, totalTests={data_info.get('totalTests')}")

    print("\n" + "=" * 74)
    print("  FLUJO COMPLETO DEL INVENTARIO DÍAZ-VEIGA VALIDADO CON ÉXITO")
    print("=" * 74)


if __name__ == "__main__":
    main()
