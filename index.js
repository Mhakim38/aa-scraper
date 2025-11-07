import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import cpp from './formula.js';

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

  // Take a screenshot of the search results (Capcatcha here maybe)
  await page.screenshot({ path: 'flight-search.png', fullPage: true });

  // Click the search result with h3 of American Airlines
  await page.waitForSelector('h3', { timeout: 20000 });
  const clicked = await page.$$eval(
    'h3',
    (nodes, text) => {
      const target = nodes.find(n => n.textContent && n.textContent.trim() === text);
      if (!target) 
        return false;
        const link = target.closest('a');

      if (!link) 
        return false;
      
      link.click();
      return true;
    },
    'American Airlines - Airline tickets and low fares at aa.com'
  );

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
  let nonstopText = await page.locator('span.nonstop').evaluate(el => el.textContent); //This is for nonstop

  if (nonstopText) {
    is_nonstop = true;
  } else {
    is_nonstop = false;
  }
  
  //Flight details
  let flightNumber = await page.locator('span.connecting-flt-details.flight-number').evaluate(el => el.textContent.trim());
  let depart_time = await page.locator('div.flt-times').evaluate(el => el.textContent.trim()); //Depart
  let arrive_time = await page.locator('div.flt-times').evaluate(el => el.textContent.trim()); //Arrive
  let duration = await page.locator('div.duration').evaluate(el => el.textContent.trim()); //Time duration
  
  const main_cabin_card = await page.locator('button#flight1-product0').evaluate(el => el.textContent.trim());

  //Select Main Cabin data only
  if (main_cabin_card) {
    let points_needed = await page.locator('span.per-pax-amount').evaluate(el => el.textContent.trim());
    let taxes_fees = await page.locator('div.per-pax-addon').evaluate(el => el.textContent.trim());
  } else{
    console.log('This is not a main cabin fare.');
  }

  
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

