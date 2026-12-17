# Registers the local scheduled regression run in Windows Task Scheduler (no GitHub / Jenkins needed).
#
#   powershell -ExecutionPolicy Bypass -File scripts\Heartfulness.org\register-scheduled-task.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\Heartfulness.org\register-scheduled-task.ps1 -Time 11:30
#   powershell -ExecutionPolicy Bypass -File scripts\Heartfulness.org\register-scheduled-task.ps1 -Remove
#
# Monday-Friday at -Time (default 20:00) it runs scripts/Heartfulness.org/scheduled-run.js --plan auto:
#   in-en every night plus that night's share of the weekly suites (NIGHTLY in scheduled-run.js), a status e-mail,
#   and a combined WEEKLY e-mail once all five nights have run (normally Friday).
# The task runs as the current user while that user is signed in (no password is stored), wakes the PC from sleep,
# and starts as soon as possible if the PC was off at the scheduled time. No administrator rights are needed.
param(
    [string]$Time = '20:00',
    [string]$Name = 'HFN Regression',
    [switch]$Remove
)
$ErrorActionPreference = 'Stop'

if ($Remove) {
    Unregister-ScheduledTask -TaskName $Name -Confirm:$false
    Write-Host "Removed scheduled task '$Name'."
    return
}

$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$node = (Get-Command node).Source
$script = Join-Path $root 'scripts\Heartfulness.org\scheduled-run.js'

$action = New-ScheduledTaskAction -Execute $node -Argument "`"$script`" --plan auto" -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At $Time
$settings = New-ScheduledTaskSettingsSet -WakeToRun -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Hours 16) -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $Name -Action $action -Trigger $trigger -Settings $settings -Principal $principal `
    -Description 'Heartfulness Playwright regression: in-en nightly + weekly suites split Mon-Fri 20:00; nightly and weekly status e-mails. Logs: logs\scheduled\' -Force | Out-Null

$t = Get-ScheduledTask -TaskName $Name
Write-Host "Scheduled task '$Name' registered: Monday-Friday at $Time (state: $($t.State))."
Write-Host "Next run: $((Get-ScheduledTaskInfo -TaskName $Name).NextRunTime)"
Write-Host "Run it now:  Start-ScheduledTask -TaskName '$Name'"
