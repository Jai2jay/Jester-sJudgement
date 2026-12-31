$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
$distDir = Join-Path $rootDir 'dist'
$indexFile = Join-Path $distDir 'index.html'

if (-not (Test-Path $indexFile)) {
  Write-Host "Error: dist\index.html not found. Please run 'npm run build' first." -ForegroundColor Red
  Read-Host "Press Enter to exit"
  exit 1
}

$mimeTypes = @{
  '.html'  = 'text/html; charset=utf-8'
  '.js'    = 'text/javascript; charset=utf-8'
  '.mjs'   = 'text/javascript; charset=utf-8'
  '.css'   = 'text/css; charset=utf-8'
  '.json'  = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.svg'   = 'image/svg+xml'
  '.png'   = 'image/png'
  '.jpg'   = 'image/jpeg'
  '.jpeg'  = 'image/jpeg'
  '.gif'   = 'image/gif'
  '.webp'  = 'image/webp'
  '.ico'   = 'image/x-icon'
  '.mp3'   = 'audio/mpeg'
  '.wav'   = 'audio/wav'
  '.ogg'   = 'audio/ogg'
  '.woff'  = 'font/woff'
  '.woff2' = 'font/woff2'
}

function Find-ChromiumBrowser {
  $candidates = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles\BraveSoftware\Brave-Browser\Application\brave.exe",
    "$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
  )
  foreach ($exe in $candidates) {
    if ($exe -and (Test-Path $exe)) { return $exe }
  }
  return $null
}

# Bind ephemeral loopback port via TcpListener (no admin rights or URL ACLs required)
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = $listener.LocalEndpoint.Port
$url = "http://127.0.0.1:$port/"

$browserExe = Find-ChromiumBrowser
$browserProc = $null
$tempProfile = $null

if ($browserExe) {
  $tempProfile = Join-Path ([System.IO.Path]::GetTempPath()) ("jokers-wild-" + [System.Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Force -Path $tempProfile | Out-Null
  $browserArgs = @(
    "--app=$url",
    "--user-data-dir=$tempProfile",
    "--window-size=1440,900",
    "--start-maximized",
    "--no-first-run",
    "--no-default-browser-check",
    "--autoplay-policy=no-user-gesture-required"
  )
  $browserProc = Start-Process -FilePath $browserExe -ArgumentList $browserArgs -PassThru
} else {
  Start-Process $url | Out-Null
}

Write-Host "Joker's Wild Memory ready at $url" -ForegroundColor Green
if ($browserProc) {
  Write-Host "Close the game window to exit."
} else {
  Write-Host "Press Ctrl+C in this window to stop the game."
}

$distFull = [System.IO.Path]::GetFullPath($distDir)

function Send-HttpResponse($stream, [string]$status, [string]$contentType, [byte[]]$body, [string]$extraHeaders = '') {
  $header = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $($body.Length)`r`nAccept-Ranges: bytes`r`nConnection: close`r`n$extraHeaders`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($body.Length -gt 0) {
    $stream.Write($body, 0, $body.Length)
  }
}

try {
  while ($true) {
    if ($browserProc -and $browserProc.HasExited) {
      break
    }

    if (-not $listener.Pending()) {
      Start-Sleep -Milliseconds 50
      continue
    }

    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 2000
      $client.SendTimeout = 5000
      $stream = $client.GetStream()
      $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if (-not $requestLine) { continue }

      $rangeHeader = $null
      while ($true) {
        $line = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($line)) { break }
        if ($line -match '^Range:\s*(.+)$') {
          $rangeHeader = $matches[1].Trim()
        }
      }

      $parts = $requestLine.Split(' ')
      if ($parts.Length -lt 2) { continue }
      $method = $parts[0]
      $rawPath = ($parts[1].Split('?'))[0]
      $decodedPath = [System.Uri]::UnescapeDataString($rawPath)

      if ($decodedPath -eq '/') {
        $targetPath = $indexFile
      } else {
        $rel = $decodedPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
        $targetPath = [System.IO.Path]::GetFullPath((Join-Path $distFull $rel))
      }

      if (-not $targetPath.StartsWith($distFull, [System.StringComparison]::OrdinalIgnoreCase)) {
        Send-HttpResponse $stream '403 Forbidden' 'text/plain' ([System.Text.Encoding]::UTF8.GetBytes('Forbidden'))
        continue
      }

      if (-not (Test-Path -LiteralPath $targetPath -PathType Leaf)) {
        if (-not [System.IO.Path]::HasExtension($decodedPath)) {
          $targetPath = $indexFile
        } else {
          Send-HttpResponse $stream '404 Not Found' 'text/plain' ([System.Text.Encoding]::UTF8.GetBytes('Not Found'))
          continue
        }
      }

      $ext = [System.IO.Path]::GetExtension($targetPath).ToLowerInvariant()
      $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
      $allBytes = [System.IO.File]::ReadAllBytes($targetPath)

      if ($method -eq 'HEAD') {
        $header = "HTTP/1.1 200 OK`r`nContent-Type: $contentType`r`nContent-Length: $($allBytes.Length)`r`nAccept-Ranges: bytes`r`nConnection: close`r`n`r`n"
        $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
        $stream.Write($headerBytes, 0, $headerBytes.Length)
        continue
      }

      if ($rangeHeader -and $rangeHeader -match '^bytes=(\d*)-(\d*)$') {
        $start = if ($matches[1]) { [int]$matches[1] } else { 0 }
        $end = if ($matches[2]) { [int]$matches[2] } else { $allBytes.Length - 1 }
        if ($end -ge $allBytes.Length) { $end = $allBytes.Length - 1 }
        if ($start -le $end -and $start -ge 0) {
          $sliceLen = $end - $start + 1
          $slice = New-Object byte[] $sliceLen
          [System.Array]::Copy($allBytes, $start, $slice, 0, $sliceLen)
          $extra = "Content-Range: bytes $start-$end/$($allBytes.Length)`r`n"
          Send-HttpResponse $stream '206 Partial Content' $contentType $slice $extra
          continue
        }
      }

      Send-HttpResponse $stream '200 OK' $contentType $allBytes
    } catch {
      # Ignore broken-pipe / aborted requests from browser audio preload
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
  if ($tempProfile -and (Test-Path $tempProfile)) {
    Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $tempProfile
  }
}
