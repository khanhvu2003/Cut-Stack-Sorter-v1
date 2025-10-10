#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Analyze Shopee grouping with color matching"""
from sort_labels_pdf_v4_fixed import sort_pdf_v3_collect_indices
from shopee_color_matcher import get_shopee_product_signature
from collections import defaultdict

def analyze_shopee(pdf_path, file_name):
    print("=" * 80)
    print(f"SHOPEE GROUPING ANALYSIS - {file_name}")
    print("=" * 80)
    
    indices, reader, groups = sort_pdf_v3_collect_indices(pdf_path, 'shopee')
    
    # Count by product family
    family_groups = defaultdict(list)
    color_variants = defaultdict(list)
    
    print(f"\nTotal groups: {len(groups)}")
    print(f"Total pages: {sum(len(g) for g, _ in groups)}")
    
    # Extract text and analyze
    pages_text = []
    for i, page in enumerate(reader.pages):
        text = page.extract_text() or ""
        pages_text.append((i, text))
    
    # Analyze each group
    for group_pages, is_combo in groups:
        if not group_pages:
            continue
        
        # Get first page text
        first_page_idx = group_pages[0]
        first_text = pages_text[first_page_idx][1] if first_page_idx < len(pages_text) else ""
        
        # Extract product info
        lines = []
        import re
        for m in re.finditer(r"\d+\.\s*(.+?)\s*SL:\s*\d+", first_text, flags=re.DOTALL):
            lines.append(m.group(1).strip().replace('\n', ' '))
        
        if lines:
            key_sku = lines[0]
            product_codes, color = get_shopee_product_signature(key_sku)
            
            family_key = product_codes if product_codes else "UNKNOWN"
            color_key = color if color else "UNKNOWN"
            
            family_groups[family_key].append((len(group_pages), key_sku, color_key))
            color_variants[(family_key, color_key)].append(len(group_pages))
    
    # Print family summary
    print("\n" + "=" * 80)
    print("FAMILY GROUPING (by Product Code)")
    print("=" * 80)
    
    sorted_families = sorted(family_groups.items(), 
                            key=lambda x: sum(g[0] for g in x[1]), 
                            reverse=True)
    
    for family, group_list in sorted_families[:15]:  # Top 15
        total_pages = sum(g[0] for g in group_list)
        print(f"\n{family}: {total_pages} pages ({len(group_list)} groups)")
        
        # Show color breakdown
        color_breakdown = defaultdict(int)
        for pages, sku, color in group_list:
            color_breakdown[color] += pages
        
        for color, pages in sorted(color_breakdown.items(), key=lambda x: x[1], reverse=True):
            print(f"  ├─ {color}: {pages} pages")
    
    # Print color distinction examples
    print("\n" + "=" * 80)
    print("COLOR DISTINCTION EXAMPLES")
    print("=" * 80)
    
    # Find examples of similar colors
    examples = []
    for (family, color), page_counts in color_variants.items():
        if family != "UNKNOWN":
            examples.append((family, color, sum(page_counts), len(page_counts)))
    
    # Group by family to show color variants
    family_colors = defaultdict(list)
    for family, color, total_pages, group_count in examples:
        family_colors[family].append((color, total_pages, group_count))
    
    # Show families with multiple colors
    print("\nFamilies with multiple color variants:")
    for family, colors in sorted(family_colors.items()):
        if len(colors) > 1:
            print(f"\n{family}:")
            for color, pages, groups in sorted(colors, key=lambda x: x[1], reverse=True):
                print(f"  ├─ {color}: {pages} pages ({groups} groups)")
    
    # Check for BLACK vs BLACKBERRY, BLUE vs BLUEBERRY
    print("\n" + "=" * 80)
    print("CRITICAL COLOR DISTINCTIONS")
    print("=" * 80)
    
    critical_pairs = [
        ("BLACK", "BLACKBERRY"),
        ("BLUE", "BLUEBERRY"),
        ("RED", "REDBERRY"),
        ("PINK", "PINKBERRY")
    ]
    
    for color1, color2 in critical_pairs:
        found_color1 = []
        found_color2 = []
        
        for (family, color), page_counts in color_variants.items():
            if color == color1:
                found_color1.append((family, sum(page_counts)))
            elif color == color2:
                found_color2.append((family, sum(page_counts)))
        
        if found_color1 or found_color2:
            print(f"\n{color1} vs {color2}:")
            if found_color1:
                print(f"  ✓ {color1}: {sum(p for _, p in found_color1)} pages")
                for fam, pages in found_color1[:3]:
                    print(f"    - {fam}: {pages} pages")
            else:
                print(f"  - {color1}: Not found")
            
            if found_color2:
                print(f"  ✓ {color2}: {sum(p for _, p in found_color2)} pages")
                for fam, pages in found_color2[:3]:
                    print(f"    - {fam}: {pages} pages")
            else:
                print(f"  - {color2}: Not found")
            
            if found_color1 and found_color2:
                print(f"  ✅ CORRECTLY DISTINGUISHED")
    
    print("\n" + "=" * 80 + "\n")

# Test both Shopee files
print("\n")
analyze_shopee('Test/shopee 1.pdf', 'shopee 1.pdf')
analyze_shopee('Test/shopee 2.pdf', 'shopee 2.pdf')
