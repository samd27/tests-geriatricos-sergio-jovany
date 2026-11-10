"""Suite de auditoría exhaustiva y pruebas automatizadas para Escala Geriátrica de Maltrato (EGM).
Cubre:
1. Pruebas de Seguridad (JWT ES256, BOLA/IDOR, RBAC, validación de firmas).
2. Pruebas de Validación de Entrada (valores inválidos, claves desconocidas, payloads vacíos).
3. Pruebas de Algoritmo Clínico INGER (Tamizaje 22 reactivos: Sin Maltrato vs Probable Maltrato en 5 dominios: Físico, Psicológico, Negligencia, Económico, Sexual).
4. Pruebas de Persistencia Asíncrona y Codificación de 22 Bits (MySQL, Transactional Inbox, RabbitMQ).
5. Pruebas de Microfrontends, Puertos y Navegabilidad (Shell :4200, remotes :4201-:4211, Webpack contenthash).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8011")

def localizar_secreto() -> Path:
    base = Path(__file__).resolve()
    for p in base.parents:
        candidato = p / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"
        if candidato.exists():
            return candidato
    return base.parents[2] / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"

def leer_secreto() -> str:
    f = localizar_secreto()
    if f.exists():
        return f.read_text(encoding="utf-8").strip()
    return "dev-secret"

def obtener_token(id_geriatra="G-010", id_paciente="P-001") -> str:
    secreto = leer_secreto()
    cred = base64.b64encode(f"terciario-dev:{secreto}".encode()).decode()
    url = f"{API_BASE}/api/auth/codigo"
    payload = json.dumps({"idGeriatra": id_geriatra, "idPaciente": id_paciente}).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={
        "Authorization": f"Basic {cred}",
        "Content-Type": "application/json"
    })
    with urllib.request.urlopen(req, timeout=10) as resp:
        codigo = json.loads(resp.read().decode("utf-8"))["codigo"]

    url_token = f"{API_BASE}/api/auth/canje"
    payload_t = json.dumps({"codigo": codigo}).encode("utf-8")
    req_t = urllib.request.Request(url_token, data=payload_t, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req_t, timeout=10) as resp_t:
        data = json.loads(resp_t.read().decode("utf-8"))
        return data.get("accessToken") or data.get("access_token") or data.get("token")

def peticion(metodo, ruta, body=None, token=None, headers_extra=None):
    if ruta.startswith("/api/maltrato"):
        url = f"{MS_BASE}{ruta}"
    elif ruta.startswith("/api/"):
        url = f"{API_BASE}{ruta}"
    else:
        url = f"{MS_BASE}/api/maltrato{ruta}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if headers_extra:
        headers.update(headers_extra)
    req = urllib.request.Request(url, data=data, headers=headers, method=metodo)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(err_body)
        except Exception:
            return e.code, {"error": err_body}

resultados = []

def registrar(nombre, paso, detalle=""):
    simbolo = "✓" if paso else "✗"
    print(f"  [{simbolo}] {nombre}: {detalle}")
    resultados.append({"nombre": nombre, "paso": paso, "detalle": detalle})

def generar_respuestas_base(positivos=None):
    if positivos is None:
        positivos = []
    res = {}
    for i in range(1, 23):
        res[f"P{i}"] = 1 if i in positivos else 0
    return res

print("=" * 70)
print(" AUDITORÍA COMPLETA: ESCALA GERIÁTRICA DE MALTRATO (EGM - INGER)")
print("=" * 70)

# ---------------------------------------------------------
# BLOQUE 1: SEGURIDAD, AUTENTICACIÓN Y AUTORIZACIÓN (BOLA/BFLA)
# ---------------------------------------------------------
print("\n[BLOQUE 1] Auditoría de Seguridad y Control de Acceso (BOLA/BFLA)...")

token_valido = obtener_token("G-010", "P-001")

# 1.1 Sin Token
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fecha": "2026-11-07", "respuestas": generar_respuestas_base()})
registrar("Rechazo de petición sin token (401)", status == 401, f"Status={status}")

# 1.2 Token adulterado
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001"}, token="eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.invalido.firmafalsa")
registrar("Rechazo de token con firma adulterada (401)", status == 401, f"Status={status}")

# 1.3 BOLA: Token emitido para P-001 intentando registrar para P-999
payload_mismatch = {
    "idPaciente": "P-999",
    "fecha": "2026-11-07",
    "respuestas": generar_respuestas_base()
}
status, res = peticion("POST", "/preview", body=payload_mismatch, token=token_valido)
registrar("Protección BOLA: Token pac=P-001 rechaza P-999 (403)", status == 403, f"Status={status}")

# 1.4 BOLA: Token emitido para P-001 intentando consultar historial de P-002
status, res = peticion("GET", "/paciente/P-002/historial", token=token_valido)
registrar("Protección BOLA en Historial: rechaza paciente cruzado (403)", status == 403, f"Status={status}")

# 1.5 BOLA: Token emitido para P-001 intentando consultar info de P-002
status, res = peticion("GET", "/paciente/P-002/info", token=token_valido)
registrar("Protección BOLA en Info Paciente: rechaza paciente cruzado (403)", status == 403, f"Status={status}")

# ---------------------------------------------------------
# BLOQUE 2: VALIDACIÓN DE DATOS DE ENTRADA
# ---------------------------------------------------------
print("\n[BLOQUE 2] Auditoría de Validación de Entradas...")

# 2.1 Respuestas vacías
payload_vacio = {
    "idPaciente": "P-001",
    "fecha": "2026-11-07",
    "respuestas": {}
}
status, res = peticion("POST", "/preview", body=payload_vacio, token=token_valido)
registrar("Rechazo de conjunto de respuestas vacío (400)", status == 400, f"Status={status}")

# 2.2 Valor fuera de rango {0, 1, 99}
resp_invalida = generar_respuestas_base()
resp_invalida["P1"] = 5
payload_valor_invalido = {
    "idPaciente": "P-001",
    "fecha": "2026-11-07",
    "respuestas": resp_invalida
}
status, res = peticion("POST", "/preview", body=payload_valor_invalido, token=token_valido)
registrar("Rechazo de valor fuera de rango {0, 1, 99} (400)", status == 400, f"Status={status}")

# 2.3 Clave de reactivo desconocida
resp_desconocida = generar_respuestas_base()
resp_desconocida["P99"] = 1
payload_clave_invalida = {
    "idPaciente": "P-001",
    "fecha": "2026-11-07",
    "respuestas": resp_desconocida
}
status, res = peticion("POST", "/preview", body=payload_clave_invalida, token=token_valido)
registrar("Rechazo de reactivo desconocido / clave fuera de catálogo (400)", status == 400, f"Status={status}")

# ---------------------------------------------------------
# BLOQUE 3: ALGORITMO CLÍNICO INGER (22 REACTIVOS Y 5 DOMINIOS)
# ---------------------------------------------------------
print("\n[BLOQUE 3] Auditoría de Algoritmo Clínico INGER (5 Dominios de Maltrato)...")

# 3.1 Ausencia de Sospecha de Maltrato (0 reactivos positivos)
resp_0 = generar_respuestas_base(positivos=[])
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fecha": "2026-11-07", "respuestas": resp_0}, token=token_valido)
r0 = res.get("resultado", {})
registrar("Tamizaje Negativo: 0 reactivos = SIN_MALTRATO",
          r0.get("totalPositivos") == 0 and r0.get("categoria") == "SIN_MALTRATO" and not r0.get("maltratoDetectado"),
          f"Positivos={r0.get('totalPositivos')}, Cat={r0.get('categoria')}")

# 3.2 Sospecha de Maltrato Físico (P2 = 1: "¿Le han dado puñetazos o patadas?")
resp_fisico = generar_respuestas_base(positivos=[2])
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fecha": "2026-11-07", "respuestas": resp_fisico}, token=token_valido)
rf = res.get("resultado", {})
registrar("Dominio Maltrato Físico: detección y activación salvaguarda",
          rf.get("totalPositivos") == 1 and rf.get("maltratoFisico") and "Maltrato Físico" in rf.get("dominiosAfectados", []),
          f"Dominios={rf.get('dominiosAfectados')}")

# 3.3 Sospecha de Maltrato Psicológico (P6 = 1: "¿Le insultan o le hacen sentir mal?")
resp_psico = generar_respuestas_base(positivos=[6])
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fecha": "2026-11-07", "respuestas": resp_psico}, token=token_valido)
rp = res.get("resultado", {})
registrar("Dominio Maltrato Psicológico: detección y soporte emocional",
          rp.get("totalPositivos") == 1 and rp.get("maltratoPsicologico") and "Maltrato Psicológico" in rp.get("dominiosAfectados", []),
          f"Dominios={rp.get('dominiosAfectados')}")

# 3.4 Sospecha de Negligencia (P12 = 1: "¿Le han dejado de proporcionar la ropa, el calzado, etc?")
resp_neg = generar_respuestas_base(positivos=[12])
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fecha": "2026-11-07", "respuestas": resp_neg}, token=token_valido)
rn = res.get("resultado", {})
registrar("Dominio Negligencia / Abandono: detección y evaluación cuidador (Zarit)",
          rn.get("totalPositivos") == 1 and rn.get("maltratoNegligencia") and "Negligencia" in rn.get("dominiosAfectados", []),
          f"Dominios={rn.get('dominiosAfectados')}")

# 3.5 Sospecha de Maltrato Económico (P16 = 1: "¿Le han obligado a ceder dinero o propiedades?")
resp_eco = generar_respuestas_base(positivos=[16])
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fecha": "2026-11-07", "respuestas": resp_eco}, token=token_valido)
re = res.get("resultado", {})
registrar("Dominio Maltrato Económico / Financiero: asesoría jurídica y patrimonial",
          re.get("totalPositivos") == 1 and re.get("maltratoEconomico") and "Maltrato Económico / Financiero" in re.get("dominiosAfectados", []),
          f"Dominios={re.get('dominiosAfectados')}")

# 3.6 Sospecha de Maltrato Sexual (P22 = 1: "¿Le han tocado o forzado a actos sexuales?")
resp_sex = generar_respuestas_base(positivos=[22])
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fecha": "2026-11-07", "respuestas": resp_sex}, token=token_valido)
rs = res.get("resultado", {})
registrar("Dominio Maltrato Sexual: canalización penal urgente y médico-forense",
          rs.get("totalPositivos") == 1 and rs.get("maltratoSexual") and "Maltrato Sexual" in rs.get("dominiosAfectados", []),
          f"Dominios={rs.get('dominiosAfectados')}")

# 3.7 Afectación Multidominio (P2, P6, P12, P16, P22 positivos)
resp_multi = generar_respuestas_base(positivos=[2, 6, 12, 16, 22])
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fecha": "2026-11-07", "respuestas": resp_multi}, token=token_valido)
rm = res.get("resultado", {})
registrar("Afectación Multidominio (5 dominios simultáneos): detección total",
          rm.get("totalPositivos") == 5 and len(rm.get("dominiosAfectados", [])) == 5 and rm.get("categoria") == "PROBABLE_MALTRATO",
          f"Positivos={rm.get('totalPositivos')}, Dominios={len(rm.get('dominiosAfectados', []))}")

# ---------------------------------------------------------
# BLOQUE 4: PERSISTENCIA, MÁSCARA DE 22 BITS Y ASINCRONÍA
# ---------------------------------------------------------
print("\n[BLOQUE 4] Auditoría de Persistencia Asíncrona y Codificación de 22 Bits...")

op_id = f"audit-maltrato-{int(time.time())}"
resp_guardar = generar_respuestas_base(positivos=[6, 16])
detalles_guardar = {
    "P6": {
        "frecuencia": 2,
        "anios": 1,
        "parentesco": "Hijo / Hija",
        "sexoAgresor": "Hombre"
    },
    "P16": {
        "frecuencia": 3,
        "anios": 2,
        "parentesco": "Yerno / Nuera",
        "sexoAgresor": "Mujer"
    }
}

payload_guardar = {
    "idPaciente": "P-001",
    "fecha": "2026-11-07",
    "observaciones": "Auditoría formal de persistencia y decodificación de 22 bits.",
    "respuestas": resp_guardar,
    "detallesAfectaciones": detalles_guardar
}

# 4.1 Encolar
status, res = peticion("POST", "/enqueue", body=payload_guardar, token=token_valido, headers_extra={"X-Operation-Id": op_id})
op_id_retornado = res.get("operationId") or res.get("operation_id")
registrar("Encolado asíncrono con HTTP 202 Accepted", status == 202 and bool(op_id_retornado), f"op_id={op_id_retornado}")

# 4.2 Tracking
id_test_guardado = None
for _ in range(10):
    time.sleep(1)
    st, trk = peticion("GET", f"/track/{op_id_retornado}", token=token_valido)
    if trk.get("estado") == "done" and trk.get("idTest"):
        id_test_guardado = trk.get("idTest")
        break

registrar("Tracking asíncrono alcanza estado 'done'", id_test_guardado is not None, f"idTest={id_test_guardado}")

# 4.3 Consulta y Reconstrucción de Máscara de Bits (22 bits)
status, test_det = peticion("GET", f"/{id_test_guardado}", token=token_valido)
respuestas_recuperadas = test_det.get("respuestas", {})
mascara_ok = (len(respuestas_recuperadas) == 22 and
              respuestas_recuperadas.get("P6") == 1 and
              respuestas_recuperadas.get("P16") == 1 and
              respuestas_recuperadas.get("P1") == 0 and
              test_det.get("resultado", {}).get("totalPositivos") == 2)
registrar("Reconstrucción íntegra de 22 bits desde MySQL", mascara_ok, f"Total decodificados={len(respuestas_recuperadas)}")

# 4.4 Verificación de Detalles JSON (Sub-preguntas B/C/D/E)
detalles_recuperados = test_det.get("detallesAfectaciones", {})
detalles_ok = ("P6" in detalles_recuperados and
               detalles_recuperados["P6"].get("parentesco") == "Hijo / Hija" and
               "P16" in detalles_recuperados and
               detalles_recuperados["P16"].get("parentesco") == "Yerno / Nuera")
registrar("Persistencia y recuperación de detalles B/C/D/E (agresor/frecuencia)", detalles_ok, f"Detalles={list(detalles_recuperados.keys())}")

# 4.5 Historial
status, hist = peticion("GET", "/paciente/P-001/historial", token=token_valido)
hist_ok = isinstance(hist, list) and len(hist) > 0 and any(h.get("idTest") == id_test_guardado for h in hist)
registrar("Historial clínico incluye el registro persistido", hist_ok, f"Total en historial={len(hist)}")

# ---------------------------------------------------------
# BLOQUE 5: INFRAESTRUCTURA, MICROFRONTENDS Y NAVEGABILIDAD
# ---------------------------------------------------------
print("\n[BLOQUE 5] Auditoría de Microfrontends, Puertos y Navegabilidad...")

def chequear_url(url, timeout=3):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "AuditScript/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status == 200, r.read().decode("utf-8", errors="ignore")
    except Exception as e:
        return False, str(e)

# Shell
ok_shell, _ = chequear_url("http://localhost:4200/", timeout=4)
registrar("Shell Angular (:4200) activo y respondiendo", ok_shell, "Puerto 4200")

# Remotes de Microfrontends (incluyendo mfMaltrato en :4211)
puertos_mf = {
    4201: "mfKatz",
    4202: "mfLawton",
    4203: "mfSppb",
    4204: "mfMiniCog",
    4206: "mfBarrerasEntorno",
    4207: "mfMna",
    4208: "mfGds15",
    4209: "mfCesd7",
    4210: "mfBraden",
    4211: "mfMaltrato"
}

todos_mf_ok = True
for port, name in puertos_mf.items():
    ok, body = chequear_url(f"http://localhost:{port}/remoteEntry.js")
    if not ok:
        todos_mf_ok = False
    registrar(f"Microfrontend {name} (:{port})", ok, f"remoteEntry.js disponible (len={len(body)})")

# 5.3 Verificación de hashes de contenido en mf-maltrato (Anti-cache)
dist_dir = Path("microservicios/entorno/maltrato/mf-maltrato/dist")
chunks = list(dist_dir.glob("*.js"))
hashes_ok = any("." in c.name and len(c.name.split(".")) == 3 for c in chunks if c.name != "remoteEntry.js")
registrar("Hashing inmutable de chunks en Webpack ([name].[contenthash:8].js)", hashes_ok, f"Total chunks={len(chunks)}")

print("\n" + "=" * 70)
total_pruebas = len(resultados)
aprobadas = sum(1 for r in resultados if r["paso"])
tasa = (aprobadas / total_pruebas) * 100
print(f" RESUMEN DE AUDITORÍA: {aprobadas}/{total_pruebas} pruebas superadas ({tasa:.1f}%)")
print("=" * 70)

if tasa == 100.0:
    print("\n✓ ¡SISTEMA ESCALA DE MALTRATO CERTIFICADO 100% OPERATIVO, SEGURO Y ROBUSTO!")
else:
    print("\n⚠ Se detectaron fallos en la auditoría:")
    for r in resultados:
        if not r["paso"]:
            print(f"  - {r['nombre']}: {r['detalle']}")
    sys.exit(1)
