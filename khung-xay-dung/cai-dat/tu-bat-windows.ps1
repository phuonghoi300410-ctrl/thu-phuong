# Cài (hoặc gỡ với -Go) lối tắt Startup để Khung Xây dựng tự bật ẩn khi đăng nhập Windows.
# App chạy qua cai-dat/giu-chay.mjs: dừng vì lỗi thì tự bật lại.
param([switch]$Go)
$app = Split-Path -Parent $PSScriptRoot
$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'KhungXayDung.lnk'
if ($Go) { Remove-Item $lnk -ErrorAction SilentlyContinue; Write-Output "Đã gỡ tự bật."; exit 0 }
$node = (Get-Command node -ErrorAction Stop).Source
$vbs = Join-Path $app 'cai-dat\chay-an.vbs'
Set-Content -Path $vbs -Encoding ASCII -Value @"
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = "$app"
sh.Run """$node"" cai-dat\giu-chay.mjs", 0, False
"@
$w = New-Object -ComObject WScript.Shell
$s = $w.CreateShortcut($lnk); $s.TargetPath = 'wscript.exe'; $s.Arguments = "`"$vbs`""; $s.WorkingDirectory = $app; $s.Save()
Write-Output "Đã cài tự bật: $lnk"
