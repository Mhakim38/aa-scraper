# scrapy-aa

Simple Puppeteer script to automate Google search and browse American Airlines.

## Requirements
- Node.js (v16+ recommended)
- npm
- Chrome (or Chromium)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure Chrome path:

Option A — set executablePath in index.js
1. In Chrome open `chrome://version` and copy "Executable Path".
2. In `index.js` set `executablePath` change the existing PATH with yours (use `\\` or `/`):
```javascript
executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
```

## Run
```bash
node index.js
```

## Notes
- .gitignore excludes `node_modules/`, `user_data/`, screenshots, etc.
- Use Puppeteer key names: `Enter`, `Tab`, `ArrowDown`, etc.
- Replace Playwright APIs (e.g. `page.locator`) with Puppeteer equivalents (`page.click`, `page.type`, `page.$eval`).