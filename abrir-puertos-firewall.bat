@echo off
chcp 65001 >nul
echo ==============================================================================
echo   Configuracion de Firewall de Windows - Ecosistema Tests Geriatricos
echo ==============================================================================
echo.

:: Comprobar si se ejecuta con permisos de Administrador
net session >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Se requieren privilegios de Administrador.
    echo.
    echo Por favor, haz clic derecho sobre este archivo y selecciona:
    echo   "Ejecutar como administrador"
    echo.
    pause
    exit /b 1
)

set RULE_NAME=Tests Geriatricos Dev
set PORTS=4200-4215,8000-8015,8085,3306,5672,15672

echo Verificando regla '%RULE_NAME%'...

netsh advfirewall firewall show rule name="%RULE_NAME%" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Actualizando regla existente con los puertos requeridos...
    netsh advfirewall firewall set rule name="%RULE_NAME%" new localport=%PORTS% >nul 2>&1
) else (
    echo Creando nueva regla en el Firewall...
    netsh advfirewall firewall add rule name="%RULE_NAME%" dir=in action=allow protocol=TCP localport=%PORTS% profile=any >nul 2>&1
)

if %ERRORLEVEL% NEQ 0 goto :error

echo.
echo ==============================================================================
echo [EXITO] Regla '%RULE_NAME%' configurada correctamente.
echo ==============================================================================
echo.
echo Puertos TCP habilitados:
echo   - 4200           : Shell Host (Angular)
echo   - 4201-4215      : Microfrontends (Barreras, MNA, GDS-15, CESD-7, Braden, Maltrato, Norton, etc.)
echo   - 8000           : API Gateway (FastAPI)
echo   - 8001-8015      : Microservicios Backend y Auth (Spring Boot 8005-8012 y servicios base)
echo   - 8085           : Mock API Pacientes
echo   - 3306           : Base de datos MySQL
echo   - 5672, 15672    : RabbitMQ Broker y Consola Web de Administracion
echo.
goto :fin

:error
echo.
echo ==============================================================================
echo [ERROR] Hubo un problema al aplicar la regla del Firewall.
echo Codigo de salida: %ERRORLEVEL%
echo Asegurate de ejecutar la consola o script como Administrador.
echo ==============================================================================
echo.

:fin
pause
