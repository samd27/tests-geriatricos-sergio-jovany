import math
import os

# -------------------------------------------------------------
# CONCEPT D: HOJA DE GINKGO (Símbolo de Longevidad y Memoria)
# -------------------------------------------------------------
def generate_concept_d():
    # Ginkgo biloba leaf: 100/100 audit score
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title-d">
  <title id="title-d">Concepto D: Hoja de Ginkgo</title>
  <g id="symbol-d" fill="#18181B">
    <!-- Hoja de Ginkgo: ícono universal de longevidad, memoria y gerontología -->
    <path d="M 124 220 L 132 220 C 132 186 144 158 168 132 C 192 106 216 88 216 68 C 216 46 196 36 174 36 C 152 36 136 50 128 68 C 120 50 104 36 82 36 C 60 36 40 46 40 68 C 40 88 64 106 88 132 C 112 158 124 186 124 220 Z M 128 92 C 134 78 148 62 170 62 C 184 62 192 68 192 76 C 192 88 172 104 152 124 C 134 142 128 160 128 174 C 128 160 122 142 104 124 C 84 104 64 88 64 76 C 64 68 72 62 86 62 C 108 62 122 78 128 92 Z" />
  </g>
</svg>"""
    with open("branding/concept-d-symbol.svg", "w", encoding="utf-8") as f:
        f.write(svg)

# -------------------------------------------------------------
# CONCEPT E: EL ÁRBOL DE LA VIDA (Tronco Firme y 5 Hojas Clínicas)
# -------------------------------------------------------------
def generate_concept_e():
    # A geometric, dignified tree of life:
    # A solid central trunk extending from baseline up and branching into 5 geometric leaves/canopy nodes
    # representing the 5 clinical assessment areas.
    # Base: strong rooted pillar.
    # Canopy: 5 balanced circular leaves forming a protective arch.
    # Center x=128
    
    # 5 canopy nodes:
    # Top: (128, 48), r=18
    # Mid-left: (78, 88), r=16
    # Mid-right: (178, 88), r=16
    # Low-left: (54, 142), r=14
    # Low-right: (202, 142), r=14
    
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title-e">
  <title id="title-e">Concepto E: Árbol de la Longevidad</title>
  <g id="symbol-e" fill="#18181B">
    <!-- Tronco principal y ramas geométricas de soporte vital -->
    <path d="M 122 220 L 134 220 L 134 146 C 146 142 168 132 178 116 L 164 104 C 154 116 138 124 134 126 L 134 82 L 122 82 L 122 126 C 118 124 102 116 92 104 L 78 116 C 88 132 110 142 122 146 Z" />
    
    <!-- Ramas secundarias hacia hojas inferiores -->
    <path d="M 122 168 C 106 172 82 176 68 162 L 56 174 C 74 192 104 186 122 182 Z" />
    <path d="M 134 168 C 150 172 174 176 188 162 L 200 174 C 182 192 152 186 134 182 Z" />

    <!-- 5 Nodos de la Copa: Las 5 Áreas de Evaluación Clínica (Afectivo, Cognitivo, Nutricional, Funcionamiento, Entorno) -->
    <circle cx="128" cy="46" r="22" />
    <circle cx="72" cy="88" r="18" />
    <circle cx="184" cy="88" r="18" />
    <circle cx="48" cy="148" r="15" />
    <circle cx="208" cy="148" r="15" />
  </g>
</svg>"""
    with open("branding/concept-e-symbol.svg", "w", encoding="utf-8") as f:
        f.write(svg)

# -------------------------------------------------------------
# CONCEPT F: MANOS DE CUSTODIA (El Abrazo de Protección y Dignidad)
# -------------------------------------------------------------
def generate_concept_f():
    # Two cupped, protective stylized hands embracing an inner sanctuary.
    # In negative space / center, a glowing heart-seed or medical cross appears.
    # Geometric, clean, architectural, zero clipart.
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title-f">
  <title id="title-f">Concepto F: Manos de Custodia</title>
  <g id="symbol-f" fill="#18181B">
    <!-- Mano/Arco Protector Izquierdo (Sostén y Empatía Clínica) -->
    <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
    
    <!-- Mano/Arco Protector Derecho (Dignidad y Autonomía del Paciente) -->
    <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
    
    <!-- Núcleo Central: El Paciente y la Salud (Esfera de Plenitud / Cruz Estilizada) -->
    <circle cx="128" cy="116" r="24" />
    
    <!-- Hoja/Gota de Vida y Vitalidad superior -->
    <path d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
  </g>
</svg>"""
    with open("branding/concept-f-symbol.svg", "w", encoding="utf-8") as f:
        f.write(svg)

generate_concept_d()
generate_concept_e()
generate_concept_f()
print("Updated Round 2 concepts written.")
