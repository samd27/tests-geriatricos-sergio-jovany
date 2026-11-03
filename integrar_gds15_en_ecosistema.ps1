# Script de orquestación de integración de GDS-15 en el ecosistema
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
python -X utf8 "$scriptDir\integrar_gds15_limpio.py"
