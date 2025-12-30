# Deployment Guide - Stock Monitoring Application

This guide will help you deploy your stock monitoring application to **Vercel** (free hosting) and optionally set up **Supabase** (free database) for future cross-device sync.

## 🚀 Option 1: Deploy to Vercel (Recommended - Easiest)

Vercel offers free hosting with:
- ✅ Free SSL certificate
- ✅ Automatic deployments from Git
- ✅ Global CDN
- ✅ No credit card required
- ✅ Unlimited bandwidth (reasonable use)

### Prerequisites
1. A GitHub account (free)
2. Your code pushed to a GitHub repository

### Step-by-Step Deployment

#### Step 1: Push Your Code to GitHub

If you haven't already:

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - Stock Monitoring App"

# Create a new repository on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/stock-monitoring.git
git branch -M main
git push -u origin main
```

#### Step 2: Deploy to Vercel

1. **Go to [Vercel](https://vercel.com)** and sign up/login (you can use your GitHub account)

2. **Click "Add New Project"**

3. **Import your GitHub repository**
   - Select your `stock-monitoring` repository
   - Click "Import"

4. **Configure Project Settings**
   - **Framework Preset**: Vite (should auto-detect)
   - **Root Directory**: `./` (leave as default)
   - **Build Command**: `npm run build` (should auto-fill)
   - **Output Directory**: `dist` (should auto-fill)
   - **Install Command**: `npm install` (should auto-fill)

5. **Click "Deploy"**

6. **Wait for deployment** (usually 1-2 minutes)

7. **Your app is live!** 🎉
   - Vercel will provide a URL like: `https://stock-monitoring-xyz.vercel.app`
   - You can add a custom domain later if needed

#### Step 3: Automatic Deployments

- Every time you push to your `main` branch, Vercel will automatically redeploy
- You can also set up preview deployments for pull requests

### Troubleshooting

If you encounter issues:

1. **Build fails**: Check the build logs in Vercel dashboard
2. **404 errors on routes**: The `vercel.json` file should handle this with rewrites
3. **API issues**: Make sure your API keys are working (Alpha Vantage, NSE)

---

## 🗄️ Option 2: Add Database with Supabase (Optional - For Future)

If you want to sync data across devices instead of using localStorage, you can add Supabase:

### Supabase Free Tier Includes:
- ✅ 500 MB database storage
- ✅ 2 GB bandwidth/month
- ✅ 50,000 monthly active users
- ✅ PostgreSQL database
- ✅ Real-time subscriptions
- ✅ Row Level Security

### Setup Supabase (When Needed)

1. **Create Supabase Account**
   - Go to [supabase.com](https://supabase.com)
   - Sign up (free)
   - Create a new project

2. **Get Your Credentials**
   - Project URL: `https://your-project.supabase.co`
   - API Key (anon/public): Found in Settings > API

3. **Create Database Table**
   ```sql
   CREATE TABLE stocks (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     user_id UUID REFERENCES auth.users(id),
     stock_name VARCHAR(255) NOT NULL,
     buy_date DATE NOT NULL,
     buy_price DECIMAL(10, 2) NOT NULL,
     quantity INTEGER NOT NULL,
     target_price DECIMAL(10, 2),
     stop_loss DECIMAL(10, 2),
     created_at TIMESTAMP DEFAULT NOW(),
     updated_at TIMESTAMP DEFAULT NOW()
   );
   ```

4. **Update Your App** (Future work)
   - Install Supabase client: `npm install @supabase/supabase-js`
   - Replace localStorage calls with Supabase API calls
   - Add authentication if needed

---

## 🌐 Alternative Free Hosting Options

If you prefer other platforms:

### Netlify
- Similar to Vercel
- Free tier available
- Good for static sites
- [netlify.com](https://netlify.com)

### GitHub Pages
- Free hosting for static sites
- Requires building locally and pushing `dist` folder
- [pages.github.com](https://pages.github.com)

### Render
- Free tier for static sites
- Also offers free PostgreSQL database
- [render.com](https://render.com)

---

## 📝 Notes

1. **Current Setup**: Your app uses localStorage, so no database is needed right now
2. **Data Persistence**: Data is stored in the user's browser (localStorage)
3. **API Keys**: Make sure your Alpha Vantage API key is working (free tier: 5 calls/min, 500/day)
4. **CORS**: The production build uses `allorigins.win` as a CORS proxy for NSE API

---

## 🔄 Updating Your Deployed App

After making changes:

```bash
# Make your changes locally
# Then commit and push:
git add .
git commit -m "Your update message"
git push origin main
```

Vercel will automatically detect the push and redeploy your app!

---

## 🎯 Next Steps

1. ✅ Deploy to Vercel (follow Step 1-2 above)
2. ⏭️ Test your deployed app
3. ⏭️ (Optional) Add custom domain
4. ⏭️ (Future) Add Supabase if you need cross-device sync

---

## 🆘 Need Help?

- Vercel Docs: [vercel.com/docs](https://vercel.com/docs)
- Vercel Support: [vercel.com/support](https://vercel.com/support)
- Supabase Docs: [supabase.com/docs](https://supabase.com/docs)

