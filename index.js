import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import computeCPP from './formula.js';

puppeteer.use(StealthPlugin());

(async () => {
  const browser = await puppeteer.launch({
    headless: false,
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', //Use own Chrome
    // userDataDir: 'C:/Users/Admin/AppData/Local/Google/Chrome/User Data',
    defaultViewport: null,
    args: [
      '--start-maximized',
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-infobars',
      '--disable-dev-shm-usage',
      '--user-data-dir=C:/Users/Admin/AppData/Local/Google/Chrome/User Data',
    ],
    devtools: true,
  });

  const page = await browser.newPage();

  const userAgent =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:144.0) Gecko/20100101 Firefox/144.0';
  await page.setUserAgent(userAgent);

  await page.setExtraHTTPHeaders({
    'Accept-Language': 'en-US,en;q=0.5',
    // Referer: 'https://google.com', // This is the origin for the header
  });

  // Start from google.com
  // await page.close();
  await page.goto('https://google.com/', { waitUntil: 'networkidle2' });

  // Type in the search box
  await page.click('textarea#APjFqb');
  await page.type('textarea#APjFqb', 'American Airlines', { delay: 100 });

  // Navigate the suggestions with keyboard and press Enter
  await page.keyboard.press('ArrowDown');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2' }),
    page.keyboard.press('Enter'),
  ]);

  // Take a screenshot of the search results
  await page.screenshot({ path: 'flight-search.png', fullPage: true });

  // Click the search result with h3 of American Airlines using locator-safe reads
  await page.waitForSelector('h3', { timeout: 20000 });
  const h3s = page.locator('h3');
  let clicked = false;
  const h3Count = await h3s.count();
  for (let i = 0; i < h3Count; i++) {
    const txt = (await h3s.nth(i).textContent())?.trim();
    if (txt === 'American Airlines - Airline tickets and low fares at aa.com') {
      // try clicking the h3 (or its ancestor link)
      try {
        await h3s.nth(i).click({ timeout: 3000 });
      } catch (e) {
        // fallback: click the closest anchor via evaluate
        await page.evaluate((idx) => {
          const h = document.querySelectorAll('h3')[idx];
          const a = h && h.closest && h.closest('a');
          if (a) a.click();
        }, i);
      }
      clicked = true;
      break;
    }
  }

  if (clicked) {
    await page.waitForNavigation({ waitUntil: 'networkidle2' });
  } else {
    console.warn('H3 with the exact text not found.');
  }

  // Navigate using puppeteer to aa.com

  // Click the "One Way" radio button
  await page.waitForSelector('label[for="flightSearchForm.tripType.oneWay"]', { timeout: 10000 });
  await page.click('label[for="flightSearchForm.tripType.oneWay"]');

  // Fill the "From" field
  await page.waitForSelector('input[name="originAirport"]', { timeout: 10000 });
  await page.click('input[name="originAirport"]'); // Try to simulate human behavior
  await page.type('input[name="originAirport"]', 'LAX', { delay: 150 });

  // Fill the "To" field
  await page.waitForSelector('input[name="destinationAirport"]', { timeout: 10000 });
  await page.click('input[name="destinationAirport"]'); // Try to simulate human behavior
  await page.type('input[name="destinationAirport"]', 'JFK', { delay: 150 });

  // Fill the date
  await page.waitForSelector('input[name="departDate"]', { timeout: 10000 });
  await page.click('input[name="departDate"]', { clickCount: 3 });
  await page.type('input[name="departDate"]', '12/15/2025', { delay: 100 });

  // Click the search button
  await page.locator('input#flightSearchForm.button.reSubmit').click();
  await page.waitForNavigation({ waitUntil: 'networkidle2' });

  // Take a screenshot of the search results - full page
  await page.screenshot({ path: 'aa-flight-results.png', fullPage: true });

  // Start Scraping the data here...
  // Helper to safely read trimmed text from a selector
  const getText = async (selector) => {
    try {
      const el = await page.locator(selector);
      const txt = await el.evaluate(e => e.textContent || '');
      return txt.replace(/\s+/g, ' ').trim();
    } catch (e) {
      return null;
    }
  };

  const trySelectors = async (selectors) => {
    for (const s of selectors) {
      const v = await getText(s);
      if (v) return v;
    }
    return null;
  };

  const nonstopText = await getText('span.nonstop');
  const is_nonstop = !!nonstopText;

  // Flight details (with fallbacks)
  const flightNumber = await trySelectors([
    'span.connecting-flt-details.flight-number',
    '.flight-number',
    '.flt-number',
    'span.flightNumber'
  ]) || 'error Flight Number';

  // Attempt to read depart and arrive times (many sites use multiple .flt-times elements)
  const fltTimes = await page.$$eval('div.flt-times', nodes => nodes.map(n => n.textContent.trim()).slice(0, 2)).catch(() => []);
  const depart_time = fltTimes[0] || await trySelectors(['div.depart-time', '.departure-time']) || 'error Depart Time';
  const arrive_time = fltTimes[1] || await trySelectors(['div.arrive-time', '.arrival-time']) || 'error Arrive Time';

  const duration = await trySelectors(['div.duration', '.flight-duration']) || 'error Duration';

  const main_cabin_card = await trySelectors([
    'button#flight1-product0',
    'button[data-fare-type="main"]',
    '.main-cabin-card'
  ]);

  // prepare numeric values
  let points_needed_raw = null;
  let taxes_fees_raw = null;
  let cash_price_raw = null;

  if (main_cabin_card) {
    points_needed_raw = await trySelectors(['span.per-pax-amount', '.points-amount', '.per-pax-amount']) || null;
    taxes_fees_raw = await trySelectors(['div.per-pax-addon', '.taxes-fees', '.fees']) || null;
    cash_price_raw = await trySelectors(['span.price', '.price-amount', '.total-price', 'div.fare-price']) || null;
  } else {
    console.log('This is not a main cabin fare or selectors did not match.');
  }

  const parseIntSafe = s => s ? parseInt(s.replace(/[^\d]/g, ''), 10) || null : null;
  const parseFloatSafe = s => s ? parseFloat(s.replace(/[^0-9.]/g, '')) || null : null;

  const points_required = parseIntSafe(points_needed_raw);
  const taxes_fees_usd = parseFloatSafe(taxes_fees_raw);
  const cash_price_usd = parseFloatSafe(cash_price_raw);

  const cppValue = computeCPP(cash_price_usd, taxes_fees_usd, points_required);

  // Build output JSON in required format. For multiple flights you'd iterate; here we build one result using scraped values.
  const output = {
    search_metadata: {
      origin: 'LAX',
      destination: 'JFK',
      date: (function () {
        // normalize MM/DD/YYYY -> YYYY-MM-DD
        const m = '12/15/2025'.split('/');
        if (m.length === 3) return `${m[2]}-${m[0].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
        return '2025-12-15';
      })(),
      passengers: 1,
      cabin_class: 'economy'
    },
    flights: [
      {
        is_nonstop,
        segments: [
          {
            flight_number: flightNumber || 'N/A',
            departure_time: depart_time || 'N/A',
            arrival_time: arrive_time || 'N/A'
          }
        ],
        total_duration: duration || 'N/A',
        points_required: points_required || null,
        cash_price_usd: cash_price_usd || null,
        taxes_fees_usd: taxes_fees_usd || null,
        cpp: cppValue
      }
    ],
    total_results: 1
  };

  console.log(JSON.stringify(output, null, 2));

  await browser.close();
})();




// Browse the AA Site
// await page.locator(h3 => h3.textContent() = 'American Airlines - Airline tickets and low fares at aa.com').setTimeout(3000).click();

// await page.waitForSelector('h3');
// await page.$$eval('h3', (nodes, text) => {
//   const target = nodes.find(h => h.textContent && h.textContent.trim() === text);
//   if (target) {
//     const link = target.closest('a');
//     if (link) link.click();
//   }
// }, 'American Airlines - Airline tickets and low fares at aa.com');

// await page.waitForNavigation({ waitUntil: 'networkidle2' });

// await page.click('text=American Airlines - Official Site');
// await page.waitForLoadState('networkidle');
// await page.goto('https://www.aa.com/homePage.do?locale=en_US', { waitUntil: 'networkidle2' });

// Wait for a moment (simulate human pause)
// await page.waitForTimeout(1500);

