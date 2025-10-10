# 📦 Cut & Stack Sorter v2.0.1 - Complete Installation Package

## 🚀 QUICK START

### 📥 Download & Install (3 bước đơn giản):

1. **Clone repository:**
   ```bash
   git clone https://github.com/khanhvu2003/Cut-Stack-Sorter-v1.git
   cd Cut-Stack-Sorter-v1
   ```

2. **Cài đặt Python dependencies:**
   ```bash
   pip install PyPDF2 reportlab
   ```

3. **Sử dụng ngay:**
   ```bash
   # TikTok
   python pdf-sorter/sort_labels_pdf_v4_fixed.py --tiktok "input.pdf" --impose-n-per-sheet 6 --cut-plan "10" --out "output.pdf"
   
   # Shopee
   python pdf-sorter/sort_labels_pdf_v4_fixed.py --shopee "input.pdf" --impose-n-per-sheet 4 --cut-plan "10" --out "output.pdf"
   ```

---

## 📋 System Requirements

### Minimum:
- **Python**: 3.8+ (recommend 3.11+)
- **RAM**: 2GB
- **Storage**: 100MB free space
- **OS**: Windows 10/11, macOS, Linux

### Dependencies:
- PyPDF2 (PDF manipulation)
- reportlab (PDF generation)

---

## 📦 Installation Options

### Option 1: Python Script (Recommended for Development)

#### Step 1: Install Python
Download from: https://www.python.org/downloads/
- ✅ Check "Add Python to PATH" during installation

#### Step 2: Install Dependencies
```bash
pip install PyPDF2 reportlab
```

#### Step 3: Run
```bash
cd pdf-sorter
python sort_labels_pdf_v4_fixed.py --help
```

---

### Option 2: Standalone Executable (Coming Soon)

For users without Python installed, we provide a standalone executable:
- Download `Cut-Stack-Sorter-Setup-v2.0.1.exe`
- Double-click to install
- Use GUI or command-line

**Status**: 🚧 Under development

---

## 📁 Project Structure

```
Cut-Stack-Sorter-v1/
├── 📄 README.md                    # This file
├── 📄 SETUP_INSTRUCTIONS.md        # Detailed setup guide
├── 📄 CHANGELOG.md                 # Version history
├── 📄 HDSD.md                      # Vietnamese user guide
│
├── 📂 pdf-sorter/                  # Main application
│   ├── sort_labels_pdf_v4_fixed.py         # Main engine ⭐
│   ├── shopee_color_matcher.py             # Color matching
│   ├── test_color_distinction.py           # Unit tests
│   ├── analyze_shopee_colors.py            # Analysis tools
│   ├── analyze_stacking_logic.py           # Stacking verification
│   ├── check_combo_logic.py                # Combo logic check
│   │
│   ├── 📄 VERSION                          # Current version: 2.0.1
│   ├── 📄 CHANGELOG.md                     # Detailed changes
│   ├── 📄 README.md                        # Module documentation
│   ├── 📄 CURRENT_STATUS.md                # Development status
│   ├── 📄 TEST_REPORT_FINAL.md             # Test results
│   ├── 📄 COMBO_FIX_REPORT.md              # Combo fix details
│   ├── 📄 SHOPEE_COLOR_TEST_REPORT.md      # Color test results
│   │
│   ├── 📂 Test/                            # Test files
│   │   ├── tiktok 1.pdf
│   │   ├── tiktok 2.pdf
│   │   ├── shopee 1.pdf
│   │   ├── shopee 2.pdf
│   │   └── 📂 out/                         # Output samples
│   │
│   ├── 📂 src/                             # Web UI (optional)
│   │   ├── main.jsx
│   │   ├── style.css
│   │   └── lib/
│   │
│   └── 📂 electron/                        # Desktop app (optional)
│       ├── main.cjs
│       └── preload.js
│
├── 📂 .venv/                       # Python virtual environment (optional)
└── 📄 package.json                 # Node.js config (for GUI)
```

---

## 🎯 Features

### ✨ Core Features:
- ✅ **Smart Product Filtering**: Automatic Family/Variant classification
- ✅ **Advanced Color Matching**: BLACK ≠ BLACKBERRY, BLUE ≠ BLUEBERRY
- ✅ **Combo Detection**: Multi-quantity order detection
- ✅ **Cut-and-Stack Imposition**: Optimized for batch cutting
- ✅ **Multi-Platform**: TikTok (6-up) and Shopee (4-up)
- ✅ **Vietnamese Support**: Đen, Xanh, Xanh Dương, etc.

### 🧪 Test Coverage:
- ✅ Color matching: 8/8 tests passed
- ✅ TikTok combo: 8 combos detected correctly
- ✅ Shopee grouping: Enhanced with color matching
- ✅ Column-locking: Verified for proper stacking

---

## 📖 Usage Examples

### TikTok Processing:
```bash
python pdf-sorter/sort_labels_pdf_v4_fixed.py \
    --tiktok "orders.pdf" \
    --impose-n-per-sheet 6 \
    --cut-plan "10,10,5" \
    --out "sorted_tiktok.pdf"
```

**Result**: 
- Sorts orders (SINGLE first, COMBO last)
- Groups by product family/variant
- Arranges for 6-up printing
- Combos locked in same column

### Shopee Processing:
```bash
python pdf-sorter/sort_labels_pdf_v4_fixed.py \
    --shopee "orders.pdf" \
    --impose-n-per-sheet 4 \
    --cut-plan "10,10" \
    --out "sorted_shopee.pdf"
```

**Result**:
- Color-aware grouping (BLACK ≠ BLACKBERRY)
- Vietnamese color name support
- 4-up arrangement for Shopee labels
- Optimized cutting plan

### Run Tests:
```bash
# Color matching tests
cd pdf-sorter
python test_color_distinction.py

# Combo logic verification
python check_combo_logic.py

# Stacking analysis
python analyze_stacking_logic.py

# Shopee color analysis
python analyze_shopee_colors.py
```

---

## 🔧 Configuration

### Parameters:

| Parameter | Values | Description |
|-----------|--------|-------------|
| `--tiktok FILE` | PDF path | Process TikTok labels |
| `--shopee FILE` | PDF path | Process Shopee labels |
| `--impose-n-per-sheet` | 4 or 6 | Labels per sheet (Shopee=4, TikTok=6) |
| `--cut-plan` | "10,20,5" | Sheets per batch (comma-separated) |
| `--tail-mode` | loose/pad | Handle incomplete batches |
| `--out FILE` | PDF path | Output file path |

### Examples:

```bash
# Simple sorting (no imposition)
python sort_labels_pdf_v4_fixed.py --tiktok "input.pdf"

# With imposition
python sort_labels_pdf_v4_fixed.py --tiktok "input.pdf" --impose-n-per-sheet 6 --cut-plan "10"

# Multiple batches
python sort_labels_pdf_v4_fixed.py --shopee "input.pdf" --impose-n-per-sheet 4 --cut-plan "20,20,10"

# Custom output
python sort_labels_pdf_v4_fixed.py --tiktok "input.pdf" --impose-n-per-sheet 6 --cut-plan "10" --out "my_output.pdf"
```

---

## 📊 Test Results

### Color Matching (8/8 passed):
```
✓ X6 Black         → BLACK
✓ X6 BlackBerry    → BLACKBERRY
✓ X6 Blue          → BLUE
✓ X6 Blueberry     → BLUEBERRY
✓ M87 Đen          → BLACK
✓ X6 Xanh          → BLUE
✓ X6 Xanh Dương    → BLUE
✓ M87 BlackBerry   → BLACKBERRY
```

### TikTok Processing:
- Input: 208 pages
- Output: 236 pages (with spacing)
- Combos: 8 detected, all at bottom
- Column-locking: ✅ Working

### Shopee Processing:
- Input: 200 pages
- Output: 200 pages
- Color matching: ✅ Active
- BLACK: 70 pages, BLACKBERRY: 6 pages ✅
- BLUE: 126 pages, BLUEBERRY: 13 pages ✅

---

## 🆘 Troubleshooting

### Issue: "ModuleNotFoundError: No module named 'PyPDF2'"
**Solution:**
```bash
pip install PyPDF2 reportlab
```

### Issue: "Python not found"
**Solution:**
1. Install Python from https://www.python.org/
2. Check "Add Python to PATH" during installation
3. Restart terminal

### Issue: "Permission denied"
**Solution:**
```bash
# Windows
python -m pip install --user PyPDF2 reportlab

# macOS/Linux
pip3 install --user PyPDF2 reportlab
```

### Issue: PDF output is empty
**Solution:**
- Check input PDF is valid
- Ensure input PDF contains text (not scanned images)
- Verify platform matches (--tiktok for TikTok, --shopee for Shopee)

---

## 📝 Version History

See [CHANGELOG.md](pdf-sorter/CHANGELOG.md) for detailed version history.

### Current Version: 2.0.1 (2025-10-10)
- ✅ Fixed combo positioning (all combos at bottom)
- ✅ Verified column-locking for stacking
- ✅ Enhanced Shopee color matching
- ✅ Complete test coverage

### Previous: 2.0.0 (2025-10-10)
- ✨ Advanced color matching system
- ✨ Vietnamese color name support
- ✨ Enhanced product grouping

---

## 🤝 Support

### Documentation:
- 📄 `SETUP_INSTRUCTIONS.md` - Detailed installation guide
- 📄 `pdf-sorter/README.md` - Module documentation
- 📄 `HDSD.md` - Vietnamese user guide
- 📄 `pdf-sorter/TEST_REPORT_FINAL.md` - Test results

### Issues:
- GitHub Issues: https://github.com/khanhvu2003/Cut-Stack-Sorter-v1/issues

---

## 📄 License

Internal use - Cut-Stack-Sorter-v1

---

## 👤 Author

**Khanh Vu**  
Year: 2025  
Version: 2.0.1

---

## 🎉 Quick Start Checklist

- [ ] Install Python 3.8+
- [ ] Clone repository
- [ ] Install dependencies: `pip install PyPDF2 reportlab`
- [ ] Test with sample files in `pdf-sorter/Test/`
- [ ] Run color tests: `python pdf-sorter/test_color_distinction.py`
- [ ] Process your first PDF!

**Need help?** See `SETUP_INSTRUCTIONS.md` for detailed step-by-step guide.

---

**Ready to use!** 🚀  
**Status**: ✅ Production Ready  
**Version**: 2.0.1  
**Last Updated**: 2025-10-10
