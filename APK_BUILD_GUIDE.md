# CCTV Pro Installer - APK Build Guide

This guide explains how to build the native Android APK for CCTV Pro Installer.

## Prerequisites

### Option A: Build on Your Local Machine (Recommended)

**Required:**
- Java Development Kit (JDK) 17 or higher
- Android SDK (API 34+)
- Android Studio (optional but recommended)
- Node.js 18+
- pnpm or npm

**Install Java 17:**
- **Windows/Mac:** Download from https://www.oracle.com/java/technologies/downloads/#java17
- **Linux:** `sudo apt-get install openjdk-17-jdk`

**Install Android SDK:**
1. Download Android Studio from https://developer.android.com/studio
2. Install Android SDK via Android Studio's SDK Manager
3. Set `ANDROID_SDK_ROOT` environment variable:
   - **Windows:** `setx ANDROID_SDK_ROOT C:\Users\YourUsername\AppData\Local\Android\Sdk`
   - **Mac:** `export ANDROID_SDK_ROOT=$HOME/Library/Android/sdk`
   - **Linux:** `export ANDROID_SDK_ROOT=$HOME/Android/Sdk`

### Option B: Build with GitHub Actions (No Local Setup)

Push this project to GitHub and use the provided workflow file to build the APK automatically.

---

## Build Steps

### 1. Install Dependencies
```bash
cd cctv-installer-app
pnpm install
```

### 2. Build Web Assets
```bash
pnpm build
```

### 3. Sync Android Project
```bash
pnpm exec cap sync android
```

### 4. Build APK (Release)
```bash
cd android
./gradlew assembleRelease
```

The APK will be generated at:
```
android/app/build/outputs/apk/release/app-release.apk
```

### 5. Build APK (Debug - for testing)
```bash
./gradlew assembleDebug
```

Debug APK location:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Installation on Android Device

### From APK File (Direct Installation)
1. Transfer the APK to your Android device
2. Open file manager → navigate to APK file
3. Tap to install (allow unknown sources if prompted)

### From Google Play Store
1. Sign the release APK with your keystore
2. Upload to Google Play Console
3. Publish to Play Store

---

## Signing the APK for Production

Before publishing to Google Play, you must sign the APK with a keystore:

### Create a Keystore (First Time Only)
```bash
keytool -genkey -v -keystore my-release-key.keystore \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias my-key-alias
```

### Sign the Release APK
```bash
jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 \
  -keystore my-release-key.keystore \
  app-release.apk my-key-alias
```

### Verify Signature
```bash
jarsigner -verify -verbose -certs app-release.apk
```

---

## Troubleshooting

### "Android Gradle plugin requires Java 17"
- Ensure `JAVA_HOME` points to Java 17+
- Check: `java -version`
- Update in `android/gradle.properties`:
  ```
  org.gradle.java.home=/path/to/java17
  ```

### "SDK location not found"
- Set `ANDROID_SDK_ROOT` environment variable
- Or create `android/local.properties`:
  ```
  sdk.dir=/path/to/android/sdk
  ```

### Build Fails with "Could not find com.android.tools.build:gradle"
- Run: `./gradlew clean`
- Delete: `android/.gradle` folder
- Retry: `./gradlew assembleRelease`

---

## GitHub Actions CI/CD (Optional)

Create `.github/workflows/build-apk.yml`:

```yaml
name: Build APK

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - uses: actions/setup-java@v3
        with:
          java-version: '17'
          distribution: 'temurin'
      - run: npm install -g pnpm
      - run: pnpm install
      - run: pnpm build
      - run: pnpm exec cap sync android
      - run: cd android && ./gradlew assembleRelease
      - uses: actions/upload-artifact@v3
        with:
          name: apk
          path: android/app/build/outputs/apk/release/app-release.apk
```

---

## App Configuration

The APK is configured with:
- **App ID:** `com.cctvpro.installer`
- **App Name:** CCTV Pro Installer
- **Min SDK:** 24 (Android 7.0)
- **Target SDK:** 34 (Android 14)
- **Permissions:** Camera, Storage, Network

---

## Support

For issues with Capacitor:
- https://capacitorjs.com/docs/getting-started/environment-setup
- https://capacitorjs.com/docs/android

For Android build issues:
- https://developer.android.com/build/troubleshoot
