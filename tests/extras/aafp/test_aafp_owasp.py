"""Evaluación de Seguridad de Endpoints REST (OWASP API Security Top 10 - 2023)
Target: http://localhost:8016 (ms-aafp)
Instrumento Clínico: Herramienta de Evaluación de Necesidades Sociales AAFP (The EveryONE Project)
"""

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

TARGET_URL = os.getenv("MS_BASE", "http://localhost:8016")

sys.path.insert(0, str(Path(__file__).parent))
import probar_flujo_aafp


def print_result(api_id, name, passed, details):
    icon = "[PASS]" if passed else "[FAIL]"
    print(f"{icon} {api_id}: {name}")
    print(f"       Detalles: {details}")


def request_http(url, method="GET", headers=None, data=None):
    req_headers = dict(headers or {})
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        req_headers["Content-Type"] = "application/json"

    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            headers_lower = {k.lower(): v for k, v in response.headers.items()}
            return response.status, headers_lower, response.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        headers_lower = {k.lower(): v for k, v in e.headers.items()}
        return e.code, headers_lower, e.read().decode("utf-8")
    except Exception as e:
        return 0, {}, str(e)


def run_tests():
    print("=" * 74)
    print(" EVALUACIÓN DE SEGURIDAD API REST: AAFP (OWASP API SECURITY TOP 10)")
    print(f" Target: {TARGET_URL}")
    print("=" * 74)

    token_geriatra = probar_flujo_aafp.obtener_token("G-010", "P-001")
    token_paciente = probar_flujo_aafp.obtener_token("P-001", "P-001")

    total_pass = 0
    total_checks = 0

    # API1:2023 - BOLA: paciente P-001 intenta leer historial de P-002
    total_checks += 1
    status, _, _ = request_http(
        f"{TARGET_URL}/api/aafp/paciente/P-002/historial",
        headers={"Authorization": f"Bearer {token_paciente}"},
    )
    passed = status in (401, 403)
    print_result("API1:2023", "BOLA - Bloqueo de acceso cruzado entre pacientes", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API2:2023 - Broken Authentication: petición anónima
    total_checks += 1
    status, _, _ = request_http(f"{TARGET_URL}/api/aafp/paciente/P-001/historial")
    passed = status == 401
    print_result("API2:2023", "Broken Authentication - Token requerido", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API2:2023 - Broken Authentication: token falsificado
    total_checks += 1
    status, _, _ = request_http(
        f"{TARGET_URL}/api/aafp/paciente/P-001/historial",
        headers={"Authorization": "Bearer token_falsificado_invalido_aafp"},
    )
    passed = status == 401
    print_result("API2:2023", "Broken Authentication - Rechazo de token inválido", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API3:2023 - Input Validation: payload con paciente vacío
    total_checks += 1
    payload_invalido = {
        "idPaciente": "",
        "idGeriatra": "G-010",
        "respuestas": {"P1": 1}
    }
    status, _, _ = request_http(
        f"{TARGET_URL}/api/aafp/preview",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra}"},
        data=payload_invalido,
    )
    passed = status in (400, 422)
    print_result("API3:2023", "Input Validation - Rechazo de idPaciente vacío", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API4:2023 - Unrestricted Resource Consumption: Paginación excesiva acotada a MAX_PAGE_SIZE = 100
    total_checks += 1
    status, _, body = request_http(
        f"{TARGET_URL}/api/aafp/paciente/P-001/historial?size=1000",
        headers={"Authorization": f"Bearer {token_geriatra}"},
    )
    passed = False
    if status == 200:
        items = json.loads(body)
        passed = len(items) <= 100
    print_result("API4:2023", "Resource Consumption - Límite estricto de paginación", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API5:2023 - Broken Function Level Authorization: Paciente intentando crear evaluación
    total_checks += 1
    status, _, _ = request_http(
        f"{TARGET_URL}/api/aafp/preview",
        method="POST",
        headers={"Authorization": f"Bearer {token_paciente}"},
        data={"idPaciente": "P-001", "idGeriatra": "G-010", "respuestas": {"P1": 1}},
    )
    passed = status in (401, 403)
    print_result("API5:2023", "BFLA - Paciente no puede registrar ni previsualizar evaluaciones", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    print("\n" + "=" * 74)
    print(f" RESUMEN DE PRUEBAS OWASP: {total_pass} de {total_checks} superadas exitosamente.")
    print("=" * 74 + "\n")
    assert total_pass == total_checks, "Una o más verificaciones de seguridad fallaron"


if __name__ == "__main__":
    run_tests()
