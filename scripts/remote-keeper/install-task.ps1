# install-task.ps1
# Registers a Task Scheduler job "ClaudeRemoteKeeper" that runs keep-remote.ps1
#   - when you log on
#   - every 5 minutes
#   - right after the PC wakes up from sleep
# Run in a normal (not admin) PowerShell:  .\install-task.ps1
# Remove it again:                         .\install-task.ps1 -Remove

param(
    [switch]$Remove
)

$ErrorActionPreference = 'Stop'
$taskName = 'ClaudeRemoteKeeper'

if ($Remove) {
    if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
        Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
        Write-Host "Removed task $taskName"
    } else {
        Write-Host "Task $taskName was not registered"
    }
    exit 0
}

$script = Join-Path $PSScriptRoot 'keep-remote.ps1'
if (-not (Test-Path $script)) { throw "keep-remote.ps1 not found next to this file: $script" }

$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "{0}"' -f $script)

# trigger 1: at logon
$tLogon = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME

# trigger 2: every 5 minutes, starting now
$tEvery = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
    -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Days 3650)

# trigger 3: after resume from sleep (Power-Troubleshooter event 1)
$tResume = $null
try {
    $cls = Get-CimClass -Namespace 'root/Microsoft/Windows/TaskScheduler' -ClassName 'MSFT_TaskEventTrigger'
    $tResume = New-CimInstance -CimClass $cls -ClientOnly
    $tResume.Subscription = '<QueryList><Query Id="0" Path="System"><Select Path="System">*[System[Provider[@Name=''Microsoft-Windows-Power-Troubleshooter''] and EventID=1]]</Select></Query></QueryList>'
    $tResume.Enabled = $true
    $tResume.Delay = 'PT30S'   # wait 30 s so Wi-Fi can reconnect
} catch {
    Write-Warning "Could not create the wake-up trigger ($_). The 5-minute trigger still covers it."
}

$triggers = @($tLogon, $tEvery)
if ($tResume) { $triggers += $tResume }

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 5)

# must run as the logged-in user (the desktop app needs your desktop)
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $triggers `
    -Settings $settings -Principal $principal -Force | Out-Null

Write-Host "Registered task $taskName"
Write-Host "Test it now:   Start-ScheduledTask -TaskName $taskName"
Write-Host "See the log:   Get-Content `"$env:LOCALAPPDATA\remote-keeper\keeper.log`" -Tail 20"
Write-Host "What it sees:  powershell -File `"$script`" -Diagnose"
