# Changelog - Cut & Stack Sorter

## [2.0.0] - 2025-10-10

### ✨ Major Features
- **Advanced Color Matching**: Shopee color normalization system
  - Distinguishes BLACK vs BLACKBERRY, BLUE vs BLUEBERRY
  - 8/8 test cases passing
  - Improved product grouping (X6 PINK: 16 pages, M87 BLUE: 13 pages)

### 🎯 Core Features (Stable)
- **Smart Product Filtering**: Family/Variant classification
- **TikTok Combo Detection**: Automatic detection of multi-quantity orders
  - Column-locking algorithm for proper stacking
  - N-spacing formula (N=6 for TikTok)
- **Shopee Processing**: 
  - Color-aware grouping
  - N-spacing formula (N=4 for Shopee)
- **Cut-and-Stack Imposition**: Multi-batch cutting support

### 🧪 Test Results
- **TikTok 1**: 236 pages, 8 combos detected ✅
- **TikTok 2**: 236 pages, 3 combos detected ✅
- **Shopee 1**: 200 pages, color matching active ✅
- **Shopee 2**: 200 pages, color matching active ✅

### 📁 New Files
- `shopee_color_matcher.py` - Color normalization engine
- `test_color_distinction.py` - Unit tests for color matching
- `analyze_shopee_grouping.py` - Grouping analysis tool
- `CURRENT_STATUS.md` - Development status documentation
- `TEST_REPORT_FINAL.md` - Comprehensive test results

### 🔧 Technical Improvements
- Enhanced Shopee product signature extraction
- Robust color variant detection
- Vietnamese color name support (Đen, Xanh, Xanh Dương, etc.)
- Exclude technical terms from color matching (USB, RGB, DPI, LED, etc.)

### 🚫 Removed Features
- No bold text formatting (stable version)
- No color highlighting in PDF (experimental features removed)

---

## [1.0.0] - Previous Version
- Basic sorting and imposition
- TikTok and Shopee support
- Simple family/variant grouping
