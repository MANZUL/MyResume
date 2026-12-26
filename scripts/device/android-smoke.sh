#!/usr/bin/env bash
# Runs the device journeys against a booted Android emulator: android-smoke.sh <app.apk> <output dir>.
# Every part runs even when an earlier one fails, so one run reports everything.
set -u
apk=$1; out=$2; pkg=com.manzul.myresume; failed=0
here=$(cd "$(dirname "$0")" && pwd); flows="$here/../../.maestro"
mkdir -p "$out/exports" "$out/shots"
step() { local name=$1; shift; echo "::group::$name"; if "$@"; then echo "PASS $name"; else echo "FAILED $name"; failed=1; fi; echo "::endgroup::"; }
flow() { maestro test --test-output-dir "$out/shots/$1" "$flows/$1.yaml" || { on_screen; return 1; }; }
# The words on screen, in the log: enough to see why a flow failed without the screenshots.
on_screen() { echo "--- on screen"; adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb shell cat /sdcard/ui.xml | grep -oE ' (text|content-desc|bounds)="[^"]+"' | paste -sd' ' | cut -c1-6000; }
shot() { adb exec-out screencap -p > "$out/shots/$1.png"; }

adb root; adb wait-for-device
adb install -r "$apk" || exit 1
adb logcat -c
step core flow 01-core;               shot after-core
adb pull "/data/data/$pkg/cache" "$out/exports" >/dev/null
step exported-files python3 "$here/check-exports.py" "$out/exports"
mkdir -p "$out/saved"; adb pull /sdcard/Download "$out/saved" >/dev/null
step saved-files python3 "$here/check-exports.py" "$out/saved"
step keyboard-flow flow 02-keyboard;  shot after-keyboard
step keyboard-covers-field python3 "$here/check-keyboard.py"
step persistence-tools flow 03-persistence-tools; shot after-tools
step templates-language flow 04-templates-language; shot after-templates
step delete-all flow 05-delete-all;     shot after-delete-all
adb logcat -d > "$out/logcat.txt"
echo "--- crashes"; grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|error)" -A12 "$out/logcat.txt" | head -60
echo "--- permissions in the built app"; adb shell dumpsys package $pkg | sed -n '/requested permissions/,/install permissions/p'
exit $failed
