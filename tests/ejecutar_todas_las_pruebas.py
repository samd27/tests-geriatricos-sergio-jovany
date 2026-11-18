"""Orquestador Maestro de Pruebas Integrales: Ecosistema de Evaluación Geriátrica (INGER).
Ejecuta meticulosamente las 5 dimensiones clave solicitadas:
1. Seguridad (OWASP API Security Top 10 2023, Aislamiento MFE, JWT ES256, BOLA/BFLA, SQLi, XSS).
2. Control de Calidad (Exactitud matemática de algoritmos clínicos, validación de esquemas, persistencia, bitmasks).
3. Diseño Institucional (15 Reglas Anti-Discrepancia del INGER, tokens Tailwind, antislop-ui).
4. Accesibilidad Humana (WCAG 2.1 AA/AAA, ratios de contraste matemáticos, tap-targets >=48px, ARIA, teclado).
5. Fluidez y Rendimiento (Webpack 5 Module Federation singletons, prevención de CLS layout shifts, throughput de cálculo).
"""

import argparse
import os
import subprocess
import sys
import time
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

ROOT_DIR = Path(__file__).resolve().parent

SUITES = [
    {
        "id": "SEGURIDAD",
        "nombre": "Seguridad Integral (OWASP API Security Top 10 & MFE Isolation)",
        "script": ROOT_DIR / "seguridad" / "auditoria_seguridad_global.py",
        "dimension": "Seguridad"
    },
    {
        "id": "CALIDAD",
        "nombre": "Control de Calidad y Validación de Algoritmos Clínicos (INGER)",
        "script": ROOT_DIR / "calidad" / "test_calidad_algoritmos_clinicos.py",
        "dimension": "Control de Calidad"
    },
    {
        "id": "DISENO",
        "nombre": "Diseño Institucional y Cumplimiento de las 15 Reglas INGER",
        "script": ROOT_DIR / "diseno_accesibilidad" / "test_diseno_reglas_inger.py",
        "dimension": "Diseño"
    },
    {
        "id": "ACCESIBILIDAD",
        "nombre": "Accesibilidad Humana Geriátrica (WCAG 2.1 AA/AAA & Ergonomía)",
        "script": ROOT_DIR / "diseno_accesibilidad" / "test_accesibilidad_wcag_a11y.py",
        "dimension": "Accesibilidad"
    },
    {
        "id": "FLUIDEZ",
        "nombre": "Fluidez, Rendimiento y Arquitectura Module Federation",
        "script": ROOT_DIR / "rendimiento_fluidez" / "test_fluidez_rendimiento.py",
        "dimension": "Fluidez y Rendimiento"
    },
    {
        "id": "FRAIL_E2E",
        "nombre": "Auditoría Específica de Instrumento: Escala FRAIL",
        "script": ROOT_DIR / "funcionamiento" / "frail" / "auditoria_completa_frail.py",
        "dimension": "Instrumento E2E"
    },
    {
        "id": "NORTON_E2E",
        "nombre": "Auditoría Específica de Instrumento: Escala de Norton",
        "script": ROOT_DIR / "funcionamiento" / "norton" / "auditoria_completa_norton.py",
        "dimension": "Instrumento E2E"
    },
    {
        "id": "OARS_E2E",
        "nombre": "Auditoría Específica de Instrumento: Escala OARS",
        "script": ROOT_DIR / "entorno" / "oars" / "auditoria_completa_oars.py",
        "dimension": "Instrumento E2E"
    },
    {
        "id": "MNA_E2E",
        "nombre": "Auditoría Específica de Instrumento: Escala MNA-SF",
        "script": ROOT_DIR / "nutricional" / "mna" / "auditoria_completa_mna.py",
        "dimension": "Instrumento E2E"
    },
    {
        "id": "BARRERAS_E2E",
        "nombre": "Auditoría Específica de Instrumento: Barreras del Entorno",
        "script": ROOT_DIR / "entorno" / "barreras-entorno" / "auditoria_completa_barreras.py",
        "dimension": "Instrumento E2E"
    }
]

def ejecutar_suite(suite):
    nombre = suite["nombre"]
    script_path = suite["script"]
    if not script_path.exists():
        return False, 0.0, f"Script no encontrado: {script_path.name}"

    inicio = time.perf_counter()
    proceso = subprocess.run(
        [sys.executable, str(script_path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace"
    )
    duracion = time.perf_counter() - inicio

    exito = proceso.returncode == 0
    return exito, duracion, proceso.stdout

def main():
    parser = argparse.ArgumentParser(description="Orquestador Maestro de Pruebas Geriátricas INGER")
    parser.add_argument("--dimension", choices=["seguridad", "calidad", "diseno", "accesibilidad", "fluidez", "todas"], default="todas")
    args = parser.parse_args()

    print("\n" + "=" * 80)
    print("      ORQUESTADOR MAESTRO DE PRUEBAS INTEGRALES · ECOSISTEMA INGER")
    print("=" * 80)
    print("Dimensiones: Seguridad · Calidad · Diseño · Accesibilidad · Fluidez\n")

    filtro = args.dimension.lower()
    suites_a_ejecutar = []
    for s in SUITES:
        if filtro == "todas":
            suites_a_ejecutar.append(s)
        elif filtro == "seguridad" and s["dimension"] == "Seguridad":
            suites_a_ejecutar.append(s)
        elif filtro == "calidad" and s["dimension"] == "Control de Calidad":
            suites_a_ejecutar.append(s)
        elif filtro == "diseno" and s["dimension"] == "Diseño":
            suites_a_ejecutar.append(s)
        elif filtro == "accesibilidad" and s["dimension"] == "Accesibilidad":
            suites_a_ejecutar.append(s)
        elif filtro == "fluidez" and s["dimension"] == "Fluidez y Rendimiento":
            suites_a_ejecutar.append(s)

    reporte = []
    tiempo_total = 0.0

    for i, s in enumerate(suites_a_ejecutar, 1):
        print(f"[{i}/{len(suites_a_ejecutar)}] Ejecutando suite: {s['nombre']}...", flush=True)
        exito, duracion, salida = ejecutar_suite(s)
        tiempo_total += duracion
        simbolo = "✓ APROBADO" if exito else "✗ CON OBSERVACIONES"
        color_code = "PASS" if exito else "FAIL"
        print(f"       Resultado: [{color_code}] en {duracion:.2f} s", flush=True)
        reporte.append({
            "dimension": s["dimension"],
            "suite": s["nombre"],
            "exito": exito,
            "duracion": duracion
        })

    # Resumen Ejecutivo Final
    print("\n" + "=" * 80)
    print("                    MATRIZ DE RESULTADOS GLOBALES")
    print("=" * 80)
    print(f"{'Dimensión':<22} | {'Suite de Pruebas':<40} | {'Estado':<10} | {'Tiempo':<8}")
    print("-" * 80)

    aprobadas = 0
    for r in reporte:
        st_text = "APROBADO" if r["exito"] else "ATENCIÓN"
        if r["exito"]:
            aprobadas += 1
        print(f"{r['dimension']:<22} | {r['suite'][:38]:<40} | {st_text:<10} | {r['duracion']:>6.2f}s")

    print("-" * 80)
    porcentaje = (aprobadas / len(reporte) * 100) if reporte else 0.0
    print(f"TOTAL: {aprobadas}/{len(reporte)} suites conformes ({porcentaje:.1f}%) · Tiempo total: {tiempo_total:.2f} s")
    print("=" * 80 + "\n")

    return aprobadas == len(reporte)

if __name__ == "__main__":
    exito = main()
    sys.exit(0 if exito else 1)
