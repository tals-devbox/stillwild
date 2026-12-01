$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
Add-Type -AssemblyName System.Drawing
$bitmap=New-Object System.Drawing.Bitmap 128,128
$graphics=[System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode=[System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([System.Drawing.Color]::Transparent)
$background=New-Object System.Drawing.Drawing2D.GraphicsPath
foreach($arc in @(@(0,0,48,48,180,90),@(80,0,48,48,270,90),@(80,80,48,48,0,90),@(0,80,48,48,90,90))){$background.AddArc($arc[0],$arc[1],$arc[2],$arc[3],$arc[4],$arc[5])}
$background.CloseFigure()
$ink=New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#173e40'))
$gold=New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#d8d7a1'))
$warm=New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#eac18a'))
$vein=New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#32635a')),4
$vein.StartCap=[System.Drawing.Drawing2D.LineCap]::Round;$vein.EndCap=[System.Drawing.Drawing2D.LineCap]::Round
$graphics.FillPath($ink,$background)
$leaf=New-Object System.Drawing.Drawing2D.GraphicsPath
$leaf.AddBezier(62,102,43,77,35,51,65,20)
$leaf.AddBezier(65,20,97,38,109,64,87,87)
$leaf.AddBezier(87,87,78,97,69,99,62,102)
$leaf.CloseFigure();$graphics.FillPath($gold,$leaf)
$graphics.DrawBezier($vein,58,110,62,74,71,53,82,35)
$graphics.DrawLine($vein,64,79,45,60);$graphics.DrawLine($vein,67,65,91,55);$graphics.DrawLine($vein,61,92,80,81)
$graphics.FillEllipse($warm,34,35,8,8);$graphics.FillEllipse($warm,96,88,6,6)
$handle=$bitmap.GetHicon();$icon=[System.Drawing.Icon]::FromHandle($handle)
$iconPath=Join-Path $projectRoot 'assets\icon.ico'
$stream=[IO.File]::Create($iconPath);$icon.Save($stream);$stream.Dispose()
$shell=New-Object -ComObject WScript.Shell
$shortcutPath=Join-Path ([Environment]::GetFolderPath('Desktop')) 'Stillwild.lnk'
$shortcut=$shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath='C:\Program Files\Google\Chrome\Application\chrome.exe'
$shortcut.Arguments='--app=https://tals-devbox.github.io/stillwild/'
$shortcut.WorkingDirectory=$projectRoot
$shortcut.IconLocation=$iconPath
$shortcut.Description='Stillwild: The Glassroot Journey — play the published game'
$shortcut.Save()
$graphics.Dispose();$bitmap.Dispose();$background.Dispose();$leaf.Dispose();$ink.Dispose();$gold.Dispose();$warm.Dispose();$vein.Dispose()
$check=$shell.CreateShortcut($shortcutPath)
[pscustomobject]@{Shortcut=$shortcutPath;Target=$check.TargetPath;Arguments=$check.Arguments;IconExists=(Test-Path -LiteralPath $iconPath);TargetExists=(Test-Path -LiteralPath $check.TargetPath)} | ConvertTo-Json -Compress
