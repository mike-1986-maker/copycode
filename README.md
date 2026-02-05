# BetterDeal Chrome Extension

This repository contains the BetterDeal Chrome extension files at the repo root.

## Load the extension locally
1. Open **Chrome** and go to `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this repository folder (the same folder
   that contains `manifest.json`).

## Sync this repo with GitHub
If your GitHub repo is empty or missing these files, it means the files have
not been pushed yet. You must push from the folder that contains
`manifest.json`.

### Click-by-click (GitHub Desktop)
If you prefer not to use the command line, you can push with GitHub Desktop:

1. Install **GitHub Desktop** from https://desktop.github.com/
2. Open **GitHub Desktop**.
3. Click **File** → **Add Local Repository...**
4. Click **Choose...**, select the folder that contains `manifest.json`, then
   click **Add Repository**.
5. At the bottom-left, enter a summary like **"Add BetterDeal Chrome extension files"**.
6. Click **Commit to main**.
7. Click **Publish repository** (top-right).
8. In the publish dialog:
   - Keep the name as **copycode** (or your preferred name).
   - Choose **Public** or **Private**.
   - Uncheck **Keep this code private** if you want it public.
9. Click **Publish Repository**.
10. Open your GitHub repo in the browser and refresh — your files should appear.

### Fast fix for an empty GitHub repo
If your GitHub repo is empty, you can add the remote and push from this folder:

```bash
git init
git add .
git commit -m "Add BetterDeal Chrome extension files"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

> If you already have a remote set, skip the `git remote add` line.

### Verify you are in the right folder
Run this to confirm you are in the folder with the extension files:

```bash
cd /path/to/your/repo
ls
```

You should see:

```
manifest.json
popup.html
popup.js
popup.css
content.js
README.md
```

If you do, add and push:

```bash
git add .
git commit -m "Add BetterDeal Chrome extension files"
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

If you already have a remote set, skip the `git remote add` line.
