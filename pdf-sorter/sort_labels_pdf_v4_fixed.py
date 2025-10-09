#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
sort_labels_pdf_v4.py (fixed)
---------------------------------
V3 + CUT-AND-STACK IMPOSITION (4-up / 6-up, cắt theo nhiều đợt)

Chức năng V3 (giữ nguyên):
- SINGLE trước, MIXED sau.
- SINGLE: Family nhiều trang hơn → trước; nếu bằng → A→Z theo Family;
         trong Family: Variant nhiều hơn → trước; nếu bằng → A→Z theo Variant.
- TikTok: MIXED nếu bất kỳ panel của đơn có Qty Total > 1.
- Shopee: MIXED nếu "Tổng SL sản phẩm" > 2.
- Family lấy THEO TOKEN ĐẦU TIÊN có dạng chữ+số (A3, X6, M87, X11SE...).
- Chuẩn hoá gom nhóm: UPPERCASE + bỏ khoảng trắng / _ / - / .

BỔ SUNG (Imposition):
- Sắp xếp lại thứ tự TRANG trước khi in N-up để khi bạn cắt theo đợt k tờ
  và xếp N chồng (trái→phải, trên→dưới) rồi gộp P1→P2→…→PN, thứ tự cuối cùng
  vẫn khớp thứ tự V3 ban đầu.

Tham số mới:
- --impose-n-per-sheet {4|6}  : N = số nhãn trên 1 tờ (Shopee=4, TikTok=6).
- --cut-plan "20,20,10"       : cắt theo nhiều đợt k1, k2, k3 (đơn vị: tờ).
- --tail-mode {loose|pad}      : đợt cuối thiếu trang → giữ nguyên (loose) hoặc chèn trang trống (pad).

Công thức mỗi đợt (k tờ, N vị trí/tờ):
- Với batch T có N*k trang (đã sort V3): tạo I sao cho I[s*N + p] = T[p*k + s]
  (s=0..k-1: chỉ số tờ, p=0..N-1: vị trí trên tờ theo trái→phải, trên→dưới).
- Như vậy sau khi in N-up → cắt thành N chồng → xếp P1..PN → gộp P1→…→PN sẽ khôi phục đúng T.
"""
from __future__ import annotations
from pathlib import Path
import re
from collections import defaultdict
from typing import List, Tuple, Optional
from PyPDF2 import PdfReader, PdfWriter

# ---------------- Util ----------------
def norm_text(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "")).strip()

def normalize_for_grouping(s: str) -> str:
    t = (s or "").upper()
    return t.replace(" ", "").replace("_", "").replace("-", "").replace(".", "")

# ---------------- PDF extract helpers ----------------
def extract_pages_text(pdf_path: str):
    reader = PdfReader(pdf_path)
    return [(i, (pg.extract_text() or "")) for i, pg in enumerate(reader.pages)], reader

# ------------- TikTok parsing (panel-aware) -------------
def tiktok_extract_panels(txt: str):
    anchors = [m.start() for m in re.finditer(r"Order ID:\s*(\d+)", txt)]
    if not anchors:
        return []
    anchors.append(len(txt))

    panels = []
    for i in range(len(anchors) - 1):
        seg = txt[anchors[i]:anchors[i + 1]]
        m_id = re.search(r"Order ID:\s*(\d+)", seg)
        order_id = m_id.group(1) if m_id else f"unknown_{i}"

        m_qt = re.search(r"Qty Total:\s*([\d]+)", seg)
        qty_total = int(m_qt.group(1)) if m_qt else 1

        skus = []
        for m in re.finditer(r"Seller SKU\s*\n\s*([^\n]+)\s*\n\s*(\d+)", seg, flags=re.IGNORECASE):
            sku = norm_text(m.group(1))
            qty = int(m.group(2))
            skus.append((sku, qty))

        if not skus:
            i_hdr = seg.find("\nQty")
            i_ftr = seg.rfind("Qty Total")
            region = seg[i_hdr + 4:i_ftr] if (i_hdr != -1 and i_ftr != -1) else ""
            tokens = [norm_text(x) for x in region.split("\n") if norm_text(x)]
            buf = []
            for tok in tokens:
                if re.fullmatch(r"\d+", tok):
                    if buf:
                        skus.append((buf[-1], int(tok)))
                    buf = []
                else:
                    buf.append(tok)

        panels.append({"order_id": order_id, "qty_total": qty_total, "seller_skus": skus})
    return panels

# ------------- Shopee parsing -------------
def shopee_extract_order(txt: str):
    m_id = re.search(r"M[ãa]\s*[đd]ơn\s*h[àa]ng:\s*([A-Z0-9]+)", txt, flags=re.IGNORECASE)
    order_id = m_id.group(1) if m_id else None

    m_total = re.search(r"T[ôo]ng SL s[ảa]n ph[ẩâ]m:\s*(\d+)", txt, flags=re.IGNORECASE)
    total_items = int(m_total.group(1)) if m_total else 1

    lines = [norm_text(m.group(1)) for m in re.finditer(r"\d+\.\s*(.+?)\s*SL:\s*\d+", txt, flags=re.DOTALL)]
    return {"order_id": order_id, "total_items": total_items, "lines": lines}

# ------------- Family/Variant (v3: left-most code) -------------
def split_family_variant_leftmost(sku_text: str):
    s = norm_text(sku_text.replace("_", " "))
    m = re.search(r"([A-Za-z]+[0-9]+[A-Za-z0-9]*)", s)
    if m:
        fam_raw = m.group(1).upper()
        var_raw = s[m.end():].strip(" -_")
    else:
        first = s.split(" ")[0]
        fam_raw = re.sub(r"[^A-Za-z0-9]+", "", first).upper()
        var_raw = s[len(first):].strip(" -_")

    fam_key = normalize_for_grouping(fam_raw)
    var_key = normalize_for_grouping(var_raw)
    return fam_raw, var_raw, fam_key, var_key

# ------------- Sorting engine (V3) -------------
def sort_pdf_v3_collect_indices(pdf_path: str, platform: str) -> Tuple[List[int], PdfReader, List[Tuple[List[int], bool]]]:
    pages_text, reader = extract_pages_text(pdf_path)

    groups = defaultdict(list)
    group_meta = {}
    family_counts = defaultdict(int)
    variant_counts = defaultdict(int)

    for idx, txt in pages_text:
        if platform == "tiktok":
            panels = tiktok_extract_panels(txt)
            if not panels:
                group_id = f"page_{idx}"
                is_mixed = 0
                key_sku = ""
            else:
                order_id = panels[0]["order_id"]
                group_id = order_id
                is_mixed = 1 if any(p["qty_total"] > 1 for p in panels) else 0
                key_sku = panels[0]["seller_skus"][0][0] if panels[0]["seller_skus"] else ""
        else:
            info = shopee_extract_order(txt)
            group_id = info["order_id"] or f"page_{idx}"
            is_mixed = 1 if info["total_items"] > 2 else 0
            key_sku = info["lines"][0] if info["lines"] else ""

        groups[group_id].append(idx)

        fam_raw, var_raw, fam_key, var_key = split_family_variant_leftmost(key_sku or "")
        group_meta[group_id] = {
            "is_mixed": is_mixed,
            "fam_key": fam_key,
            "var_key": var_key,
            "fam_raw": fam_raw,
            "var_raw": var_raw,
        }
        if is_mixed == 0:
            family_counts[fam_key] += 1
            variant_counts[(fam_key, var_key)] += 1

    # sort key phải NẰM TRONG hàm này để truy cập biến ở trên
    def sort_key(gid: str):
        meta = group_meta[gid]
        return (
            meta["is_mixed"],
            -family_counts[meta["fam_key"]],
            meta["fam_key"],
            -variant_counts[(meta["fam_key"], meta["var_key"])],
            meta["var_key"],
        )

    sorted_gids = sorted(groups.keys(), key=sort_key)

    # Partition singles vs combos (combos = multi-page OR mixed)
    singles: List[Tuple[List[int], bool]] = []
    combos: List[Tuple[List[int], bool]] = []
    for gid in sorted_gids:
        grp = groups[gid]
        meta = group_meta[gid]
        is_combo = (len(grp) > 1) or bool(meta["is_mixed"])  # treat multi-page or mixed as combo
        if is_combo:
            combos.append((list(grp), True))
        else:
            singles.append((list(grp), False))

    ordered_groups: List[Tuple[List[int], bool]] = singles + combos  # push combos to bottom globally

    sorted_page_indices: List[int] = []
    for grp, _is_combo in ordered_groups:
        sorted_page_indices.extend(grp)

    return sorted_page_indices, reader, ordered_groups

# ------------- Imposition (cut & stack) -------------
def impose_cut_and_stack(order_indices: List[int], n_per_sheet: int, cut_plan: List[int], tail_mode: str = "loose") -> List[Optional[int]]:
    out: List[Optional[int]] = []
    pos = 0
    total = len(order_indices)

    for k in cut_plan:
        need = n_per_sheet * k
        remain = total - pos
        take = min(need, remain)
        batch = order_indices[pos:pos + take]
        pos += take

        if take < need:
            if tail_mode == "pad":
                batch = batch + [None] * (need - take)
            else:
                out.extend(batch)
                break

        I: List[Optional[int]] = [None] * (n_per_sheet * k)
        for p in range(n_per_sheet):
            for s in range(k):
                src_idx = p * k + s
                dst_idx = s * n_per_sheet + p
                I[dst_idx] = batch[src_idx]
        out.extend(I)

        if pos >= total:
            break

    if pos < total:
        out.extend(order_indices[pos:])

    return out


# ------------- Imposition with COMBO column locking -------------
def impose_cut_and_stack_combo_locked(sorted_groups: List[Tuple[List[int], bool]], n_per_sheet: int, cut_plan: List[int], tail_mode: str = "loose") -> List[Optional[int]]:
    """
    Column-locking pack:
    - Each batch uses k sheets -> k rows per column, N columns.
    - Place entire group (multi-page order) into a single column p if it fits (size <= remaining rows of that column).
      If it doesn't fit any column in the current batch, flush current batch and place the group in the next batch.
    - Singles can fill remaining cells, but never split a group across columns or batches.

    Output is the final printing order array (with None for pads if tail_mode='pad').
    """
    out: List[Optional[int]] = []
    gpos = 0  # index in sorted_groups (each entry: (pages, is_combo))

    for k in cut_plan:
        # Batch matrix: columns 0..N-1, rows 0..k-1
        cols: List[List[Optional[int]]] = [[None for _ in range(k)] for _ in range(n_per_sheet)]
        filled = [0] * n_per_sheet  # rows used per column

        # Fill current batch with as many groups as possible; place singles first then combos
        # We won't mutate global order except partitioning per batch to keep combos after singles.
        # Collect a window of groups that potentially fit into this batch until capacity roughly met.
        start_pos = gpos
        window: List[Tuple[List[int], bool]] = []
        cap_cells = n_per_sheet * k
        used_cells = 0
        while start_pos < len(sorted_groups) and used_cells < cap_cells:
            grp, is_combo = sorted_groups[start_pos]
            sz = len(grp)
            window.append((grp, is_combo))
            used_cells += sz
            start_pos += 1
        # Partition window: singles first, then combos
        window_singles = [(grp, is_combo) for (grp, is_combo) in window if not is_combo]
        window_combos  = [(grp, is_combo) for (grp, is_combo) in window if is_combo]
        window_ordered = window_singles + window_combos

        placed = 0
        for grp, is_combo in window_ordered:
            gsize = len(grp)
            # try find a column that can fit entire group
            best_p = -1
            best_room = -1
            for p in range(n_per_sheet):
                room = k - filled[p]
                if gsize <= room and room > best_room:
                    best_room = room
                    best_p = p
            if best_p == -1:
                # stop filling this batch; carry remaining to next batch
                break
            # place grp into column best_p, from row filled[best_p]
            start_row = filled[best_p]
            for off, page_idx in enumerate(grp):
                cols[best_p][start_row + off] = page_idx
            filled[best_p] += gsize
            gpos += 1
            placed += gsize
            if all(f == k for f in filled):
                break

        # Build I (printing order) for this batch by mapping T[p*k + s] -> I[s*N + p]
        # We can directly compute I from cols
        batch_I: List[Optional[int]] = [None] * (n_per_sheet * k)
        for p in range(n_per_sheet):
            for s in range(k):
                val = cols[p][s]
                if val is None and tail_mode != 'pad':
                    continue
                dst_idx = s * n_per_sheet + p
                batch_I[dst_idx] = val
        # If tail_mode is loose, trim trailing None
        if tail_mode != 'pad':
            # remove None entries (keep order)
            batch_I = [x for x in batch_I if x is not None]
        out.extend(batch_I)

    # Remaining groups after last cut plan entry: append as-is (no imposition)
    while gpos < len(sorted_groups):
        out.extend(sorted_groups[gpos])
        gpos += 1

    return out

# ------------- Write PDF from indices -------------
def write_pdf_by_indices(reader: PdfReader, indices: List[Optional[int]], out_path: str):
    writer = PdfWriter()
    first_page = reader.pages[0]
    width = float(first_page.mediabox.width)
    height = float(first_page.mediabox.height)

    for idx in indices:
        if idx is None:
            writer.add_blank_page(width=width, height=height)
        else:
            writer.add_page(reader.pages[idx])
    with open(out_path, "wb") as f:
        writer.write(f)
    return out_path

# ------------- High-level API -------------
def sort_pdf_v3_with_imposition(pdf_path: str, platform: str, out_path: str,
                                impose_n_per_sheet: Optional[int] = None,
                                cut_plan: Optional[List[int]] = None,
                                tail_mode: str = "loose") -> str:
    sorted_indices, reader, sorted_groups = sort_pdf_v3_collect_indices(pdf_path, platform)

    if impose_n_per_sheet and cut_plan:
        # Use combo-locking imposition to keep multi-page groups in the same stack
        final_indices = impose_cut_and_stack_combo_locked(sorted_groups, impose_n_per_sheet, cut_plan, tail_mode)
    else:
        final_indices = list(sorted_indices)

    return write_pdf_by_indices(reader, final_indices, out_path)

# ---------------- CLI ----------------
if __name__ == "__main__":
    import argparse

    ap = argparse.ArgumentParser(description="Sort + Cut-and-Stack impose for TikTok/Shopee label PDFs (logic V3).")
    ap.add_argument("--tiktok", type=Path, default=None, help="Đường dẫn PDF TikTok")
    ap.add_argument("--shopee", type=Path, default=None, help="Đường dẫn PDF Shopee")

    ap.add_argument("--impose-n-per-sheet", type=int, default=None, help="Số nhãn mỗi tờ (Shopee=4, TikTok=6)")
    ap.add_argument("--cut-plan", type=str, default=None, help="Danh sách số tờ từng đợt, ví dụ '20,20,10'")
    ap.add_argument("--tail-mode", type=str, choices=["loose", "pad"], default="loose", help="Đuôi thiếu: giữ nguyên (loose) / chèn trống (pad)")
    ap.add_argument("--out", type=Path, default=None, help="Đường dẫn file PDF xuất ra")

    args = ap.parse_args()

    cut_plan: Optional[List[int]] = None
    if args.cut_plan:
        cut_plan = [int(x) for x in re.split(r"[ ,;]+", args.cut_plan.strip()) if x]

    if args.tiktok:
        out = str(args.out) if args.out else (
            "tiktok.SIMPLE_sorted.pdf" if not args.impose_n_per_sheet else "tiktok.SIMPLE_sorted_imposed.pdf"
        )
        sort_pdf_v3_with_imposition(
            str(args.tiktok), "tiktok", out,
            impose_n_per_sheet=args.impose_n_per_sheet,
            cut_plan=cut_plan,
            tail_mode=args.tail_mode,
        )
    if args.shopee:
        out = str(args.out) if args.out else (
            "shopee.SIMPLE_sorted.pdf" if not args.impose_n_per_sheet else "shopee.SIMPLE_sorted_imposed.pdf"
        )
        sort_pdf_v3_with_imposition(
            str(args.shopee), "shopee", out,
            impose_n_per_sheet=args.impose_n_per_sheet,
            cut_plan=cut_plan,
            tail_mode=args.tail_mode,
        )
