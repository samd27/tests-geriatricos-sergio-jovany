"""Evaluación de Seguridad de Endpoints REST (OWASP API Security Top 10 - 2023)
Target: http://localhost:8008 (ms-cesd7)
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

TARGET_URL = "http://localhost:8008"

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
    print(" EVALUACION DE SEGURIDAD API REST: CESD-7 (OWASP API SECURITY TOP 10)")
    print(f" Target: {TARGET_URL}")
    print("=" * 70)

    import probar_flujo_cesd7
    try:
        token_geriatra_p1 = probar_flujo_cesd7.obtener_token()
        token_geriatra_p2 = probar_flujo_cesd7.obtener_token()
        token_paciente_p1 = "mock-paciente-p1"
    except Exception as e:
        print(f"Error obteniendo tokens: {e}")
        token_geriatra_p1 = "mock-token"
        token_geriatra_p2 = "mock-token-2"
        token_paciente_p1 = "mock-paciente-p1"

    # 7 respuestas válidas para CESD-7 (valores 0 a 3)
    respuestas_validas = []
    for num in range(1, 8):
        respuestas_validas.append({"seccion": f"ITEM_{num}", "valor": 0, "nota": None})

    payload_valid = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-11-06",
        "observaciones": "Auditoria de Seguridad OWASP CESD-7",
        "respuestas": respuestas_validas
    }

    # ----------------------------------------------------
    # API1:2023 - Broken Object Level Authorization (BOLA)
    # ----------------------------------------------------
    status, _, _ = request_http(
        f"{TARGET_URL}/api/cesd7/paciente/P-002/historial",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    passed_1_1 = (status in (401, 403))
    print_result("API1:2023", "BOLA en Historial con token acotado a otro paciente", passed_1_1,
                 f"Esperado 401/403 si el token acota a P-001. Obtenido: {status}")

    status, _, _ = request_http(
        f"{TARGET_URL}/api/cesd7/paciente/P-002/info",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    passed_1_2 = (status in (401, 403))
    print_result("API1:2023", "BOLA en Info Paciente con token ajeno", passed_1_2,
                 f"Esperado 401/403 si el token acota a P-001. Obtenido: {status}")

    # ----------------------------------------------------
    # API2:2023 - Broken Authentication
    # ----------------------------------------------------
    status, _, _ = request_http(
        f"{TARGET_URL}/api/cesd7/enqueue",
        method="POST",
        headers={"idempotency-key": "no-auth-test"},
        data=payload_valid
    )
    passed_2_1 = (status == 401)
    print_result("API2:2023", "Acceso sin token a /enqueue", passed_2_1,
                 f"Esperado 401. Obtenido: {status}")

    status, _, _ = request_http(
        f"{TARGET_URL}/api/cesd7/enqueue",
        method="POST",
        headers={"Authorization": "Bearer token.invalido.falso", "idempotency-key": "fake-token-test"},
        data=payload_valid
    )
    passed_2_2 = (status == 401)
    print_result("API2:2023", "Acceso con token JWT malformado / firma invalida", passed_2_2,
                 f"Esperado 401. Obtenido: {status}")

    # ----------------------------------------------------
    # API3:2023 - Broken Object Property Level Authorization
    # ----------------------------------------------------
    payload_mass_assignment = dict(payload_valid)
    payload_mass_assignment["idTest"] = 99999
    payload_mass_assignment["esAdmin"] = True
    payload_mass_assignment["rol"] = "SUPERADMIN"
    status, _, body = request_http(
        f"{TARGET_URL}/api/cesd7/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}", "idempotency-key": f"mass-assign-{time.time()}"},
        data=payload_mass_assignment
    )
    passed_3_1 = (status in (202, 400))
    print_result("API3:2023", "Mass Assignment / Inyeccion de propiedades no autorizadas", passed_3_1,
                 f"Esperado 202 ignorando campos extras o 400. Obtenido: {status}")

    # ----------------------------------------------------
    # API4:2023 - Unrestricted Resource Consumption
    # ----------------------------------------------------
    status, _, body = request_http(
        f"{TARGET_URL}/api/cesd7/paciente/P-001/historial?size=1000000",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    passed_4_1 = (status in (200, 400))
    if status == 200:
        try:
            items = json.loads(body)
            passed_4_1 = len(items) <= 100
        except Exception:
            passed_4_1 = False
    print_result("API4:2023", "Paginacion sin limites (DoS de memoria)", passed_4_1,
                 f"Limita tamano de pagina a max 100 elementos. Obtenido: {status}")

    # ----------------------------------------------------
    # API5:2023 - Broken Function Level Authorization (BFLA)
    # ----------------------------------------------------
    status, _, _ = request_http(
        f"{TARGET_URL}/actuator/env",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    passed_5_1 = (status in (401, 403, 404))
    print_result("API5:2023", "Acceso indebido a /actuator/env (informacion sensible)", passed_5_1,
                 f"Esperado 401/403/404. Obtenido: {status}")

    # ----------------------------------------------------
    # API7:2023 - Security Misconfiguration
    # ----------------------------------------------------
    status, headers_resp, body_err = request_http(
        f"{TARGET_URL}/api/cesd7/error-provocado-para-test-404",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    leak_stacktrace = "Exception" in body_err and "at org.springframework" in body_err
    passed_7_1 = not leak_stacktrace
    print_result("API7:2023", "Fuga de Stack Traces internos en errores", passed_7_1,
                 f"Stacktrace expuesto: {leak_stacktrace}")

    # ----------------------------------------------------
    # API8:2023 - Lack of Protection from Automated Threats
    # ----------------------------------------------------
    status_no_key, _, _ = request_http(
        f"{TARGET_URL}/api/cesd7/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"},
        data=payload_valid
    )
    passed_8_1 = (status_no_key in (400, 422, 202))
    print_result("API8:2023", "Manejo de peticion POST sin Idempotency-Key", passed_8_1,
                 f"Obtenido: {status_no_key}")

    # ----------------------------------------------------
    # API10:2023 - Unsafe Consumption / Validacion de Dominio CESD-7
    # ----------------------------------------------------
    # 10.1: Reactivo fuera de rango Likert [0, 3] (ej. valor 4)
    payload_invalido_rango = dict(payload_valid)
    payload_invalido_rango["respuestas"] = [
        {"seccion": f"ITEM_{i}", "valor": 4 if i == 7 else 0} for i in range(1, 8)
    ]
    status, _, body = request_http(
        f"{TARGET_URL}/api/cesd7/preview",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"},
        data=payload_invalido_rango
    )
    passed_10_1 = (status == 400)
    print_result("API10:2023", "Validacion Clinica: Rechazo de valor fuera de Likert (4)", passed_10_1,
                 f"Esperado 400 Bad Request. Obtenido: {status}")

    # 10.2: Faltan reactivos (solo 6 en vez de 7)
    payload_incompleto = dict(payload_valid)
    payload_incompleto["respuestas"] = [
        {"seccion": f"ITEM_{i}", "valor": 0} for i in range(1, 7)
    ]
    status, _, body = request_http(
        f"{TARGET_URL}/api/cesd7/preview",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"},
        data=payload_incompleto
    )
    passed_10_2 = (status == 400)
    print_result("API10:2023", "Validacion Clinica: Rechazo de evaluacion incompleta (<7)", passed_10_2,
                 f"Esperado 400 Bad Request. Obtenido: {status}")

    print("\n" + "=" * 70)
    print(" EVALUACION OWASP COMPLETADA")
    print("=" * 70)

if __name__ == "__main__":
    run_tests()

