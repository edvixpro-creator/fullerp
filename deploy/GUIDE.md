# EdvixPro – Hostinger Node.js Deployment Guide

A complete step-by-step guide for non-developers.

---

## What You Will Need (before you start)

| What | Where to get it | Cost |
|------|----------------|------|
| Hostinger VPS or Business hosting (Node.js support) | hostinger.com | Paid |
| A domain name | hostinger.com or any registrar | Paid |
| Neon database (PostgreSQL) | neon.tech | Free |
| Clerk account (authentication) | clerk.com | Free |
| WinSCP (Windows) or Cyberduck (Mac) — for file upload | Google them | Free |

---

## Part 1 – Build the App in Replit

1. Open the **Shell** tab in Replit (bottom of the screen).
2. Paste this command and press Enter:
   ```
   bash deploy/build.sh
   ```
3. Wait for it to finish (takes about 2–3 minutes). You will see **BUILD COMPLETE!** when done.
4. In the **Files** panel on the left, you will see a new file called `edvixpro-hostinger.zip`.
5. Right-click on it → **Download**. Save it to your computer.

---

## Part 2 – Set Up Your Free Database (Neon)

1. Go to **https://neon.tech** and sign up for a free account.
2. Click **Create a project** → name it `edvixpro` → click **Create project**.
3. On the next screen, look for the section called **Connection string**.
4. Click the **Copy** button next to the connection string that looks like:
   ```
   postgresql://alex:AbC123xYz@ep-cool-darkness.us-east-2.aws.neon.tech/edvixpro?sslmode=require
   ```
5. **Save this string somewhere** — you will need it in Part 4.

---

## Part 3 – Set Up Clerk for Production

1. Go to **https://dashboard.clerk.com** and log in.
2. Click on your EdvixPro application.
3. In the left sidebar, click **API Keys**.
4. Look for the section called **Production instance**.
   - If you only see Development keys, click **Switch to production** at the top.
5. Copy the **Publishable key** (starts with `pk_live_...`).
6. Copy the **Secret key** (starts with `sk_live_...`).
7. **Save both somewhere** — you will need them in Part 4.
8. Still in Clerk, go to **Domains** → add your Hostinger domain (e.g. `yourdomain.com`).

---

## Part 4 – Upload to Hostinger

### Option A — Using Hostinger File Manager (easier)

1. Log in to **hPanel** at https://hpanel.hostinger.com
2. Go to **Files → File Manager**.
3. Navigate to your website's root folder (usually `public_html` or similar).
4. Click **Upload** and select the `edvixpro-hostinger.zip` file from your computer.
5. After uploading, right-click the ZIP → **Extract** → extract to the current folder.
6. You should now see a `dist/` folder, `ecosystem.config.cjs`, `package.json`, etc.

### Option B — Using SSH (more control)

1. In hPanel, go to **Advanced → SSH Access** and enable SSH.
2. Note your SSH username and server IP address.
3. Use WinSCP (Windows) or Cyberduck (Mac) to connect:
   - **Host**: your server IP
   - **Username**: your SSH username
   - **Password**: your Hostinger account password
4. Upload and extract `edvixpro-hostinger.zip` to `/home/yourusername/edvixpro/`.

---

## Part 5 – Set Up Environment Variables

1. In the uploaded folder, find the file called `.env.example`.
2. Make a copy of it and rename the copy to `.env` (remove `.example`).
3. Open `.env` and fill in the values:
   - `DATABASE_URL` → paste the Neon connection string from Part 2
   - `CLERK_PUBLISHABLE_KEY` → paste from Part 3
   - `CLERK_SECRET_KEY` → paste from Part 3
   - `JWT_SECRET` → go to https://generate-secret.vercel.app/64 and paste what you get
   - `PRIVATE_OBJECT_DIR` → change `yourusername` to your actual Hostinger username
   - `PUBLIC_OBJECT_SEARCH_PATHS` → same, change `yourusername`
   - `PORT` → check your Hostinger Node.js app port (usually 3000)
4. Save the file.

---

## Part 6 – Set Up the Database Tables

1. In hPanel, go to **Advanced → SSH Access** and click **Connect** (opens a terminal in browser).
2. Navigate to your app folder:
   ```
   cd /home/yourusername/edvixpro
   ```
3. Run the database setup:
   ```
   DATABASE_URL="your-neon-connection-string" node -e "console.log('DB connection test')"
   ```
   If it prints without error, the database connection works.
4. The app will create tables automatically on first startup.

---

## Part 7 – Start the App with PM2

### If your Hostinger plan includes SSH:

1. SSH into your server (see Part 4, Option B).
2. Install PM2 globally (only needed once):
   ```
   npm install -g pm2
   ```
3. Navigate to your app folder:
   ```
   cd /home/yourusername/edvixpro
   ```
4. Edit `ecosystem.config.cjs` — change `yourusername` to your actual username.
5. Start the app:
   ```
   pm2 start ecosystem.config.cjs --env production
   ```
6. Make it auto-start after server reboots:
   ```
   pm2 save
   pm2 startup
   ```
   (Run the command it prints.)
7. Check the app is running:
   ```
   pm2 status
   ```
   You should see `edvixpro` with status `online`.

### If you are using Hostinger's Node.js hosting panel:

1. In hPanel, go to **Websites → Manage → Node.js**.
2. Click **Create application**.
3. Set:
   - **Node.js version**: 20.x
   - **Application root**: the folder where you uploaded the files
   - **Application startup file**: `dist/index.mjs`
4. Click **Create**.
5. In the same panel, add your environment variables (from your `.env` file) one by one.
6. Click **Start application**.

---

## Part 8 – Point Your Domain

1. In hPanel, go to **Domains → your domain → DNS / Nameservers**.
2. Make sure the domain points to your server IP address.
   - If using a VPS: add an **A record** pointing to your VPS IP.
   - If using Hostinger hosting: it may already be set up.
3. Wait 15–30 minutes for DNS to update.
4. Visit your domain — you should see the EdvixPro login page!

---

## Troubleshooting

| Problem | What to check |
|---------|--------------|
| White screen / nothing loads | Check PM2 logs: `pm2 logs edvixpro` |
| "Cannot connect to database" | Double-check the `DATABASE_URL` in your `.env` |
| Login/auth not working | Make sure Clerk production keys are set and domain is added in Clerk |
| 502 Bad Gateway | The Node.js app may not be running — run `pm2 status` |
| App shows errors after update | Run `pm2 restart edvixpro` |

---

## Updating the App in the Future

1. Make your changes in Replit.
2. Run `bash deploy/build.sh` again.
3. Download the new `edvixpro-hostinger.zip`.
4. Upload and extract it on Hostinger (overwrite the old files).
5. Run `pm2 restart edvixpro` via SSH.
