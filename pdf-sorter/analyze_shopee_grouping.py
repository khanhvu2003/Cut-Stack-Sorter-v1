#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Analyze Shopee product grouping to verify color matcher effectiveness"""

from PyPDF2 import PdfReader
import re
from shopee_color_matcher import get_shopee_product_signature

def extract_product_lines(text: str):
    """Extract product lines from Shopee label text"""
    lines = text.split('\n')
    products = []
    
    # Find product lines (look for numbered items like "1. ")
    for i, line in enumerate(lines):
        # Match pattern: "1. Tai Nghe..." or similar
        if re.match(r'^\d+\.\s+', line.strip()):
            products.append(line.strip())
        # Also check if line contains product indicators
        elif any(keyword in line for keyword in ['Tai Nghe', 'Chuột', 'Bàn Phím', 'X6', 'X7', 'M87', 'K2']):
            # Check if it's not an address line
            if not any(x in line.lower() for x in ['phường', 'quận', 'tỉnh', 'huyện', 'xã', 'đường']):
                products.append(line.strip())
    
    return products

def main():
    pdf_path = "Test/out/test_shopee_output.pdf"
    reader = PdfReader(pdf_path)
    
    print(f"=== SHOPEE GROUPING ANALYSIS ===")
    print(f"Total pages: {len(reader.pages)}\n")
    
    # Analyze first 30 pages
    groups = {}
    for i in range(min(30, len(reader.pages))):
        text = reader.pages[i].extract_text()
        products = extract_product_lines(text)
        
        if products:
            first_product = products[0]
            codes, color = get_shopee_product_signature(first_product)
            signature = f"{codes}_{color}"
            
            if signature not in groups:
                groups[signature] = []
            groups[signature].append((i, first_product))
    
    # Print grouped results
    print("=== PRODUCTS GROUPED BY SIGNATURE ===\n")
    for sig, pages in sorted(groups.items(), key=lambda x: len(x[1]), reverse=True):
        print(f"\nSignature: {sig}")
        print(f"Count: {len(pages)} pages")
        print("Sample pages:")
        for page_num, product in pages[:5]:
            # Truncate long product names
            prod_short = product[:60] + "..." if len(product) > 60 else product
            print(f"  Page {page_num}: {prod_short}")
        if len(pages) > 5:
            print(f"  ... and {len(pages) - 5} more")
    
    # Check for potential grouping improvements
    print("\n\n=== GROUPING EFFECTIVENESS ===")
    print(f"Unique signatures: {len(groups)}")
    if len(groups) > 0:
        print(f"Average group size: {sum(len(p) for p in groups.values()) / len(groups):.1f} pages")
    else:
        print("No products found in first 30 pages!")
    
    # Find large groups (successful grouping)
    large_groups = [(sig, len(pages)) for sig, pages in groups.items() if len(pages) >= 3]
    if large_groups:
        print(f"\nLarge groups (3+ pages):")
        for sig, count in sorted(large_groups, key=lambda x: x[1], reverse=True):
            print(f"  {sig}: {count} pages")

if __name__ == "__main__":
    main()
