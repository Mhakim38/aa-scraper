# scrapy-aa

Simple Puppeteer script to automate Google search and browse American Airlines.

## Requirements
- Node.js (v16+ recommended)
- npm
- Chrome (path configured in `index.js`)

## Setup
1. Install dependencies:
````bash
npm install

2.  Chrome
    1. On Chrome search chrome://version
    2. Search for Executable Path and copy the PATH
    3. Open `index.js` and set `executablePath` to that full path (use double backslashes `\\` or forward slashes `/`)

Example:
```javascript
executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
```