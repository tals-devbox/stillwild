param([switch]$NoBrowser)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$playUrl='http://127.0.0.1:4178/'
function Get-LocalGame {
 try { $response=Invoke-WebRequest -Uri $playUrl -TimeoutSec 2; if($response.Content -notmatch '<title>Stillwild'){throw 'Port 4178 is in use by another application.'}; return $true }
 catch { if($_.Exception.Message -like '*another application*'){throw}; return $false }
}
if(!(Get-LocalGame)){
 $nodeExe=(Get-Command node -ErrorAction Stop).Source
 $serverFile=Join-Path $PSScriptRoot 'serve.mjs'
 $cacheFolder=Join-Path $projectRoot '.cache'
 New-Item -ItemType Directory -Path $cacheFolder -Force | Out-Null
 Start-Process -FilePath $nodeExe -ArgumentList @(('"'+$serverFile+'"')) -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $cacheFolder 'local-server.log') -RedirectStandardError (Join-Path $cacheFolder 'local-server-error.log') | Out-Null
 $ready=$false
 for($attempt=0;$attempt -lt 30;$attempt++){Start-Sleep -Milliseconds 200;if(Get-LocalGame){$ready=$true;break}}
 if(!$ready){throw 'The local game server could not start. See .cache/local-server-error.log.'}
}
if(!$NoBrowser){Start-Process -FilePath 'C:\Program Files\Google\Chrome\Application\chrome.exe' -ArgumentList @('--app='+$playUrl) | Out-Null}
[pscustomobject]@{Ready=$true;URL=$playUrl;BrowserOpened=(!$NoBrowser)} | ConvertTo-Json -Compress
