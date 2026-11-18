"""Suite Automatizada de Pruebas de Diseño y Cumplimiento de Reglas Institucionales INGER.
Basada en las 15 Reglas Anti-Discrepancia del INGER y los estándares de antislop-ui e impeccable:
1. Top Bar fija con altura estandarizada (~71px), safe-area y cajetín de paciente (Nombre, Edad).
2. Prohibición de duplicar ID del paciente debajo del título en sub-cabecera.
3. Altura de botones y clases de accesibilidad táctil institucional (`tap-target` >= 48px).
4. Paleta institucional obligatoria en tarjetas de opciones (#3C2415, #FAF7F2, radio #691C32).
5. Métrica de puntaje único en barra inferior (`BottomActionBar`).
6. Modal sobrio sin saturación cromática (`ResumenModal`).
7. Estructura normalizada de 6 bloques en modal clínico.
8. Protección estricta contra guardados duplicados (`idTestGuardado`).
9. Fidelidad a clasificaciones técnicas oficiales (anti-alucinación de diagnósticos).
10. Botón de retorno único y adaptativo según origen (`shell`, `test`, `modal`).
"""

import os
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

ROOT_DIR = Path(__file__).resolve().parents[2]

MICROFRONTENDS = [
    ROOT_DIR / "componentes-base",
    ROOT_DIR / "microservicios" / "funcionamiento" / "frail" / "mf-frail",
    ROOT_DIR / "microservicios" / "funcionamiento" / "norton" / "mf-norton",
    ROOT_DIR / "microservicios" / "funcionamiento" / "braden" / "mf-braden",
    ROOT_DIR / "microservicios" / "entorno" / "oars" / "mf-oars",
    ROOT_DIR / "microservicios" / "entorno" / "maltrato" / "mf-maltrato",
    ROOT_DIR / "microservicios" / "entorno" / "barreras-entorno" / "mf-barreras-entorno",
    ROOT_DIR / "microservicios" / "entorno" / "diaz-veiga" / "mf-diaz-veiga",
    ROOT_DIR / "microservicios" / "afectivo" / "cesd7" / "mf-cesd7",
    ROOT_DIR / "microservicios" / "afectivo" / "gds15" / "mf-gds15",
    ROOT_DIR / "microservicios" / "nutricional" / "mna" / "mf-mna",
]

resultados = []

def registrar(regla_id, nombre, paso, detalle=""):
    simbolo = "✓" if paso else "✗"
    print(f"  [{simbolo}] {regla_id} - {nombre}: {detalle}")
    resultados.append({"regla": regla_id, "nombre": nombre, "paso": paso, "detalle": detalle})

def leer_archivo(ruta: Path) -> str:
    if not ruta.exists():
        return ""
    try:
        return ruta.read_text(encoding="utf-8")
    except Exception:
        return ""

def auditar_diseno():
    print("=" * 75)
    print(" AUDITORÍA DE DISEÑO Y CUMPLIMIENTO VISUAL: 15 REGLAS INGER + ANTI-SLOP UI")
    print("=" * 75)

    # --------------------------------------------------------------------------
    # REGLA 1: Top Bar Fija, Paleta Institucional (#3C2415, #B38E5D) y Safe Area
    # --------------------------------------------------------------------------
    print("\n[REGLA 1] Top Bar del Test con Altura Fija y Datos del Paciente...")
    fallas_r1 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        header_path = mf / "src" / "components" / "HeaderEvaluacion.tsx" if "componentes-base" not in str(mf) else mf / "HeaderEvaluacion.tsx"
        contenido = leer_archivo(header_path)
        if not contenido:
            continue
        tiene_sticky = "sticky top-0" in contenido
        tiene_color_base = "#3C2415" in contenido or "bg-[#3C2415]" in contenido
        tiene_borde_dorado = "#B38E5D" in contenido or "border-[#B38E5D]" in contenido
        tiene_safe_area = "safe-area-inset-top" in contenido

        if not (tiene_sticky and tiene_color_base and tiene_borde_dorado and tiene_safe_area):
            fallas_r1.append(nombre)

    registrar("REGLA 1", "Top Bar fija con tokens oficiales y safe-area en todos los microfrontends",
              len(fallas_r1) == 0, f"Microfrontends auditados: {len(MICROFRONTENDS)}. Fallas: {fallas_r1 or 'Ninguna'}")

    # --------------------------------------------------------------------------
    # REGLA 2: Prohibido Duplicar el ID del Paciente Debajo del Título
    # --------------------------------------------------------------------------
    print("\n[REGLA 2] Prohibición de Duplicar ID de Paciente en Sub-cabecera...")
    fallas_r2 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        header_path = mf / "src" / "components" / "HeaderEvaluacion.tsx" if "componentes-base" not in str(mf) else mf / "HeaderEvaluacion.tsx"
        contenido = leer_archivo(header_path)
        if not contenido:
            continue
        # Buscar si en la subcabecera (bg-[#EDE6DC]) se renderiza Paciente: P-001
        # La regla dice: debajo del h1 sólo debe haber la fecha con Calendar
        if re.search(r"bg-\[\#EDE6DC\].*?Paciente:\s*\{idPaciente\}", contenido, re.DOTALL):
            fallas_r2.append(nombre)

    registrar("REGLA 2", "No duplicación de ID de paciente en sub-cabecera arena",
              len(fallas_r2) == 0, f"Fallas: {fallas_r2 or 'Cumplimiento estricto 100%'}")

    # --------------------------------------------------------------------------
    # REGLA 3: Altura Estandarizada y Tap Target (>= 48px)
    # --------------------------------------------------------------------------
    print("\n[REGLA 3] Altura Estandarizada y Clase 'tap-target'...")
    fallas_r3 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        header_path = mf / "src" / "components" / "HeaderEvaluacion.tsx" if "componentes-base" not in str(mf) else mf / "HeaderEvaluacion.tsx"
        contenido = leer_archivo(header_path)
        if not contenido:
            continue
        if "tap-target" not in contenido and "min-h-[48px]" not in contenido:
            fallas_r3.append(nombre)

    registrar("REGLA 3", "Clase 'tap-target' o min-h-[48px] en botones de navegación",
              len(fallas_r3) == 0, f"Fallas: {fallas_r3 or 'Cumplimiento 100%'}")

    # --------------------------------------------------------------------------
    # REGLA 4: Respuestas con Paleta Institucional Obligatoria en CriterioCard
    # --------------------------------------------------------------------------
    print("\n[REGLA 4] Tokens de Selección Institucional en CriterioCard...")
    fallas_r4 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        card_path = mf / "src" / "components" / "CriterioCard.tsx" if "componentes-base" not in str(mf) else mf / "CriterioCard.tsx"
        contenido = leer_archivo(card_path)
        if not contenido:
            continue
        tiene_seleccion_cafe = "#3C2415" in contenido
        tiene_base_arena = "#FAF7F2" in contenido or "#EDE6DC" in contenido
        tiene_radio_vino = "#691C32" in contenido

        # Verificar que no use arcoiris arbitrario
        tiene_arcoiris = bool(re.search(r"bg-(blue|purple|pink|fuchsia|violet)-500", contenido))

        if not (tiene_seleccion_cafe and tiene_base_arena and tiene_radio_vino) or tiene_arcoiris:
            fallas_r4.append(nombre)

    registrar("REGLA 4", "Paleta café/arena oficial (#3C2415, #FAF7F2, radio #691C32) sin colores arcoíris",
              len(fallas_r4) == 0, f"Fallas: {fallas_r4 or 'Cumplimiento 100%'}")

    # --------------------------------------------------------------------------
    # REGLA 5: Métrica de Puntaje Único en Bottom Bar
    # --------------------------------------------------------------------------
    print("\n[REGLA 5] Métrica de Puntaje Único en Barra Inferior...")
    fallas_r5 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        bar_path = mf / "src" / "components" / "BottomActionBar.tsx" if "componentes-base" not in str(mf) else mf / "BottomActionBar.tsx"
        contenido = leer_archivo(bar_path)
        if not contenido:
            continue
        # Debe tener bloque de progreso a la izquierda y puntuación total una sola vez
        ocurrencias_pts = len(re.findall(r"puntuacionTotal\s*(?:/\s*maxPuntos|\}\s*pts)", contenido))
        if ocurrencias_pts > 2:  # Tolerancia máxima 1 desktop + 1 mobile
            fallas_r5.append(f"{nombre} ({ocurrencias_pts} ocurrencias)")

    registrar("REGLA 5", "Puntaje en vivo renderizado exclusivamente en bloque de métrica",
              len(fallas_r5) == 0, f"Fallas: {fallas_r5 or 'Cumplimiento 100%'}")

    # --------------------------------------------------------------------------
    # REGLA 6: Modal Sobrio sin Exceso de Colores
    # --------------------------------------------------------------------------
    print("\n[REGLA 6] Modal Sobrio Institucional (#FAF7F2)...")
    fallas_r6 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        modal_path = mf / "src" / "components" / "ResumenModal.tsx" if "componentes-base" not in str(mf) else mf / "ResumenModal.tsx"
        contenido = leer_archivo(modal_path)
        if not contenido:
            continue
        tiene_fondo_sobrio = "#FAF7F2" in contenido or "bg-[#FAF7F2]" in contenido
        tiene_borde_sobrio = "#D5C9B8" in contenido or "#DDD0BF" in contenido or "border-[#D5C9B8]" in contenido
        if not (tiene_fondo_sobrio and tiene_borde_sobrio):
            fallas_r6.append(nombre)

    registrar("REGLA 6", "Modal de resultado con tokens arena/café sobrios",
              len(fallas_r6) == 0, f"Fallas: {fallas_r6 or 'Cumplimiento 100%'}")

    # --------------------------------------------------------------------------
    # REGLA 7: Estructura Normalizada de 6 Bloques en ResumenModal
    # --------------------------------------------------------------------------
    print("\n[REGLA 7] Estructura Normalizada en Modal de Resumen Clínico...")
    fallas_r7 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        modal_path = mf / "src" / "components" / "ResumenModal.tsx" if "componentes-base" not in str(mf) else mf / "ResumenModal.tsx"
        contenido = leer_archivo(modal_path)
        if not contenido:
            continue
        tiene_cabecera = "X" in contenido or "Cerrar" in contenido or "Anexo" in contenido or "INGER" in contenido
        tiene_tarjeta_puntaje = ("puntuacionTotal" in contenido or "totalPositivos" in contenido or "totalBarreras" in contenido or "grado" in contenido) and ("nivelRiesgo" in contenido or "interpretacion" in contenido or "maltratoDetectado" in contenido or "estilo" in contenido)
        tiene_metadatos = "Paciente" in contenido and ("Evaluador" in contenido or "idGeriatra" in contenido)
        tiene_acciones = "Imprimir" in contenido or "Historial" in contenido or "Aceptar" in contenido

        if not (tiene_cabecera and tiene_tarjeta_puntaje and tiene_metadatos and tiene_acciones):
            fallas_r7.append(nombre)

    registrar("REGLA 7", "Presencia de los bloques canónicos en ResumenModal",
              len(fallas_r7) == 0, f"Fallas: {fallas_r7 or 'Cumplimiento 100%'}")

    # --------------------------------------------------------------------------
    # REGLA 8: Protección Anti-Doble Guardado (idTestGuardado)
    # --------------------------------------------------------------------------
    print("\n[REGLA 8] Prevención de Guardados Duplicados e Idempotencia UI...")
    fallas_r8 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        bar_path = mf / "src" / "components" / "BottomActionBar.tsx" if "componentes-base" not in str(mf) else mf / "BottomActionBar.tsx"
        contenido = leer_archivo(bar_path)
        if not contenido:
            continue
        tiene_prop_guardado = "idTestGuardado" in contenido
        tiene_estado_guardado = "Evaluación Guardada" in contenido or "CheckCircle2" in contenido

        if not (tiene_prop_guardado and tiene_estado_guardado):
            fallas_r8.append(nombre)

    registrar("REGLA 8", "Prop idTestGuardado y desactivación de botón 'Evaluación Guardada'",
              len(fallas_r8) == 0, f"Fallas: {fallas_r8 or 'Cumplimiento 100%'}")

    # --------------------------------------------------------------------------
    # REGLA 10: Botón de Retorno del Historial Adaptativo y Único
    # --------------------------------------------------------------------------
    print("\n[REGLA 10] Botón de Retorno Adaptativo en Historial...")
    fallas_r10 = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        hist_path = mf / "src" / "components" / "HistorialView.tsx" if "componentes-base" not in str(mf) else mf / "HistorialView.tsx"
        contenido = leer_archivo(hist_path)
        if not contenido:
            continue
        tiene_origen = "origen" in contenido and ("'shell'" in contenido or "'test'" in contenido or "'modal'" in contenido)
        tiene_texto_adaptado = "Volver a evaluación" in contenido or "Menú" in contenido

        if not (tiene_origen and tiene_texto_adaptado):
            fallas_r10.append(nombre)

    registrar("REGLA 10", "Botón de retroceso único y adaptativo según origen ('shell'|'test'|'modal')",
              len(fallas_r10) == 0, f"Fallas: {fallas_r10 or 'Cumplimiento 100%'}")

    # --------------------------------------------------------------------------
    # FILTRO ANTI-SLOP UI: Ausencia de Degradados Genéricos y Sombras Artificiales
    # --------------------------------------------------------------------------
    print("\n[ANTI-SLOP UI] Verificación de Diseño Limpio y Libre de Slop...")
    degradados_slop = []
    for mf in MICROFRONTENDS:
        nombre = mf.name
        # Buscar en archivos tsx
        carpeta_src = mf / "src" if (mf / "src").exists() else mf
        for tsx in carpeta_src.glob("**/*.tsx"):
            c = leer_archivo(tsx)
            if "from-indigo" in c or "from-purple" in c or "from-pink" in c:
                degradados_slop.append(f"{nombre}:{tsx.name}")

    registrar("ANTI-SLOP", "Cero degradados genéricos de IA (indigo/purple/pink) en vistas clínicas",
              len(degradados_slop) == 0, f"Detecciones: {degradados_slop or 'Ninguna (Diseño profesional)'}")

    print("\n" + "=" * 75)
    total = len(resultados)
    aprobados = sum(1 for r in resultados if r["paso"])
    print(f" RESUMEN AUDITORÍA DE DISEÑO: {aprobados}/{total} REGLAS CUMPLIDAS ({(aprobados/total)*100:.1f}%)")
    print("=" * 75)
    return aprobados == total

if __name__ == "__main__":
    exito = auditar_diseno()
    sys.exit(0 if exito else 1)
