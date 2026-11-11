"""Evaluación de Seguridad de Endpoints REST (OWASP API Security Top 10 - 2023)
Target: http://localhost:8013 (ms-frail)
Instrumento Clínico: Escala FRAIL (Detección de fragilidad en la persona mayor - INGER Anexo 10)
"""

import json
import time
import urllib.request
import urllib.error
import sys
import os

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

TARGET_URL = os.getenv("MS_BASE", "http://localhost:8013")

def print_result(api_id, name, passed, details):
    icon = "[PASS]" if passed else "[FAIL]"
    print(f"{icon} {api_id}: {name}")
    print(f"       Detalles: {details}")

def request_http(url, method="GET", headers=None, data=None):
    if headers is None:
        headers = {}
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"

    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            headers_lower = {k.lower(): v for k, v in response.headers.items()}
            return response.status, headers_lower, response.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        headers_lower = {k.lower(): v for k, v in e.headers.items()}
        return e.code, headers_lower, e.read().decode("utf-8")
    except Exception as e:
        return 0, {}, str(e)

def run_tests():
    print("=" * 70)
    print(" EVALUACIÓN DE SEGURIDAD API REST: ESCALA FRAIL (OWASP API SECURITY TOP 10)")
    print(f" Target: {TARGET_URL}")
    print("=" * 70)

    import probar_flujo_frail
    try:
        token_geriatra = probar_flujo_frail.obtener_token()
    except Exception as e:
        print(f"Error obteniendo token: {e}")
        token_geriatra = "mock-token-geriatra"

    # 5 Criterios de la Escala FRAIL
    respuestas_validas = [
        {"seccion": "FATIGA", "valor": 2},
        {"seccion": "RESISTENCIA", "valor": 1},
        {"seccion": "AEROBICA", "valor": 0},
        {"seccion": "ENFERMEDADES", "valor": 5},
        {"seccion": "PERDIDA_PESO", "valor": 0}
    ]

    total_pass = 0
    total_checks = 0

    # ----------------------------------------------------
    # API2:2023 - Broken Authentication
    # ----------------------------------------------------
    total_checks += 1
    status, _, _ = request_http(f"{TARGET_URL}/api/frail/pacientes/P-001/historial")
    if status == 401:
        print_result("API2:2023", "Broken Authentication - Token requerido", True,
                     f"Petición anónima rechazada con HTTP {status}")
        total_pass += 1
    else:
        print_result("API2:2023", "Broken Authentication - Token requerido", False,
                     f"Se esperaba HTTP 401 pero se obtuvo HTTP {status}")

    total_checks += 1
    status, _, _ = request_http(
        f"{TARGET_URL}/api/frail/pacientes/P-001/historial",
        headers={"Authorization": "Bearer token_falsificado_o_invalido_12345"}
    )
    if status == 401:
        print_result("API2:2023", "Broken Authentication - Rechazo de token inválido", True,
                     f"Token falso rechazado con HTTP {status}")
        total_pass += 1
    else:
        print_result("API2:2023", "Broken Authentication - Rechazo de token inválido", False,
                     f"Se esperaba HTTP 401 pero se obtuvo HTTP {status}")

    # ----------------------------------------------------
    # API4:2023 - Unrestricted Resource Consumption (DoS en paginación)
    # ----------------------------------------------------
    total_checks += 1
    status, _, body = request_http(
        f"{TARGET_URL}/api/frail/pacientes/P-001/historial?page=1&size=9999999",
        headers={"Authorization": f"Bearer {token_geriatra}"}
    )
    if status == 200:
        try:
            items = json.loads(body)
            if len(items) <= 100:
                print_result("API4:2023", "Resource Consumption - Paginación acotada anti-DoS", True,
                             f"Petición size=9999999 limitada a máximo {len(items)} items (MAX_PAGE_SIZE = 100)")
                total_pass += 1
            else:
                print_result("API4:2023", "Resource Consumption - Paginación acotada anti-DoS", False,
                             f"Se retornaron {len(items)} elementos superando el límite seguro")
        except Exception as e:
            print_result("API4:2023", "Resource Consumption - Paginación acotada anti-DoS", False, str(e))
    else:
        print_result("API4:2023", "Resource Consumption - Paginación acotada anti-DoS", False,
                     f"Respuesta inesperada: HTTP {status}")

    # ----------------------------------------------------
    # API8:2023 - Security Misconfiguration (Cabeceras de protección)
    # ----------------------------------------------------
    total_checks += 1
    status, headers_resp, _ = request_http(f"{TARGET_URL}/actuator/health")
    tiene_frame_options = "x-frame-options" in headers_resp and headers_resp["x-frame-options"].upper() in ["DENY", "SAMEORIGIN"]
    tiene_content_type_options = "x-content-type-options" in headers_resp and headers_resp["x-content-type-options"].lower() == "nosniff"

    if tiene_frame_options and tiene_content_type_options:
        print_result("API8:2023", "Security Misconfiguration - Cabeceras de seguridad", True,
                     f"X-Frame-Options: {headers_resp.get('x-frame-options')}, X-Content-Type-Options: {headers_resp.get('x-content-type-options')}")
        total_pass += 1
    else:
        print_result("API8:2023", "Security Misconfiguration - Cabeceras de seguridad", False,
                     f"Faltan cabeceras seguras (X-Frame-Options: {headers_resp.get('x-frame-options')}, X-Content-Type-Options: {headers_resp.get('x-content-type-options')})")

    # ----------------------------------------------------
    # API9:2023 - Improper Inventory Management (Actuator restringido)
    # ----------------------------------------------------
    total_checks += 1
    status_env, _, _ = request_http(f"{TARGET_URL}/actuator/env")
    if status_env in [401, 403, 404]:
        print_result("API9:2023", "Improper Inventory - Endpoints sensibles ocultos", True,
                     f"/actuator/env responde HTTP {status_env} (no expuesto)")
        total_pass += 1
    else:
        print_result("API9:2023", "Improper Inventory - Endpoints sensibles ocultos", False,
                     f"/actuator/env expuesto con HTTP {status_env}")

    # ----------------------------------------------------
    # API3:2023 - Broken Object Property / Input Validation
    # ----------------------------------------------------
    total_checks += 1
    payload_invalido = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-10",
        "edad": 78,
        "respuestas": [
            {"seccion": "FATIGA", "valor": 999} # Fuera de rango
        ]
    }
    status, _, _ = request_http(
        f"{TARGET_URL}/api/frail/preview",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra}"},
        data=payload_invalido
    )
    if status == 400:
        print_result("API3:2023", "Input Validation - Rechazo de datos fuera de rango", True,
                     f"Payload con reactivos incompletos o fuera de rango rechazado con HTTP {status}")
        total_pass += 1
    else:
        print_result("API3:2023", "Input Validation - Rechazo de datos fuera de rango", False,
                     f"Se esperaba HTTP 400 pero se obtuvo HTTP {status}")

    print("\n" + "=" * 70)
    print(f" RESUMEN DE PRUEBAS OWASP: {total_pass}/{total_checks} CONTROLES APROBADOS")
    print("=" * 70)

if __name__ == "__main__":
    run_tests()

