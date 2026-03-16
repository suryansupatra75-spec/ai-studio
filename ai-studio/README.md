# 🪞 AI Transformation Studio

12 AI-powered visual transformations — upload any photo and get a real AI-generated image.

## 🚀 Deploy to Netlify (3 steps)

### Option A — Drag & Drop (Easiest, no account needed for 1 site)
1. Run `npm install` then `npm run build` in this folder
2. Go to [netlify.com/drop](https://app.netlify.com/drop)
3. Drag the `dist/` folder onto the page → live in seconds!

### Option B — Connect GitHub (Best for updates)
1. Push this folder to a GitHub repo
2. Go to [app.netlify.com](https://app.netlify.com) → "Add new site" → "Import from Git"
3. Select your repo — Netlify auto-detects the settings from `netlify.toml`
4. Click **Deploy** → done!

## 💻 Run Locally
```bash
npm install
npm run dev
```
Then open http://localhost:5173

## 🔑 API Keys
This app uses:
- **Anthropic Claude API** — called directly from browser (free tier available at console.anthropic.com)
- **Pollinations.ai** — completely free, no key needed

## 📁 Project Structure
```
ai-transformation-studio/
├── index.html          # Entry HTML
├── netlify.toml        # Netlify build config
├── package.json        # Dependencies
├── vite.config.js      # Vite bundler config
└── src/
    ├── main.jsx        # React entry point
    └── App.jsx         # Full app (all 12 tools)
```
