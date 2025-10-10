#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test color distinction between similar names"""

from shopee_color_matcher import get_shopee_product_signature

tests = [
    ('X6 Black', 'BLACK'),
    ('X6 BlackBerry', 'BLACKBERRY'),
    ('X6 Blue', 'BLUE'),
    ('X6 Blueberry', 'BLUEBERRY'),
    ('M87 Đen', 'BLACK'),
    ('X6 Xanh', 'BLUE'),
    ('X6 Xanh Dương', 'BLUE'),
    ('M87 BlackBerry Edition', 'BLACKBERRY'),
]

print('=== Color Matching Test ===\n')
passed = 0
failed = 0

for text, expected in tests:
    codes, actual = get_shopee_product_signature(text)
    status = '✓' if actual == expected else '✗'
    if actual == expected:
        passed += 1
    else:
        failed += 1
    print(f'{status} {text:35} -> {actual:15} (Expected: {expected})')

print(f'\nResults: {passed} passed, {failed} failed')
