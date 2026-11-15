"""Evaluación de Seguridad de Endpoints REST (OWASP API Security Top 10 - 2023)
Target: http://localhost:8015 (ms-diaz-veiga)
Instrumento Clínico: Inventario de Recursos Sociales en Personas Mayores Díaz-Veiga (INGER Anexo 24)
"""

import json
import os
import sys
import urllib.error
import urllib.request

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

TARGET_URL = os.getenv("MS_BASE", "http://localhost:8015")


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
    print(" EVALUACIÓN DE SEGURIDAD API REST: DÍAZ-VEIGA (OWASP API SECURITY TOP 10)")
    print(f" Target: {TARGET_URL}")
    print("=" * 74)

    import probar_flujo_diaz_veiga
    token_geriatra = probar_flujo_diaz_veiga.obtener_token("G-010", "P-001")
    token_paciente = probar_flujo_diaz_veiga.obtener_token("P-001", "P-001")

    total_pass = 0
    total_checks = 0

    # API1:2023 - BOLA: paciente P-001 intenta leer historial de P-002
    total_checks += 1
    status, _, _ = request_http(
        f"{TARGET_URL}/api/diaz-veiga/pacientes/P-002/historial",
        headers={"Authorization": f"Bearer {token_paciente}"},
    )
    passed = status in (401, 403)
    print_result("API1:2023", "BOLA - Bloqueo de acceso cruzado entre pacientes", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API2:2023 - Broken Authentication: petición anónima
    total_checks += 1
    status, _, _ = request_http(f"{TARGET_URL}/api/diaz-veiga/pacientes/P-001/historial")
    passed = status == 401
    print_result("API2:2023", "Broken Authentication - Token requerido", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API2:2023 - Broken Authentication: token falsificado
    total_checks += 1
    status, _, _ = request_http(
        f"{TARGET_URL}/api/diaz-veiga/pacientes/P-001/historial",
        headers={"Authorization": "Bearer token_falsificado_invalido_diaz_veiga"},
    )
    passed = status == 401
    print_result("API2:2023", "Broken Authentication - Rechazo de token inválido", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API3:2023 - Input Validation: red activa sin subpreguntas obligatorias / apoyo fuera de rango (=3)
    total_checks += 1
    payload_invalido = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-12",
        "edad": 78,
        "respuestas": [
            {"seccion": "P1", "valor": 1},
            {"seccion": "P2", "valor": 2},
            {"seccion": "P3", "valor": 2},
            {"seccion": "P4", "valor": 2},
            {"seccion": "P5", "valor": 2},
            {"seccion": "P6", "valor": 3},  # Tipo de apoyo solo permite 1 o 2 cuando está activo
            {"seccion": "P7", "valor": 3},
        ],
    }
    status, _, _ = request_http(
        f"{TARGET_URL}/api/diaz-veiga/preview",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra}"},
        data=payload_invalido,
    )
    passed = status in (400, 422)
    print_result("API3:2023", "Input Validation - Rechazo de apoyo fuera de rango (1..2)", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API4:2023 - Unrestricted Resource Consumption (DoS en paginación)
    total_checks += 1
    status, _, body = request_http(
        f"{TARGET_URL}/api/diaz-veiga/pacientes/P-001/historial?page=1&size=9999999",
        headers={"Authorization": f"Bearer {token_geriatra}"},
    )
    passed = False
    det = f"HTTP {status}"
    if status == 200:
        items = json.loads(body)
        passed = len(items) <= 100
        det = f"Items retornados={len(items)} (MAX_PAGE_SIZE=100)"
    print_result("API4:2023", "Resource Consumption - Paginación acotada anti-DoS", passed, det)
    if passed:
        total_pass += 1

    # API5:2023 - Broken Function Level Authorization (paciente intenta crear evaluación)
    total_checks += 1
    payload_minimo = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-12",
        "edad": 78,
        "respuestas": [
            {"seccion": "P1", "valor": 2},
            {"seccion": "P2", "valor": 2},
            {"seccion": "P3", "valor": 2},
            {"seccion": "P4", "valor": 2},
        ],
    }
    status, _, _ = request_http(
        f"{TARGET_URL}/api/diaz-veiga/preview",
        method="POST",
        headers={"Authorization": f"Bearer {token_paciente}"},
        data=payload_minimo,
    )
    passed = status in (401, 403)
    print_result("API5:2023", "BFLA - Bloqueo de rol paciente en endpoint clínico POST /preview", passed, f"HTTP {status}")
    if passed:
        total_pass += 1

    # API8:2023 - Security Misconfiguration (Cabeceras OWASP)
    total_checks += 1
    status, headers_resp, _ = request_http(f"{TARGET_URL}/actuator/health")
    frame_ok = headers_resp.get("x-frame-options", "").upper() in ("DENY", "SAMEORIGIN")
    nosniff_ok = headers_resp.get("x-content-type-options", "").lower() == "nosniff"
    passed = frame_ok and nosniff_ok
    print_result(
        "API8:2023",
        "Security Misconfiguration - Cabeceras HTTP de protección",
        passed,
        f"X-Frame-Options={headers_resp.get('x-frame-options')}, X-Content-Type-Options={headers_resp.get('x-content-type-options')}",
    )
    if passed:
        total_pass += 1

    # API9:2023 - Improper Inventory Management (/actuator/env oculto)
    total_checks += 1
    status_env, _, _ = request_http(f"{TARGET_URL}/actuator/env")
    passed = status_env in (401, 403, 404)
    print_result("API9:2023", "Improper Inventory - /actuator/env restringido", passed, f"HTTP {status_env}")
    if passed:
        total_pass += 1

    print("\n" + "=" * 74)
    print(f" RESUMEN OWASP DÍAZ-VEIGA: {total_pass}/{total_checks} CONTROLES APROBADOS")
    print("=" * 74)
    if total_pass != total_checks:
        sys.exit(1)


if __name__ == "__main__":
    run_tests()

