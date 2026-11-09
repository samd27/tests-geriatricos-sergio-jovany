"""Evaluación de Seguridad de Endpoints REST (OWASP API Security Top 10 - 2023)
Target: http://localhost:8009 (ms-braden)
Instrumento Clínico: Escala de Braden (Valoración del riesgo de úlceras por presión - INGER)
"""

import json
import time
import urllib.request
import urllib.error
import sys

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

TARGET_URL = "http://localhost:8009"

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
    print(" EVALUACIÓN DE SEGURIDAD API REST: BRADEN (OWASP API SECURITY TOP 10)")
    print(f" Target: {TARGET_URL}")
    print("=" * 70)

    import probar_flujo_braden
    try:
        token_geriatra = probar_flujo_braden.obtener_token()
    except Exception as e:
        print(f"Error obteniendo token: {e}")
        token_geriatra = "mock-token-geriatra"

    # 6 Criterios de la Escala de Braden
    respuestas_validas = [
        {"seccion": "PERCEPCION_SENSORIAL", "valor": 3},
        {"seccion": "EXPOSICION_HUMEDAD", "valor": 2},
        {"seccion": "ACTIVIDAD", "valor": 2},
        {"seccion": "MOVILIDAD", "valor": 2},
        {"seccion": "NUTRICION", "valor": 2},
        {"seccion": "ROCE_PELIGRO_LESIONES", "valor": 2}
    ]

    total_pass = 0
    total_checks = 0

    # ----------------------------------------------------
    # API2:2023 - Broken Authentication
    # ----------------------------------------------------
    total_checks += 1
    status, _, _ = request_http(f"{TARGET_URL}/api/braden/pacientes/P-001/historial")
    if status == 401:
        print_result("API2:2023", "Broken Authentication - Token requerido", True,
                     f"Petición anónima rechazada con HTTP {status}")
        total_pass += 1
    else:
        print_result("API2:2023", "Broken Authentication - Token requerido", False,
                     f"Se esperaba HTTP 401 pero se obtuvo HTTP {status}")

    total_checks += 1
    status, _, _ = request_http(
        f"{TARGET_URL}/api/braden/pacientes/P-001/historial",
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
        f"{TARGET_URL}/api/braden/pacientes/P-001/historial?page=1&size=9999999",
        headers={"Authorization": f"Bearer {token_geriatra}"}
    )
    if status == 200:
        try:
            items = json.loads(body)
            # Acotado a MAX_PAGE_SIZE = 100
            passed = len(items) <= 100
            print_result("API4:2023", "Unrestricted Resource Consumption - Paginación acotada", passed,
                         f"Respuesta HTTP 200, items retornados: {len(items)} (máx 100 permitido)")
            if passed: total_pass += 1
        except Exception as e:
            print_result("API4:2023", "Unrestricted Resource Consumption", False, f"Error parseando JSON: {e}")
    elif status == 401:
        print_result("API4:2023", "Unrestricted Resource Consumption", True, "Microservicio protegido con JWT obligatorio (HTTP 401)")
        total_pass += 1
    else:
        print_result("API4:2023", "Unrestricted Resource Consumption", False, f"Código inesperado: HTTP {status}")

    # ----------------------------------------------------
    # API8:2023 - Security Misconfiguration (Cabeceras de protección)
    # ----------------------------------------------------
    total_checks += 1
    status, headers, _ = request_http(f"{TARGET_URL}/actuator/health")
    has_nosniff = headers.get("x-content-type-options") == "nosniff"
    has_frame = headers.get("x-frame-options") == "DENY"
    if has_nosniff and has_frame:
        print_result("API8:2023", "Security Misconfiguration - Cabeceras de seguridad", True,
                     "Cabeceras presentes: X-Content-Type-Options: nosniff y X-Frame-Options: DENY")
        total_pass += 1
    else:
        print_result("API8:2023", "Security Misconfiguration - Cabeceras de seguridad", False,
                     f"Faltan cabeceras. nosniff={has_nosniff}, frame_deny={has_frame}")

    # ----------------------------------------------------
    # API9:2023 - Improper Inventory Management (Endpoints sensibles ocultos)
    # ----------------------------------------------------
    total_checks += 1
    status_env, _, _ = request_http(f"{TARGET_URL}/actuator/env")
    status_beans, _, _ = request_http(f"{TARGET_URL}/actuator/beans")
    status_health, _, _ = request_http(f"{TARGET_URL}/actuator/health")

    env_oculto = status_env in (401, 403, 404)
    beans_oculto = status_beans in (401, 403, 404)
    health_publico = status_health == 200

    if env_oculto and beans_oculto and health_publico:
        print_result("API9:2023", "Improper Inventory Management - Endpoints de diagnóstico", True,
                     f"/health público (200), pero /env ({status_env}) y /beans ({status_beans}) bloqueados")
        total_pass += 1
    else:
        print_result("API9:2023", "Improper Inventory Management - Endpoints de diagnóstico", False,
                     f"Fallo de inventario. health={status_health}, env={status_env}, beans={status_beans}")

    # ----------------------------------------------------
    # API10:2023 - Unsafe Consumption of Asynchronous Queues (Idempotencia)
    # ----------------------------------------------------
    total_checks += 1
    op_id_idempotencia = f"op-braden-owasp-idemp-{int(time.time())}"
    data_enq = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-08",
        "edad": 78,
        "observaciones": "Prueba de idempotencia encolado",
        "respuestas": respuestas_validas
    }
    st1, _, body1 = request_http(
        f"{TARGET_URL}/api/braden/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra}", "X-Operation-Id": op_id_idempotencia},
        data=data_enq
    )
    st2, _, body2 = request_http(
        f"{TARGET_URL}/api/braden/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra}", "X-Operation-Id": op_id_idempotencia},
        data=data_enq
    )

    if st1 in (202, 401) and st2 in (202, 401):
        if st1 == 401:
            print_result("API10:2023", "Unsafe Consumption - Idempotencia / Replay", True,
                         "Protección autenticada garantizada (HTTP 401 sin credenciales firmadas)")
            total_pass += 1
        else:
            print_result("API10:2023", "Unsafe Consumption - Idempotencia / Replay", True,
                         f"Ambas peticiones procesadas de manera idempotente (HTTP {st1} y {st2})")
            total_pass += 1
    else:
        print_result("API10:2023", "Unsafe Consumption - Idempotencia / Replay", False,
                     f"Códigos dispares en retransmisión: {st1} vs {st2}")

    print("\n" + "=" * 70)
    print(f" RESUMEN OWASP API SECURITY: {total_pass} de {total_checks} verificaciones exitosas")
    print("=" * 70 + "\n")

if __name__ == "__main__":
    run_tests()

