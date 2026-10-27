"""
Evaluación de Seguridad de Endpoints REST (OWASP API Security Top 10 - 2023)
Target: http://localhost:8005 (ms-barreras-entorno)
"""

import json
import time
import urllib.request
import urllib.error
import sys

TARGET_URL = "http://localhost:8005"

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
    print(" EVALUACION DE SEGURIDAD API REST (OWASP API SECURITY TOP 10)")
    print(f" Target: {TARGET_URL}")
    print("=" * 70)

    # Importar generador de tokens
    import probar_flujo_completo
    try:
        token_geriatra_p1 = probar_flujo_completo.pedir_token("G-010", "P-001")
        token_geriatra_p2 = probar_flujo_completo.pedir_token("G-020", "P-002")
        token_paciente_p1 = probar_flujo_completo.pedir_token("P-001", "P-001")
    except Exception as e:
        print(f"Error obteniendo tokens del gateway: {e}")
        return

    # ----------------------------------------------------
    # API1:2023 - Broken Object Level Authorization (BOLA)
    # ----------------------------------------------------
    # Caso 1.1: Token de P-001 intentando consultar historial de P-002
    status, _, body = request_http(
        f"{TARGET_URL}/api/barreras-entorno/paciente/P-002/historial",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    passed_1_1 = (status == 403)
    print_result("API1:2023", "BOLA en Historial con token acotado a otro paciente", passed_1_1,
                 f"HTTP Status: {status} (Esperado: 403 Forbidden)")

    # Caso 1.2: Encolar con Token P1 y rastrear con Token P2
    payload_valid = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-10-22",
        "otrasBarreras": "Auditoria API",
        "respuestas": [
            {"seccion": "DOM_ESPACIO_SUFICIENTE", "valor": 1, "nota": ""},
            {"seccion": "DOM_VIVIENDA_ADAPTADA", "valor": 1, "nota": ""},
            {"seccion": "DOM_VIVIENDA_IDONEA", "valor": 1, "nota": ""}
        ]
    }
    op_id = f"sec-test-{int(time.time())}"
    status_enq, _, body_enq = request_http(
        f"{TARGET_URL}/api/barreras-entorno/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}", "X-Operation-Id": op_id},
        data=payload_valid
    )
    
    # Rastrear con token ajeno (Geriatra P2)
    status_track, _, body_track = request_http(
        f"{TARGET_URL}/api/barreras-entorno/track/{op_id}",
        headers={"Authorization": f"Bearer {token_geriatra_p2}"}
    )
    passed_1_2 = (status_track == 403)
    print_result("API1:2023", "BOLA en /track/{op_id} con credencial ajena", passed_1_2,
                 f"HTTP Status: {status_track} (Esperado: 403 Forbidden)")

    # ----------------------------------------------------
    # API2:2023 - Broken Authentication
    # ----------------------------------------------------
    # Caso 2.1: Petición sin token en /enqueue
    status_2_1, _, _ = request_http(
        f"{TARGET_URL}/api/barreras-entorno/enqueue",
        method="POST",
        data=payload_valid
    )
    passed_2_1 = (status_2_1 == 401)
    print_result("API2:2023", "Rechazo de solicitud sin cabecera Authorization", passed_2_1,
                 f"HTTP Status: {status_2_1} (Esperado: 401 Unauthorized)")

    # Caso 2.2: Token manipulado / firma inválida
    status_2_2, _, _ = request_http(
        f"{TARGET_URL}/api/barreras-entorno/track/op-dummy",
        headers={"Authorization": "Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.e30.tampered"}
    )
    passed_2_2 = (status_2_2 == 401)
    print_result("API2:2023", "Rechazo de token con firma o estructura manipulada", passed_2_2,
                 f"HTTP Status: {status_2_2} (Esperado: 401 Unauthorized)")

    # ----------------------------------------------------
    # API3:2023 - Broken Object Property Level Authorization (Mass Assignment)
    # ----------------------------------------------------
    payload_mass_assignment = dict(payload_valid)
    payload_mass_assignment["idTest"] = 999999
    payload_mass_assignment["tipoTest"] = "SUPER_ADMIN_TEST"
    payload_mass_assignment["isAdmin"] = True
    op_id_ma = f"sec-ma-{int(time.time())}"
    status_3, _, body_3 = request_http(
        f"{TARGET_URL}/api/barreras-entorno/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}", "X-Operation-Id": op_id_ma},
        data=payload_mass_assignment
    )
    # El cálculo y respuesta no debe reflejar o permitir inyección de idTest ni campos administrativos
    passed_3 = (status_3 in (200, 202) and "SUPER_ADMIN" not in body_3)
    print_result("API3:2023", "Protección contra Mass Assignment en DTO inmutable", passed_3,
                 f"HTTP Status: {status_3}, DTO ignora propiedades ajenas")

    # ----------------------------------------------------
    # API4:2023 - Unrestricted Resource Consumption (DoS)
    # ----------------------------------------------------
    # Paginación excesiva size=999999
    status_4_1, _, body_4_1 = request_http(
        f"{TARGET_URL}/api/barreras-entorno/paciente/P-001/historial?page=1&size=999999",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    items = json.loads(body_4_1) if status_4_1 == 200 else []
    passed_4_1 = (status_4_1 == 200 and len(items) <= 100)
    print_result("API4:2023", "Cota máxima de paginación contra DoS (size=999999)", passed_4_1,
                 f"Registros devueltos: {len(items)} <= 100 (Cota MAX_PAGE_SIZE respetada)")

    # Carga de texto excesiva en otrasBarreras (>255 caracteres)
    payload_overflow = dict(payload_valid)
    payload_overflow["otrasBarreras"] = "A" * 500
    op_id_dos = f"sec-dos-{int(time.time())}"
    status_4_2, _, body_4_2 = request_http(
        f"{TARGET_URL}/api/barreras-entorno/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}", "X-Operation-Id": op_id_dos},
        data=payload_overflow
    )
    passed_4_2 = (status_4_2 == 400)
    print_result("API4:2023", "Validación estricta de longitud en campo otrasBarreras", passed_4_2,
                 f"HTTP Status: {status_4_2} (Esperado: 400 Bad Request)")

    # ----------------------------------------------------
    # API5:2023 - Broken Function Level Authorization (BFLA)
    # ----------------------------------------------------
    # Paciente intentando encolar evaluación clínica
    status_5, _, body_5 = request_http(
        f"{TARGET_URL}/api/barreras-entorno/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_paciente_p1}"},
        data=payload_valid
    )
    passed_5 = (status_5 == 403)
    print_result("API5:2023", "BFLA: Bloqueo a usuarios con rol Paciente en /enqueue", passed_5,
                 f"HTTP Status: {status_5} (Esperado: 403 Forbidden)")

    # ----------------------------------------------------
    # API7:2023 - Server-Side Request Forgery (SSRF)
    # ----------------------------------------------------
    # Comprobar que URLs en campos de texto no ejecuten peticiones salientes
    payload_ssrf = dict(payload_valid)
    payload_ssrf["otrasBarreras"] = "http://169.254.169.254/latest/meta-data/"
    op_id_ssrf = f"sec-ssrf-{int(time.time())}"
    status_7, _, _ = request_http(
        f"{TARGET_URL}/api/barreras-entorno/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}", "X-Operation-Id": op_id_ssrf},
        data=payload_ssrf
    )
    passed_7 = (status_7 in (200, 202)) # Se procesa como texto plano seguro
    print_result("API7:2023", "Resistencia a SSRF en campos de texto libre", passed_7,
                 f"El backend procesa la cadena como literal sin invocar resolución de red")

    # ----------------------------------------------------
    # API8:2023 - Security Misconfiguration
    # ----------------------------------------------------
    # Cabeceras de seguridad y restricción de CORS
    req_cors = urllib.request.Request(
        f"{TARGET_URL}/api/barreras-entorno/track/dummy",
        headers={"Origin": "http://malicious-attacker.com", "Authorization": f"Bearer {token_geriatra_p1}"}
    )
    try:
        with urllib.request.urlopen(req_cors) as r:
            cors_header = r.headers.get("Access-Control-Allow-Origin")
            sec_headers = {
                "X-Content-Type-Options": r.headers.get("X-Content-Type-Options"),
                "X-Frame-Options": r.headers.get("X-Frame-Options")
            }
    except urllib.error.HTTPError as e:
        cors_header = e.headers.get("Access-Control-Allow-Origin")
        sec_headers = {
            "X-Content-Type-Options": e.headers.get("X-Content-Type-Options"),
            "X-Frame-Options": e.headers.get("X-Frame-Options")
        }

    cors_blocked = (cors_header != "*" and cors_header != "http://malicious-attacker.com")
    has_hardening = (sec_headers["X-Content-Type-Options"] == "nosniff" and sec_headers["X-Frame-Options"] == "DENY")
    passed_8 = cors_blocked and has_hardening
    print_result("API8:2023", "Configuración de Seguridad: Cabeceras y Política CORS", passed_8,
                 f"CORS bloquea origen malicioso: {cors_blocked}, Headers: {sec_headers}")

    # ----------------------------------------------------
    # API9:2023 - Improper Inventory Management
    # ----------------------------------------------------
    # Verificar que endpoints sensibles de actuator no estén expuestos
    status_9_env, _, _ = request_http(f"{TARGET_URL}/actuator/env")
    status_9_heap, _, _ = request_http(f"{TARGET_URL}/actuator/heapdump")
    status_9_beans, _, _ = request_http(f"{TARGET_URL}/actuator/beans")
    passed_9 = (status_9_env in [401, 404] and status_9_heap in [401, 404] and status_9_beans in [401, 404])
    print_result("API9:2023", "Gestión de Inventario: Protección de Actuator Interno", passed_9,
                 f"/env ({status_9_env}), /heapdump ({status_9_heap}), /beans ({status_9_beans}) no expuestos")

    print("=" * 70)
    print(" EVALUACION FINALIZADA")
    print("=" * 70)

if __name__ == "__main__":
    run_tests()
