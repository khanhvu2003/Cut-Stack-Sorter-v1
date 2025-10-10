#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Check combo logic in current implementation"""
from sort_labels_pdf_v4_fixed import sort_pdf_v3_collect_indices

# Test TikTok
print("=" * 60)
print("TIKTOK 1.PDF - COMBO LOGIC CHECK")
print("=" * 60)
indices, reader, groups = sort_pdf_v3_collect_indices('Test/tiktok 1.pdf', 'tiktok')
print(f"Total groups: {len(groups)}")
combos = [g for g, is_combo in groups if is_combo]
print(f"Combo groups (multi-page): {len(combos)}")
singles = [g for g, is_combo in groups if not is_combo]
print(f"Single groups: {len(singles)}")

print("\nFirst 20 groups:")
for i, (g, is_combo) in enumerate(groups[:20]):
    combo_mark = "🔴 COMBO" if is_combo else "  single"
    print(f"  {i:3d}. [{combo_mark}] {len(g)} page(s): {g}")

print("\nAll COMBO groups:")
for i, (g, is_combo) in enumerate(groups):
    if is_combo:
        print(f"  Group {i}: pages={g}")

# Test Shopee
print("\n" + "=" * 60)
print("SHOPEE 1.PDF - COMBO LOGIC CHECK")
print("=" * 60)
indices2, reader2, groups2 = sort_pdf_v3_collect_indices('Test/shopee 1.pdf', 'shopee')
print(f"Total groups: {len(groups2)}")
combos2 = [g for g, is_combo in groups2 if is_combo]
print(f"Combo groups (multi-page): {len(combos2)}")
singles2 = [g for g, is_combo in groups2 if not is_combo]
print(f"Single groups: {len(singles2)}")

print("\nFirst 20 groups:")
for i, (g, is_combo) in enumerate(groups2[:20]):
    combo_mark = "🔴 COMBO" if is_combo else "  single"
    print(f"  {i:3d}. [{combo_mark}] {len(g)} page(s): {g}")
