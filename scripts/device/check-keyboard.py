#!/usr/bin/env python3
"""Fails when the focused text field is underneath the Android keyboard. Needs adb and an open keyboard."""
import re
import subprocess
import sys


def adb(*args):
    return subprocess.run(["adb", *args], check=True, capture_output=True, text=True).stdout


windows = adb("shell", "dumpsys", "window")
frames = re.findall(r"type=ime\b[^\n]*?frame=\[(\d+),(\d+)\]\[(\d+),(\d+)\][^\n]*?visible=true", windows)
frames = [tuple(map(int, f)) for f in frames if int(f[3]) > int(f[1])]
if not frames:
    print("No visible keyboard found. Lines about it:")
    print("\n".join(line for line in windows.splitlines() if "ime" in line.lower())[:4000])
    sys.exit(2)
keyboard_top = min(f[1] for f in frames)

adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
tree = adb("shell", "cat", "/sdcard/ui.xml")
node = next((n for n in re.findall(r"<node [^>]*>", tree) if 'focused="true"' in n and "EditText" in n), None)
if node is None:
    sys.exit("No focused text field found.")
top, bottom = map(int, re.search(r'bounds="\[\d+,(\d+)\]\[\d+,(\d+)\]"', node).groups())
print("text in the field:", re.search(r' text="([^"]*)"', node).group(1))
print(f"focused field: {top}..{bottom}px, keyboard starts at {keyboard_top}px")
if bottom > keyboard_top or bottom <= top:
    sys.exit("FAIL: the keyboard covers the field being typed in.")
print("OK: the field is above the keyboard.")
