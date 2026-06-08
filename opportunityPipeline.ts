// import the playwright
import {BrowserContext, chromium, Page} from 'playwright';
import readline from "readline";

const emma_url = 'https://emma.maryland.gov/page.aspx/en/rfp/request_browse_public';

function askQuestion(question: string): Promise<string> {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            rl.close();
            resolve(answer);
        });
    });
}

async function manualRobotCheck(page: Page) {

    await Promise.all([
        page.waitForSelector("text=Public Solicitations", {
            timeout: 120000,
        }),

        page.waitForSelector("table:has-text('Due / Close Date')", {
            timeout: 120000,
        }),
    ]);

}

async function search_filter(page: Page, keyword: string) {
    // Filter on the public page with keyword:
    
    await page.locator("#body_x_txtBpmCodeCalculated_3").fill(keyword);

    await page.locator("#body_x_prxFilterBar_x_cmdSearchBtn").click();
    await page.waitForSelector("#body_x_grid_grd tbody tr[data-object-type='rfp']", {
    timeout: 30000,
    });

    console.log("Filer page loaded.");
}

// Details returned from the scrape of the solicitation:
// ID, title, status, due/close date, main category, publish date
type solicitationSummary = {
    solicitationID: string,
    title: string,
    status: string,
    dueCloseDate: string,
    category: string,
    publishDate: string,
    solicitationLink: string,
    scrapedAt: string
}

async function scrapeSearchResults(page: Page): Promise<solicitationSummary[]> {
    console.log('starting scraping for rows')
    const scrapedAt = new Date().toISOString()

    //Will need to add in more data object types for row search
    const rows = page.locator("#body_x_grid_grd tbody tr[data-object-type='rfp']:visible");

    const rowCount = await rows.count();
    console.log("Rows found:", rowCount);

    const solicitations: solicitationSummary[] = [];

    for (let i = 0; i < rowCount; i++) {
        const row = rows.nth(i);
        const cells = row.locator("td[data-iv-role='cell']:visible");

        const solicitationID = (await cells.nth(1).innerText()).trim();
        const title = (await cells.nth(2).innerText()).trim();
        const status = (await cells.nth(3).innerText()).trim();
        const dueCloseDate = (await cells.nth(4).innerText()).trim();
        const publishDate = (await cells.nth(5).innerText()).trim();
        const category = (await cells.nth(6).innerText()).trim();

        const titleLink = cells.nth(2).locator("a").first();

        let solicitationLink = "";

        if ((await titleLink.count()) > 0) {
            const href = await titleLink.getAttribute("href");

            if (href) {
                solicitationLink = new URL(
                    href,
                    "https://emma.maryland.gov"
                ).toString();
            }
        }

        solicitations.push({
            solicitationID,
            title,
            status,
            dueCloseDate,
            category,
            publishDate,
            solicitationLink,
            scrapedAt,
        });
    }

    console.log(JSON.stringify(solicitations, null, 2));

    return solicitations;
}

async function main() {
    const keyword = await askQuestion("Enter search keyword: ");

    const browser = await chromium.launch(
        {headless: false}
    );
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto(emma_url, { waitUntil: 'domcontentloaded' });
    // need to add a if statement for robot check
    await manualRobotCheck(page)

    await search_filter(page, keyword)
    await scrapeSearchResults(page)
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});





