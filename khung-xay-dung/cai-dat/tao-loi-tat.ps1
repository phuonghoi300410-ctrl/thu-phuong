# Tạo biểu tượng "Khung Xây dựng" trên màn hình nền (mở như app, kiểu Phanes) và, nếu thêm -TuBat, tự bật ngầm khi mở máy.
# Ví dụ:
#   powershell -ExecutionPolicy Bypass -File cai-dat\tao-loi-tat.ps1 -Ten "Khung Xây dựng" -Cong 4747
#   powershell -ExecutionPolicy Bypass -File cai-dat\tao-loi-tat.ps1 -Ten "Khung - Minh An (mẫu)" -Cong 4748 -DuLieu data\mau\mau-minh-an.json
#   thêm -TuBat để app tự chạy ngầm khi đăng nhập Windows; -Go để gỡ cả hai lối tắt của tên đó.
param([string]$Ten = 'Khung Xây dựng', [int]$Cong = 4747, [string]$DuLieu = '', [switch]$TuBat, [switch]$Go)
$ErrorActionPreference = 'Stop'
$app = Split-Path -Parent $PSScriptRoot
$vbs = Join-Path $PSScriptRoot 'mo-app.vbs'
$ico = Join-Path $PSScriptRoot 'khung.ico'
$desk = Join-Path ([Environment]::GetFolderPath('Desktop')) "$Ten.lnk"
$boot = Join-Path ([Environment]::GetFolderPath('Startup')) "$Ten (tu bat).lnk"
if ($Go) { Remove-Item -LiteralPath $desk, $boot -ErrorAction SilentlyContinue; Write-Output "Đã gỡ lối tắt $Ten."; exit 0 }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Error 'Máy chưa có Node.js (bản 18 trở lên). Cài Node.js trước.'; exit 1 }
$arg = "`"$vbs`" $Cong"; if ($DuLieu) { $arg += " `"$DuLieu`"" }
$w = New-Object -ComObject WScript.Shell
# WScript.Shell không lưu được tên file có dấu tiếng Việt: lưu tên tạm không dấu rồi đổi tên.
function Save-Shortcut($dest, $arguments, $desc) {
  $tmp = Join-Path (Split-Path -Parent $dest) ("khung-tam-" + [guid]::NewGuid().ToString('N').Substring(0, 8) + '.lnk')
  $s = $w.CreateShortcut($tmp); $s.TargetPath = 'wscript.exe'; $s.Arguments = $arguments; $s.WorkingDirectory = $app
  if (Test-Path $ico) { $s.IconLocation = "$ico,0" }; $s.Description = $desc; $s.Save()
  Move-Item -LiteralPath $tmp -Destination $dest -Force
  if (-not (Test-Path -LiteralPath $dest)) { throw "Không tạo được $dest" }
}
Save-Shortcut $desk $arg "Mở $Ten (cổng $Cong)"
Write-Output "Đã tạo biểu tượng trên màn hình nền: $desk"
if ($TuBat) {
  Save-Shortcut $boot "$arg /nen" "Tự bật $Ten khi mở máy"
  Write-Output "Đã cài tự bật ngầm khi mở máy: $boot"
}
