# Clock Tab - Chrome Extension

A beautiful new tab replacement that displays a large clock with short, thoughtful quotes.

## Features

- **Large 12-hour clock** - Displays time in HH:MM:SS format with approximately 25% screen height
- **AM/PM indicator** - Shows above the clock
- **Personalized greeting** - "Good Morning/Afternoon/Evening/Night, [Your Name]"
- **Date display** - Shows date in DD:MM:YYYY format
- **Thoughtful quotes** - Cycles through short quotes, including some from Dune, every 10 seconds
- **Dark theme** - Pure black background with white text
- **Persistent name storage** - Your name is saved and remembered across sessions

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** by toggling the switch in the top right corner
3. Click **Load unpacked** button
4. Select the `clock-tab` folder (this directory)
5. Open a new tab to see your new clock page!

### Comet

Load it the same way from `comet://extensions/`. Comet ignores new tab extensions, so `background.js` redirects new tabs to the clock. The very first new tab may show Perplexity briefly while it detects this. The `tabs` permission is needed for the redirect.

## Files

- `manifest.json` - Chrome extension configuration
- `newtab.html` - Main HTML structure
- `newtab.css` - Styling with large clock font
- `quotes.js` - The list of quotes
- `newtab.js` - Clock logic, greeting, and quote cycling

## First Time Setup

When you open a new tab for the first time after installation, you'll be prompted to enter your name. This name will be saved and used in the personalized greeting.

## Quotes

Short quotes from Dune, the Stoics, Indian texts and poets, and modern writers and thinkers. Edit the list in `quotes.js` to add your own.

## License

Free to use and modify.


<!-- https://api.open-meteo.com/v1/forecast?latitude=17.73&longitude=83.30&hourly=temperature_2m,relative_humidity_2m -->