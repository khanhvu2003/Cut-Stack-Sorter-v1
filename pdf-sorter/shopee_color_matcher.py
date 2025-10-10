#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Shopee Color Matcher
--------------------
Normalize color names in Shopee product descriptions to standard colors.
This helps group similar products together even when they use different color terminology.
"""

import re
from typing import Tuple, Optional

# Comprehensive color mapping for Shopee Vietnamese market
SHOPEE_COLOR_MAP = {
    'BLACK': [
        'ĐEN', 'DEN', 'BLACK',
    ],
    'BLACKBERRY': [
        'BLACKBERRY',  # Specific variant, not just black
    ],
    'WHITE': [
        'TRẮNG', 'TRANG', 'WHITE',
    ],
    'BLUE': [
        'XANH', 'XANHDUONG', 'XANHDƯƠNG', 'BLUE',
    ],
    'BLUEBERRY': [
        'BLUEBERRY',  # Specific variant, not just blue
    ],
    'RED': [
        'ĐỎ', 'DO', 'RED',
    ],
    'PINK': [
        'HỒNG', 'HONG', 'PINK', 'ROSE',
    ],
    'GREY': [
        'XÁM', 'XAM', 'GREY', 'GRAY',
    ],
    'YELLOW': [
        'VÀNG', 'VANG', 'YELLOW',
    ],
    'GREEN': [
        'XANHLÁ', 'XANHLA', 'XANHLÁY', 'XANHLACAY', 'GREEN',
    ],
    'ORANGE': [
        'CAM', 'ORANGE',
    ],
    'PURPLE': [
        'TÍM', 'TIM', 'PURPLE', 'VIOLET',
        'GRAPEPURPLE',  # Found in data
    ],
    'BROWN': [
        'NÂU', 'NAU', 'BROWN',
    ],
    'GOLD': [
        'VÀNGKIM', 'VANGKIM', 'GOLD', 'VÀNGĐỒNG', 'VANGDONG',
    ],
    'SILVER': [
        'BẠC', 'BAC', 'SILVER',
    ],
    'CREAM': [
        'KEM', 'CREAM', 'BEIGE',
    ],
    'NAVY': [
        'XANHĐẬM', 'XANHDAM', 'NAVY', 'XANHDEN',
    ],
    'CYAN': [
        'XANHNGỌC', 'XANHNGOC', 'CYAN', 'TURQUOISE',
    ],
}


def normalize_text_for_color_matching(text: str) -> str:
    """
    Normalize text for color matching:
    - Convert to uppercase
    - Remove special characters, spaces, accents (keep only A-Z0-9)
    - This helps match variations like "Xanh Dương" vs "XANHDUONG"
    """
    text = text.upper()
    # Remove Vietnamese diacritics mapping
    replacements = {
        'À': 'A', 'Á': 'A', 'Ả': 'A', 'Ã': 'A', 'Ạ': 'A',
        'Ă': 'A', 'Ắ': 'A', 'Ằ': 'A', 'Ẳ': 'A', 'Ẵ': 'A', 'Ặ': 'A',
        'Â': 'A', 'Ấ': 'A', 'Ầ': 'A', 'Ẩ': 'A', 'Ẫ': 'A', 'Ậ': 'A',
        'È': 'E', 'É': 'E', 'Ẻ': 'E', 'Ẽ': 'E', 'Ẹ': 'E',
        'Ê': 'E', 'Ế': 'E', 'Ề': 'E', 'Ể': 'E', 'Ễ': 'E', 'Ệ': 'E',
        'Ì': 'I', 'Í': 'I', 'Ỉ': 'I', 'Ĩ': 'I', 'Ị': 'I',
        'Ò': 'O', 'Ó': 'O', 'Ỏ': 'O', 'Õ': 'O', 'Ọ': 'O',
        'Ô': 'O', 'Ố': 'O', 'Ồ': 'O', 'Ổ': 'O', 'Ỗ': 'O', 'Ộ': 'O',
        'Ơ': 'O', 'Ớ': 'O', 'Ờ': 'O', 'Ở': 'O', 'Ỡ': 'O', 'Ợ': 'O',
        'Ù': 'U', 'Ú': 'U', 'Ủ': 'U', 'Ũ': 'U', 'Ụ': 'U',
        'Ư': 'U', 'Ứ': 'U', 'Ừ': 'U', 'Ử': 'U', 'Ữ': 'U', 'Ự': 'U',
        'Ỳ': 'Y', 'Ý': 'Y', 'Ỷ': 'Y', 'Ỹ': 'Y', 'Ỵ': 'Y',
        'Đ': 'D',
    }
    for vn, en in replacements.items():
        text = text.replace(vn, en)
    
    # Remove all non-alphanumeric
    text = re.sub(r'[^A-Z0-9]', '', text)
    return text


def extract_shopee_color(product_text: str) -> Optional[str]:
    """
    Extract standardized color from Shopee product text.
    
    Args:
        product_text: Product description/SKU text
        
    Returns:
        Standardized color name (e.g., 'BLACK', 'BLUE') or None if not found
    """
    # Normalize text
    normalized = normalize_text_for_color_matching(product_text)
    
    # Try to match each color, prioritizing longer variants first to avoid partial matches
    # (e.g., "BLACKBERRY" should match before "BLACK")
    best_match = None
    best_match_len = 0
    
    for std_color, variants in SHOPEE_COLOR_MAP.items():
        for variant in variants:
            variant_norm = normalize_text_for_color_matching(variant)
            if variant_norm in normalized and len(variant_norm) > best_match_len:
                best_match = std_color
                best_match_len = len(variant_norm)
    
    return best_match


def extract_shopee_product_codes(product_text: str) -> str:
    """
    Extract all product codes (e.g., X6, M87, R1) from product text.
    
    Args:
        product_text: Product description/SKU text
        
    Returns:
        Joined product codes with '+' separator, or empty string
    """
    text_upper = product_text.upper()
    # Find all patterns like: 1+ letters followed by 1+ digits, optionally followed by alphanumeric
    codes = re.findall(r'\b([A-Z]+\d+[A-Z0-9]*)\b', text_upper)
    
    # Filter out common false positives
    exclude_patterns = ['USB', 'DPI', 'LED', 'RGB', 'HZ', 'KHZ', 'MAH', 'MM', 'CM']
    codes = [c for c in codes if c not in exclude_patterns]
    
    # Remove duplicates and sort
    unique_codes = sorted(set(codes))
    
    return '+'.join(unique_codes)


def get_shopee_product_signature(product_text: str) -> Tuple[str, str]:
    """
    Get product signature for Shopee products: (product_codes, color).
    
    This is used to group similar products together even when they have
    different naming conventions.
    
    Args:
        product_text: Product description/SKU text
        
    Returns:
        Tuple of (product_codes_key, color_key)
        Example: ('X6', 'BLUE') or ('M87+X7', 'BLACK')
    """
    codes = extract_shopee_product_codes(product_text)
    color = extract_shopee_color(product_text) or ""
    
    return codes, color


# Test function
if __name__ == "__main__":
    test_cases = [
        "Tai Nghe Nhét Tai Có Dây ZIYOU X6 Premium, Chống Ồn Cực Tốt, X6 Blue",
        "Tai Nghe Có Dây Nhét Tai Có Mic MinCom X6 Chống Ồn ZIYOU, Màu Xanh Cao Cấp",
        "Bàn Phím M87, Led 7 Màu, Phím Shimer + X7 Xám",
        "Chuột Gaming Attack Shark X11 PRO, X11 Black",
        "Chuột Không Dây Bluetooth ZiyouLang X7 Mouse, Red Contour",
        "Tai Nghe X6 Premium Chống Ồn, X6 Đen",
        "Bàn Phím Bluetooth M87 Led RGB, BlackBerry Edition",
    ]
    
    print("=== Shopee Color Matcher Test ===\n")
    for product in test_cases:
        codes, color = get_shopee_product_signature(product)
        print(f"Product: {product[:60]}...")
        print(f"  → Codes: '{codes}', Color: '{color}'")
        print()
