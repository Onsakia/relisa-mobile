# EC Carbon Survey - Android Build Guide

## Overview
This Android project is built with **Capacitor** wrapping the React web app for native Android deployment. It includes offline data collection, GPS tracking, camera integration, and all 5 survey modules.

## Prerequisites

Before building, ensure you have:

1. **Node.js 20+** (for web build)
2. **Java JDK 17+** (for Android builds)
3. **Android Studio** (Ladybug 2024.2.1 or newer)
4. **Android SDK** (API 34+ with Build Tools 34+)

### Install Android SDK (if not using Android Studio)

```bash
# Option A: Via Android Studio (Recommended)
# Download from: https://developer.android.com/studio
# Then install SDK Platforms and SDK Build-Tools through SDK Manager

# Option B: Command Line (Linux/Mac)
mkdir -p ~/android-sdk/cmdline-tools
cd ~/android-sdk/cmdline-tools
curl -O https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
unzip commandlinetools-linux-11076708_latest.zip
mv cmdline-tools latest

# Set environment variables
export ANDROID_HOME=~/android-sdk
export PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools

# Install required SDK components
sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0"
```

## Quick Build Steps

### Step 1: Build the Web App
```bash
cd /path/to/this-project-root  # The directory containing capacitor.config.ts
npm install
npm run build
```

### Step 2: Sync with Android
```bash
npx cap sync android
```

### Step 3: Open in Android Studio
```bash
npx cap open android
# Or manually open the 'android/' folder in Android Studio
```

### Step 4: Build Release AAB (App Bundle for Play Store)

**Via Android Studio:**
1. Go to **Build > Generate Signed Bundle / APK...**
2. Select **Android App Bundle (.aab)**
3. Use the provided keystore:
   - **Key store path:** `app/ec-carbon-survey.keystore`
   - **Key store password:** `eccarbon123`
   - **Key alias:** `eccarbon`
   - **Key password:** `eccarbon123`
4. Select `release` build variant
5. Click **Finish**

**Via Command Line:**
```bash
cd android
export ANDROID_HOME=~/android-sdk  # Adjust path as needed
echo "sdk.dir=$ANDROID_HOME" > local.properties
./gradlew bundleRelease
```

The AAB file will be at:
```
android/app/build/outputs/bundle/release/app-release.aab
```

### Step 5: Upload to Google Play Store
1. Go to [Google Play Console](https://play.google.com/console)
2. Create a new app or select existing
3. Go to **Testing > Internal testing** (or Production)
4. Upload the `app-release.aab` file
5. Fill in store listing details and publish

## App Configuration Details

| Setting | Value |
|---------|-------|
| App ID | `com.eccarbon.survey` |
| App Name | EC Carbon Survey |
| Version | 1.0.0 |
| Min SDK | 23 (Android 6.0) |
| Target SDK | 34 (Android 14) |

## Native Features Enabled

- **GPS/Geolocation** - High-accuracy GPS for plot sampling and waypoint tracking
- **Camera** - Offline photo capture for all sample points
- **IndexedDB** - Offline data storage with sync queue
- **File Storage** - Photo and data persistence
- **Network Status** - Online/offline detection for sync

## Modules Included

1. **Biomass Inventory** - Tree measurements, DBH, canopy cover
2. **Biodiversity** - Species observations along transects
3. **Soil Sampling** - 5-point soil carbon collection
4. **Water & Hydrology** - Source assessment, quality testing, riparian health
5. **Socio-Economic** - Community assessment, restoration readiness

## Important: Replace Signing Keystore for Production

The provided keystore (`ec-carbon-survey.keystore`) is for development. **For Play Store release, create your own keystore:**

```bash
keytool -genkey -v -keystore ec-carbon-prod.keystore -alias eccarbon_prod \
  -keyalg RSA -keysize 2048 -validity 10000
```

Then update `android/app/build.gradle` with your production keystore details.

**WARNING:** Keep your production keystore safe. If lost, you cannot update your app on Google Play.

## Troubleshooting

### Build fails with "SDK location not found"
Create `android/local.properties`:
```
sdk.dir=/home/YOUR_USERNAME/android-sdk
```

### Gradle sync fails
In Android Studio: **File > Sync Project with Gradle Files**

### Web assets not updating
```bash
npm run build
npx cap copy android
```

### Clear everything and rebuild
```bash
cd android
./gradlew clean
cd ..
npm run build
npx cap sync android
```

## File Structure

```
android/
├── app/
│   ├── src/main/
│   │   ├── AndroidManifest.xml          # App permissions
│   │   ├── assets/public/               # Web app files
│   │   ├── java/com/eccarbon/survey/    # Native Java/Kotlin
│   │   └── res/                         # Icons, splash screens
│   ├── build.gradle                     # App build config
│   └── ec-carbon-survey.keystore        # Signing key
├── build.gradle                         # Project build config
├── gradle.properties                    # Gradle settings
└── settings.gradle                      # Module settings
```
