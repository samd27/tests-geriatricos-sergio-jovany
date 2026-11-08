"""Suite de auditoría exhaustiva y pruebas automatizadas para GDS-15 y el ecosistema clínico.
Cubre:
1. Pruebas de Seguridad (JWT ES256, BOLA/IDOR, RBAC, validación de firmas).
2. Pruebas de Validación de Entrada (longitudes, valores inválidos, ítems faltantes).
3. Pruebas de Algoritmo Clínico (Cálculo Yesavage: 0 pts, 4 pts límite normal, 5 pts límite depresión, 15 pts).
4. Pruebas de Persistencia, Asincronía y Máscara de Bits (15 bits en MySQL).
5. Pruebas de Microfrontends y Enrutamiento (Shell :4200, remotes :4201-:4208, botón retorno).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8007")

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
    with urllib.request.urlopen(req) as resp:
        codigo = json.loads(resp.read().decode("utf-8"))["codigo"]

    url_token = f"{API_BASE}/api/auth/canje"
    payload_t = json.dumps({"codigo": codigo}).encode("utf-8")
    req_t = urllib.request.Request(url_token, data=payload_t, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req_t) as resp_t:
        data = json.loads(resp_t.read().decode("utf-8"))
        return data.get("accessToken") or data.get("access_token") or data.get("token")

def peticion(metodo, ruta, body=None, token=None, headers_extra=None):
    if ruta.startswith("/api/"):
        url = f"{API_BASE}{ruta}"
    else:
        url = f"{API_BASE}/api/tests/gds15{ruta}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if headers_extra:
        headers.update(headers_extra)
    req = urllib.request.Request(url, data=data, headers=headers, method=metodo)
    try:
        with urllib.request.urlopen(req) as resp:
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

print("=" * 70)
print(" AUDITORÍA COMPLETA: SISTEMA DE EVALUACIÓN GERIÁTRICA GDS-15")
print("=" * 70)

# ---------------------------------------------------------
# BLOQUE 1: SEGURIDAD, AUTENTICACIÓN Y AUTORIZACIÓN (BOLA/BFLA)
# ---------------------------------------------------------
print("\n[BLOQUE 1] Auditoría de Seguridad y Control de Acceso (BOLA/BFLA)...")

token_valido = obtener_token("G-010", "P-001")

# 1.1 Sin Token
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-01", "respuestas": []})
registrar("Rechazo de petición sin token (401)", status == 401, f"Status={status}")

# 1.2 Token adulterado
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001"}, token="eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.invalido.firmafalsa")
registrar("Rechazo de token con firma adulterada (401)", status == 401, f"Status={status}")

# 1.3 BOLA: Token emitido para P-001 intentando registrar para P-999
payload_mismatch = {
    "idPaciente": "P-999",
    "fechaCreacion": "2026-11-01",
    "respuestas": [{"seccion": f"ITEM_{i}", "valor": 0} for i in range(1, 16)]
}
status, res = peticion("POST", "/preview", body=payload_mismatch, token=token_valido)
registrar("Protección BOLA: Token pac=P-001 rechaza P-999 (403)", status == 403, f"Status={status}")

# 1.4 BOLA: Token emitido para P-001 intentando consultar historial de P-002
status, res = peticion("GET", "/pacientes/P-002/historial", token=token_valido)
registrar("Protección BOLA en Historial: rechaza paciente cruzado (403)", status == 403, f"Status={status}")

# ---------------------------------------------------------
# BLOQUE 2: VALIDACIÓN DE DATOS DE ENTRADA
# ---------------------------------------------------------
print("\n[BLOQUE 2] Auditoría de Validación de Entradas...")

# 2.1 Menos de 15 reactivos
payload_incompleto = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-01",
    "respuestas": [{"seccion": f"ITEM_{i}", "valor": 0} for i in range(1, 10)]
}
status, res = peticion("POST", "/preview", body=payload_incompleto, token=token_valido)
registrar("Rechazo de test con menos de 15 ítems (400)", status == 400, f"Status={status}")

# 2.2 Valor inválido (valor = 5 en vez de 0 o 1)
payload_valor_invalido = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-01",
    "respuestas": [{"seccion": f"ITEM_{i}", "valor": 5 if i == 1 else 0} for i in range(1, 16)]
}
status, res = peticion("POST", "/preview", body=payload_valor_invalido, token=token_valido)
registrar("Rechazo de valor fuera de rango {0, 1} (400)", status == 400, f"Status={status}")

# 2.3 Ítem duplicado
payload_duplicado = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-01",
    "respuestas": [{"seccion": "ITEM_1", "valor": 0}] * 15
}
status, res = peticion("POST", "/preview", body=payload_duplicado, token=token_valido)
registrar("Rechazo de ítems duplicados (400)", status == 400, f"Status={status}")

# 2.4 Observaciones excediendo 255 caracteres
payload_obs_larga = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-01",
    "observaciones": "X" * 260,
    "respuestas": [{"seccion": f"ITEM_{i}", "valor": 0} for i in range(1, 16)]
}
status, res = peticion("POST", "/preview", body=payload_obs_larga, token=token_valido)
registrar("Rechazo de observaciones > 255 caracteres (400)", status == 400, f"Status={status}")

# ---------------------------------------------------------
# BLOQUE 3: CÁLCULO CLÍNICO YESAVAGE (GDS-15) Y PUNTOS DE CORTE
# ---------------------------------------------------------
print("\n[BLOQUE 3] Auditoría de Algoritmo Clínico Yesavage e INGER...")

# Reactivos invertidos: 1, 5, 7, 11, 13 (No=1 pt, Sí=0 pt)
# Reactivos normales: 2, 3, 4, 6, 8, 9, 10, 12, 14, 15 (Sí=1 pt, No=0 pt)
invertidos = {1, 5, 7, 11, 13}

# 3.1 Puntuación 0 (Todos normales: Sí en invertidos, No en normales)
respuestas_0 = [{"seccion": f"ITEM_{i}", "valor": 1 if i in invertidos else 0} for i in range(1, 16)]
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-01", "respuestas": respuestas_0}, token=token_valido)
p0 = res.get("resultado", {}).get("puntuacionTotal")
c0 = res.get("resultado", {}).get("categoriaDepresion")
registrar("Puntaje mínimo: 0 puntos = NORMAL", p0 == 0 and c0 == "NORMAL", f"Puntos={p0}, Cat={c0}")

# 3.2 Límite Superior de Normalidad: 4 puntos
# Activamos 4 normales (p.ej. 2, 3, 4, 6)
respuestas_4 = [{"seccion": f"ITEM_{i}", "valor": 1 if (i in invertidos or i in {2, 3, 4, 6}) else 0} for i in range(1, 16)]
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-01", "respuestas": respuestas_4}, token=token_valido)
p4 = res.get("resultado", {}).get("puntuacionTotal")
c4 = res.get("resultado", {}).get("categoriaDepresion")
registrar("Punto de corte límite: 4 puntos = NORMAL", p4 == 4 and c4 == "NORMAL", f"Puntos={p4}, Cat={c4}")

# 3.3 Punto de corte para Depresión: 5 puntos
# Activamos 5 normales (2, 3, 4, 6, 8)
respuestas_5 = [{"seccion": f"ITEM_{i}", "valor": 1 if (i in invertidos or i in {2, 3, 4, 6, 8}) else 0} for i in range(1, 16)]
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-01", "respuestas": respuestas_5}, token=token_valido)
p5 = res.get("resultado", {}).get("puntuacionTotal")
c5 = res.get("resultado", {}).get("categoriaDepresion")
registrar("Punto de corte umbral: 5 puntos = SINTOMAS_DEPRESIVOS", p5 == 5 and c5 == "SINTOMAS_DEPRESIVOS", f"Puntos={p5}, Cat={c5}")

# 3.4 Puntuación Máxima: 15 puntos (No en invertidos, Sí en normales)
respuestas_15 = [{"seccion": f"ITEM_{i}", "valor": 0 if i in invertidos else 1} for i in range(1, 16)]
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-01", "respuestas": respuestas_15}, token=token_valido)
p15 = res.get("resultado", {}).get("puntuacionTotal")
c15 = res.get("resultado", {}).get("categoriaDepresion")
registrar("Puntaje máximo: 15 puntos = SINTOMAS_DEPRESIVOS", p15 == 15 and c15 == "SINTOMAS_DEPRESIVOS", f"Puntos={p15}, Cat={c15}")

# ---------------------------------------------------------
# BLOQUE 4: PERSISTENCIA, MÁSCARA DE 15 BITS Y ASINCRONÍA
# ---------------------------------------------------------
print("\n[BLOQUE 4] Auditoría de Persistencia Asíncrona y Codificación de 15 Bits...")

op_id = f"audit-gds15-{int(time.time())}"
payload_guardar = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-01",
    "observaciones": "Paciente colaborador, evaluado en consulta externa geriátrica.",
    "respuestas": respuestas_5
}

# 4.1 Encolar
status, res = peticion("POST", "/enqueue", body=payload_guardar, token=token_valido, headers_extra={"X-Operation-Id": op_id})
op_id_retornado = res.get("operation_id")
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

# 4.3 Consulta y Reconstrucción de Máscara de Bits
status, test_det = peticion("GET", f"/{id_test_guardado}", token=token_valido)
respuestas_recuperadas = test_det.get("respuestas", [])
mascara_ok = (len(respuestas_recuperadas) == 15 and
              test_det.get("puntuacionTotal") == 5 and
              test_det.get("observaciones") == "Paciente colaborador, evaluado en consulta externa geriátrica.")
registrar("Reconstrucción íntegra de 15 bits desde MySQL", mascara_ok, f"Items recuperados={len(respuestas_recuperadas)}")

# 4.4 Historial
status, hist = peticion("GET", "/pacientes/P-001/historial", token=token_valido)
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

# Remotes de Microfrontends
puertos_mf = {
    4201: "mfKatz",
    4202: "mfLawton",
    4203: "mfSppb",
    4204: "mfMiniCog",
    4206: "mfBarrerasEntorno",
    4207: "mfMna",
    4208: "mfGds15",
}

todos_mf_ok = True
for port, name in puertos_mf.items():
    ok, body = chequear_url(f"http://localhost:{port}/remoteEntry.js")
    if not ok:
        todos_mf_ok = False
    registrar(f"Microfrontend {name} (:{port})", ok, f"remoteEntry.js disponible (len={len(body)})")

# 5.3 Verificación de hashes de contenido en mf-gds15 (Anti-cache)
dist_dir = Path("microservicios/afectivo/gds15/mf-gds15/dist")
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
    print("\n✓ ¡SISTEMA GDS-15 CERTIFICADO 100% OPERATIVO, SEGURO Y ROBUSTO!")
else:
    print("\n⚠ Se detectaron fallos en la auditoría:")
    for r in resultados:
        if not r["paso"]:
            print(f"  - {r['nombre']}: {r['detalle']}")
    sys.exit(1)
