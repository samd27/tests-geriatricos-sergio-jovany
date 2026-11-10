"""Evaluación de Seguridad de Endpoints REST (OWASP API Security Top 10)
Target: http://localhost:8011 (ms-maltrato)
"""

import json
import time
import urllib.request
import urllib.error
import sys

TARGET_URL = "http://localhost:8011"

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
            return response.status, dict(response.headers), response.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode("utf-8")
    except Exception as e:
        return 0, {}, str(e)

def run_tests():
    print("=" * 70)
    print(" EVALUACION DE SEGURIDAD API REST MALTRATO (OWASP TOP 10)")
    print(f" Target: {TARGET_URL}")
    print("=" * 70)

    # 1. API2: Broken Authentication - Sin credenciales
    status_no_auth, _, _ = request_http(f"{TARGET_URL}/api/maltrato/paciente/P-001/historial")
    passed_auth = (status_no_auth == 401)
    print_result("API2:2023", "Rechazo de peticiones sin autenticación Bearer", passed_auth,
                 f"HTTP Status: {status_no_auth} (Esperado: 401 Unauthorized)")

    # 2. Token manipulado o firma corrupta
    status_bad_token, _, _ = request_http(
        f"{TARGET_URL}/api/maltrato/paciente/P-001/historial",
        headers={"Authorization": "Bearer eyJhbGciOiJFUzI1NiJ9.invalid.signature"}
    )
    passed_bad = (status_bad_token == 401)
    print_result("API2:2023", "Rechazo de token con firma inválida o manipulada", passed_bad,
                 f"HTTP Status: {status_bad_token} (Esperado: 401 Unauthorized)")

    # 3. API8: Security Misconfiguration - Actuator seguro
    status_actuator, _, _ = request_http(f"{TARGET_URL}/actuator/env")
    passed_actuator = (status_actuator in (401, 404))
    print_result("API8:2023", "Endpoints sensibles de Actuator (/env, /beans) bloqueados", passed_actuator,
                 f"HTTP Status: {status_actuator} (Esperado: 401 o 404)")

    # Health check abierto para orquestadores
    status_health, _, _ = request_http(f"{TARGET_URL}/actuator/health")
    passed_health = (status_health in (200, 503))
    print_result("API8:2023", "Endpoint de salud (/actuator/health) accesible para Docker/K8s", passed_health,
                 f"HTTP Status: {status_health} (Esperado: 200 o 503)")

if __name__ == "__main__":
    run_tests()

