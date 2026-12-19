#!/usr/bin/env bash
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
export ANDROID_EMULATOR_HOME="$ANDROID_USER_HOME"
mkdir -p "$ANDROID_AVD_HOME"
image='system-images;android-35;google_apis;x86_64'
sudo chown "$USER" /dev/kvm
echo "Installing test image"
timeout 210 sdkmanager "$image" "emulator" > /tmp/mychecklist-sdk.log || { tail -c 1500 /tmp/mychecklist-sdk.log; exit 1; }
echo "Creating AVD"
echo no | avdmanager create avd --name checklist --package "$image" --device pixel_6 --force --path "$ANDROID_AVD_HOME/checklist.avd"
avdmanager list avd
if ! test -f "$ANDROID_AVD_HOME/checklist.ini"; then
  test -f "$ANDROID_AVD_HOME/checklist.avd/config.ini"
  printf 'avd.ini.encoding=UTF-8\npath=%s/checklist.avd\ntarget=android-35\n' "$ANDROID_AVD_HOME" > "$ANDROID_AVD_HOME/checklist.ini"
fi
emulator -list-avds | grep -F checklist
sed -i -E 's/^hw.lcd.width *=.*/hw.lcd.width=720/;s/^hw.lcd.height *=.*/hw.lcd.height=1520/;s/^hw.lcd.density *=.*/hw.lcd.density=300/' "$ANDROID_AVD_HOME/checklist.avd/config.ini"
adb start-server
emulator -avd checklist -no-metrics -no-window -no-snapshot -no-boot-anim -no-audio -gpu swiftshader -cores 2 -memory 3072 >/tmp/mychecklist-emulator.log 2>&1 &
pid=$!
finish(){
  code=$?
  if [[ $code != 0 ]]; then
    tail -n 30 /tmp/mychecklist-emulator.log
    timeout 7 adb logcat -d | grep -E 'MyChecklist|FATAL|AndroidRuntime|chromium|my.kai' | tail -n 45 || true
    timeout 5 adb shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" || true
    test ! -f build/ui.xml || python3 -c 'import xml.etree.ElementTree as et;print([(n.get("text"),n.get("content-desc"),n.get("class"),n.get("checked"),n.get("bounds")) for n in et.parse("build/ui.xml").iter("node")][:50])' || true
  fi
  kill "$pid" || true
}
trap finish EXIT
echo "Booting"
for i in {1..45}; do
  kill -0 "$pid" || exit 1
  if timeout 5 adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; then break; fi
  sleep 3
done
timeout 10 adb shell getprop sys.boot_completed | grep -q 1
echo "Boot complete"
sleep 12
timeout 15 adb shell wm dismiss-keyguard
adb shell input keyevent 82
adb shell settings put system screen_off_timeout 1800000
version="$(node -p 'JSON.parse(Buffer.from(require("./mychecklist/latest.json").payload, "base64")).version')"
apk="mychecklist/MyChecklist-$version.apk"
first=mychecklist/MyChecklist-1.0.0.apk
if [[ -f "$first" && "$apk" != "$first" ]]; then
  # The old public build must not show a live update prompt over test input.
  adb shell cmd connectivity airplane-mode enable
  timeout 60 adb install "$first"
  timeout 320 python3 -u mychecklist/tests/upgrade.py "$apk"
else
  timeout 60 adb install "$apk"
  timeout 220 python3 -u mychecklist/tests/android.py --legacy
fi
# Verify a clean launch without a network as well.
if [[ "$apk" != "$first" ]]; then
  adb shell pm clear my.kai.mychecklist | grep -q Success
  adb shell cmd connectivity airplane-mode enable
  timeout 220 python3 -u mychecklist/tests/android.py
fi
