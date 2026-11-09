@echo off
echo ========================================================
echo Actualizando regla del Firewall de Windows para Tests
echo ========================================================
netsh advfirewall firewall set rule name="Tests Geriatricos Dev" new localport=4200-4215,8000-8015,8085
if %ERRORLEVEL% EQU 0 (
    echo.
    echo [EXITO] Regla 'Tests Geriatricos Dev' actualizada con puertos 4200-4215 y 8000-8015.
) else (
    echo.
    echo [ERROR] Asegurate de hacer clic derecho y seleccionar 'Ejecutar como administrador'.
)
echo.
pause

