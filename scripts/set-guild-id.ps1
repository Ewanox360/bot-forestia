$ErrorActionPreference = 'Stop'

$envPath = '.env'
if (-not (Test-Path $envPath)) {
  Write-Error '.env introuvable'
}

$lines = Get-Content $envPath
$tokenLine = $lines | Where-Object { $_ -like 'DISCORD_TOKEN=*' } | Select-Object -First 1
$rulesLine = $lines | Where-Object { $_ -like 'RULES_CHANNEL_ID=*' } | Select-Object -First 1

if (-not $tokenLine) {
  Write-Error 'DISCORD_TOKEN manquant dans .env'
}

$token = $tokenLine.Split('=', 2)[1]
$rulesId = if ($rulesLine) { $rulesLine.Split('=', 2)[1] } else { '1473670037733904557' }
$headers = @{ Authorization = ('Bot ' + $token) }

$response = Invoke-RestMethod -Uri ('https://discord.com/api/v10/channels/' + $rulesId) -Headers $headers -Method Get
if (-not $response.guild_id) {
  Write-Error 'Impossible de recuperer guild_id depuis RULES_CHANNEL_ID'
}

$guildId = [string]$response.guild_id

if ($lines -match '^GUILD_ID=') {
  $updated = $lines -replace '^GUILD_ID=.*$', ('GUILD_ID=' + $guildId)
} else {
  $updated = @($lines + ('GUILD_ID=' + $guildId))
}

Set-Content -Path $envPath -Value $updated
Write-Output ('GUILD_ID_UPDATED=' + $guildId)
