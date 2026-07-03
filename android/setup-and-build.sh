#!/bin/bash
# EC Carbon Survey - Android Build Setup Script
# Run this script to set up the Android SDK and build the release AAB

set -e

echo "=================================="
echo "EC Carbon Survey - Android Builder"
echo "=================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Configuration
ANDROID_SDK_URL="https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
SDK_DIR="$HOME/android-sdk"
BUILD_TOOLS_VERSION="34.0.0"
PLATFORM_VERSION="android-34"

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"

if ! command -v java &> /dev/null; then
    echo -e "${RED}Java JDK not found. Install JDK 17+ first:${NC}"
    echo "  sudo apt update && sudo apt install openjdk-17-jdk"
    exit 1
fi

JAVA_VERSION=$(java -version 2>&1 | head -n1 | cut -d'"' -f2)
echo -e "${GREEN}Found Java: $JAVA_VERSION${NC}"

if ! command -v node &> /dev/null; then
    echo -e "${RED}Node.js not found. Install Node 20+ first:${NC}"
    echo "  https://nodejs.org/"
    exit 1
fi

echo ""

# Install Android SDK if not present
if [ ! -d "$SDK_DIR/cmdline-tools/latest" ]; then
    echo -e "${YELLOW}Android SDK not found. Downloading...${NC}"
    
    mkdir -p "$SDK_DIR/cmdline-tools"
    cd "$SDK_DIR/cmdline-tools"
    
    echo "Downloading command line tools..."
    if command -v curl &> /dev/null; then
        curl -L -o cmdline-tools.zip "$ANDROID_SDK_URL"
    elif command -v wget &> /dev/null; then
        wget "$ANDROID_SDK_URL" -O cmdline-tools.zip
    else
        echo -e "${RED}Need curl or wget to download SDK${NC}"
        exit 1
    fi
    
    echo "Extracting..."
    unzip -q cmdline-tools.zip
    mv cmdline-tools latest
    rm cmdline-tools.zip
    
    echo -e "${GREEN}SDK downloaded to $SDK_DIR${NC}"
else
    echo -e "${GREEN}Android SDK found at $SDK_DIR${NC}"
fi

# Set environment
export ANDROID_HOME="$SDK_DIR"
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools"

# Install SDK components
echo ""
echo -e "${YELLOW}Installing SDK components...${NC}"
echo "y" | sdkmanager --licenses > /dev/null 2>&1 || true
sdkmanager "platform-tools" "platforms;$PLATFORM_VERSION" "build-tools;$BUILD_TOOLS_VERSION"

# Create local.properties
cd "$(dirname "$0")"
echo "sdk.dir=$ANDROID_HOME" > local.properties
echo -e "${GREEN}local.properties created${NC}"

# Build the AAB
echo ""
echo -e "${YELLOW}Building Release App Bundle...${NC}"
./gradlew clean bundleRelease

# Show result
echo ""
echo -e "${GREEN}==================================${NC}"
echo -e "${GREEN}Build Complete!${NC}"
echo -e "${GREEN}==================================${NC}"
echo ""
echo "App Bundle location:"
echo "  app/build/outputs/bundle/release/app-release.aab"
echo ""
echo "Next steps:"
echo "  1. Upload app-release.aab to Google Play Console"
echo "  2. Or install directly for testing:"
echo "     ./gradlew installRelease"
echo ""
