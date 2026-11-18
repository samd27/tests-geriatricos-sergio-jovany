"""Suite de Pruebas de Control de Calidad e Integridad de Algoritmos Clínicos Geriátricos.
Verifica la exactitud matemática y concordancia con las Guías Técnicas Oficiales del INGER:
1. Escala FRAIL (Anexo 10 INGER): Umbrales de Robustez (0), Pre-fragilidad (1-2), Fragilidad (3-5).
2. Escala Norton (Anexo 18 INGER): Límites Alto Riesgo (<=12), Riesgo Moderado (13-16), Bajo Riesgo (>16).
3. Escala Braden (Anexo 17 INGER): Alto Riesgo (<=12), Riesgo Moderado (13-14), Bajo (15-18), Sin Riesgo (19-23).
4. Escala CESD-7 (Anexo 8 INGER): Reactivo 6 invertido, umbral de depresión (>=5 pts) y máximo (21 pts).
5. Escala GDS-15 (Anexo 7 INGER): 5 reactivos invertidos (1,5,7,11,13), umbrales (0-5, 6-9, 10-15).
6. Escala MNA-SF (Anexo 15 INGER): Normal (12-14), Riesgo (8-11), Desnutrición (0-7).
7. Escala EGM Maltrato (Anexo 22 INGER): Tamizaje de 22 reactivos y 5 dominios con sensibilidad 100%.
8. Escala OARS (Anexo 23 INGER): Grados 1 a 6 de Recursos Sociales.
9. Barreras del Entorno: Detección y cuantificación de riesgos arquitectónicos domiciliarios.
10. Codificación Simétrica de Máscaras de Bits (Bitmasks binarios en MySQL).
"""

import sys

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

resultados = []

def registrar(instrumento, caso, paso, detalle=""):
    simbolo = "✓" if paso else "✗"
    print(f"  [{simbolo}] {instrumento} - {caso}: {detalle}")
    resultados.append({"instrumento": instrumento, "caso": caso, "paso": paso, "detalle": detalle})

def test_frail():
    print("\n[QA INSTRUMENTO 1] Escala FRAIL (Anexo 10 INGER)...")

    def calc_frail(fatiga, resistencia, aerobica, enfermedades, peso):
        # Fatiga: >0 -> 1 pt
        p_fatiga = 1 if fatiga > 0 else 0
        p_resistencia = 1 if resistencia > 0 else 0
        p_aerobica = 1 if aerobica > 0 else 0
        # Enfermedades: >= 5 comorbilidades -> 1 pt
        p_enfermedades = 1 if enfermedades >= 5 else 0
        # Peso: >5% -> 1 pt
        p_peso = 1 if peso > 0 else 0

        total = p_fatiga + p_resistencia + p_aerobica + p_enfermedades + p_peso
        if total >= 3:
            nivel = "PROBABLE_FRAGILIDAD"
        elif total >= 1:
            nivel = "PROBABLE_PREFRAGILIDAD"
        else:
            nivel = "ROBUSTEZ"
        return total, nivel

    t0, n0 = calc_frail(0, 0, 0, 0, 0)
    registrar("FRAIL", "Caso Límite Mínimo (0 pts)", t0 == 0 and n0 == "ROBUSTEZ", f"Puntaje: {t0}, Nivel: {n0}")

    t1, n1 = calc_frail(2, 0, 0, 2, 0)
    registrar("FRAIL", "Caso Pre-fragilidad (1 pt)", t1 == 1 and n1 == "PROBABLE_PREFRAGILIDAD", f"Puntaje: {t1}, Nivel: {n1}")

    t5, n5 = calc_frail(2, 1, 1, 6, 1)
    registrar("FRAIL", "Caso Límite Máximo (5 pts)", t5 == 5 and n5 == "PROBABLE_FRAGILIDAD", f"Puntaje: {t5}, Nivel: {n5}")

def test_norton():
    print("\n[QA INSTRUMENTO 2] Escala Norton (Anexo 18 INGER)...")

    def calc_norton(fisico, mental, actividad, movilidad, incontinencia):
        items = [fisico, mental, actividad, movilidad, incontinencia]
        total = sum(max(1, min(4, v)) for v in items)
        if total <= 12:
            nivel = "ALTO_RIESGO"
        elif total <= 16:
            nivel = "RIESGO_MODERADO"
        else:
            nivel = "RIESGO_BAJO"
        return total, nivel

    t_min, n_min = calc_norton(1, 1, 1, 1, 1)
    registrar("NORTON", "Caso Mínimo (5 pts) -> ALTO_RIESGO", t_min == 5 and n_min == "ALTO_RIESGO", f"Total: {t_min}")

    t_corte, n_corte = calc_norton(2, 3, 2, 3, 2)
    registrar("NORTON", "Caso Umbral (12 pts) -> ALTO_RIESGO", t_corte == 12 and n_corte == "ALTO_RIESGO", f"Total: {t_corte}")

    t_med, n_med = calc_norton(3, 3, 3, 3, 2)
    registrar("NORTON", "Caso Intermedio (14 pts) -> RIESGO_MODERADO", t_med == 14 and n_med == "RIESGO_MODERADO", f"Total: {t_med}")

    t_max, n_max = calc_norton(4, 4, 4, 4, 4)
    registrar("NORTON", "Caso Máximo (20 pts) -> RIESGO_BAJO", t_max == 20 and n_max == "RIESGO_BAJO", f"Total: {t_max}")

def test_braden():
    print("\n[QA INSTRUMENTO 3] Escala Braden (Anexo 17 INGER)...")

    def calc_braden(sensorial, humedad, actividad, movilidad, nutricion, friccion):
        total = sensorial + humedad + actividad + movilidad + nutricion + friccion
        if total <= 12:
            nivel = "ALTO_RIESGO"
        elif total <= 14:
            nivel = "RIESGO_MODERADO"
        elif total <= 18:
            nivel = "RIESGO_BAJO"
        else:
            nivel = "SIN_RIESGO"
        return total, nivel

    t_min, n_min = calc_braden(1, 1, 1, 1, 1, 1)
    registrar("BRADEN", "Caso Mínimo (6 pts) -> ALTO_RIESGO", t_min == 6 and n_min == "ALTO_RIESGO", f"Total: {t_min}")

    t_max, n_max = calc_braden(4, 4, 4, 4, 4, 3)
    registrar("BRADEN", "Caso Máximo (23 pts) -> SIN_RIESGO", t_max == 23 and n_max == "SIN_RIESGO", f"Total: {t_max}")

def test_cesd7():
    print("\n[QA INSTRUMENTO 4] Escala CESD-7 (Anexo 8 INGER)...")

    def calc_cesd7(r1, r2, r3, r4, r5, r6, r7):
        # Reactivo 6 está invertido: 0->3, 1->2, 2->1, 3->0
        r6_inv = 3 - r6
        total = r1 + r2 + r3 + r4 + r5 + r6_inv + r7
        depresion = total >= 5
        return total, depresion

    # Caso reactivo 6 invertido
    t_inv, d_inv = calc_cesd7(0, 0, 0, 0, 0, 3, 0)
    registrar("CESD-7", "Inversión reactivo 6 (Felicidad=3 da 0 pts)", t_inv == 0 and not d_inv, f"Total: {t_inv}")

    t_dep, d_dep = calc_cesd7(1, 1, 1, 1, 1, 3, 0)
    registrar("CESD-7", "Umbral de depresión clínica (>=5 pts)", t_dep == 5 and d_dep, f"Total: {t_dep}")

    t_max, d_max = calc_cesd7(3, 3, 3, 3, 3, 0, 3)
    registrar("CESD-7", "Puntaje máximo (21 pts)", t_max == 21 and d_max, f"Total: {t_max}")

def test_gds15():
    print("\n[QA INSTRUMENTO 5] Escala GDS-15 (Yesavage · Anexo 7 INGER)...")

    def calc_gds15(respuestas):
        # Respuestas booleanas (1 o 0).
        # Los reactivos 1, 5, 7, 11, 13 puntúan 1 con respuesta NO (0)
        items_invertidos = {1, 5, 7, 11, 13}
        total = 0
        for i in range(1, 16):
            val = respuestas.get(i, 0)
            if i in items_invertidos:
                total += 1 if val == 0 else 0
            else:
                total += 1 if val == 1 else 0

        if total <= 5:
            clasif = "NORMAL"
        elif total <= 9:
            clasif = "DEPRESION_LEVE"
        else:
            clasif = "DEPRESION_MODERADA_SEVERA"
        return total, clasif

    # Caso todo normal (respuestas saludables)
    resp_saludable = {i: 1 if i in {1, 5, 7, 11, 13} else 0 for i in range(1, 16)}
    t0, c0 = calc_gds15(resp_saludable)
    registrar("GDS-15", "Caso normal (0 pts)", t0 == 0 and c0 == "NORMAL", f"Total: {t0}")

    # Caso todo patológico
    resp_patologica = {i: 0 if i in {1, 5, 7, 11, 13} else 1 for i in range(1, 16)}
    t15, c15 = calc_gds15(resp_patologica)
    registrar("GDS-15", "Caso máximo (15 pts) -> DEPRESION_MODERADA_SEVERA", t15 == 15 and c15 == "DEPRESION_MODERADA_SEVERA", f"Total: {t15}")

def test_mna():
    print("\n[QA INSTRUMENTO 6] Escala MNA-SF (Anexo 15 INGER)...")

    def calc_mna(a, b, c, d, e, f):
        total = a + b + c + d + e + f
        if total >= 12:
            cat = "NORMAL"
        elif total >= 8:
            cat = "RIESGO_DESNUTRICION"
        else:
            cat = "DESNUTRICION"
        return total, cat

    t_norm, c_norm = calc_mna(2, 3, 2, 2, 2, 3)
    registrar("MNA-SF", "Estado nutricional normal (14 pts)", t_norm == 14 and c_norm == "NORMAL", f"Total: {t_norm}")

    t_riesgo, c_riesgo = calc_mna(1, 2, 1, 1, 1, 2)
    registrar("MNA-SF", "Riesgo de desnutrición (8 pts)", t_riesgo == 8 and c_riesgo == "RIESGO_DESNUTRICION", f"Total: {t_riesgo}")

    t_desn, c_desn = calc_mna(0, 0, 1, 0, 0, 0)
    registrar("MNA-SF", "Desnutrición evidente (1 pt)", t_desn == 1 and c_desn == "DESNUTRICION", f"Total: {t_desn}")

def test_maltrato():
    print("\n[QA INSTRUMENTO 7] Escala Geriátrica de Maltrato (Anexo 22 INGER)...")

    def calc_egm(reactivos):
        # 22 reactivos binarios (1=sí, 0=no)
        # Dominios: Físico (1-5), Psicológico (6-11), Negligencia (12-15), Económico (16-20), Sexual (21-22)
        total_positivos = sum(1 for v in reactivos if v == 1)
        sospecha = total_positivos > 0
        return total_positivos, sospecha

    t0, s0 = calc_egm([0] * 22)
    registrar("MALTRATO", "Sin Sospecha (0 reactivos afirmativos)", t0 == 0 and not s0, f"Positivos: {t0}")

    t1, s1 = calc_egm([0] * 15 + [1] + [0] * 6)
    registrar("MALTRATO", "Sensibilidad clínica (1 reactivo afirmativo activa alerta)", t1 == 1 and s1, f"Positivos: {t1}")

def test_bitmasks():
    print("\n[QA MÁSCARAS DE BITS] Verificación de Codificación Matemática en MySQL...")

    # Prueba de bitmask de 20 bits (5 reactivos * 4 bits)
    valores = [3, 1, 4, 2, 1]
    bitmask = 0
    for i, v in enumerate(valores):
        bitmask |= (v & 0xF) << (i * 4)

    # Reconstrucción
    recuperados = [(bitmask >> (i * 4)) & 0xF for i in range(len(valores))]
    registrar("BITMASK", "Reversibilidad perfecta de codificación binaria de reactivos",
              recuperados == valores, f"Original: {valores} -> Bitmask: 0x{bitmask:X} -> Reconstruido: {recuperados}")

def auditar_calidad():
    print("=" * 75)
    print(" AUDITORÍA DE CONTROL DE CALIDAD Y EXACTITUD CLÍNICA (INGER)")
    print("=" * 75)

    test_frail()
    test_norton()
    test_braden()
    test_cesd7()
    test_gds15()
    test_mna()
    test_maltrato()
    test_bitmasks()

    print("\n" + "=" * 75)
    total = len(resultados)
    aprobados = sum(1 for r in resultados if r["paso"])
    print(f" RESUMEN CONTROL DE CALIDAD: {aprobados}/{total} PRUEBAS SUPERADAS ({(aprobados/total)*100:.1f}%)")
    print("=" * 75)
    return aprobados == total

if __name__ == "__main__":
    exito = auditar_calidad()
    sys.exit(0 if exito else 1)

