# Quick Deploy Guide 🚀

## Fastest Way to Deploy (5 minutes)

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Ready to deploy"
# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/stock-monitoring.git
git push -u origin main
```

### 2. Deploy to Vercel
1. Go to [vercel.com](https://vercel.com) → Sign up with GitHub
2. Click "Add New Project" → Import your repo
3. Click "Deploy" (settings auto-detected)
4. Done! Your app is live 🎉

**That's it!** Your app will be available at `https://your-app.vercel.app`

---

## What You Get (Free)

✅ **Vercel Hosting**
- Free SSL certificate
- Global CDN
- Automatic deployments
- No credit card needed

✅ **Current Setup**
- Uses browser localStorage (no database needed)
- Works offline (data stored locally)
- Free forever

---

## Optional: Add Database Later

If you want to sync data across devices:

1. **Supabase** (Recommended)
   - Free: 500MB database, 2GB bandwidth/month
   - [supabase.com](https://supabase.com)

2. **Firebase**
   - Free tier available
   - [firebase.google.com](https://firebase.google.com)

3. **MongoDB Atlas**
   - Free: 512MB storage
   - [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)

---

## Need Help?

See `DEPLOYMENT.md` for detailed instructions.

