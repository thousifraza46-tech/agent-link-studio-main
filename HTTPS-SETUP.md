# 🔒 HTTPS Setup for Local Development

## Why HTTPS is Required

Modern browsers (Chrome, Edge, Safari) **require HTTPS** to access:
- 🎤 **Microphone** (Web Speech API)
- 📹 **Camera** (WebRTC)
- 📍 **Geolocation**
- 🔔 **Notifications**

Your Reception Agent needs microphone access, so HTTPS is mandatory.

---

## ✨ Quick Setup (Recommended)

### Option 1: Using mkcert (Easiest & Most Reliable)

1. **Install mkcert** (one-time setup):
   ```powershell
   # Using Chocolatey (recommended)
   choco install mkcert
   
   # OR using Scoop
   scoop install mkcert
   
   # OR download manually from:
   # https://github.com/FiloSottile/mkcert/releases
   ```

2. **Run the setup script**:
   ```powershell
   .\setup-https.ps1
   ```

3. **Restart your dev server**:
   ```powershell
   npm run dev
   ```

4. **Access at**: `https://localhost:8080` ✅

---

## 🔧 Manual Setup

If you prefer to set up manually:

```powershell
# Install local CA
mkcert -install

# Generate certificates
mkcert -key-file localhost-key.pem -cert-file localhost-cert.pem localhost 127.0.0.1 ::1

# Restart dev server
npm run dev
```

---

## 🌐 Alternative: Use Chrome Flags (Temporary Testing Only)

**⚠️ Not recommended for regular use, but works for quick testing:**

1. Navigate to: `chrome://flags/#unsafely-treat-insecure-origin-as-secure`
2. Add: `http://localhost:8080`
3. Set to: **Enabled**
4. Restart Chrome

This tells Chrome to treat your local HTTP site as secure.

---

## 🔍 Troubleshooting

### Certificate Warning on First Visit
When you first visit `https://localhost:8080`, you'll see a security warning:

1. Click **"Advanced"**
2. Click **"Proceed to localhost (unsafe)"**
3. This is normal for self-signed certificates!

### Certificate Not Working
```powershell
# Reinstall the local CA
mkcert -install

# Regenerate certificates
mkcert -key-file localhost-key.pem -cert-file localhost-cert.pem localhost 127.0.0.1 ::1

# Clear browser cache and restart
```

### Microphone Still Not Working
1. ✅ Check URL is `https://` not `http://`
2. ✅ Check browser permissions (click padlock icon)
3. ✅ Check microphone is connected and working
4. ✅ Try in Chrome/Edge (best support)

---

## 📁 Generated Files

After setup, these files will be created:
- `localhost-key.pem` - Private key (don't commit!)
- `localhost-cert.pem` - Certificate (don't commit!)

These are already in `.gitignore` so they won't be committed.

---

## 🚀 Production Deployment

For production, use proper SSL certificates from:
- Let's Encrypt (free)
- Cloudflare (free)
- Your hosting provider

Never use self-signed certificates in production!

---

## 📚 Additional Resources

- [mkcert GitHub](https://github.com/FiloSottile/mkcert)
- [Web Speech API Requirements](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [Chrome Secure Contexts](https://developer.chrome.com/docs/devtools/progressive-web-apps)

---

## ✅ Verification

After setup, you should see:
- ✅ URL shows `https://localhost:8080`
- ✅ Padlock icon in address bar
- ✅ No mixed content warnings
- ✅ Microphone permission prompt appears
- ✅ Speech recognition works!
