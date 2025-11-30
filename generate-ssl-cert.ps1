# Generate self-signed SSL certificate for localhost development
# This allows microphone/camera access in Chrome/Edge

Write-Host "Generating self-signed SSL certificate for localhost..." -ForegroundColor Green

# Check if OpenSSL is available
$openssl = Get-Command openssl -ErrorAction SilentlyContinue

if ($openssl) {
    Write-Host "Using OpenSSL to generate certificates..." -ForegroundColor Cyan
    
    # Generate private key
    openssl genrsa -out localhost-key.pem 2048
    
    # Generate certificate
    openssl req -new -x509 -sha256 -key localhost-key.pem -out localhost-cert.pem -days 365 `
        -subj "/C=US/ST=State/L=City/O=Development/CN=localhost" `
        -addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1,IP:0.0.0.0"
    
    Write-Host "`n✅ SSL certificates generated successfully!" -ForegroundColor Green
    Write-Host "Files created:" -ForegroundColor Yellow
    Write-Host "  - localhost-key.pem (private key)" -ForegroundColor White
    Write-Host "  - localhost-cert.pem (certificate)" -ForegroundColor White
    
} else {
    Write-Host "OpenSSL not found. Using PowerShell certificate generation..." -ForegroundColor Cyan
    
    # Generate certificate using PowerShell
    $cert = New-SelfSignedCertificate `
        -DnsName "localhost", "127.0.0.1" `
        -CertStoreLocation "cert:\CurrentUser\My" `
        -NotAfter (Get-Date).AddYears(1) `
        -KeyAlgorithm RSA `
        -KeyLength 2048 `
        -HashAlgorithm SHA256 `
        -KeyExportPolicy Exportable `
        -Subject "CN=localhost"
    
    # Export certificate
    $certPath = "cert:\CurrentUser\My\$($cert.Thumbprint)"
    $pwd = ConvertTo-SecureString -String "password" -Force -AsPlainText
    
    # Export to PFX first
    Export-PfxCertificate -Cert $certPath -FilePath "localhost.pfx" -Password $pwd | Out-Null
    
    # Convert PFX to PEM using certutil
    certutil -exportPFX -p "password" "My\$($cert.Thumbprint)" "localhost.pfx" | Out-Null
    
    # For PowerShell method, we need to manually extract key and cert
    # This is a simplified approach - for production, use OpenSSL
    $certContent = [System.Convert]::ToBase64String($cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert))
    $pemCert = "-----BEGIN CERTIFICATE-----`n"
    for ($i = 0; $i -lt $certContent.Length; $i += 64) {
        $pemCert += $certContent.Substring($i, [Math]::Min(64, $certContent.Length - $i)) + "`n"
    }
    $pemCert += "-----END CERTIFICATE-----"
    
    Set-Content -Path "localhost-cert.pem" -Value $pemCert
    
    Write-Host "`n⚠️  WARNING: PowerShell method has limitations." -ForegroundColor Yellow
    Write-Host "For best results, please install OpenSSL:" -ForegroundColor Yellow
    Write-Host "  1. Download from: https://slproweb.com/products/Win32OpenSSL.html" -ForegroundColor White
    Write-Host "  2. Or use Chocolatey: choco install openssl" -ForegroundColor White
    Write-Host "  3. Then run this script again" -ForegroundColor White
    Write-Host "`nAlternatively, use mkcert (recommended):" -ForegroundColor Yellow
    Write-Host "  1. Download from: https://github.com/FiloSottile/mkcert/releases" -ForegroundColor White
    Write-Host "  2. Run: mkcert -install" -ForegroundColor White
    Write-Host "  3. Run: mkcert localhost 127.0.0.1 ::1" -ForegroundColor White
}

Write-Host "`n📋 Next steps:" -ForegroundColor Green
Write-Host "1. Trust the certificate in your browser (you'll see a warning on first visit)" -ForegroundColor White
Write-Host "2. Restart your dev server: npm run dev" -ForegroundColor White
Write-Host "3. Access your app at: https://localhost:8080" -ForegroundColor White
Write-Host "4. Accept the security warning (click 'Advanced' > 'Proceed to localhost')" -ForegroundColor White
Write-Host "5. Now microphone access will work!" -ForegroundColor White
