import os
import re

BASE_DIR = os.path.abspath(".")

header_files = [os.path.join(BASE_DIR, "componentes-base", "HeaderEvaluacion.tsx")]
for root, dirs, files in os.walk(os.path.join(BASE_DIR, "microservicios")):
    if "HeaderEvaluacion.tsx" in files and ("node_modules" not in root and "dist" not in root):
        header_files.append(os.path.join(root, "HeaderEvaluacion.tsx"))

NEW_HEADER_SVG_JSX = """            <div className="hidden sm:flex w-9 h-9 rounded-lg bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D] items-center justify-center shrink-0 shadow-sm" title="Ecosistema INGER · Tests Geriátricos">
              <svg
                viewBox="0 0 256 256"
                className="w-5 h-5 text-[#FAF7F2]"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
                <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
                <circle cx="128" cy="116" r="24" />
                <path fill="#C8AD8D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
              </svg>
            </div>"""

box_pattern = re.compile(
    r'<div className="hidden sm:flex w-9 h-9.*?</div>',
    re.DOTALL
)

count = 0
for hf in header_files:
    if os.path.exists(hf):
        with open(hf, "r", encoding="utf-8") as f:
            content = f.read()
        cleaned = box_pattern.sub(NEW_HEADER_SVG_JSX.strip(), content)
        with open(hf, "w", encoding="utf-8") as f:
            f.write(cleaned)
        count += 1

print(f"Cleaned {count} TSX files (no HTML comments in JSX).")
