#!/bin/bash

# Camera Backup App - Setup Script
# This script helps set up the development environment

set -e

echo "🚀 Camera Backup App Setup Script"
echo "=================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running on macOS or Linux
if [[ "$OSTYPE" == "darwin"* ]]; then
    OS="macOS"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    OS="Linux"
else
    OS="Unknown"
fi

echo "Detected OS: $OS"
echo ""

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check Node.js
echo "Checking Node.js..."
if command_exists node; then
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✓${NC} Node.js installed: $NODE_VERSION"

    # Check if version is >= 18
    MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1 | sed 's/v//')
    if [ "$MAJOR_VERSION" -lt 18 ]; then
        echo -e "${YELLOW}⚠${NC} Node.js version should be >= 18. Please upgrade."
    fi
else
    echo -e "${RED}✗${NC} Node.js not found. Please install Node.js >= 18"
    echo "Visit: https://nodejs.org/"
    exit 1
fi
echo ""

# Check npm
echo "Checking npm..."
if command_exists npm; then
    NPM_VERSION=$(npm --version)
    echo -e "${GREEN}✓${NC} npm installed: $NPM_VERSION"
else
    echo -e "${RED}✗${NC} npm not found"
    exit 1
fi
echo ""

# Check Watchman (for macOS/Linux)
if [ "$OS" = "macOS" ] || [ "$OS" = "Linux" ]; then
    echo "Checking Watchman..."
    if command_exists watchman; then
        WATCHMAN_VERSION=$(watchman --version)
        echo -e "${GREEN}✓${NC} Watchman installed: $WATCHMAN_VERSION"
    else
        echo -e "${YELLOW}⚠${NC} Watchman not found (recommended)"
        if [ "$OS" = "macOS" ]; then
            echo "Install with: brew install watchman"
        fi
    fi
    echo ""
fi

# macOS specific checks
if [ "$OS" = "macOS" ]; then
    echo "Checking iOS development tools..."

    # Check Xcode
    if command_exists xcodebuild; then
        XCODE_VERSION=$(xcodebuild -version | head -n 1)
        echo -e "${GREEN}✓${NC} Xcode installed: $XCODE_VERSION"
    else
        echo -e "${YELLOW}⚠${NC} Xcode not found (required for iOS development)"
    fi

    # Check CocoaPods
    if command_exists pod; then
        POD_VERSION=$(pod --version)
        echo -e "${GREEN}✓${NC} CocoaPods installed: $POD_VERSION"
    else
        echo -e "${YELLOW}⚠${NC} CocoaPods not found"
        echo "Install with: sudo gem install cocoapods"
    fi
    echo ""
fi

# Check for Android development tools
echo "Checking Android development tools..."
if [ -n "$ANDROID_HOME" ]; then
    echo -e "${GREEN}✓${NC} ANDROID_HOME set: $ANDROID_HOME"
else
    echo -e "${YELLOW}⚠${NC} ANDROID_HOME not set (required for Android development)"
    echo "Set in your shell profile (~/.zshrc or ~/.bash_profile):"
    echo "export ANDROID_HOME=\$HOME/Library/Android/sdk"
fi
echo ""

# Install npm dependencies
echo "Installing npm dependencies..."
if npm install; then
    echo -e "${GREEN}✓${NC} npm dependencies installed"
else
    echo -e "${RED}✗${NC} Failed to install npm dependencies"
    exit 1
fi
echo ""

# Setup .env file
echo "Setting up environment variables..."
if [ ! -f .env ]; then
    echo "Creating .env file from template..."
    cp .env.example .env
    echo -e "${YELLOW}⚠${NC} .env file created. Please edit it with your AWS credentials:"
    echo "   nano .env"
    echo ""
    echo "You need to add:"
    echo "  - AWS_ACCESS_KEY_ID"
    echo "  - AWS_SECRET_ACCESS_KEY"
    echo "  - AWS_REGION"
    echo "  - AWS_S3_BUCKET"
else
    echo -e "${GREEN}✓${NC} .env file already exists"
fi
echo ""

# Install iOS pods (macOS only)
if [ "$OS" = "macOS" ]; then
    echo "Installing iOS dependencies (CocoaPods)..."
    if command_exists pod; then
        cd ios
        if pod install; then
            echo -e "${GREEN}✓${NC} iOS pods installed"
        else
            echo -e "${RED}✗${NC} Failed to install iOS pods"
        fi
        cd ..
    else
        echo -e "${YELLOW}⚠${NC} Skipping pod install (CocoaPods not found)"
    fi
    echo ""
fi

# Setup complete
echo "=================================="
echo -e "${GREEN}✓ Setup complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Configure AWS credentials in .env file"
echo "2. Create an S3 bucket in AWS Console"
echo "3. Set up IAM user with S3 permissions"
echo "4. Run the app:"
if [ "$OS" = "macOS" ]; then
    echo "   - iOS: npm run ios"
fi
echo "   - Android: npm run android"
echo ""
echo "For detailed instructions, see:"
echo "  - README.md"
echo "  - SETUP.md"
echo ""
echo "Need help? Check the documentation or open an issue."
echo ""
