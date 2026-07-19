# PoE2 GFN Price Checker

A macOS price checker for **Path of Exile 2 running through GeForce NOW**.

The app reads a GeForce NOW screenshot, recognizes the item locally and searches the official PoE 2 Trade market. It does not access the game process or install anything inside GeForce NOW.

## Requirements

- Apple Silicon Mac
- GeForce NOW
- Path of Exile 2 set to **English**
- Node.js 22 or newer to build the app
- Xcode Command Line Tools

## How to use it

1. Open `PoE2 GFN Price Checker` on your Mac.
2. Start Path of Exile 2 in GeForce NOW.
3. Hover over an item so the full tooltip is visible.
4. Press `Command + 1` to take a GeForce NOW screenshot.
5. Check the recognized item and modifiers in the app.
6. Select the important modifiers and run the Trade search.

By default, the app watches:

```text
~/Movies/NVIDIA/GeForce NOW/Path of Exile 2
```

You can choose another screenshot folder in the app.

## Build from source

```sh
git clone https://github.com/vladmir-bc/poe2-gfn-price-checker.git
cd poe2-gfn-price-checker
npm run install:all
npm run build --prefix renderer
npm run build --prefix main
npm run package --prefix main -- --mac --arm64
```

The app and DMG will be created in `main/dist`.

The local build is ad-hoc signed. If macOS blocks the first launch, open **System Settings → Privacy & Security** and allow the app.

## Privacy

- Screenshots stay on your Mac.
- Only structured item-search requests are sent to the official PoE Trade service.
- The app does not read Chrome cookies or the GeForce NOW process.
- Updates are manual; the app does not download or install updates in the background.

## Notes

- OCR is designed for English item tooltips.
- Some modifiers may need to be selected or corrected manually.
- Closing the window hides it. Use the menu-bar icon to reopen or quit the app.

## License

[MIT](LICENSE)
