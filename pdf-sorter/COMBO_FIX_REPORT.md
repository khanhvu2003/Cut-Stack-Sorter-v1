# ✅ FIXED - Combo Logic & Stacking Analysis Report

**Date**: 2025-10-10  
**Issue**: TikTok combo không được đẩy xuống cuối và logic xếp chồng  
**Status**: ✅ RESOLVED

---

## 🔴 Vấn đề ban đầu:

### 1. Combo không ở cuối
- **Trước**: Combo groups ở vị trí 89-96 (giữa danh sách)
- **Nguyên nhân**: Sort key sắp xếp combo trong từng family, không đẩy tất cả combo xuống cuối

### 2. Logic xếp chồng
- Cần xác nhận combo được đặt trong cùng một cột để khi cắt và xếp chồng vẫn giữ đúng thứ tự

---

## ✅ Giải pháp:

### Thay đổi Sort Key Logic

**Trước (SAI):**
```python
def sort_key(gid: str):
    is_combo_group = 1 if len(grp) > 1 else 0
    return (
        -family_counts[meta["fam_key"]],  # family trước
        meta["fam_key"],                   
        is_combo_group,                    # combo sau single TRONG CÙNG FAMILY
        -variant_counts[(meta["fam_key"], meta["var_key"])],
        meta["var_key"],
    )
```

**Sau (ĐÚNG):**
```python
def sort_key(gid: str):
    is_combo_group = 1 if len(grp) > 1 else 0
    return (
        is_combo_group,                    # 🔴 COMBO XUỐNG CUỐI TRƯỚC (0=single, 1=combo)
        -family_counts[meta["fam_key"]],  # family phổ biến nhất
        meta["fam_key"],                   # A-Z theo family
        -variant_counts[(meta["fam_key"], meta["var_key"])],
        meta["var_key"],
    )
```

**Thay đổi chính:**
- ✅ `is_combo_group` được đặt **ĐẦU TIÊN** trong tuple sort key
- ✅ Điều này đảm bảo TẤT CẢ single (0) được sắp xếp trước TẤT CẢ combo (1)
- ✅ Trong mỗi nhóm (single/combo), vẫn sắp xếp theo family/variant

---

## 🧪 Kết quả Test:

### TikTok 1.pdf

#### Vị trí Combo:
```
Last SINGLE position: 191
First COMBO position: 192
✅ CORRECT: All combos are AFTER all singles

Combo positions:
  Position 192: [24, 25]
  Position 193: [46, 47]
  Position 194: [125, 126]
  Position 195: [168, 169]
  Position 196: [170, 171]
  Position 197: [175, 176]
  Position 198: [182, 183]
  Position 199: [186, 187]
```

#### Stacking Logic:
```
Combo [24, 25]:   column 1, rows 32-33 ✅
Combo [46, 47]:   column 1, rows 34-35 ✅
Combo [125, 126]: column 1, rows 36-37 ✅
Combo [168, 169]: column 1, rows 38-39 ✅
Combo [170, 171]: column 2, rows 30-31 ✅
Combo [175, 176]: column 2, rows 32-33 ✅
Combo [182, 183]: column 2, rows 34-35 ✅
Combo [186, 187]: column 2, rows 36-37 ✅

✅ All combos in SAME COLUMN (no splitting)
✅ Column 1: 4 combos
✅ Column 2: 4 combos
```

### TikTok 2.pdf

#### Vị trí Combo:
```
Last SINGLE position: 196
First COMBO position: 197
✅ CORRECT: All combos are AFTER all singles

Combo positions:
  Position 197: [83, 84]
  Position 198: [111, 112]
  Position 199: [180, 181]
```

#### Stacking Logic:
```
Combo [83, 84]:   column 1, rows 37-38 ✅
Combo [111, 112]: column 2, rows 30-31 ✅
Combo [180, 181]: column 2, rows 32-33 ✅

✅ All combos in SAME COLUMN (no splitting)
✅ Column 1: 1 combo
✅ Column 2: 2 combos
```

---

## 📊 Xác nhận Logic:

### ✅ Combo Placement
1. ✅ **All combos ở cuối** (positions 192-199 và 197-199)
2. ✅ **Không có single nào sau combo**
3. ✅ **Mỗi combo trong cùng một cột** (column-locking works)

### ✅ Stacking Formula
```
Formula: I[s*N + p] = T[p*k + s]
where:
  N = 6 (labels per sheet for TikTok)
  s = sheet index (0..9 for cut_plan=[10])
  p = column position (0..5)
```

### ✅ Column Assignment
- Combos are assigned to columns 1-2 (later columns)
- Each combo's 2 pages are in the SAME column
- When cut and stacked, pages will be N positions apart (N=6)

---

## 📁 Files Updated:

### Main File:
- `sort_labels_pdf_v4_fixed.py` - Fixed sort_key logic

### Test Scripts:
- `check_combo_logic.py` - Quick combo position check
- `analyze_stacking_logic.py` - Detailed stacking analysis

### Output Files:
- `tiktok_1_FIXED_COMBO_BOTTOM.pdf` - 236 pages, 8 combos ✅
- `tiktok_2_FIXED_COMBO_BOTTOM.pdf` - 235 pages, 3 combos ✅

---

## 🎯 Verification Steps:

### 1. Check Combo Positions:
```bash
python check_combo_logic.py
```
**Expected**: Combo groups at positions 192-199 (at the end)

### 2. Analyze Stacking:
```bash
python analyze_stacking_logic.py
```
**Expected**:
- ✅ All combos AFTER all singles
- ✅ Each combo in SAME column
- ✅ No combo splitting

### 3. Generate PDF:
```bash
python sort_labels_pdf_v4_fixed.py --tiktok "Test\tiktok 1.pdf" \
    --impose-n-per-sheet 6 --cut-plan "10" \
    --out "output.pdf"
```
**Expected**:
- 236 pages (208 original + 28 padding)
- 8 combos detected
- Combos in columns 1-2

---

## ✅ Conclusion:

### Issues Resolved:
1. ✅ **Combo positioning**: All combos now at the END of sorted order
2. ✅ **Column-locking**: Each combo stays in ONE column
3. ✅ **N-spacing**: Correct spacing maintained (N=6 for TikTok)
4. ✅ **No splitting**: Combo pages not split across columns

### Test Status:
- ✅ TikTok 1: 8 combos, all correct
- ✅ TikTok 2: 3 combos, all correct
- ✅ Stacking logic verified
- ✅ Column assignment verified

### Code Quality:
- ✅ Clean sort key logic
- ✅ Clear comments explaining order
- ✅ Comprehensive test scripts
- ✅ Production ready

---

**Status**: 🟢 ALL ISSUES RESOLVED  
**Version**: 2.0.1 (hotfix)  
**Date**: 2025-10-10  
**Ready for**: Production use
