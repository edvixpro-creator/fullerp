#!/bin/bash
# ============================================================
# EdvixPro – Hostinger Deployment Build Script
# Run this in the Replit Shell to produce a deployable package.
# ============================================================

set -e  # Stop on any error

echo ""
echo "🔨  Step 1 of 4: Building the API server..."
pnpm --filter @workspace/api-server run build
echo "✅  API server built."

echo ""
echo "🎨  Step 2 of 4: Building the main web app (at /app/) and landing page (at /)..."
BASE_PATH=/app/ PORT=1 \
  VITE_CLERK_PUBLISHABLE_KEY="pk_live_Y2xlcmsuZWR2aXhwcm8uY29tJA" \
  VITE_CLERK_PROXY_URL="https://edvixpro.com/api/__clerk" \
  pnpm --filter @workspace/school-saas run build

BASE_PATH=/ PORT=1 \
  pnpm --filter @workspace/edvixpro-landing run build
echo "✅  Web app and landing page built."

echo ""
echo "📦  Step 3 of 4: Assembling deployment package..."
rm -rf hostinger-deploy
mkdir -p hostinger-deploy/dist
mkdir -p hostinger-deploy/logs

# Copy the built API server
cp -r artifacts/api-server/dist/* hostinger-deploy/dist/

# School app → dist/public/ (served at /app/)
mkdir -p hostinger-deploy/dist/public
cp -r artifacts/school-saas/dist/public/* hostinger-deploy/dist/public/

# Landing page → dist/landing/ (served at /)
mkdir -p hostinger-deploy/dist/landing
cp -r artifacts/edvixpro-landing/dist/public/* hostinger-deploy/dist/landing/

# Copy PM2 config and .env template
cp deploy/ecosystem.config.cjs hostinger-deploy/
cp deploy/.env.example hostinger-deploy/.env.example

# Create a minimal package.json for Hostinger's Node.js runner
cat > hostinger-deploy/package.json << 'EOF'
{
  "name": "edvixpro",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node --enable-source-maps dist/index.mjs"
  }
}
EOF

echo ""
echo "🗜️   Step 4 of 4: Creating ZIP archive..."
cd hostinger-deploy
zip -r ../edvixpro-hostinger.zip . -x "*.DS_Store"
cd ..

echo ""
echo "============================================================"
echo "✅  BUILD COMPLETE!"
echo "============================================================"
echo ""
echo "Your deployment package is ready:"
echo "  📁 Folder:  hostinger-deploy/"
echo "  🗜️  ZIP:     edvixpro-hostinger.zip"
echo ""
echo "Next step: Download 'edvixpro-hostinger.zip' from the"
echo "Replit Files panel and upload it to Hostinger."
echo "Then follow the GUIDE.md instructions."
echo ""
