# Cut & Stack Sorter v2.0.1

## 📥 Quick Download & Install

### ⚡ Fast Start (2 commands only!)

```bash
# 1. Clone (small download ~10MB source code only)
git clone https://github.com/khanhvu2003/Cut-Stack-Sorter-v1.git
cd Cut-Stack-Sorter-v1/pdf-sorter

# 2. Install & Run
pip install PyPDF2 reportlab
python sort_labels_pdf_v4_fixed.py --help
```

**Done!** You're ready to process PDFs! 🎉

> **Note**: Repository only contains source code (~10MB). Pre-built executables and node_modules are NOT included to keep download small. See `QUICKSTART.md` for build instructions if needed.

---

## 🎯 What's Included

✅ **Full Source Code** - All Python scripts  
✅ **Color Matching Engine** - Advanced Shopee color detection  
✅ **Test Suite** - 8/8 color tests + analysis tools  
✅ **Sample Files** - Test PDFs for TikTok & Shopee  
✅ **Documentation** - Complete setup & usage guides  

❌ **Not Included** (to keep repo small):  
- Pre-built .exe files (build yourself with PyInstaller)  
- node_modules folder (run npm install if needed)  
- Virtual environments (create your own)

---

## 📦 Features

### ✨ Core Features:
- **Smart Product Filtering**: Automatic Family/Variant classification
- **Advanced Color Matching**: BLACK ≠ BLACKBERRY, BLUE ≠ BLUEBERRY
- **Combo Detection**: Multi-quantity orders automatically detected & positioned at bottom
- **Cut-and-Stack Imposition**: Optimized for batch cutting with column-locking
- **Multi-Platform**: TikTok (6-up) and Shopee (4-up)
- **Vietnamese Support**: Đen, Xanh, Xanh Dương, etc.

### 🧪 Test Coverage:
- ✅ Color matching: 8/8 tests passed
- ✅ TikTok combo: Positions 192-199 (all at bottom)
- ✅ Column-locking: Verified for proper stacking
- ✅ Shopee grouping: BLACK (70) ≠ BLACKBERRY (6), BLUE (126) ≠ BLUEBERRY (13)

---

## 🚀 Usage

### TikTok Processing:
```bash
python sort_labels_pdf_v4_fixed.py \
    --tiktok "orders.pdf" \
    --impose-n-per-sheet 6 \
    --cut-plan "10" \
    --out "sorted_tiktok.pdf"
```

### Shopee Processing:
```bash
python sort_labels_pdf_v4_fixed.py \
    --shopee "orders.pdf" \
    --impose-n-per-sheet 4 \
    --cut-plan "10" \
    --out "sorted_shopee.pdf"
```

### Run Tests:
```bash
# Color matching tests (8/8 should pass)
python test_color_distinction.py

# Combo logic verification
python check_combo_logic.py

# Shopee color analysis
python analyze_shopee_colors.py
```

---

## 📖 Documentation

- **`QUICKSTART.md`** - Get started in 2 minutes
- **`SETUP_INSTRUCTIONS.md`** - Detailed installation guide  
- **`CHANGELOG.md`** - Version history
- **`COMBO_FIX_REPORT.md`** - Combo positioning fix details
- **`SHOPEE_COLOR_TEST_REPORT.md`** - Color matching test results
- **`HDSD.md`** - Vietnamese user guide

---

## 🔧 Build Standalone Executable (Optional)

```bash
pip install pyinstaller
pyinstaller --onefile sort_labels_pdf_v4_fixed.py
# Find .exe in dist/ folder
```

---

## 📊 Repository Info

| Info | Value |
|------|-------|
| **Download Size** | ~10MB (source code only) |
| **After Install** | ~50MB (with dependencies) |
| **Languages** | Python (main), JavaScript (optional UI) |
| **Dependencies** | PyPDF2, reportlab |
| **Python Version** | 3.8+ (3.11+ recommended) |

---

## ✅ Verify Installation

```bash
# Test color matching
python test_color_distinction.py
# Expected: "Results: 8 passed, 0 failed"

# Test with sample
python sort_labels_pdf_v4_fixed.py --tiktok "Test/tiktok 1.pdf" --impose-n-per-sheet 6 --cut-plan "10" --out "test.pdf"
# Expected: "Result has 236 pages"
```

---

## 🆘 Troubleshooting

### "Python not found"
Install from: https://www.python.org/downloads/  
✅ Check "Add Python to PATH"

### "Module not found"
```bash
pip install PyPDF2 reportlab
```

### Repository too large when cloning?
**Fixed in v2.0.1!** We removed large build artifacts. Repository is now ~10MB.

---

## 📝 Version History

### v2.0.1 (2025-10-10) - Current
- 🔧 Fixed combo positioning (all combos at bottom)
- ✅ Verified column-locking for stacking
- 📦 Cleaned repository (removed large build artifacts)
- 📖 Added QUICKSTART.md

### v2.0.0 (2025-10-10)
- ✨ Advanced color matching system
- ✨ Vietnamese color name support
- ✨ Enhanced product grouping

See `CHANGELOG.md` for complete history.

---

## 👤 Author

**Khanh Vu**  
**Year**: 2025  
**Version**: 2.0.1  

---

## 📄 License

Internal use - Cut-Stack-Sorter-v1

---

## 🎉 Getting Started Checklist

- [ ] Clone repository
- [ ] Install Python 3.8+
- [ ] Run `pip install PyPDF2 reportlab`
- [ ] Test with `python test_color_distinction.py`
- [ ] Process your first PDF!

**Need help?** See `QUICKSTART.md` or `SETUP_INSTRUCTIONS.md`

---

**Status**: ✅ Production Ready  
**Download**: https://github.com/khanhvu2003/Cut-Stack-Sorter-v1  
**Version**: 2.0.1  
**Last Updated**: 2025-10-10
