#!/bin/bash
# Builds the Glowstone Grove APK. Usage: ANDROID_SDK=/path/to/sdk KEYSTORE=key.jks KSPASS=pass ./build.sh
set -e; cd "$(dirname "$0")"; BT=$ANDROID_SDK/build-tools/35.0.0; JAR=$ANDROID_SDK/platforms/android-34/android.jar
rm -rf build && mkdir -p build/classes build/assets/fonts
cp ../index.html ../style.css ../m3.css ../m3engine.js ../m3levels.js ../m3app.js ../fx.js build/assets/; cp ../fonts/*.woff2 build/assets/fonts/
$BT/aapt2 compile --dir res -o build/res.zip
$BT/aapt2 link -o build/base.apk -I $JAR --manifest AndroidManifest.xml --rename-manifest-package com.ravens.glowstonegrove.test -A build/assets --java build/gen build/res.zip --min-sdk-version 21 --target-sdk-version 34
javac --release 8 -cp $JAR -d build/classes build/gen/com/ravens/glowstonegrove/R.java src/com/ravens/glowstonegrove/*.java
$BT/d8 --min-api 21 --lib $JAR --output build $(find build/classes -name '*.class')
(cd build && zip -q base.apk classes.dex)
$BT/zipalign -f 4 build/base.apk build/aligned.apk
$BT/apksigner sign --ks "$KEYSTORE" --ks-pass pass:$KSPASS --out build/GlowstoneGrove.apk build/aligned.apk
echo built build/GlowstoneGrove.apk
