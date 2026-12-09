#!/usr/bin/env bash
#
# On-device check of the card form's CVV handling (American Express needs 4 digits).
# Drives the demo app with plain adb: no test framework needed.
#
#   cd Example
#   npm run build:android            # builds android/app/build/outputs/apk/release/app-release.apk
#   npm run e2e:android              # or: DEVICE=192.168.1.20:41234 bash e2e/amex-cvv.sh
#
# Environment:
#   DEVICE        adb serial (e.g. ip:port of a Wi-Fi paired phone). Default: the only connected device.
#   APK           APK to install. Default: the release build of this demo.
#   SKIP_INSTALL  set to 1 to test the app that is already installed.
#   OUT_DIR       where screenshots and UI dumps go. Default: a new temp directory.
#   ADB           adb binary. Default: $ANDROID_HOME/platform-tools/adb.
#   PAYMENTS      set to 1 to also pay with the Flitt Amex test cards (3DS and no 3DS, approved and
#                 declined) on the demo's test merchant. Needs network access.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ADB="${ADB:-${ANDROID_HOME:-$HOME/Android/Sdk}/platform-tools/adb}"
APP_ID="com.flitt.example"
APK="${APK:-$SCRIPT_DIR/../android/app/build/outputs/apk/release/app-release.apk}"
OUT_DIR="${OUT_DIR:-$(mktemp -d -t flitt-e2e.XXXXXX)}"
mkdir -p "$OUT_DIR"

# Flitt test cards
AMEX="374455551111663"              # American Express, no 3DS, approved
AMEX_DECLINED="374411115555663"     # American Express, no 3DS, declined
AMEX_3DS="374455556666117"          # American Express, 3DS, approved
AMEX_3DS_DECLINED="374411116666550" # American Express, 3DS, declined
VISA="4444555566661111"
EXP_MM="12"
EXP_YY="$(printf '%02d' $(( ($(date +%Y) + 3) % 100 )))"

PASSED=0
FAILED=0

if [[ -z "${DEVICE:-}" ]]; then
  mapfile -t devices < <("$ADB" devices | awk 'NR > 1 && $2 == "device" { print $1 }')
  if [[ ${#devices[@]} -ne 1 ]]; then
    echo "Expected exactly one connected device, found ${#devices[@]}. Set DEVICE=<serial>." >&2
    "$ADB" devices -l >&2
    exit 2
  fi
  DEVICE="${devices[0]}"
fi

adb_d() { "$ADB" -s "$DEVICE" "$@"; }

# Remove the UI dump from the device when the script ends.
trap 'adb_d shell rm -f /sdcard/flitt-e2e.xml >/dev/null 2>&1 || true' EXIT

log() { printf '%s\n' "$*"; }

# Prints the current UI hierarchy (XML).
dump_ui() {
  adb_d shell uiautomator dump /sdcard/flitt-e2e.xml >/dev/null 2>&1 || true
  adb_d exec-out cat /sdcard/flitt-e2e.xml 2>/dev/null || true
}

# Prints "x y" for the centre of the first node whose resource-id, content-desc or text equals $1.
find_node() {
  dump_ui | python3 -I -c '
import re, sys
import xml.etree.ElementTree as ET
key = sys.argv[1]
try:
    root = ET.fromstring(sys.stdin.read())
except ET.ParseError:
    sys.exit(1)
for node in root.iter("node"):
    rid = node.get("resource-id", "")
    if key in (rid, rid.rsplit("/", 1)[-1], node.get("content-desc"), node.get("text")):
        m = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
        if m:
            x1, y1, x2, y2 = map(int, m.groups())
            print((x1 + x2) // 2, (y1 + y2) // 2)
            sys.exit(0)
sys.exit(1)
' "$1"
}

# Waits for a node and taps it. The optional second argument is the number of attempts.
tap() {
  local key="$1" attempts="${2:-20}" pos
  for _ in $(seq 1 "$attempts"); do
    if pos="$(find_node "$key")"; then
      # shellcheck disable=SC2086
      adb_d shell input tap $pos
      sleep 0.4
      return 0
    fi
    sleep 0.5
  done
  echo "Element '$key' not found on screen" >&2
  dump_ui > "$OUT_DIR/missing-$key.xml"
  adb_d exec-out screencap -p > "$OUT_DIR/missing-$key.png"
  return 1
}

type_text() { adb_d shell input text "$1"; sleep 0.3; }
press_enter() { adb_d shell input keyevent 66; sleep 0.4; }
delete_chars() { adb_d shell input keyevent KEYCODE_MOVE_END; adb_d shell input keyevent $(printf '67 %.0s' $(seq 1 "$1")); sleep 0.3; }

# Prints the text of the status line the demo shows after "Validate".
read_status() {
  dump_ui | python3 -I -c '
import sys
import xml.etree.ElementTree as ET
try:
    root = ET.fromstring(sys.stdin.read())
except ET.ParseError:
    sys.exit(0)
for node in root.iter("node"):
    text = node.get("text") or ""
    if text.startswith("validNumber=") or text == "no card":
        print(text)
        break
'
}

# Right after an install the system can put the launcher back in front of the app,
# so relaunch it if the menu does not show up.
open_screen() {
  local launch poll
  for launch in 1 2 3; do
    adb_d shell am force-stop "$APP_ID"
    adb_d shell am start -W -n "$APP_ID/.MainActivity" >/dev/null
    for poll in $(seq 1 20); do
      if find_node "$1" >/dev/null; then
        tap "$1"
        return
      fi
      sleep 0.5
    done
  done
  tap "$1" 1
}

# Fills the custom-layout form: number -> CVV -> MM -> YY, moving on with the keyboard's Enter key.
fill_flexible() {
  tap cardNumber
  type_text "$1"; press_enter
  type_text "$2"; press_enter
  type_text "$3"; press_enter
  type_text "$4"; press_enter
}

validate_and_check() {
  local name="$1"; shift
  tap validateCard
  sleep 0.5
  local status
  status="$(read_status)"
  adb_d exec-out screencap -p > "$OUT_DIR/$name.png"
  local ok=1 expected
  for expected in "$@"; do
    [[ " $status " == *" $expected "* ]] || ok=0
  done
  if [[ $ok -eq 1 ]]; then
    PASSED=$((PASSED + 1)); log "PASS  $name  [$status]"
  else
    FAILED=$((FAILED + 1)); log "FAIL  $name  expected: $*  got: [$status]"
  fi
}

# Pays with the card on the custom-layout screen and checks the result the demo shows.
# Confirms the test bank's 3-D Secure page when it appears.
pay_and_check() {
  local name="$1" card="$2" expected="$3" text="" i
  open_screen menuCardFlexible
  fill_flexible "$card" "1234" "$EXP_MM" "$EXP_YY"
  tap payCard
  for i in $(seq 1 45); do
    sleep 2
    text="$(dump_ui | python3 -I -c '
import sys
import xml.etree.ElementTree as ET
try:
    root = ET.fromstring(sys.stdin.read())
except ET.ParseError:
    sys.exit(0)
print(" | ".join(n.get("text") for n in root.iter("node") if n.get("text")))
')"
    if [[ "$text" == *"Transaction "* ]]; then
      break
    fi
    if [[ "$text" == *"3D-Secure"* ]]; then
      tap Continue || true
    fi
  done
  adb_d exec-out screencap -p > "$OUT_DIR/$name.png"
  if [[ "$text" == *"Result: $expected"* ]]; then
    PASSED=$((PASSED + 1)); log "PASS  $name  [Result: $expected]"
  else
    FAILED=$((FAILED + 1)); log "FAIL  $name  expected: Result: $expected  got: [${text:0:160}]"
  fi
}

log "Device: $DEVICE ($(adb_d shell getprop ro.product.model | tr -d '\r'), Android $(adb_d shell getprop ro.build.version.release | tr -d '\r'))"
log "Output: $OUT_DIR"

if [[ "${SKIP_INSTALL:-0}" != "1" ]]; then
  [[ -f "$APK" ]] || { echo "APK not found: $APK (run: npm run build:android)" >&2; exit 2; }
  log "Installing $APK"
  if ! adb_d install -r "$APK" >/dev/null; then
    log "Install failed (signature mismatch?). Reinstalling $APP_ID."
    adb_d uninstall "$APP_ID" >/dev/null || true
    adb_d install "$APK" >/dev/null
  fi
  # Let the system finish its post-install work before driving the app.
  sleep 5
fi

# 1. Amex: the field keeps 4 digits of "12345", so the card is valid.
open_screen menuCardFlexible
fill_flexible "$AMEX" "12345" "$EXP_MM" "$EXP_YY"
validate_and_check "1-amex-4-digit-cvv" "validNumber=true" "validCvv=true" "validCard=true"

# 2. Amex with only 3 digits is rejected.
open_screen menuCardFlexible
fill_flexible "$AMEX" "123" "$EXP_MM" "$EXP_YY"
validate_and_check "2-amex-3-digit-cvv-rejected" "validNumber=true" "validCvv=false" "validCard=false"

# 3. Visa: the field keeps only 3 digits of "1234", so the card is valid.
open_screen menuCardFlexible
fill_flexible "$VISA" "1234" "$EXP_MM" "$EXP_YY"
validate_and_check "3-visa-3-digit-cvv" "validNumber=true" "validCvv=true" "validCard=true"

# 4. Amex CVV "1234", then the number changes to Visa: the CVV is cut to 3 digits.
open_screen menuCardFlexible
tap cardNumber
type_text "$AMEX"; press_enter
type_text "1234"
tap cardNumber
delete_chars 20
type_text "$VISA"; press_enter   # -> CVV (now "123")
press_enter                      # -> MM
type_text "$EXP_MM"; press_enter
type_text "$EXP_YY"; press_enter
validate_and_check "4-amex-to-visa-cuts-cvv" "validNumber=true" "validCvv=true" "validCard=true"

# 5. Ready-made <CardInput />: the debug test card (tap on the "Card Number:" label) is valid.
open_screen menuCardDefault
tap "Card Number:"
validate_and_check "5-cardinput-test-card" "validNumber=true" "validExpiry=true" "validCvv=true" "validCard=true"

if [[ "${PAYMENTS:-0}" == "1" ]]; then
  pay_and_check "6-pay-amex-no3ds-approved" "$AMEX" approved
  pay_and_check "7-pay-amex-no3ds-declined" "$AMEX_DECLINED" declined
  pay_and_check "8-pay-amex-3ds-approved" "$AMEX_3DS" approved
  pay_and_check "9-pay-amex-3ds-declined" "$AMEX_3DS_DECLINED" declined
fi

adb_d shell am force-stop "$APP_ID"
log ""
log "Passed: $PASSED  Failed: $FAILED  (screenshots in $OUT_DIR)"
[[ $FAILED -eq 0 ]]
