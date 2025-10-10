#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Analyze stacking logic for combo orders"""
from sort_labels_pdf_v4_fixed import sort_pdf_v3_collect_indices, impose_cut_and_stack_combo_locked

def analyze_stacking(pdf_path, platform_name):
    print("=" * 80)
    print(f"{platform_name.upper()} - STACKING ANALYSIS")
    print("=" * 80)
    
    indices, reader, groups = sort_pdf_v3_collect_indices(pdf_path, platform_name.lower())
    
    # Find combo positions
    print(f"\nTotal groups: {len(groups)}")
    single_count = sum(1 for g, is_combo in groups if not is_combo)
    combo_count = sum(1 for g, is_combo in groups if is_combo)
    print(f"Single groups: {single_count}")
    print(f"Combo groups: {combo_count}")
    
    print("\nCombo positions in sorted order:")
    for i, (g, is_combo) in enumerate(groups):
        if is_combo:
            print(f"  Position {i:3d}: {g} (combo)")
    
    # Check if combos are at the end
    last_single = -1
    first_combo = -1
    for i, (g, is_combo) in enumerate(groups):
        if not is_combo:
            last_single = i
        elif is_combo and first_combo == -1:
            first_combo = i
    
    print(f"\nLast SINGLE position: {last_single}")
    print(f"First COMBO position: {first_combo}")
    
    if first_combo > last_single:
        print("✅ CORRECT: All combos are AFTER all singles")
    else:
        print("❌ ERROR: Some combos are BEFORE singles")
    
    # Test imposition
    print("\n" + "-" * 80)
    print("IMPOSITION TEST (N=6, plan=[10])")
    print("-" * 80)
    
    n_per_sheet = 6
    cut_plan = [10]
    imposed = impose_cut_and_stack_combo_locked(groups, n_per_sheet, cut_plan, "loose")
    
    print(f"Total imposed pages: {len(imposed)}")
    print(f"Expected: {len(groups)} orders + padding")
    
    # Analyze combo placement in columns
    print("\nCombo placement in grid:")
    batch_size = n_per_sheet * cut_plan[0]  # 6 * 10 = 60
    
    for i, (g, is_combo) in enumerate(groups):
        if is_combo:
            # Find where these pages appear in imposed order
            page_positions = []
            for page_idx in g:
                for pos, imp_page in enumerate(imposed):
                    if imp_page == page_idx:
                        page_positions.append(pos)
                        break
            
            if page_positions:
                cols = [p % n_per_sheet for p in page_positions]
                rows = [p // n_per_sheet for p in page_positions]
                print(f"  Combo {g}: positions {page_positions}, columns {cols}, rows {rows}")
                
                # Check if in same column
                if len(set(cols)) == 1:
                    print(f"    ✅ Same column: {cols[0]}")
                else:
                    print(f"    ❌ SPLIT across columns: {set(cols)}")
    
    print("\n" + "=" * 80 + "\n")

# Test both files
analyze_stacking('Test/tiktok 1.pdf', 'TikTok')
analyze_stacking('Test/tiktok 2.pdf', 'TikTok')
