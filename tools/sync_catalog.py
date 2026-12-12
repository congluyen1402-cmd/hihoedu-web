#!/usr/bin/env python3
"""Đồng bộ catalog công khai từ SheetDB -> data/courses.json (allowlist).

Chỉ giữ trường hiển thị công khai; TUYỆT ĐỐI không ghi link Drive/thư mục khóa học.
Endpoint/token lấy từ biến môi trường, không hard-code:
  SHEETDB_API_URL=... SHEETDB_TOKEN=... python3 tools/sync_catalog.py
Sau khi bật Bearer auth trong SheetDB settings, token là bắt buộc để chạy script này;
website tĩnh chỉ đọc data/courses.json nên không cần token.
"""
import json, os, re, sys, unicodedata, urllib.request

ALLOWLIST = ["id", "nhom_hien_thi", "danh_muc_chinh", "danh_muc_con",
             "ten_khoa_hoc", "giang_vien", "so_bai_giang", "hinh_thuc",
             "anh_bia", "gia_cu", "gia_moi", "gioi_thieu", "phu_hop_voi_ai",
             "muc_tieu", "noi_dung", "su_kien"]
SENSITIVE = ("drive", "folder", "zalo_link", "password", "token", "secret")

# Khóa từng trùng id trong sheet (4/5/6): gán id duy nhất ổn định.
# Giữ id gốc cho khóa xuất hiện đầu tiên để không gãy link cũ/blog.
ID_REMAP_BY_NAME_PREFIX = {
    "khoa hoc quang cao facebook master": "184",
    "khoa hoc bootcamp xay dung ai agent": "185",
    "khoa hoc vibe coding ai": "186",
    "khoa hoc ai google marketing": "187",
}

def norm(text):
    text = unicodedata.normalize("NFD", str(text or "").lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", text.replace("đ", "d")).strip()

def slugify(text, course_id):
    slug = re.sub(r"[^a-z0-9]+", "-", norm(text)).strip("-")[:80].strip("-")
    return f"{slug}-{course_id}"

def build(rows):
    out, seen_ids = [], {}
    for row in rows:
        name = str(row.get("ten_khoa_hoc") or "").strip()
        if not name:
            continue
        course = {k: str(row.get(k) or "").strip() for k in ALLOWLIST}
        for prefix, new_id in ID_REMAP_BY_NAME_PREFIX.items():
            if norm(name).startswith(prefix):
                course["id"] = new_id
                break
        if not course["id"]:
            raise SystemExit(f"Khóa thiếu id: {name}")
        if course["id"] in seen_ids:
            raise SystemExit(f"Trùng id {course['id']}: {seen_ids[course['id']]} / {name}")
        seen_ids[course["id"]] = name
        course["uid"] = slugify(name, course["id"])
        blob = json.dumps(course, ensure_ascii=False).lower()
        if "drive.google" in blob or "docs.google" in blob:
            raise SystemExit(f"Phát hiện link Drive trong trường công khai của: {name}")
        out.append(course)
    return out

def main():
    url = os.environ.get("SHEETDB_API_URL", "").strip()
    if not url:
        raise SystemExit("Thiếu SHEETDB_API_URL (không hard-code endpoint vào repo).")
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    token = os.environ.get("SHEETDB_TOKEN", "").strip()
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=60) as res:
        rows = json.load(res)
    courses = build(rows)
    path = os.path.join(os.path.dirname(__file__), "..", "data", "courses.json")
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(courses, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write("\n")
    print(f"OK: {len(courses)} khóa -> data/courses.json (allowlist, không có trường Drive)")

if __name__ == "__main__":
    main()
