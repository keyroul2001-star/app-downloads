#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node mychecklist/cache.mjs --check
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Android SDK missing}}"
bt="$sdk/build-tools/35.0.0"
jar="$sdk/platforms/android-35/android.jar"
a=mychecklist/android
rm -rf build/{classes,dex,res}
rm -f build/{base.apk,unsigned.apk,aligned.apk,resources.zip}
mkdir -p build/{classes,dex,res/drawable-nodpi}
cp -R "$a/res/." build/res/
cp docs/mychecklist/art/icon.png build/res/drawable-nodpi/launcher.png
"$bt/aapt2" compile --dir build/res -o build/resources.zip
"$bt/aapt2" link -I "$jar" --manifest "$a/AndroidManifest.xml" -A docs/mychecklist -o build/base.apk build/resources.zip
javac --release 8 -encoding UTF-8 -classpath "$jar" -d build/classes "$a"/src/*.java
"$bt/d8" --release --min-api 26 --lib "$jar" --output build/dex build/classes/my/kai/mychecklist/*.class
cp build/base.apk build/unsigned.apk
(cd build/dex && zip -q -0 ../unsigned.apk classes*.dex)
"$bt/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
"$bt/zipalign" -c 4 build/aligned.apk
