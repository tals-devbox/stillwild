param([ValidateSet('Repo','Pages','Status')][string]$Mode='Status')
$ErrorActionPreference='Stop'
$account='tals-devbox'
$repository='stillwild'
$credentialInput="protocol=https`nhost=github.com`n`n"
$credentialText=$credentialInput | git -c credential.interactive=never credential fill 2>$null
if($LASTEXITCODE -ne 0){throw 'Saved GitHub authentication unavailable; no interactive login attempted.'}
$credentialValues=@{}
foreach($line in $credentialText){$pair=$line -split '=',2;if($pair.Count -eq 2){$credentialValues[$pair[0]]=$pair[1]}}
if(!$credentialValues.password){throw 'No saved GitHub credential.'}
$headers=@{Authorization=('Bearer '+$credentialValues.password);Accept='application/vnd.github+json';'X-GitHub-Api-Version'='2026-03-10';'User-Agent'='Stillwild-Development'}
function Request-GitHub([string]$Method,[string]$Path,$Payload=$null){
 $parameters=@{Method=$Method;Uri=('https://api.github.com'+$Path);Headers=$headers}
 if($null -ne $Payload){$parameters.ContentType='application/json';$parameters.Body=($Payload | ConvertTo-Json -Depth 8 -Compress)}
 Invoke-RestMethod @parameters
}
$identity=Request-GitHub 'GET' '/user'
if($identity.login -ne $account){throw 'Saved credential belongs to a different account. Stopped.'}
$repoPath='/repos/'+$account+'/'+$repository
if($Mode -eq 'Repo'){
 $repo=$null
 try{$repo=Request-GitHub 'GET' $repoPath}catch{if([int]$_.Exception.Response.StatusCode -ne 404){throw}}
 if(!$repo){$repo=Request-GitHub 'POST' '/user/repos' @{name=$repository;description='Stillwild: The Glassroot Journey — an original hand-painted, nonviolent jungle platformer.';private=$false;auto_init=$false;has_wiki=$false;has_projects=$false;homepage=('https://'+$account+'.github.io/'+$repository+'/')}}
 elseif($repo.description -notlike 'Stillwild: The Glassroot Journey*'){throw 'An unrelated repository already uses this name. No content changed.'}
 $origin=git remote get-url origin 2>$null
 if(!$origin){git remote add origin $repo.clone_url}
 elseif($origin -ne $repo.clone_url){throw 'Existing local origin differs; stopped.'}
 [pscustomobject]@{Login=$identity.login;Repository=$repo.html_url;Public=(!$repo.private)} | ConvertTo-Json -Compress
}else{
 $pages=$null
 try{$pages=Request-GitHub 'GET' ($repoPath+'/pages')}catch{if([int]$_.Exception.Response.StatusCode -ne 404){throw}}
 if(!$pages -and $Mode -eq 'Pages'){$pages=Request-GitHub 'POST' ($repoPath+'/pages') @{build_type='legacy';source=@{branch='main';path='/'}}}
 if($pages){[pscustomobject]@{URL=$pages.html_url;Status=$pages.status;Branch=$pages.source.branch;Path=$pages.source.path} | ConvertTo-Json -Compress}else{Write-Output 'Pages not configured'}
}
