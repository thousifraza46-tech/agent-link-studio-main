# HTTPS Setup for Local Development
# Enables microphone access for Reception Agent

Write-Host "`nSetting up HTTPS for localhost...`n" -ForegroundColor Cyan

# Check if mkcert is installed
$mkcert = Get-Command mkcert -ErrorAction SilentlyContinue

if ($mkcert) {
    Write-Host "[OK] mkcert is already installed!" -ForegroundColor Green
    Write-Host "Generating certificates..." -ForegroundColor Cyan
    
    # Install local CA
    mkcert -install
    
    # Generate certificates
    mkcert -key-file localhost-key.pem -cert-file localhost-cert.pem localhost 127.0.0.1 ::1
    
    Write-Host "`n[SUCCESS] SSL certificates created!`n" -ForegroundColor Green
    
} else {
    Write-Host "[WARNING] mkcert is not installed" -ForegroundColor Yellow
    Write-Host "`nInstall mkcert first:`n" -ForegroundColor White
    
    Write-Host "Option 1: Using Chocolatey" -ForegroundColor Cyan
    Write-Host "   choco install mkcert`n" -ForegroundColor White
    
    Write-Host "Option 2: Using Scoop" -ForegroundColor Cyan
    Write-Host "   scoop install mkcert`n" -ForegroundColor White
    
    Write-Host "Option 3: Manual Download" -ForegroundColor Cyan
    Write-Host "   Download from: https://github.com/FiloSottile/mkcert/releases`n" -ForegroundColor White
    
    $install = Read-Host "Install mkcert now using Chocolatey? (y/n)"
    
    if ($install -eq "y" -or $install -eq "Y") {
        Write-Host "`nInstalling mkcert..." -ForegroundColor Cyan
        choco install mkcert -y
        
        Write-Host "`nGenerating certificates..." -ForegroundColor Cyan
        mkcert -install
        mkcert -key-file localhost-key.pem -cert-file localhost-cert.pem localhost 127.0.0.1 ::1
        
        Write-Host "`n[SUCCESS] SSL certificates created!`n" -ForegroundColor Green
    } else {
        Write-Host "`nPlease install mkcert manually and run this script again." -ForegroundColor Yellow
        exit
    }
}

Write-Host "Next Steps:" -ForegroundColor Green
Write-Host "  1. Restart your dev server: npm run dev" -ForegroundColor White
Write-Host "  2. Access at: https://localhost:8080" -ForegroundColor Cyan
Write-Host "  3. Microphone access will now work!`n" -ForegroundColor Green
