Build & Packaging (Windows)

Prerequisites:
- Node.js (v18+ recommended)
- npm
- Optional: Install Python if you want the packaged app to call the .py script instead of bundled exe

1) Install dependencies (in project root and pdf-sorter):

```powershell
cd D:\Cut-Stack-Sorter-main\pdf-sorter
npm install
```

2) Build renderer and package installer (.exe) with electron-builder:

```powershell
# ensure electron-builder is installed (dev)
npm install -D electron-builder

# build the app (this will create an installer in dist/)
npm run package
```

Notes:
- We include `electron/bin/` and `sort_labels_pdf_v4_fixed.py` into the packaged app resources so the installer will contain the helper exe/script in the `resources/bin` directory.
- Minimize-to-tray behavior is implemented in `electron/main.cjs`. The tray icon uses `electron/bin/tray-icon.png` if present; otherwise, OS default icon will be used.
- For distribution, consider compiling the Python script into an exe (pyinstaller) and placing it under `electron/bin/` so end users don't need Python installed.
