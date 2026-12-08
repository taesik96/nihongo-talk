# set-power.ps1
# Keeps the PC awake while plugged in (screen still turns off), so the
# remote connection does not drop. Needs an ADMIN PowerShell.
#   Apply:   .\set-power.ps1
#   Undo:    .\set-power.ps1 -Undo     (sleep after 30 min again)

param(
    [switch]$Undo
)

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host 'Please run this in an ADMIN PowerShell (right-click PowerShell -> Run as administrator).'
    exit 1
}

if ($Undo) {
    powercfg /change standby-timeout-ac 30
    powercfg /change monitor-timeout-ac 10
    Write-Host 'Back to: sleep after 30 min (plugged in).'
    exit 0
}

powercfg /change standby-timeout-ac 0      # never sleep when plugged in
powercfg /change monitor-timeout-ac 10     # screen off after 10 min
powercfg -h off                            # no hibernate / fast startup file
Write-Host 'Done: no sleep while plugged in, screen off after 10 min.'
powercfg /query SCHEME_CURRENT SUB_SLEEP STANDBYIDLE | Select-String 'AC Power Setting'
