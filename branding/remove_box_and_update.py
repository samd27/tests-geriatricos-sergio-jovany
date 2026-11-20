import os
import re
import glob
import shutil
import subprocess
from PIL import Image

BASE_DIR = os.path.abspath(".")
SHELL_DIR = os.path.abspath(r"C:\Users\sersh\Documents\tests-geriatricos-microservicios\frontends\shell")

# 1. Update branding/favicon.svg (Pure logo without the square container)
FAVICON_SVG_NO_BOX = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <g fill="#3C2415">
    <!-- Mano/Arco Protector Izquierdo (Sostén y Empatía Clínica) -->
    <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
    <!-- Mano/Arco Protector Derecho (Dignidad y Autonomía) -->
    <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
    <!-- Núcleo Central: El Paciente y la Salud -->
    <circle cx="128" cy="116" r="24" />
    <!-- Destello de Autonomía / Vida -->
    <path fill="#B38E5D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
  </g>
</svg>"""

with open("branding/favicon.svg", "w", encoding="utf-8") as f:
    f.write(FAVICON_SVG_NO_BOX)

# Render 256px PNG with transparent background
render_script = os.path.join(BASE_DIR, ".agents", "skills", "logo-design", "scripts", "render_png.py")
subprocess.run(["python", render_script, "branding/favicon.svg", "-o", "branding/favicon-256.png", "--size", "256"], check=True)

# Generate transparent favicon.ico
img = Image.open("branding/favicon-256.png")
icon_sizes = [(16, 16), (32, 32), (48, 48), (64, 64)]
img.save("branding/favicon.ico", format="ICO", sizes=icon_sizes)
print("1. Regenerated transparent favicon.svg and favicon.ico (no square).")

# 2. Update Shell sesion.component.html (pure logo, no square/rect)
if os.path.exists(SHELL_DIR):
    shell_src = os.path.join(SHELL_DIR, "src")
    shell_assets = os.path.join(shell_src, "assets")
    
    # Copy new favicons
    shutil.copy2("branding/favicon.ico", os.path.join(shell_src, "favicon.ico"))
    shutil.copy2("branding/favicon.svg", os.path.join(shell_assets, "favicon.svg"))
    
    shell_sesion_html = os.path.join(shell_src, "app", "sesion", "sesion.component.html")
    if os.path.exists(shell_sesion_html):
        with open(shell_sesion_html, "r", encoding="utf-8") as f:
            sesion_html = f.read()

        # Replace platform icon with pure SVG logo (no rect/square)
        pure_shell_logo = """<div class="icono-plataforma" aria-hidden="true">
          <!-- Logo Oficial: Manos de Custodia (Salud Geriátrica INGER) -->
          <svg viewBox="0 0 256 256" class="svg-emblema" fill="#FAF7F2" role="img" aria-label="Logo INGER">
            <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
            <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
            <circle cx="128" cy="116" r="24" />
            <path fill="#C8AD8D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
          </svg>
        </div>"""

        shell_icon_pattern = re.compile(
            r'<div class="icono-plataforma" aria-hidden="true">.*?</div>',
            re.DOTALL
        )
        updated_sesion_html = shell_icon_pattern.sub(pure_shell_logo, sesion_html)
        with open(shell_sesion_html, "w", encoding="utf-8") as f:
            f.write(updated_sesion_html)
        print("2. Updated Shell sesion.component.html with pure logo (no square).")

# 3. Update HeaderEvaluacion.tsx across componentes-base and all microfrontends (pure SVG, no square div)
header_files = [os.path.join(BASE_DIR, "componentes-base", "HeaderEvaluacion.tsx")]
for root, dirs, files in os.walk(os.path.join(BASE_DIR, "microservicios")):
    if "HeaderEvaluacion.tsx" in files and ("node_modules" not in root and "dist" not in root):
        header_files.append(os.path.join(root, "HeaderEvaluacion.tsx"))

PURE_HEADER_SVG = """            <svg
              viewBox="0 0 256 256"
              className="hidden sm:block w-8 h-8 text-[#FAF7F2] shrink-0"
              fill="currentColor"
              aria-hidden="true"
              title="Ecosistema INGER · Tests Geriátricos"
            >
              <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
              <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
              <circle cx="128" cy="116" r="24" />
              <path fill="#C8AD8D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
            </svg>"""

box_div_pattern = re.compile(
    r'<div className="hidden sm:flex w-9 h-9.*?</div>',
    re.DOTALL
)

count = 0
for hf in header_files:
    if os.path.exists(hf):
        with open(hf, "r", encoding="utf-8") as f:
            content = f.read()
        cleaned = box_div_pattern.sub(PURE_HEADER_SVG, content)
        with open(hf, "w", encoding="utf-8") as f:
            f.write(cleaned)
        count += 1
print(f"3. Updated {count} HeaderEvaluacion.tsx files (no square div, direct SVG).")

# 4. Update favicons across all microfrontends
public_dirs = []
for root, dirs, files in os.walk(os.path.join(BASE_DIR, "microservicios")):
    if "public" in dirs and ("node_modules" not in root and "dist" not in root):
        public_dirs.append(os.path.join(root, "public"))

for pdir in public_dirs:
    shutil.copy2("branding/favicon.ico", os.path.join(pdir, "favicon.ico"))
    shutil.copy2("branding/favicon.svg", os.path.join(pdir, "favicon.svg"))
print(f"4. Re-copied transparent favicons to {len(public_dirs)} public directories.")
