# LAYLA - allow phones on your home Wi-Fi (FARTUUN) to open the dev server at http://192.168.100.10:5173
# Run in an elevated PowerShell (Run as administrator):
#   powershell -ExecutionPolicy Bypass -File scripts\windows-lan-access.ps1            # enable
#   powershell -ExecutionPolicy Bypass -File scripts\windows-lan-access.ps1 -Remove    # undo
#
# What it changes (nothing else):
#   1. Marks the Wi-Fi connection as a *Private* network (asks first). Windows blocks Node.js on Public
#      networks with a block rule, and a block rule always beats any allow rule, so this is required.
#   2. Adds ONE inbound allow rule: TCP port 5173, Node.js only, Private profile only,
#      and only from devices in 192.168.100.0/24. No other ports; existing rules are not modified.
param(
  [string]$InterfaceAlias = 'Wi-Fi 2',
  [string]$ExpectedNetwork = 'FARTUUN',
  [string]$Subnet = '192.168.100.0/24',
  [switch]$Remove
)
$ErrorActionPreference = 'Stop'
$RuleName = 'LAYLA dev server (Vite 5173, 192.168.100.0/24 only)'
$Node = 'C:\Program Files\nodejs\node.exe'

# --- safety checks -----------------------------------------------------------------------------
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) { Write-Error 'Please run this script in PowerShell opened with "Run as administrator".'; exit 1 }

$netProfile = Get-NetConnectionProfile -InterfaceAlias $InterfaceAlias -ErrorAction SilentlyContinue
if (-not $netProfile) { Write-Error "No active network connection named '$InterfaceAlias'. Check: Get-NetConnectionProfile"; exit 1 }

if ($Remove) {
  Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule
  Write-Host "Removed firewall rule: $RuleName"
  $answer = Read-Host "Set '$($netProfile.Name)' back to Public? (y/N)"
  if ($answer -eq 'y') { Set-NetConnectionProfile -InterfaceAlias $InterfaceAlias -NetworkCategory Public; Write-Host 'Network set to Public.' }
  exit 0
}

if ($netProfile.Name -ne $ExpectedNetwork) {
  Write-Error "'$InterfaceAlias' is connected to '$($netProfile.Name)', not '$ExpectedNetwork'. Nothing changed."; exit 1
}
$ip = (Get-NetIPAddress -InterfaceAlias $InterfaceAlias -AddressFamily IPv4).IPAddress
if ($ip -notlike '192.168.100.*') {
  Write-Error "This PC's Wi-Fi address is $ip, which is not in $Subnet. Nothing changed."; exit 1
}
if (-not (Test-Path $Node)) { Write-Error "Node.js not found at $Node. Nothing changed."; exit 1 }

# --- 1. network category -----------------------------------------------------------------------
Write-Host "Network '$($netProfile.Name)' on '$InterfaceAlias' ($ip) is currently: $($netProfile.NetworkCategory)"
if ($netProfile.NetworkCategory -ne 'Private') {
  $answer = Read-Host "Is '$($netProfile.Name)' your trusted home Wi-Fi, and should it be marked Private? (y/N)"
  if ($answer -ne 'y') { Write-Host 'Nothing changed. Phones cannot connect while the network is Public.'; exit 0 }
  Set-NetConnectionProfile -InterfaceAlias $InterfaceAlias -NetworkCategory Private
  Write-Host "Network '$($netProfile.Name)' is now Private."
}

# --- 2. one firewall rule ----------------------------------------------------------------------
Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule   # re-runs replace it, never duplicate
New-NetFirewallRule -DisplayName $RuleName `
  -Description 'LAYLA E-Commerce local development (Vite). Remove with scripts\windows-lan-access.ps1 -Remove' `
  -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5173 `
  -Profile Private -RemoteAddress $Subnet -Program $Node | Out-Null
Write-Host "Added firewall rule: $RuleName"

Write-Host ''
Write-Host "Done. On your phone (connected to $ExpectedNetwork), open:  http://${ip}:5173"
