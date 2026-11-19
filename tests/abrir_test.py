"""Script para abrir el microfrontend de evaluacion en el navegador desde esta carpeta.

Uso:
    python abrir_test.py [idGeriatra] [idPaciente] [test]

Ejemplo:
    python abrir_test.py G-010 P-001 maltrato
    python abrir_test.py G-010 P-001 oars
    python abrir_test.py G-010 P-001 diaz-veiga
    python abrir_test.py G-010 P-001 aafp
    python abrir_test.py G-010 P-001 g8
    python abrir_test.py G-010 P-001 frail
"""
import base64
import json
import os
import sys
import urllib.error
import urllib.request
import webbrowser
from pathlib import Path

# Buscamos el secreto en la carpeta hermana o variable de entorno
def localizar_secreto() -> Path:
    base = Path(__file__).resolve()
    for p in base.parents:
        candidato = p / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"
        if candidato.exists():
            return candidato
    # Fallback si el repositorio hermano está en otra ruta típica
    fallback_jovas = Path(r"C:\Users\jovas\Music\tests-geriatricos-microservicios\backend\secrets\terciario-dev.txt")
    if fallback_jovas.exists():
        return fallback_jovas
    return base.parents[1].parent / "tests-geriatricos-microservicios" / "backend" / "secrets" / "terciario-dev.txt"

ARCHIVO_SECRETO = localizar_secreto()

def leer_secreto() -> str:
    secreto = os.getenv("TERCIARIO_SECRETO", "").strip()
    if not secreto and ARCHIVO_SECRETO.exists():
        secreto = ARCHIVO_SECRETO.read_text(encoding="utf-8").strip()
    if not secreto:
        return "dev-secret-change-in-prod"
    return secreto

def pedir_codigo(idGeriatra: str, idPaciente: str) -> str:
    clientId = os.getenv("TERCIARIO_CLIENT_ID", "terciario-dev")
    secreto = leer_secreto()
    credencial = base64.b64encode(f"{clientId}:{secreto}".encode()).decode()
    peticion = urllib.request.Request(
        os.getenv("API_BASE", "http://localhost:8000") + "/api/auth/codigo",
        data=json.dumps({"idGeriatra": idGeriatra, "idPaciente": idPaciente}).encode(),
        method="POST",
        headers={"Content-Type": "application/json", "Authorization": f"Basic {credencial}"},
    )
    try:
        with urllib.request.urlopen(peticion, timeout=15) as respuesta:
            return json.load(respuesta)["codigo"]
    except urllib.error.HTTPError as error:
        detalle = error.read().decode("utf-8", "replace")[:200]
        sys.exit(f"El backend respondio {error.code}: {detalle}")
    except urllib.error.URLError as error:
        sys.exit(f"No se pudo conectar con el gateway: {error.reason}")

def main():
    idGeriatra = sys.argv[1] if len(sys.argv) > 1 else "G-010"
    idPaciente = sys.argv[2] if len(sys.argv) > 2 else "P-001"
    test = sys.argv[3] if len(sys.argv) > 3 else "gds15"
    modo = sys.argv[4].lower() if len(sys.argv) > 4 else "form"

    print(f"Generando codigo de acceso para Geriatra {idGeriatra} y Paciente {idPaciente} (Test: {test}, Modo: {modo})...")
    codigo = pedir_codigo(idGeriatra, idPaciente)
    if modo == "historial":
        url = f"{os.getenv('SHELL_URL', 'http://localhost:4200')}/{test}/historial/{idPaciente}#codigo={codigo}"
    else:
        url = f"{os.getenv('SHELL_URL', 'http://localhost:4200')}/{test}/form/{idGeriatra}/{idPaciente}#codigo={codigo}"
    print(f"\nURL de acceso:\n{url}\n")
    print("Abriendo en el navegador...")
    webbrowser.open(url)

if __name__ == "__main__":
    main()
