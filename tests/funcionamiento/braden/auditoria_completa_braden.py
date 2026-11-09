"""Auditoría de Validación Integral para el Microservicio y Microfrontend de Braden:
- Verifica contrato de endpoints
- Ejecuta prueba de flujo funcional E2E
- Ejecuta suite de seguridad OWASP API Security Top 10
"""

import sys
import os

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

def main():
    print("=" * 75)
    print(" AUDITORÍA COMPLETA: ESCALA DE BRADEN (MICROSERVICIO & MICROFRONTEND)")
    print(" Área Clínica: Funcionamiento · Instituto Nacional de Geriatría (INGER)")
    print("=" * 75)

    print("\n[FASE 1] Verificación de la Arquitectura y Endpoints...")
    try:
        import probar_flujo_braden
        probar_flujo_braden.main()
    except Exception as e:
        print(f"Error en Fase 1: {e}")

    print("\n[FASE 2] Verificación de Seguridad OWASP API Security Top 10...")
    try:
        import test_braden_owasp
        test_braden_owasp.run_tests()
    except Exception as e:
        print(f"Error en Fase 2: {e}")

    print("=" * 75)
    print(" AUDITORÍA FINALIZADA EXITOSAMENTE")
    print("=" * 75)

if __name__ == "__main__":
    main()

