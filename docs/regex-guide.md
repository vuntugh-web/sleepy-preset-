# Sleepy Archive — Regex Guide

## Before you start

1. Install Sleepy Archive through **Extensions → Install Extension**.
2. Open the SillyTavern **Extensions** panel.
3. Make sure the built-in **Regex** extension is enabled.

Sleepy Archive uses SillyTavern's Regex engine. It does not replace the built-in extension.

## Apply a theme

1. Open **Sleepy Archive** in the Extensions panel.
2. Select the **Regex** tab.
3. Choose a pack from the dropdown.
4. Press **Apply pack**.
5. The extension imports the selected pack and marks its own rules as enabled.

Only one Sleepy Archive pack is active at a time. Applying another pack removes the previously injected Sleepy Archive rules before adding the new ones.

## Change or disable a theme

- To switch themes, select another pack and apply it.
- To disable Sleepy Regex, press **Disable Sleepy Regex**.
- Your other Regex scripts are not removed. Sleepy Archive tracks the IDs of the rules it injected and removes only those rules.

## Message appearance themes

The **Themes** tab controls the CSS appearance extracted from the selected Regex export. It is separate from enabling the Regex rules. You can preview a theme before applying it, restore the previous theme, or reset the active theme.

## Telegram updates

Use the Telegram button in the extension header. The first time you click it, enter the channel URL as `https://t.me/channel_name`. The link is saved locally.

## Troubleshooting

### The pack does not change message formatting

- Confirm that the built-in Regex extension is enabled.
- Re-apply the selected pack.
- Reload the current chat.
- Check whether another Regex script targets the same message block and conflicts with Sleepy rules.

### The preview is blank

The preview loads the selected theme's CSS in an isolated frame. Try another theme or reload the extension.

## Context Cleaner

The Context Cleaner is separate from Regex. It excludes recognized Sleepy service blocks from the model prompt once those blocks are more than 10 chat messages old. It leaves ordinary roleplay text and the visible chat history untouched.
