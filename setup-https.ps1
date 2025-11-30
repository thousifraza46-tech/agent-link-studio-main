# Easy SSL Setup for Local Development
# This script helps you set up HTTPS for localhost to enable microphone access

Write-Host "`n🔒 Setting up HTTPS for localhost development`n" -ForegroundColor Cyan

Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray

# Check if mkcert is installed
$mkcert = Get-Command mkcert -ErrorAction SilentlyContinue

if ($mkcert) {
    Write-Host "✅ mkcert is already installed!" -ForegroundColor Green
    Write-Host "Generating certificates..." -ForegroundColor Cyan
    
    # Install local CA
    mkcert -install
    
    # Generate certificates
    mkcert -key-file localhost-key.pem -cert-file localhost-cert.pem localhost 127.0.0.1 ::1
    
    Write-Host "`n✅ SSL certificates created successfully!`n" -ForegroundColor Green
    
} else {
    Write-Host "⚠️  mkcert is not installed" -ForegroundColor Yellow
    Write-Host "`nPlease install mkcert using one of these methods:`n" -ForegroundColor White
    
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray
    Write-Host "`n🍫 Option 1: Using Chocolatey (Recommended)" -ForegroundColor Cyan
    Write-Host "   choco install mkcert" -ForegroundColor White
    Write-Host "   Then run this script again`n" -ForegroundColor Gray
    
    Write-Host "🥤 Option 2: Using Scoop" -ForegroundColor Cyan
    Write-Host "   scoop install mkcert" -ForegroundColor White
    Write-Host "   Then run this script again`n" -ForegroundColor Gray
    
    Write-Host "📦 Option 3: Manual Download" -ForegroundColor Cyan
    Write-Host "   1. Download from: https://github.com/FiloSottile/mkcert/releases" -ForegroundColor White
    Write-Host "   2. Rename to mkcert.exe and add to PATH" -ForegroundColor White
    Write-Host "   3. Run this script again`n" -ForegroundColor Gray
    
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray
    
    Write-Host "`n⚡ Quick Install (if you have Chocolatey):" -ForegroundColor Yellow
    $install = Read-Host "`nDo you want to install mkcert now using Chocolatey? (y/n)"
    
    if ($install -eq "y" -or $install -eq "Y") {
        Write-Host "`nInstalling mkcert..." -ForegroundColor Cyan
        choco install mkcert -y
        
        Write-Host "`nGenerating certificates..." -ForegroundColor Cyan
        mkcert -install
        mkcert -key-file localhost-key.pem -cert-file localhost-cert.pem localhost 127.0.0.1 ::1
        
        Write-Host "`n✅ SSL certificates created successfully!`n" -ForegroundColor Green
    } else {
        Write-Host "`nPlease install mkcert manually and run this script again." -ForegroundColor Yellow
        exit
    }
}

Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray

Write-Host "`n📋 Next Steps:" -ForegroundColor Green
Write-Host "   1. Files created:" -ForegroundColor White
Write-Host "      • localhost-key.pem" -ForegroundColor Gray
Write-Host "      • localhost-cert.pem" -ForegroundColor Gray
Write-Host "`n   2. Restart your dev server:" -ForegroundColor White
Write-Host "      npm run dev" -ForegroundColor Cyan
Write-Host "`n   3. Access your app at:" -ForegroundColor White
Write-Host "      https://localhost:8080" -ForegroundColor Cyan
Write-Host "      (note the https instead of http)" -ForegroundColor Gray
Write-Host "`n   4. ✅ Microphone access will now work!" -ForegroundColor Green

Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`n" -ForegroundColor Gray
