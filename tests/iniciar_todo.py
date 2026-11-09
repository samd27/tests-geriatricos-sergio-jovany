"""Script multiplataforma para inicializar ambos repositorios y levantar todos los servicios.
Funciona en Windows, Linux y macOS sin depender de PowerShell o Bash.
"""
import subprocess
import sys
import time
from pathlib import Path

def main():
    print("=" * 70)
    print("  INICIANDO ECOSISTEMA COMPLETO DE EVALUACIÓN GERIÁTRICA INTEGRAL")
    print("=" * 70)

    current_repo = Path(__file__).resolve().parents[1]
    parent_dir = current_repo.parent
    sister_repo = parent_dir / "tests-geriatricos-microservicios"

    if not sister_repo.exists():
        sister_repo = Path(r"C:\Users\jovas\Music\tests-geriatricos-microservicios")

    steps = [
        ("Backend Base Esencial (MySQL, RabbitMQ, Auth, Gateway)", sister_repo / "backend" / "docker-compose.yml", ["mysql", "rabbitmq", "auth_service", "gateway"]),
        ("Frontend Base Esencial (Shell Angular)", sister_repo / "frontends" / "docker-compose.yml", ["shell"]),
        ("Microservicios y Microfrontends de este Repo", current_repo / "docker-compose.yml", []),
    ]

    for idx, (nombre, compose_file, services) in enumerate(steps, start=1):
        print(f"\n[{idx}/3] Levantando {nombre}...")
        if not compose_file.exists():
            print(f"  [ERROR] No se encontró el archivo: {compose_file}")
            sys.exit(1)

        cmd = ["docker", "compose", "-f", str(compose_file), "up", "-d"] + services
        res = subprocess.run(cmd)
        if res.returncode != 0:
            print(f"  [ERROR] Falló al levantar {compose_file}")
            sys.exit(res.returncode)

    print("\n" + "=" * 70)
    print("  ¡ECOSISTEMA LEVANTADO CON ÉXITO!")
    print("=" * 70)
    print("Acceso a la Plataforma:")
    print("  • Menú Principal (Shell): http://localhost:4200/sesion")
    print("  • Braden (UPP Directo):   http://localhost:4200/braden/form/G-010/P-001 (Microfrontend :4210)")
    print("  • GDS-15 Directo:         http://localhost:4200/gds15/form/G-010/P-001")
    print("  • Gateway API:            http://localhost:8000")
    print("  • RabbitMQ Management:    http://localhost:15672 (guest/guest)")
    print("=" * 70 + "\n")

if __name__ == "__main__":
    main()

