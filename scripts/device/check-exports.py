#!/usr/bin/env python3
"""Validates exported files pulled from a device: check-exports.py <dir>. PDF needs pdftotext/pdfinfo."""
import pathlib
import struct
import subprocess
import sys
import zipfile

files = [p for p in pathlib.Path(sys.argv[1]).rglob("*") if p.is_file()]
found = {ext: [p for p in files if p.suffix.lower() == ext] for ext in (".pdf", ".docx", ".png")}
for ext, paths in found.items():
    if not paths:
        sys.exit(f"FAIL: no {ext} export found among: {[str(p) for p in files]}")

for path in found[".pdf"]:
    text = subprocess.run(["pdftotext", "-layout", path, "-"], check=True, capture_output=True, text=True).stdout
    info = subprocess.run(["pdfinfo", path], check=True, capture_output=True, text=True).stdout
    print(f"{path.name}: {len(text.split())} words;", " ".join(l for l in info.splitlines() if l.startswith("Page")))
    if len(text.split()) < 50 or "PREVIEW" in text:
        sys.exit("FAIL: the PDF has no real text, or carries the preview watermark.")
for path in found[".docx"]:
    xml = zipfile.ZipFile(path).read("word/document.xml")
    print(f"{path.name}: {len(xml)} bytes of document XML")
    if len(xml) < 5000:
        sys.exit("FAIL: the Word file is nearly empty.")
for path in found[".png"]:
    head = path.read_bytes()[:24]
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        sys.exit(f"FAIL: {path.name} is not a PNG.")
    width, height = struct.unpack(">II", head[16:24])
    print(f"{path.name}: {width}x{height}, {path.stat().st_size} bytes")
    if min(width, height) < 1000 or path.stat().st_size < 30000:
        sys.exit("FAIL: the image is too small or blank.")
print("OK: PDF, Word and image exports are real files.")
