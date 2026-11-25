@echo off
chcp 65001 >nul

:: Auto-elevacion con permisos de Administrador (UAC)
net session >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Solicitando permisos de Administrador...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process cmd.exe -ArgumentList '/k \"\"%~f0\"\"' -Verb RunAs"
    exit /b
)

echo ==============================================================================
echo   Configuracion de Firewall de Windows - Ecosistema Tests Geriatricos
echo ==============================================================================
echo.

set RULE_NAME=Tests Geriatricos Dev
set PORTS=80,8080,4200-4220,8000-8020,8085,3306,5672,15672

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
echo   - 80, 8080      : Reverse Proxy Unificado (Nginx)
echo   - 4200           : Shell Host (Angular)
echo   - 4201-4220      : Microfrontends (Norton, Braden, CARG, AAFP, G8, etc.)
echo   - 8000           : API Gateway (FastAPI)
echo   - 8001-8020      : Microservicios Backend (Norton, Frail, OARS, Diaz-Veiga, CARG, AAFP, G8, etc.)
echo   - 8085           : Mock API Pacientes
echo   - 3306, 5672     : MySQL, RabbitMQ
echo.
goto :fin

:error
echo.
echo ==============================================================================
echo [ERROR] Hubo un problema al aplicar la regla del Firewall.
echo Codigo de salida: %ERRORLEVEL%
echo ==============================================================================
echo.

:fin
pause