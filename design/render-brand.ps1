# Renders the brand images in design/brand.html into public/ with headless Edge (or Chrome).
# Run from the project folder:  powershell -File design\render-brand.ps1
$browser = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
             "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
             "$env:ProgramFiles\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { throw 'Edge or Chrome is needed to render the images.' }
$page = 'file:///' + ((Resolve-Path 'design\brand.html').Path -replace '\\', '/')
$out = (Resolve-Path 'public').Path
$jobs = @(
  @{ asset = 'og';         file = 'og-image.png';          size = '1200,630'; bg = $false },
  @{ asset = 'logo';       file = 'logo.png';              size = '820,156';  bg = $true  },
  @{ asset = 'logo-light'; file = 'logo-light.png';        size = '820,156';  bg = $true  },
  @{ asset = 'icon';       file = 'icon-512.png';          size = '512,512';  bg = $true  }
)
foreach ($j in $jobs) {
  $args = @('--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=4000',
            "--window-size=$($j.size)", "--screenshot=$out\$($j.file)")
  if ($j.bg) { $args += '--default-background-color=00000000' }
  & $browser @args "$page`?asset=$($j.asset)" 2>$null | Out-Null
  Write-Host "made public\$($j.file)"
}
# Browsers will not open a window smaller than about 500 px, so the small icons are scaled down from the 512 px one.
Add-Type -AssemblyName System.Drawing
$big = [System.Drawing.Image]::FromFile("$out\icon-512.png")
foreach ($s in @(@{ n = 'apple-touch-icon.png'; px = 180 }, @{ n = 'icon-192.png'; px = 192 })) {
  $bmp = New-Object System.Drawing.Bitmap $s.px, $s.px
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($big, 0, 0, $s.px, $s.px); $g.Dispose()
  $bmp.Save("$out\$($s.n)", [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  Write-Host "made public\$($s.n)"
}
$big.Dispose()