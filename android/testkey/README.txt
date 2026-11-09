Throwaway test signing key so every build installs over the last one.
Build: ANDROID_SDK=... KEYSTORE=$PWD/android/testkey/test.jks (full path) KSPASS=testtest android/build.sh
