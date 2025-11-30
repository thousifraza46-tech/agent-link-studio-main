# 🚀 Deployment Guide for Reception Agent

## ⚠️ IMPORTANT: HTTPS is Required for Voice Features

Your Reception Agent **requires HTTPS** for microphone access in production. Here are your deployment options:

---

## ✅ Recommended: Deploy to Platforms with Auto-HTTPS

### Option 1: Vercel (Easiest) ⭐

**Why Vercel:**
- ✅ Free HTTPS automatically
- ✅ Perfect for React/Vite apps
- ✅ Global CDN
- ✅ Zero configuration

**Deploy Steps:**
```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel

# Follow prompts:
# - Set up and deploy? Y
# - Link to existing project? N
# - Project name? agent-link-studio
# - Directory? ./
# - Build command? npm run build
# - Output directory? dist
```

**Your app will be live at:** `https://your-project.vercel.app` 🎉

---

### Option 2: Netlify

**Deploy Steps:**
```bash
# Install Netlify CLI
npm i -g netlify-cli

# Login
netlify login

# Deploy
netlify deploy --prod

# Build directory: dist
```

**Or use Netlify UI:**
1. Go to [netlify.com](https://netlify.com)
2. Click "Add new site" → "Import from Git"
3. Connect your GitHub/GitLab repo
4. Build command: `npm run build`
5. Publish directory: `dist`
6. Deploy! ✅

---

### Option 3: GitHub Pages

**Setup:**
1. Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Build
        run: npm run build
        
      - name: Deploy
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

2. Enable GitHub Pages in repo settings
3. Select `gh-pages` branch
4. Access at: `https://username.github.io/repo-name`

---

### Option 4: Cloudflare Pages

1. Go to [pages.cloudflare.com](https://pages.cloudflare.com)
2. Connect your Git repository
3. Build settings:
   - Build command: `npm run build`
   - Output directory: `dist`
4. Deploy! ✅

**Features:**
- ✅ Free HTTPS
- ✅ Unlimited bandwidth
- ✅ Global CDN
- ✅ Excellent performance

---

## 🔧 Option: Self-Hosted with HTTPS

### Using Cloudflare (Free SSL)

1. **Deploy your app to any server** (DigitalOcean, AWS, etc.)
2. **Sign up at** [cloudflare.com](https://cloudflare.com) (free)
3. **Add your domain**
4. **Update nameservers** to Cloudflare's
5. **Enable SSL** (Flexible/Full)
6. ✅ Your site gets HTTPS automatically!

### Using Let's Encrypt (Nginx)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d yourdomain.com

# Auto-renewal is configured automatically
sudo certbot renew --dry-run
```

### Using Let's Encrypt (Apache)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-apache

# Get certificate
sudo certbot --apache -d yourdomain.com
```

---

## 🔄 Fallback: Text Mode (Non-HTTPS)

**Good news!** I've added a **text chat fallback mode** to your Reception Agent:

✅ If deployed on HTTP (non-HTTPS):
- Voice features automatically disabled
- Text input appears instead
- All visitor info extraction still works
- Agent responses still work
- No errors or crashes

**How it works:**
- Detects if HTTPS is not available
- Shows friendly message to user
- Provides text input field
- Extracts visitor information from typed text
- Agent responds via text

**This means your app will work on HTTP, but users won't get voice features.**

---

## 📋 Pre-Deployment Checklist

Before deploying, make sure:

- [ ] `npm run build` works without errors
- [ ] All environment variables are set
- [ ] API endpoints are configured for production
- [ ] Backend is deployed and accessible
- [ ] CORS is configured properly
- [ ] Domain/subdomain is ready (if using custom domain)

---

## 🔍 Testing After Deployment

1. **Visit your deployed URL**
2. **Check for HTTPS** (look for 🔒 in address bar)
3. **Test Reception Agent:**
   - If HTTPS: Voice mode should work
   - If HTTP: Text mode should activate
4. **Check browser console** (F12) for errors
5. **Test microphone permission** (if HTTPS)

---

## 🐛 Troubleshooting

### "Microphone not working after deployment"

**Cause:** Not using HTTPS

**Solution:**
1. Deploy to Vercel/Netlify/Cloudflare Pages (auto-HTTPS)
2. OR: Set up SSL certificate on your server
3. OR: Use text mode (fallback is already implemented)

### "Build fails on deployment"

**Check:**
- Node version matches (18.x recommended)
- All dependencies in `package.json`
- No TypeScript errors: `npm run build`

### "Backend API not connecting"

**Fix:**
1. Update API URLs in frontend code
2. Check CORS settings on backend
3. Ensure backend is deployed and running

---

## 🎯 Recommended Production Setup

```
Frontend (Vite React): Vercel/Netlify
Backend (FastAPI): Railway/Render/Fly.io
Database: Supabase/Planetscale
SSL: Automatic (handled by platforms)
```

---

## 📊 Performance Tips

1. **Enable Gzip compression** on server
2. **Set cache headers** for static assets
3. **Use CDN** (most platforms include this)
4. **Optimize images** before deployment
5. **Monitor with** Vercel Analytics or similar

---

## ✅ Post-Deployment

After successful deployment:

1. **Update environment variables** if needed
2. **Set up monitoring** (Sentry, LogRocket, etc.)
3. **Configure analytics** (Google Analytics, Plausible)
4. **Test on different browsers** (Chrome, Safari, Firefox, Edge)
5. **Test on mobile devices**
6. **Share your deployed link!** 🎉

---

## 🆘 Need Help?

**Common Issues:**
- [HTTPS Setup Guide](./HTTPS-SETUP.md)
- [Speech Recognition Test](https://localhost:8080/speech-test.html)

**Platform Docs:**
- [Vercel Docs](https://vercel.com/docs)
- [Netlify Docs](https://docs.netlify.com)
- [Cloudflare Pages Docs](https://developers.cloudflare.com/pages)

---

## 🎉 Summary

**For Voice Features:**
- ✅ Deploy to Vercel/Netlify/Cloudflare Pages (easiest)
- ✅ Or use Let's Encrypt on your server
- ✅ Or use Cloudflare for free SSL

**For Text-Only Mode:**
- ✅ Already built-in as fallback
- ✅ Works on HTTP
- ✅ No additional setup needed

**Choose your deployment platform and you're ready to go!** 🚀
