#!/usr/bin/env bash
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
image='system-images;android-35;google_apis;x86_64'
sudo chown "$USER" /dev/kvm
sdkmanager "$image" emulator > /tmp/mychecklist-sdk.log
echo no | avdmanager create avd --name checklist --package "$image" --device pixel_6 --force
adb start-server
emulator -avd checklist -no-window -no-snapshot -no-boot-anim -no-audio -gpu swiftshader_indirect -cores 2 -memory 3072 >/tmp/mychecklist-emulator.log 2>&1 &
pid=$!
finish(){
  code=$?
  if [[ $code != 0 ]]; then
    tail -n 30 /tmp/mychecklist-emulator.log
    adb logcat -d -t 1200 | grep -E 'MyChecklist|FATAL|AndroidRuntime|chromium|my.kai' | tail -n 45 || true
    test ! -f build/ui.xml || head -c 6500 build/ui.xml
  fi
  kill "$pid" || true
}
trap finish EXIT
timeout 240 bash -c 'until adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; do sleep 3; done'
adb shell input keyevent 82
adb shell settings put system screen_off_timeout 1800000
adb install mychecklist/MyChecklist-*.apk
python3 mychecklist/tests/android.py
