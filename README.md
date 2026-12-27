# Sleepy Archive

A SillyTavern extension for Sleepy Preset: theme previews, Regex pack management, and prompt-context cleanup.

## Install

1. Open **Extensions → Install Extension** in SillyTavern.
2. Paste `https://github.com/vuntugh-web/sleepy-preset-`.
3. Install, then open **Sleepy Archive** from the Extensions panel.

## Features

- Dark Celestial interface with a redesigned menu, information cards, and a Telegram channel shortcut.
- Theme library with an isolated preview.
- One Sleepy Archive Regex pack active at a time.
- Regex setup guide inside the extension and in [docs/regex-guide.md](docs/regex-guide.md).
- Context Cleaner: by default, recognized Sleepy service blocks older than the latest 10 chat messages are removed from the generation context only. The visible chat history and ordinary roleplay prose remain unchanged.
- Theme, Regex and Telegram URL settings are stored locally in SillyTavern extension settings.

## Telegram channel

Click the Telegram button in the extension header. On first use, enter the channel URL in the `https://t.me/channel_name` format; the extension saves it for future visits.

## Context Cleaner

The cleaner runs as a SillyTavern prompt interceptor. It targets Sleepy service blocks such as THINK, INFO/INFO_EN, MINI_INFO, READERS, CLOCK and bracketed TAROT/MANGA scene blocks in messages older than the latest 10 chat messages. It leaves ordinary roleplay text and the visible chat history untouched.

## Included Regex themes

Rainbow Bright, Rainbow Bright v2, Rainbow Pastel, Palette Dark, Palette Light, Forest Dark v2, Forest Light v2, Light Lilac, Original Violet, Mono Dark, Mono Light, and Nyan Cat.

## Notes

Keep SillyTavern's built-in Regex extension enabled when using the Regex manager. Sleepy Archive removes only Regex rules that it injected; other user Regex scripts are not modified.

The preview uses demonstration text in a sandboxed iframe and does not read or modify the active chat. No telemetry or external service is used by the extension itself.
