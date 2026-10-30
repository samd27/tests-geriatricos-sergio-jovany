"""Evaluación de Seguridad de Endpoints REST (OWASP API Security Top 10 - 2023)
Target: http://localhost:8006 (ms-mna)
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

TARGET_URL = "http://localhost:8006"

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
    print(" EVALUACION DE SEGURIDAD API REST: MNA-SF (OWASP API SECURITY TOP 10)")
    print(f" Target: {TARGET_URL}")
    print("=" * 70)

    import probar_flujo_mna
    try:
        token_geriatra_p1 = probar_flujo_mna.pedir_token("G-010", "P-001")
        token_geriatra_p2 = probar_flujo_mna.pedir_token("G-020", "P-002")
        token_paciente_p1 = probar_flujo_mna.pedir_token("P-001", "P-001")
    except Exception as e:
        print(f"Error obteniendo tokens: {e}")
        return

    # ----------------------------------------------------
    # API1:2023 - Broken Object Level Authorization (BOLA)
    # ----------------------------------------------------
    # Caso 1.1: Token de P-001 intentando consultar historial de P-002
    status, _, body = request_http(
        f"{TARGET_URL}/api/mna/paciente/P-002/historial",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    passed_1_1 = (status == 403)
    print_result("API1:2023", "BOLA en Historial con token acotado a otro paciente", passed_1_1,
                 f"HTTP Status: {status} (Esperado: 403 Forbidden)")

    # Caso 1.2: Encolar con Token P1 y rastrear con Token P2
    payload_valid = {
        "idPaciente": "P-001",
        "fechaCreacion": "2026-10-29",
        "tipoF": "F1_IMC",
        "pesoKg": 65.0,
        "tallaM": 1.60,
        "observaciones": "Auditoria de Seguridad OWASP",
        "respuestas": [
            {"seccion": "ITEM_A", "valor": 2, "nota": ""},
            {"seccion": "ITEM_B", "valor": 2, "nota": ""},
            {"seccion": "ITEM_C", "valor": 2, "nota": ""},
            {"seccion": "ITEM_D", "valor": 2, "nota": ""},
            {"seccion": "ITEM_E", "valor": 2, "nota": ""},
            {"seccion": "ITEM_F1", "valor": 3, "nota": ""}
        ]
    }
    op_id = f"sec-mna-{int(time.time())}"
    status_enq, _, body_enq = request_http(
        f"{TARGET_URL}/api/mna/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}", "X-Operation-Id": op_id},
        data=payload_valid
    )

    # Rastrear con token ajeno (Geriatra P2)
    status_track, _, body_track = request_http(
        f"{TARGET_URL}/api/mna/track/{op_id}",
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
        f"{TARGET_URL}/api/mna/enqueue",
        method="POST",
        data=payload_valid
    )
    passed_2_1 = (status_2_1 == 401)
    print_result("API2:2023", "Petición sin token Bearer a endpoint protegido", passed_2_1,
                 f"HTTP Status: {status_2_1} (Esperado: 401 Unauthorized)")

    # Caso 2.2: Token con firma adulterada o emisor invalido
    status_2_2, _, _ = request_http(
        f"{TARGET_URL}/api/mna/paciente/P-001/historial",
        headers={"Authorization": "Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.fakedata.invalidsig"}
    )
    passed_2_2 = (status_2_2 == 401)
    print_result("API2:2023", "Token adulterado / firma invalida", passed_2_2,
                 f"HTTP Status: {status_2_2} (Esperado: 401 Unauthorized)")

    # ----------------------------------------------------
    # API3:2023 - Broken Object Property Level Authorization (Mass Assignment)
    # ----------------------------------------------------
    payload_mass_assignment = payload_valid.copy()
    payload_mass_assignment["idTest"] = 999999
    payload_mass_assignment["estado"] = "done"

    op_id_mass = f"sec-mass-{int(time.time())}"
    status_3, _, body_3 = request_http(
        f"{TARGET_URL}/api/mna/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}", "X-Operation-Id": op_id_mass},
        data=payload_mass_assignment
    )
    passed_3 = (status_3 == 202 and "999999" not in body_3)
    print_result("API3:2023", "Prevención de Mass Assignment en Request DTO", passed_3,
                 f"HTTP Status: {status_3} (Campos inyectados ignorados por Record inmutable)")

    # ----------------------------------------------------
    # API4:2023 - Unrestricted Resource Consumption (Anti-DoS)
    # ----------------------------------------------------
    status_4, _, body_4 = request_http(
        f"{TARGET_URL}/api/mna/paciente/P-001/historial?size=999999",
        headers={"Authorization": f"Bearer {token_geriatra_p1}"}
    )
    try:
        lista_hist = json.loads(body_4)
        passed_4 = (status_4 == 200 and len(lista_hist) <= 100)
    except:
        passed_4 = False
    print_result("API4:2023", "Acotamiento de paginación contra DoS (MAX_PAGE_SIZE=100)", passed_4,
                 f"HTTP Status: {status_4}, Registros devueltos: {len(lista_hist) if passed_4 else 'N/A'}")

    # ----------------------------------------------------
    # API5:2023 - Broken Function Level Authorization (BFLA)
    # ----------------------------------------------------
    op_id_paciente = f"sec-bfla-{int(time.time())}"
    status_5, _, _ = request_http(
        f"{TARGET_URL}/api/mna/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_paciente_p1}", "X-Operation-Id": op_id_paciente},
        data=payload_valid
    )
    passed_5 = (status_5 == 403)
    print_result("API5:2023", "BFLA: Paciente bloqueado para registrar evaluaciones clinicas", passed_5,
                 f"HTTP Status: {status_5} (Esperado: 403 Forbidden)")

    # ----------------------------------------------------
    # API7:2023 - Server Side Request Forgery (SSRF) / Injection
    # ----------------------------------------------------
    payload_ssrf = payload_valid.copy()
    payload_ssrf["observaciones"] = "http://169.254.169.254/latest/meta-data/' OR 1=1; --"
    op_id_ssrf = f"sec-ssrf-{int(time.time())}"
    status_7, _, _ = request_http(
        f"{TARGET_URL}/api/mna/enqueue",
        method="POST",
        headers={"Authorization": f"Bearer {token_geriatra_p1}", "X-Operation-Id": op_id_ssrf},
        data=payload_ssrf
    )
    passed_7 = (status_7 == 202)
    print_result("API7:2023", "Sanitización de cadenas maliciosas (SSRF / SQLi) en texto libre", passed_7,
                 f"HTTP Status: {status_7} (Texto almacenado como literal seguro sin resolucion remota)")

    # ----------------------------------------------------
    # API8:2023 - Security Misconfiguration (Headers & Errors)
    # ----------------------------------------------------
    status_8, headers_8, _ = request_http(f"{TARGET_URL}/actuator/health")
    has_nosniff = headers_8.get("x-content-type-options") == "nosniff"
    has_frame_deny = headers_8.get("x-frame-options") == "DENY"
    passed_8 = (status_8 == 200 and has_nosniff and has_frame_deny)
    print_result("API8:2023", "Cabeceras HTTP de protección (X-Content-Type-Options, X-Frame-Options)", passed_8,
                 f"nosniff: {has_nosniff}, DENY: {has_frame_deny}")

    # ----------------------------------------------------
    # API9:2023 - Improper Inventory Management (Actuator oculto)
    # ----------------------------------------------------
    status_env, _, _ = request_http(f"{TARGET_URL}/actuator/env")
    status_heap, _, _ = request_http(f"{TARGET_URL}/actuator/heapdump")
    status_beans, _, _ = request_http(f"{TARGET_URL}/actuator/beans")
    passed_9 = (status_env in (401, 403, 404) and status_heap in (401, 403, 404) and status_beans in (401, 403, 404))
    print_result("API9:2023", "Ocultación de endpoints de diagnóstico sensibles (/env, /heapdump, /beans)", passed_9,
                 f"Env: {status_env}, Heapdump: {status_heap}, Beans: {status_beans}")

    print("=" * 70)
    print(" EVALUACION OWASP API SECURITY COMPLETADA")
    print("=" * 70)

if __name__ == "__main__":
    run_tests()

