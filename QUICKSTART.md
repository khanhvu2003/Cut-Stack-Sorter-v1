# 🚀 Quick Start Guide - Cut & Stack Sorter v2.0.1

## ⚡ FASTEST WAY TO GET STARTED

### Method 1: Python Script (Recommended - Only 2 steps!)

#### 1️⃣ Clone Repository
```bash
git clone https://github.com/khanhvu2003/Cut-Stack-Sorter-v1.git
cd Cut-Stack-Sorter-v1/pdf-sorter
```

#### 2️⃣ Install & Run
```bash
# Install dependencies (once)
pip install PyPDF2 reportlab

# Run immediately!
python sort_labels_pdf_v4_fixed.py --help
```

**That's it!** You're ready to process PDFs! 🎉

---

## 📦 What You Get

### Included in Repository (Small Download ~10MB):
✅ All Python source code  
✅ Color matching engine  
✅ Test scripts  
✅ Sample test files  
✅ Complete documentation  
✅ Setup instructions  

### NOT Included (Optional):
❌ Pre-built executables (you can build yourself)  
❌ node_modules (npm install if needed)  
❌ Virtual environments (create your own)  

**Why?** Keeps repository small and fast to download!

---

## 📖 Usage Examples

### Process TikTok Orders:
```bash
python sort_labels_pdf_v4_fixed.py \
    --tiktok "your_orders.pdf" \
    --impose-n-per-sheet 6 \
    --cut-plan "10" \
    --out "sorted_output.pdf"
```

### Process Shopee Orders:
```bash
python sort_labels_pdf_v4_fixed.py \
    --shopee "your_orders.pdf" \
    --impose-n-per-sheet 4 \
    --cut-plan "10" \
    --out "sorted_output.pdf"
```

### Run Tests:
```bash
# Color matching tests
python test_color_distinction.py

# Combo logic check
python check_combo_logic.py

# Full analysis
python analyze_shopee_colors.py
```

---

## 🔧 Advanced: Build Standalone Executable (Optional)

If you want a standalone .exe file:

```bash
# Install PyInstaller
pip install pyinstaller

# Build executable
cd pdf-sorter
pyinstaller --onefile sort_labels_pdf_v4_fixed.py

# Find your .exe in dist/ folder
```

---

## 🆘 Troubleshooting

### "Python not found"
Install Python from: https://www.python.org/downloads/
✅ Check "Add Python to PATH" during installation

### "Module not found"
```bash
pip install PyPDF2 reportlab
```

### Still need help?
See full documentation:
- `SETUP_INSTRUCTIONS.md` - Detailed guide
- `README.md` - Complete documentation
- `HDSD.md` - Vietnamese guide

---

## ✅ Verify Installation

```bash
# Test color matching
python test_color_distinction.py
# Should show: "8 passed, 0 failed"

# Test with sample files
python sort_labels_pdf_v4_fixed.py --tiktok "Test/tiktok 1.pdf" --impose-n-per-sheet 6 --cut-plan "10" --out "test_output.pdf"
# Should create test_output.pdf with 236 pages
```

---

## 📊 Features

✅ Smart product filtering  
✅ Advanced color matching (BLACK ≠ BLACKBERRY)  
✅ Combo detection & positioning  
✅ Cut-and-stack imposition  
✅ Vietnamese language support  
✅ Comprehensive test coverage  

---

## 🎯 Repository Size

**Download size**: ~10MB (without build artifacts)  
**After install**: ~50MB (with Python dependencies)  
**Why so small?** We don't include:
- Pre-built executables
- node_modules folder
- Virtual environments
- Build artifacts

You can build these yourself if needed!

---

## 🚀 Ready in 2 Minutes!

1. Clone repo (30 seconds)
2. Install PyPDF2 (30 seconds)
3. Run script (instant!)

**Total time**: Less than 2 minutes! ⚡

---

**Version**: 2.0.1  
**Status**: ✅ Production Ready  
**Last Updated**: 2025-10-10

🎉 **Happy Sorting!**
