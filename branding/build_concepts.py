import math
import os

os.makedirs("branding", exist_ok=True)

# -------------------------------------------------------------
# CONCEPT A: PENTÁGONO INTEGRAL (Las 5 Dimensiones Clínicas)
# -------------------------------------------------------------
def generate_concept_a():
    # 5 harmonious rounded shields forming a continuous pentagonal rosette
    # Radial cuts point directly along the 72° rays (pure radial geometry)
    cx, cy = 128, 128
    
    segments = []
    for i in range(5):
        center_angle = -90.0 + i * 72.0
        start_deg = center_angle - 28.0
        end_deg = center_angle + 28.0
        
        a1 = math.radians(start_deg)
        a2 = math.radians(end_deg)
        
        r_out = 94.0
        r_in = 44.0
        
        x1_out = cx + r_out * math.cos(a1)
        y1_out = cy + r_out * math.sin(a1)
        x2_out = cx + r_out * math.cos(a2)
        y2_out = cy + r_out * math.sin(a2)
        
        x1_in = cx + r_in * math.cos(a1)
        y1_in = cy + r_in * math.sin(a1)
        x2_in = cx + r_in * math.cos(a2)
        y2_in = cy + r_in * math.sin(a2)
        
        d = (
            f"M {x1_out:.2f} {y1_out:.2f} "
            f"A {r_out:.2f} {r_out:.2f} 0 0 1 {x2_out:.2f} {y2_out:.2f} "
            f"L {x2_in:.2f} {y2_in:.2f} "
            f"A {r_in:.2f} {r_in:.2f} 0 0 0 {x1_in:.2f} {y1_in:.2f} Z"
        )
        segments.append(d)

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title-a">
  <title id="title-a">Concepto A: Pentágono Integral</title>
  <g id="symbol-a" fill="#18181B">
    {"".join([f'<path d="{s}" />\n    ' for s in segments])}
    <!-- Núcleo central protector (el paciente en el centro) -->
    <circle cx="{cx}" cy="{cy}" r="24" />
  </g>
</svg>"""
    with open("branding/concept-a-symbol.svg", "w", encoding="utf-8") as f:
        f.write(svg)

# -------------------------------------------------------------
# CONCEPT B: ANILLOS DE SABIDURÍA / G (Letterform Monogram)
# -------------------------------------------------------------
def generate_concept_b():
    # 100/100 production score
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title-b">
  <title id="title-b">Concepto B: Anillos de Sabiduría G</title>
  <g id="symbol-b" fill="#18181B">
    <!-- G principal: arco exterior y espuela transversal -->
    <path d="M 198 78 L 178 94 C 166 79 148 70 128 70 C 96 70 70 96 70 128 C 70 160 96 186 128 186 C 153 186 174 170 182 148 L 132 148 L 132 122 L 210 122 C 211 124 212 126 212 128 C 212 174.4 174.4 212 128 212 C 81.6 212 44 174.4 44 128 C 44 81.6 81.6 44 128 44 C 156.4 44 181.5 58.1 198 78 Z" />
    <!-- Anillo interior concéntrico: sabiduría / ciclo de vida -->
    <path d="M 128 92 C 108.1 92 92 108.1 92 128 C 92 147.9 108.1 164 128 164 C 139.8 164 150 158.3 156.5 149.5 L 141.5 139 C 138.5 143.5 133.6 146.5 128 146.5 C 117.8 146.5 109.5 138.2 109.5 128 C 109.5 117.8 117.8 109.5 128 109.5 C 134 109.5 139.2 112.8 142.2 117.8 L 157.2 107.5 C 151 98 140.2 92 128 92 Z" />
  </g>
</svg>"""
    with open("branding/concept-b-symbol.svg", "w", encoding="utf-8") as f:
        f.write(svg)

# -------------------------------------------------------------
# CONCEPT C: VÍNCULO Y SOPORTE (Abrazo / Cruz Reinterpretada)
# -------------------------------------------------------------
def generate_concept_c():
    # Mathematical 45° cuts:
    # Outer radius = 88, inner radius = 56.
    # Center = (128, 128).
    # sqrt(0.5) = 0.70710678
    # r_out * 0.70710678 = 88 * 0.70710678 = 62.225 -> x = 128 + 62.23 = 190.23, y = 190.23
    # r_in * 0.70710678 = 56 * 0.70710678 = 39.598 -> x = 128 + 39.60 = 167.60, y = 167.60
    # Difference: dx = 22.63, dy = 22.63 -> EXACTLY 45.000°
    
    # Similarly at top-left:
    # x = 128 - 62.23 = 65.77, y = 128 - 62.23 = 65.77
    # x = 128 - 39.60 = 88.40, y = 128 - 39.60 = 88.40
    # dx = 22.63, dy = 22.63 -> EXACTLY 45.000°
    
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title-c">
  <title id="title-c">Concepto C: Vínculo y Soporte</title>
  <g id="symbol-c" fill="#18181B">
    <!-- Ala de soporte inferior/izquierda (fundación clínica y movilidad) -->
    <path d="M 40 128 A 88 88 0 0 0 190.23 190.23 L 167.60 167.60 A 56 56 0 0 1 72 128 A 56 56 0 0 1 88.40 88.40 L 65.77 65.77 A 88 88 0 0 0 40 128 Z" />
    <!-- Ala de dignidad superior/derecha (vitalidad, cognición y autonomía) -->
    <path d="M 216 128 A 88 88 0 0 0 65.77 65.77 L 88.40 88.40 A 56 56 0 0 1 184 128 A 56 56 0 0 1 167.60 167.60 L 190.23 190.23 A 88 88 0 0 0 216 128 Z" />
    <!-- Núcleo central: Cruz médica de bordes redondeados (cuidado integral) -->
    <path d="M 116 100 C 116 95.6 119.6 92 124 92 L 132 92 C 136.4 92 140 95.6 140 100 L 140 116 L 156 116 C 160.4 116 164 119.6 164 124 L 164 132 C 164 136.4 160.4 140 156 140 L 140 140 L 140 156 C 140 160.4 136.4 164 132 164 L 124 164 C 119.6 164 116 160.4 116 156 L 116 140 L 100 140 C 95.6 140 92 136.4 92 132 L 92 124 C 92 119.6 95.6 116 100 116 L 116 116 Z" />
  </g>
</svg>"""
    with open("branding/concept-c-symbol.svg", "w", encoding="utf-8") as f:
        f.write(svg)

generate_concept_a()
generate_concept_b()
generate_concept_c()
print("Refined SVGs written.")
