"""Script multiplataforma para detener todos los servicios de ambos repositorios.
Funciona en Windows, Linux y macOS sin depender de PowerShell o Bash.
"""
import subprocess
import sys
from pathlib import Path

def main():
    print("=" * 70)
    print("  DETENIENDO ECOSISTEMA COMPLETO DE EVALUACIÓN GERIÁTRICA INTEGRAL")
    print("=" * 70)

    current_repo = Path(__file__).resolve().parents[1]
    parent_dir = current_repo.parent
    sister_repo = parent_dir / "tests-geriatricos-microservicios"

    if not sister_repo.exists():
        sister_repo = Path(r"C:\Users\jovas\Music\tests-geriatricos-microservicios")

    steps = [
        ("Microservicios y Microfrontends (Áreas: Afectivo, Nutricional, Entorno)", current_repo / "docker-compose.yml"),
        ("Frontends Base (Shell Angular, Katz, Lawton, SPPB, Mini-Cog)", sister_repo / "frontends" / "docker-compose.yml"),
        ("Backend Base (Gateway, Auth, Workers, MySQL, RabbitMQ)", sister_repo / "backend" / "docker-compose.yml"),
    ]

    for idx, (nombre, compose_file) in enumerate(steps, start=1):
        print(f"\n[{idx}/3] Deteniendo {nombre}...")
        if compose_file.exists():
            subprocess.run(["docker", "compose", "-f", str(compose_file), "down"])
        else:
            print(f"  [AVISO] No se encontró el archivo: {compose_file}")

    print("\n" + "=" * 70)
    print("  ¡TODOS LOS CONTENEDORES Y SERVICIOS HAN SIDO DETENIDOS!")
    print("=" * 70 + "\n")

if __name__ == "__main__":
    main()

