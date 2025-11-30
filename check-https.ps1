# Check HTTPS Setup Status

Write-Host "`n🔍 Checking HTTPS Setup Status...`n" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray

# Check for mkcert
$mkcert = Get-Command mkcert -ErrorAction SilentlyContinue
if ($mkcert) {
    Write-Host "✅ mkcert is installed" -ForegroundColor Green
} else {
    Write-Host "❌ mkcert is NOT installed" -ForegroundColor Red
    Write-Host "   Run: choco install mkcert" -ForegroundColor Yellow
}

# Check for certificates
$keyExists = Test-Path "localhost-key.pem"
$certExists = Test-Path "localhost-cert.pem"

if ($keyExists -and $certExists) {
    Write-Host "✅ SSL certificates exist" -ForegroundColor Green
    
    # Get certificate info
    $cert = Get-Content "localhost-cert.pem" -Raw
    Write-Host "   • localhost-key.pem ($(( Get-Item 'localhost-key.pem').Length) bytes)" -ForegroundColor Gray
    Write-Host "   • localhost-cert.pem ($(( Get-Item 'localhost-cert.pem').Length) bytes)" -ForegroundColor Gray
} else {
    Write-Host "❌ SSL certificates NOT found" -ForegroundColor Red
    Write-Host "   Run: .\setup-https.ps1" -ForegroundColor Yellow
}

# Check vite.config.ts
$viteConfig = Get-Content "vite.config.ts" -Raw
if ($viteConfig -match "https:") {
    Write-Host "✅ Vite config has HTTPS enabled" -ForegroundColor Green
} else {
    Write-Host "⚠️  Vite config needs HTTPS setup" -ForegroundColor Yellow
}

Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray

# Check if dev server is running
$devServer = Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue
if ($devServer) {
    Write-Host "`n🌐 Dev server is running on port 8080" -ForegroundColor Cyan
    Write-Host "   Access at: " -NoNewline -ForegroundColor White
    
    if ($keyExists -and $certExists) {
        Write-Host "https://localhost:8080" -ForegroundColor Green
    } else {
        Write-Host "http://localhost:8080" -ForegroundColor Yellow
        Write-Host "   ⚠️  Microphone won't work without HTTPS!" -ForegroundColor Red
    }
} else {
    Write-Host "`n⚪ Dev server is not running" -ForegroundColor Gray
    Write-Host "   Start with: npm run dev" -ForegroundColor White
}

Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray

# Summary
Write-Host "`n📋 Summary:" -ForegroundColor Cyan
if ($mkcert -and $keyExists -and $certExists) {
    Write-Host "   ✅ Everything is set up correctly!" -ForegroundColor Green
    Write-Host "   🎤 Microphone access should work" -ForegroundColor Green
    Write-Host "`n   Next: npm run dev" -ForegroundColor White
    Write-Host "   Then: https://localhost:8080`n" -ForegroundColor Cyan
} else {
    Write-Host "   ⚠️  Setup incomplete" -ForegroundColor Yellow
    Write-Host "`n   To fix:" -ForegroundColor White
    
    if (-not $mkcert) {
        Write-Host "   1. choco install mkcert" -ForegroundColor Yellow
    }
    if (-not ($keyExists -and $certExists)) {
        Write-Host "   2. .\setup-https.ps1" -ForegroundColor Yellow
    }
    Write-Host "   3. npm run dev" -ForegroundColor Yellow
    Write-Host "   4. Visit https://localhost:8080`n" -ForegroundColor Yellow
}

Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`n" -ForegroundColor Gray
