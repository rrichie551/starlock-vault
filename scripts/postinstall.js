// Works around a Swift 6 strict-concurrency error ("sending 'slot' risks causing data races") in
// expo-modules-jsi 58.0.24 when its xcframework is compiled for iOS with Xcode 26.2/26.3.
// Building it in Swift 5 language mode turns that diagnostic into a warning. No runtime change.
// Remove once expo-modules-jsi ships a fix.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'node_modules', 'expo-modules-jsi', 'apple', 'Package.swift');
if (fs.existsSync(file)) {
  const src = fs.readFileSync(file, 'utf8');
  if (src.includes('swiftLanguageModes: [.v6]')) {
    fs.writeFileSync(file, src.replace('swiftLanguageModes: [.v6]', 'swiftLanguageModes: [.v5]'));
    console.log('[starlock] expo-modules-jsi: building in Swift 5 language mode');
  }
}
