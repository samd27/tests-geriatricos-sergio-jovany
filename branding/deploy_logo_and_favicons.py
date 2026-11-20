import os
import re
import glob
import shutil
import subprocess
from PIL import Image

BASE_DIR = os.path.abspath(".")
SHELL_DIR = os.path.abspath(r"C:\Users\sersh\Documents\tests-geriatricos-microservicios\frontends\shell")

# 1. Ensure branding folder exists
os.makedirs("branding", exist_ok=True)

# 2. Write official branded favicon.svg
FAVICON_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <rect width="256" height="256" rx="56" fill="#3C2415"/>
  <rect x="8" y="8" width="240" height="240" rx="48" fill="none" stroke="#B38E5D" stroke-width="8" opacity="0.75"/>
  <g fill="#FAF7F2">
    <!-- Mano/Arco Protector Izquierdo (Sostén y Empatía Clínica) -->
    <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
    <!-- Mano/Arco Protector Derecho (Dignidad y Autonomía) -->
    <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
    <!-- Núcleo Central: El Paciente y la Salud -->
    <circle cx="128" cy="116" r="24" />
    <!-- Destello de Autonomía / Vida -->
    <path fill="#C8AD8D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
  </g>
</svg>"""

with open("branding/favicon.svg", "w", encoding="utf-8") as f:
    f.write(FAVICON_SVG)
print("1. Written branding/favicon.svg")

# 3. Render high-res PNG for icon building
render_script = os.path.join(BASE_DIR, ".agents", "skills", "logo-design", "scripts", "render_png.py")
subprocess.run(["python", render_script, "branding/favicon.svg", "-o", "branding/favicon-256.png", "--size", "256"], check=True)

# 4. Generate multi-resolution favicon.ico using Pillow
img = Image.open("branding/favicon-256.png")
icon_sizes = [(16, 16), (32, 32), (48, 48), (64, 64)]
img.save("branding/favicon.ico", format="ICO", sizes=icon_sizes)
print("2. Generated branding/favicon.ico (16, 32, 48, 64 px)")

# 5. Deploy to Shell
if os.path.exists(SHELL_DIR):
    shell_src = os.path.join(SHELL_DIR, "src")
    shell_assets = os.path.join(shell_src, "assets")
    os.makedirs(shell_assets, exist_ok=True)
    
    # Copy favicons
    shutil.copy2("branding/favicon.ico", os.path.join(shell_src, "favicon.ico"))
    shutil.copy2("branding/favicon.svg", os.path.join(shell_assets, "favicon.svg"))
    shutil.copy2("branding/concept-f-symbol.svg", os.path.join(shell_assets, "logo-inger.svg"))
    print("3. Copied favicons and SVG to Shell (src/ and src/assets/)")
    
    # Update Shell index.html to support svg favicon with ico fallback
    shell_index = os.path.join(shell_src, "index.html")
    if os.path.exists(shell_index):
        with open(shell_index, "r", encoding="utf-8") as f:
            idx_content = f.read()
        
        # Replace favicon link
        new_favicon_tags = (
            '  <link rel="icon" type="image/svg+xml" href="assets/favicon.svg">\n'
            '  <link rel="alternate icon" type="image/x-icon" href="favicon.ico">'
        )
        if '<link rel="icon" type="image/x-icon" href="favicon.ico">' in idx_content:
            idx_content = idx_content.replace('<link rel="icon" type="image/x-icon" href="favicon.ico">', new_favicon_tags)
        elif '<link rel="icon"' not in idx_content:
            idx_content = idx_content.replace('</head>', f'{new_favicon_tags}\n</head>')
        
        with open(shell_index, "w", encoding="utf-8") as f:
            f.write(idx_content)
        print("4. Updated Shell index.html with SVG + ICO favicon links")

    # Update Shell sesion.component.html top bar
    shell_sesion_html = os.path.join(shell_src, "app", "sesion", "sesion.component.html")
    if os.path.exists(shell_sesion_html):
        with open(shell_sesion_html, "r", encoding="utf-8") as f:
            sesion_html = f.read()

        # Target old placeholder cross
        old_cross_pattern = re.compile(
            r'<div class="icono-plataforma" aria-hidden="true">\s*<!--.*?-->\s*<svg viewBox="0 0 40 40".*?</svg>\s*</div>',
            re.DOTALL
        )
        new_shell_logo = """<div class="icono-plataforma" aria-hidden="true">
          <!-- Emblema Oficial: Manos de Custodia (Salud Geriátrica INGER) -->
          <svg viewBox="0 0 40 40" class="svg-emblema" fill="none" role="img" aria-label="Logo INGER">
            <rect x="2" y="2" width="36" height="36" rx="8" fill="#5A3A25" stroke="#C8AD8D" stroke-width="1.5"/>
            <g transform="translate(6, 6) scale(0.109375)" fill="#FAF7F2">
              <!-- Mano/Arco Protector Izquierdo (Sostén y Empatía Clínica) -->
              <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
              <!-- Mano/Arco Protector Derecho (Dignidad y Autonomía) -->
              <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
              <!-- Núcleo Central: El Paciente y la Salud -->
              <circle cx="128" cy="116" r="24" />
              <!-- Destello de Autonomía / Vida -->
              <path fill="#C8AD8D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
            </g>
          </svg>
        </div>"""
        
        updated_sesion_html = old_cross_pattern.sub(new_shell_logo, sesion_html)
        if updated_sesion_html != sesion_html:
            with open(shell_sesion_html, "w", encoding="utf-8") as f:
                f.write(updated_sesion_html)
            print("5. Updated Shell sesion.component.html with official Manos de Custodia logo")
        else:
            print("Notice: Shell sesion.component.html pattern not matched or already replaced.")

# 6. Deploy to all Microfrontends
# Find all public directories
public_dirs = []
for root, dirs, files in os.walk(os.path.join(BASE_DIR, "microservicios")):
    if "public" in dirs and ("node_modules" not in root and "dist" not in root):
        public_dirs.append(os.path.join(root, "public"))

print(f"Found {len(public_dirs)} microfrontend public directories:")
for pdir in public_dirs:
    shutil.copy2("branding/favicon.ico", os.path.join(pdir, "favicon.ico"))
    shutil.copy2("branding/favicon.svg", os.path.join(pdir, "favicon.svg"))
    
    # Update public/index.html to add favicon tags
    idx_path = os.path.join(pdir, "index.html")
    if os.path.exists(idx_path):
        with open(idx_path, "r", encoding="utf-8") as f:
            content = f.read()
        
        # Check if favicon already linked
        if 'rel="icon"' not in content:
            fav_tags = (
                '  <link rel="icon" type="image/svg+xml" href="/favicon.svg">\n'
                '  <link rel="alternate icon" type="image/x-icon" href="/favicon.ico">\n'
            )
            content = content.replace("</head>", f"{fav_tags}</head>")
            with open(idx_path, "w", encoding="utf-8") as f:
                f.write(content)
print(f"6. Deployed favicon.ico and favicon.svg to {len(public_dirs)} microfrontends and updated index.html")

# 7. Update HeaderEvaluacion.tsx in componentes-base and all microfrontends
header_files = [os.path.join(BASE_DIR, "componentes-base", "HeaderEvaluacion.tsx")]
for root, dirs, files in os.walk(os.path.join(BASE_DIR, "microservicios")):
    if "HeaderEvaluacion.tsx" in files and ("node_modules" not in root and "dist" not in root):
        header_files.append(os.path.join(root, "HeaderEvaluacion.tsx"))

NEW_HEADER_SVG = """            <div className="hidden sm:flex w-9 h-9 rounded-lg bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D] items-center justify-center shrink-0 shadow-sm" title="Ecosistema INGER · Tests Geriátricos">
              <svg
                viewBox="0 0 256 256"
                className="w-5 h-5 text-[#FAF7F2]"
                fill="currentColor"
                aria-hidden="true"
              >
                <!-- Mano/Arco Protector Izquierdo (Sostén y Empatía Clínica) -->
                <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
                <!-- Mano/Arco Protector Derecho (Dignidad y Autonomía) -->
                <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
                <!-- Núcleo Central: El Paciente y la Salud -->
                <circle cx="128" cy="116" r="24" />
                <!-- Destello de Autonomía / Vida -->
                <path fill="#C8AD8D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
              </svg>
            </div>"""

old_header_box_pattern = re.compile(
    r'<div className="hidden sm:flex w-9 h-9 rounded-lg bg-\[#5A3A25\].*?<path d="M12 4v16M4 12h16"\s*/>\s*</svg>\s*</div>',
    re.DOTALL
)

updated_count = 0
for hf in header_files:
    if os.path.exists(hf):
        with open(hf, "r", encoding="utf-8") as f:
            content = f.read()
        
        new_content = old_header_box_pattern.sub(NEW_HEADER_SVG, content)
        if new_content != content:
            with open(hf, "w", encoding="utf-8") as f:
                f.write(new_content)
            updated_count += 1
        else:
            print(f"Warning: pattern did not match in {hf}")

print(f"7. Updated {updated_count} of {len(header_files)} HeaderEvaluacion.tsx files with official logo!")
