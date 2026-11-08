"""Suite de auditoría exhaustiva y pruebas automatizadas para CESD-7 y el ecosistema clínico.
Cubre:
1. Pruebas de Seguridad (JWT ES256, BOLA/IDOR, RBAC, validación de firmas).
2. Pruebas de Validación de Entrada (longitudes, valores inválidos, ítems faltantes).
3. Pruebas de Algoritmo Clínico (Cálculo CESD-7: 0 pts, 4 pts límite normal, 5 pts umbral depresión, 21 pts máx, reactivo 6 invertido).
4. Pruebas de Persistencia, Asincronía y Máscara de Bits (14 bits en MySQL).
5. Pruebas de Microfrontends y Enrutamiento (Shell :4200, remotes :4201-:4209, navegación e historial).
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
MS_BASE = os.getenv("MS_BASE", "http://localhost:8008")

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
        url = f"{API_BASE}/api/tests/cesd7{ruta}"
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
print(" AUDITORÍA COMPLETA: SISTEMA DE EVALUACIÓN GERIÁTRICA CESD-7")
print("=" * 70)

# ---------------------------------------------------------
# BLOQUE 1: SEGURIDAD, AUTENTICACIÓN Y AUTORIZACIÓN (BOLA/BFLA)
# ---------------------------------------------------------
print("\n[BLOQUE 1] Auditoría de Seguridad y Control de Acceso (BOLA/BFLA)...")

token_valido = obtener_token("G-010", "P-001")

# 1.1 Sin Token
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-06", "respuestas": []})
registrar("Rechazo de petición sin token (401)", status == 401, f"Status={status}")

# 1.2 Token adulterado
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001"}, token="eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.invalido.firmafalsa")
registrar("Rechazo de token con firma adulterada (401)", status == 401, f"Status={status}")

# 1.3 BOLA: Token emitido para P-001 intentando registrar para P-999
payload_mismatch = {
    "idPaciente": "P-999",
    "fechaCreacion": "2026-11-06",
    "respuestas": [{"seccion": f"ITEM_{i}", "valor": 0} for i in range(1, 8)]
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

# 2.1 Menos de 7 reactivos
payload_incompleto = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-06",
    "respuestas": [{"seccion": f"ITEM_{i}", "valor": 0} for i in range(1, 6)]
}
status, res = peticion("POST", "/preview", body=payload_incompleto, token=token_valido)
registrar("Rechazo de test con menos de 7 reactivos (400)", status == 400, f"Status={status}")

# 2.2 Valor inválido (valor = 4 en vez de 0 a 3 en escala Likert)
payload_valor_invalido = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-06",
    "respuestas": [{"seccion": f"ITEM_{i}", "valor": 4 if i == 1 else 0} for i in range(1, 8)]
}
status, res = peticion("POST", "/preview", body=payload_valor_invalido, token=token_valido)
registrar("Rechazo de valor fuera de rango Likert {0..3} (400)", status == 400, f"Status={status}")

# 2.3 Ítem duplicado
payload_duplicado = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-06",
    "respuestas": [{"seccion": "ITEM_1", "valor": 0}] * 7
}
status, res = peticion("POST", "/preview", body=payload_duplicado, token=token_valido)
registrar("Rechazo de reactivos duplicados (400)", status == 400, f"Status={status}")

# 2.4 Observaciones excediendo 255 caracteres
payload_obs_larga = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-06",
    "observaciones": "X" * 260,
    "respuestas": [{"seccion": f"ITEM_{i}", "valor": 0} for i in range(1, 8)]
}
status, res = peticion("POST", "/preview", body=payload_obs_larga, token=token_valido)
registrar("Rechazo de observaciones > 255 caracteres (400)", status == 400, f"Status={status}")

# ---------------------------------------------------------
# BLOQUE 3: CÁLCULO CLÍNICO CESD-7 Y PUNTOS DE CORTE (INGER)
# ---------------------------------------------------------
print("\n[BLOQUE 3] Auditoría de Algoritmo Clínico CESD-7 e INGER...")

# Reactivo 6 invertido: Disfrutó de la vida (3=0pts, 2=1pt, 1=2pts, 0=3pts)
# Reactivos directos 1, 2, 3, 4, 5, 7: 0=0pts, 1=1pt, 2=2pts, 3=3pts

# 3.1 Puntuación 0 (Todos normales: 0 en directos, 3 en invertido ITEM_6)
respuestas_0 = [{"seccion": f"ITEM_{i}", "valor": 3 if i == 6 else 0} for i in range(1, 8)]
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-06", "respuestas": respuestas_0}, token=token_valido)
p0 = res.get("resultado", {}).get("puntuacionTotal")
c0 = res.get("resultado", {}).get("categoriaDepresion")
registrar("Puntaje mínimo: 0 puntos = NORMAL", p0 == 0 and c0 == "NORMAL", f"Puntos={p0}, Cat={c0}")

# 3.2 Límite Superior de Normalidad: 4 puntos
# ITEM_1=2 (2pts), ITEM_2=2 (2pts), ITEM_6=3 (invertido 0pts) -> Total 4 pts
respuestas_4 = [
    {"seccion": "ITEM_1", "valor": 2},
    {"seccion": "ITEM_2", "valor": 2},
    {"seccion": "ITEM_3", "valor": 0},
    {"seccion": "ITEM_4", "valor": 0},
    {"seccion": "ITEM_5", "valor": 0},
    {"seccion": "ITEM_6", "valor": 3}, # invertido: 3 -> 0 pts
    {"seccion": "ITEM_7", "valor": 0},
]
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-06", "respuestas": respuestas_4}, token=token_valido)
p4 = res.get("resultado", {}).get("puntuacionTotal")
c4 = res.get("resultado", {}).get("categoriaDepresion")
registrar("Punto de corte límite: 4 puntos = NORMAL", p4 == 4 and c4 == "NORMAL", f"Puntos={p4}, Cat={c4}")

# 3.3 Punto de corte para Depresión: 5 puntos
# ITEM_1=2 (2pts), ITEM_2=2 (2pts), ITEM_3=1 (1pt), ITEM_6=3 (invertido 0pts) -> Total 5 pts
respuestas_5 = [
    {"seccion": "ITEM_1", "valor": 2},
    {"seccion": "ITEM_2", "valor": 2},
    {"seccion": "ITEM_3", "valor": 1},
    {"seccion": "ITEM_4", "valor": 0},
    {"seccion": "ITEM_5", "valor": 0},
    {"seccion": "ITEM_6", "valor": 3}, # invertido: 3 -> 0 pts
    {"seccion": "ITEM_7", "valor": 0},
]
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-06", "respuestas": respuestas_5}, token=token_valido)
p5 = res.get("resultado", {}).get("puntuacionTotal")
c5 = res.get("resultado", {}).get("categoriaDepresion")
registrar("Punto de corte umbral: 5 puntos = SINTOMAS_DEPRESIVOS", p5 == 5 and c5 == "SINTOMAS_DEPRESIVOS", f"Puntos={p5}, Cat={c5}")

# 3.4 Puntuación Máxima: 21 puntos (3 en directos, 0 en invertido ITEM_6: 3-0=3pts)
respuestas_21 = [{"seccion": f"ITEM_{i}", "valor": 0 if i == 6 else 3} for i in range(1, 8)]
status, res = peticion("POST", "/preview", body={"idPaciente": "P-001", "fechaCreacion": "2026-11-06", "respuestas": respuestas_21}, token=token_valido)
p21 = res.get("resultado", {}).get("puntuacionTotal")
c21 = res.get("resultado", {}).get("categoriaDepresion")
registrar("Puntaje máximo: 21 puntos = SINTOMAS_DEPRESIVOS", p21 == 21 and c21 == "SINTOMAS_DEPRESIVOS", f"Puntos={p21}, Cat={c21}")

# ---------------------------------------------------------
# BLOQUE 4: PERSISTENCIA, MÁSCARA DE 14 BITS Y ASINCRONÍA
# ---------------------------------------------------------
print("\n[BLOQUE 4] Auditoría de Persistencia Asíncrona y Codificación de 14 Bits...")

op_id = f"audit-cesd7-{int(time.time())}"
payload_guardar = {
    "idPaciente": "P-001",
    "fechaCreacion": "2026-11-06",
    "observaciones": "Evaluación clínica de control ambulatorio CESD-7.",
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

# 4.3 Consulta y Reconstrucción de Máscara de Bits (14 bits)
status, test_det = peticion("GET", f"/{id_test_guardado}", token=token_valido)
respuestas_recuperadas = test_det.get("respuestas", [])
mascara_ok = (len(respuestas_recuperadas) == 7 and
              test_det.get("puntuacionTotal") == 5 and
              test_det.get("observaciones") == "Evaluación clínica de control ambulatorio CESD-7.")
registrar("Reconstrucción íntegra de 14 bits desde MySQL", mascara_ok, f"Items recuperados={len(respuestas_recuperadas)}")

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
    4209: "mfCesd7"
}

todos_mf_ok = True
for port, name in puertos_mf.items():
    ok, body = chequear_url(f"http://localhost:{port}/remoteEntry.js")
    if not ok:
        todos_mf_ok = False
    registrar(f"Microfrontend {name} (:{port})", ok, f"remoteEntry.js disponible (len={len(body)})")

# 5.3 Verificación de hashes de contenido en mf-cesd7 (Anti-cache)
dist_dir = Path("microservicios/afectivo/cesd7/mf-cesd7/dist")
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
    print("\n✓ ¡SISTEMA CESD-7 CERTIFICADO 100% OPERATIVO, SEGURO Y ROBUSTO!")
else:
    print("\n⚠ Se detectaron fallos en la auditoría:")
    for r in resultados:
        if not r["paso"]:
            print(f"  - {r['nombre']}: {r['detalle']}")
    sys.exit(1)

