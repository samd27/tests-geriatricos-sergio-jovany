# ==============================================================================
# Abrir Test de Evaluacion Geriatrica en el Navegador con Token
# Uso: .\abrir_test.ps1 [idGeriatra] [idPaciente] [test]
# Ejemplo: .\abrir_test.ps1 G-010 P-001 maltrato
#          .\abrir_test.ps1 G-010 P-001 gds15
#          .\abrir_test.ps1 G-010 P-001 mna
#          .\abrir_test.ps1 G-010 P-001 barreras-entorno
#          .\abrir_test.ps1 G-010 P-001 braden
#          .\abrir_test.ps1 G-010 P-001 norton
#          .\abrir_test.ps1 G-010 P-001 frail
# ==============================================================================
param (
    [string]$IdGeriatra = "G-010",
    [string]$IdPaciente = "P-001",
    [string]$Test = "gds15"
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
python "$scriptDir\abrir_test.py" $IdGeriatra $IdPaciente $Test

