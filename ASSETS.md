# App Icons and Splash Screens

This guide explains how to set up app icons and splash screens for both iOS and Android.

## App Icon Requirements

### iOS

iOS requires multiple icon sizes for different devices and contexts:

- **1024x1024px** - App Store
- **180x180px** - iPhone (3x)
- **120x120px** - iPhone (2x)
- **167x167px** - iPad Pro
- **152x152px** - iPad (2x)
- **76x76px** - iPad
- **60x60px** - iPhone Spotlight (2x)
- **40x40px** - Spotlight (2x/3x)
- **29x29px** - Settings (2x/3x)
- **20x20px** - Notification (2x/3x)

### Android

Android requires icons for different densities:

- **512x512px** - Play Store
- **192x192px** - xxxhdpi (4x)
- **144x144px** - xxhdpi (3x)
- **96x96px** - xhdpi (2x)
- **72x72px** - hdpi (1.5x)
- **48x48px** - mdpi (1x)

Also needed:
- **Adaptive Icon**: 108x108dp (foreground + background layers)
- **Round Icon**: For devices that use circular icons

## Quick Setup Using Tools

### Option 1: React Native Asset (Recommended)

Install the package:
```bash
npm install --save-dev @bam.tech/react-native-make
```

Create your icon as `icon.png` (1024x1024px) in the project root, then:

```bash
npx react-native set-icon --path ./icon.png
```

### Option 2: App Icon Generator

Use online tools:
1. [appicon.co](https://appicon.co/) - Upload 1024x1024 icon, download all sizes
2. [makeappicon.com](https://makeappicon.com/) - Similar service
3. [icon.kitchen](https://icon.kitchen/) - Android adaptive icons

## Manual iOS Setup

1. Create all required icon sizes
2. Open `ios/CameraBackup.xcworkspace` in Xcode
3. Navigate to `CameraBackup` → `Images.xcassets` → `AppIcon`
4. Drag and drop each icon size into its corresponding slot

### iOS Icon Guidelines

- Use PNG format (no alpha channel)
- No rounded corners (iOS adds them automatically)
- Minimum 1024x1024px for App Store
- Avoid text that would be hard to read at small sizes
- Ensure good contrast and visibility

## Manual Android Setup

### Standard Icons

Place icons in `android/app/src/main/res/`:

```
mipmap-mdpi/ic_launcher.png (48x48)
mipmap-hdpi/ic_launcher.png (72x72)
mipmap-xhdpi/ic_launcher.png (96x96)
mipmap-xxhdpi/ic_launcher.png (144x144)
mipmap-xxxhdpi/ic_launcher.png (192x192)
```

### Adaptive Icons (Android 8.0+)

Create foreground and background layers:

```
mipmap-mdpi/ic_launcher_foreground.png (108x108)
mipmap-mdpi/ic_launcher_background.png (108x108)
... (repeat for all densities)
```

Create `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
```

### Android Icon Guidelines

- Use PNG format with transparency
- Safe zone: Keep important content within 66dp circle
- Foreground layer: Actual icon content
- Background layer: Solid color or simple pattern

## Splash Screen Setup

### iOS Launch Screen

1. Open Xcode
2. Navigate to `ios/CameraBackup/LaunchScreen.storyboard`
3. Design your launch screen using Interface Builder
4. Or use `react-native-bootsplash` package:

```bash
npm install react-native-bootsplash
npx react-native generate-bootsplash --logo-width=200 splash.png
```

### Android Splash Screen

#### Option 1: Using react-native-bootsplash

```bash
npx react-native generate-bootsplash --platforms=android --logo-width=200 splash.png
```

#### Option 2: Manual Setup

Create `android/app/src/main/res/drawable/launch_screen.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/splashscreen_bg"/>
    <item
        android:width="200dp"
        android:height="200dp"
        android:drawable="@mipmap/splash_icon"
        android:gravity="center"/>
</layer-list>
```

Add to `android/app/src/main/res/values/colors.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="splashscreen_bg">#4A90E2</color>
</resources>
```

Update `android/app/src/main/res/values/styles.xml`:

```xml
<style name="AppTheme" parent="Theme.AppCompat.Light.NoActionBar">
    <item name="android:windowBackground">@drawable/launch_screen</item>
</style>
```

## Design Recommendations

### App Icon Design Tips

1. **Simple & Memorable**: Clear, recognizable design
2. **No Text**: Avoid text that becomes unreadable at small sizes
3. **Brand Colors**: Use your brand's primary colors
4. **High Contrast**: Ensure visibility on all backgrounds
5. **Test at Small Sizes**: Preview at 40x40px to ensure clarity

### Camera Backup Icon Ideas

Since this is a photo backup app, consider:
- Cloud with camera icon
- Folder with photos/checkmark
- Shield with camera (security focus)
- Circular arrows with photo (sync concept)
- Storage/hard drive with images

### Color Palette

Based on the app's blue theme (#4A90E2):
- Primary: #4A90E2
- Secondary: #2E7BD4
- Accent: #6AA3E8
- Background: #FFFFFF or #F5F5F5

## Testing Your Icons

### iOS

1. Run on various simulators:
   ```bash
   npm run ios -- --simulator="iPhone 14"
   npm run ios -- --simulator="iPhone SE (3rd generation)"
   npm run ios -- --simulator="iPad Pro (12.9-inch)"
   ```

2. Check icon in:
   - Home screen
   - App Library
   - Spotlight search
   - Settings
   - App Store (TestFlight)

### Android

1. Test on multiple emulators:
   ```bash
   npm run android
   ```

2. Check icon in:
   - Launcher
   - Recent apps
   - Settings
   - Play Store

## Resources

### Design Tools

- **Figma** - Free, web-based design tool
- **Sketch** - macOS design tool
- **Adobe Illustrator** - Professional vector graphics
- **Inkscape** - Free vector graphics editor

### Free Icon Resources

- [Flaticon](https://www.flaticon.com/)
- [Icons8](https://icons8.com/)
- [The Noun Project](https://thenounproject.com/)
- [Material Design Icons](https://materialdesignicons.com/)

### Generators & Tools

- [App Icon Generator](https://appicon.co/)
- [Adaptive Icon Playground](https://adapticon.tooo.io/)
- [Android Asset Studio](http://romannurik.github.io/AndroidAssetStudio/)
- [Icon Slate](https://www.kodlian.com/apps/icon-slate) - macOS app

## Checklist

Before releasing your app:

- [ ] All iOS icon sizes generated
- [ ] All Android icon sizes generated
- [ ] Android adaptive icon created
- [ ] Splash screen designed and implemented
- [ ] Icons tested on various devices/screen sizes
- [ ] Icons look good on light and dark backgrounds
- [ ] App Store/Play Store icon uploaded (1024x1024)
- [ ] Icons follow platform guidelines
- [ ] No copyright violations in icon design
- [ ] Icon matches app branding

## Next Steps

After setting up your icons:
1. Test on real devices
2. Get feedback from users
3. Consider A/B testing different icon designs
4. Update icons when rebranding or for special occasions
