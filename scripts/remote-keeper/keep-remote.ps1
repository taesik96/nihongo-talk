# keep-remote.ps1
# Checks that the Claude desktop app is running and starts it if not.
# Run by Task Scheduler (see install-task.ps1). Messages are ASCII on purpose
# (Windows PowerShell 5.1 garbles non-ASCII in scripts without a BOM).
#
# Use  -Diagnose  to print what the script sees, without starting anything.

param(
    [switch]$Diagnose
)

$ErrorActionPreference = 'Stop'

$logDir  = Join-Path $env:LOCALAPPDATA 'remote-keeper'
$logFile = Join-Path $logDir 'keeper.log'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Write-Log([string]$msg) {
    $line = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg
    Add-Content -Path $logFile -Value $line
    if ($Diagnose) { Write-Host $line }
    # keep the log small
    if ((Get-Item $logFile).Length -gt 200KB) {
        Get-Content $logFile -Tail 300 | Set-Content $logFile
    }
}

# The desktop app is an Electron app, so it has several "claude" processes.
# The Claude Code command line tool can also be named claude.exe, so we only
# count processes that live in the desktop app's install folders.
function Get-DesktopAppProcesses {
    Get-Process -Name 'claude' -ErrorAction SilentlyContinue | Where-Object {
        $p = $null
        try { $p = $_.Path } catch { }
        $p -and ($p -match 'AnthropicClaude|WindowsApps|\\Claude\\') -and ($p -notmatch '\\\.claude\\|\\\.local\\bin')
    }
}

function Start-DesktopApp {
    # 1) common install locations
    $candidates = @(
        (Join-Path $env:LOCALAPPDATA 'AnthropicClaude\claude.exe'),
        (Join-Path $env:LOCALAPPDATA 'Programs\Claude\Claude.exe'),
        (Join-Path $env:LOCALAPPDATA 'Programs\claude\Claude.exe'),
        (Join-Path $env:ProgramFiles 'Claude\Claude.exe')
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) {
            Write-Log "starting: $c"
            Start-Process -FilePath $c
            return $true
        }
    }
    # 2) Store (MSIX) install: launch through the Start menu entry.
    #    A browser-installed claude.ai web app is also named "Claude", so pick by AppID.
    $app = Get-StartApps | Where-Object {
        $_.Name -like 'Claude*' -and ($_.AppID -like 'Claude_*!*' -or $_.AppID -like '*AnthropicClaude*')
    } | Select-Object -First 1
    if ($app) {
        Write-Log "starting Start-menu app: $($app.Name) ($($app.AppID))"
        Start-Process 'explorer.exe' -ArgumentList ('shell:AppsFolder\' + $app.AppID)
        return $true
    }
    Write-Log 'ERROR: could not find the Claude desktop app to start'
    return $false
}

# Skip when there is no internet (Wi-Fi still reconnecting after sleep).
$online = $false
try {
    $online = (Test-NetConnection -ComputerName 'claude.ai' -Port 443 -WarningAction SilentlyContinue -InformationLevel Quiet)
} catch { }

$procs = @(Get-DesktopAppProcesses)

if ($Diagnose) {
    Write-Host "online (claude.ai:443): $online"
    Write-Host "desktop app processes: $($procs.Count)"
    $procs | ForEach-Object { Write-Host ("  pid {0}  {1}" -f $_.Id, $_.Path) }
    Write-Host "Start menu entries:"
    Get-StartApps | Where-Object { $_.Name -like 'Claude*' } | ForEach-Object { Write-Host ("  {0}  {1}" -f $_.Name, $_.AppID) }
    Write-Host "log file: $logFile"
    exit 0
}

if (-not $online) {
    Write-Log 'no internet yet, skipping this round'
    exit 0
}

if ($procs.Count -gt 0) {
    # running: nothing to do (log only now and then to keep the log short)
    if ((Get-Date).Minute -lt 5) { Write-Log "ok: desktop app running ($($procs.Count) processes)" }
    exit 0
}

Write-Log 'desktop app is NOT running -> starting it'
[void](Start-DesktopApp)
