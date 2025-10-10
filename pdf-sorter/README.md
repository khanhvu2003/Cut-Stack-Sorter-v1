# Cut & Stack Sorter v2.0.0

## 🎯 Overview
Advanced PDF label sorting and imposition system for TikTok and Shopee orders with intelligent color matching and combo detection.

## ✨ Features

### Core Functionality
- **Smart Product Filtering**: Automatic Family/Variant classification
- **Advanced Color Matching**: Distinguishes similar color names (BLACK ≠ BLACKBERRY)
- **Combo Detection**: Automatic detection of multi-quantity orders
- **Cut-and-Stack Imposition**: Optimized for batch cutting and stacking
- **Multi-Platform Support**: TikTok (6-up) and Shopee (4-up)

### TikTok Processing
- Detects combo orders (Qty Total > 1)
- Column-locking algorithm for proper stacking
- N-spacing: 6 labels per sheet
- Automatic panel detection

### Shopee Processing
- Color-aware product grouping
- Vietnamese color name support
- N-spacing: 4 labels per sheet
- Total quantity detection (Tổng SL sản phẩm > 2)

## 📦 Installation

### Requirements
```bash
pip install PyPDF2 reportlab
```

### Files
- `sort_labels_pdf_v4_fixed.py` - Main sorting engine
- `shopee_color_matcher.py` - Color normalization module
- `test_color_distinction.py` - Unit tests

## 🚀 Usage

### TikTok Processing
```bash
python sort_labels_pdf_v4_fixed.py --tiktok "input.pdf" \
    --impose-n-per-sheet 6 \
    --cut-plan "10" \
    --out "output.pdf"
```

### Shopee Processing
```bash
python sort_labels_pdf_v4_fixed.py --shopee "input.pdf" \
    --impose-n-per-sheet 4 \
    --cut-plan "10" \
    --out "output.pdf"
```

### Parameters
- `--impose-n-per-sheet {4|6}`: Labels per sheet (Shopee=4, TikTok=6)
- `--cut-plan "20,20,10"`: Batch cutting plan (sheets per batch)
- `--tail-mode {loose|pad}`: Handle incomplete batches
- `--out`: Output PDF file path

## 🧪 Test Results

### Color Matching Tests
```
✓ X6 Black         → BLACK      ✓
✓ X6 BlackBerry    → BLACKBERRY ✓
✓ X6 Blue          → BLUE       ✓
✓ X6 Blueberry     → BLUEBERRY  ✓
✓ M87 Đen          → BLACK      ✓
✓ X6 Xanh          → BLUE       ✓
✓ X6 Xanh Dương    → BLUE       ✓
✓ M87 BlackBerry   → BLACKBERRY ✓

Results: 8/8 passed ✅
```

### TikTok Test Results
```
Input:  208 pages
Output: 236 pages
Combos: 8 detected
Status: ✅ PASS
```

### Shopee Test Results
```
Input:  200 pages
Output: 200 pages
Grouping: X6 PINK (16 pages), M87 BLUE (13 pages)
Status: ✅ PASS
```

## 📊 Algorithm

### Sorting Logic (V3)
1. **SINGLE before MIXED**: Single-quantity orders first
2. **Family Priority**: Most common family first
3. **Variant Priority**: Most common variant first
4. **Alphabetical**: A→Z within same family/variant

### Imposition Formula
For each batch of k sheets with N positions:
```
I[s*N + p] = T[p*k + s]
where:
  s = sheet index (0..k-1)
  p = position on sheet (0..N-1)
  T = sorted order
  I = imposed order
```

### Column-Locking (Combo)
- Each combo group placed entirely in ONE column
- Ensures proper N-spacing after cutting
- No group splitting across columns

## 🎨 Color Matching

### Supported Colors
- BLACK / ĐEN
- WHITE / TRẮNG
- BLUE / XANH / XANH DƯƠNG
- RED / ĐỎ
- GREEN / XANH LÁ
- YELLOW / VÀNG
- PINK / HỒNG
- PURPLE / TÍM
- ORANGE / CAM
- GRAY / XÁM
- BROWN / NÂU
- Special: BLACKBERRY, BLUEBERRY

### Normalization Rules
- Case-insensitive
- Accent-insensitive (Đen → Den → BLACK)
- Excludes technical terms (USB, RGB, DPI, LED, etc.)
- Prioritizes exact matches over partial matches

## 📁 Project Structure
```
pdf-sorter/
├── sort_labels_pdf_v4_fixed.py      # Main engine
├── shopee_color_matcher.py          # Color matching
├── test_color_distinction.py        # Unit tests
├── analyze_shopee_grouping.py       # Analysis tool
├── CHANGELOG.md                     # Version history
├── VERSION                          # Current version
├── CURRENT_STATUS.md                # Development status
└── Test/                            # Test files
    ├── tiktok 1.pdf
    ├── tiktok 2.pdf
    ├── shopee 1.pdf
    ├── shopee 2.pdf
    └── out/                         # Output files
```

## 🔧 Development

### Running Tests
```bash
# Color matching tests
python test_color_distinction.py

# Check combo logic
python check_combo_logic.py

# Analyze grouping
python analyze_shopee_grouping.py
```

### Key Modules
- `sort_pdf_v3_collect_indices()` - Main sorting logic
- `impose_cut_and_stack_combo_locked()` - Imposition with column-locking
- `get_shopee_product_signature()` - Color extraction
- `tiktok_extract_panels()` - TikTok parsing
- `shopee_extract_order()` - Shopee parsing

## 📝 Version History
See [CHANGELOG.md](CHANGELOG.md) for detailed version history.

---

## 🏗️ Build & Packaging (Windows)

### Prerequisites
- Node.js (v18+ recommended)
- npm
- Optional: Python for development

### Build Steps
1) Install dependencies:
```powershell
cd pdf-sorter
npm install
```

2) Package installer:
```powershell
npm run package
```

### Notes
- Electron app packages `electron/bin/` and `sort_labels_pdf_v4_fixed.py`
- Minimize-to-tray implemented in `electron/main.cjs`
- For distribution, compile Python to exe with pyinstaller

---

**Status**: ✅ Production Ready - All tests passing
**Last Updated**: 2025-10-10
**Version**: 2.0.0

