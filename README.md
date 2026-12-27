# Sleepy Archive

A SillyTavern UI extension for browsing Sleepy Preset message styles and activating one Regex pack at a time.

## Install

1. Open **Extensions → Install Extension** in SillyTavern.
2. Paste `https://github.com/vuntugh-web/sleepy-preset-`.
3. Install, then open the Extensions panel and choose **Sleepy Archive**.

## Features

- A compact theme library with a built-in, isolated preview.
- Theme CSS is extracted from the original user-provided Regex exports.
- One Sleepy Archive Regex pack can be active at a time.
- Existing user Regex scripts are left in place; the extension tracks and removes only scripts it added.
- Theme and Regex selections are stored in SillyTavern extension settings.
- First installation starts with no theme and no Regex pack enabled.
- Disabling the extension removes its active styles and injected Regex rules. Re-enabling restores the saved selection.

## Included original Regex exports

- Rainbow Bright
- Rainbow Pastel
- Palette Dark
- Palette Light
- Forest Dark v2
- Forest Light v2
- Light Lilac
- Original Violet
- Mono Dark
- Mono Light
- Nyan Cat

The JSON files in `data/` are preserved as imported source assets. The extension does not rewrite their Regex patterns or replacement templates.

## Notes

Sleepy Archive uses the built-in SillyTavern Regex extension. Keep that built-in extension enabled for message formatting rules to run.

The preview is rendered in a sandboxed iframe with demonstration text only. It does not read, edit, or send the active chat.

All state is stored locally in SillyTavern's extension settings. No external service or telemetry is used. The original Regex templates may reference Google Fonts through their own CSS imports.

## Development

The extension entry point is `index.js`; UI styling is in `style.css`; original Regex exports are in `data/`.

