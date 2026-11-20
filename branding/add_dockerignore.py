import os

DOCKERIGNORE_CONTENT = """node_modules
dist
.git
.env
npm-debug.log
"""

count = 0
for root, dirs, files in os.walk("microservicios"):
    if os.path.basename(root).startswith("mf-"):
        di_path = os.path.join(root, ".dockerignore")
        with open(di_path, "w", encoding="utf-8") as f:
            f.write(DOCKERIGNORE_CONTENT)
        count += 1

print(f"Added .dockerignore to {count} microfrontend folders.")
