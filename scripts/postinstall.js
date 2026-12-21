// Works around a Swift 6 strict-concurrency error in expo-modules-jsi 58.0.24 when its xcframework
// is compiled for iOS with Xcode 26.2/26.3:
//   JavaScriptObject.swift:946: error: sending 'slot' risks causing data races
// The pointer is already marked nonisolated(unsafe) and the closure runs synchronously on the same
// thread, so wrapping it in an @unchecked Sendable box only tells the compiler what is already true.
// No behaviour change. Remove once expo-modules-jsi ships a fix.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'node_modules', 'expo-modules-jsi', 'apple', 'Sources', 'ExpoModulesJSI', 'Runtime', 'Values', 'JavaScriptObject.swift');
const before = `      try JavaScriptActor.assumeIsolated {
        try encode(JavaScriptValue.Slot(slot), runtime)
      }`;
const after = `      let slotBox = StarlockUnsafeSendableBox(slot)
      try JavaScriptActor.assumeIsolated {
        try encode(JavaScriptValue.Slot(slotBox.value), runtime)
      }`;
const box = `

/// Added by Starlock's postinstall (see scripts/postinstall.js).
private struct StarlockUnsafeSendableBox<T>: @unchecked Sendable {
  let value: T
  init(_ value: T) { self.value = value }
}
`;
if (fs.existsSync(file)) {
  let src = fs.readFileSync(file, 'utf8');
  if (src.includes(before) && !src.includes('StarlockUnsafeSendableBox')) {
    src = src.replace(before, after) + box;
    fs.writeFileSync(file, src);
    console.log('[starlock] patched expo-modules-jsi JavaScriptObject.swift');
  }
}
