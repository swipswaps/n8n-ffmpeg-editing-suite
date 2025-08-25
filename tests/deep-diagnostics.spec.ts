import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Deep UI Diagnostics', () => {
  test.setTimeout(120000); // Generous timeout for diagnostics

  test('should capture a screenshot, console logs, and element info', async ({ page }) => {
    const consoleLogs: string[] = [];
    page.on('console', msg => {
      consoleLogs.push(`[${msg.type()}] ${msg.text()}`);
    });

    await page.goto('http://localhost:5173/');

    // Wait for thumbnails to be generated to ensure page is settled
    const firstVideoSpinner = page.locator('div[role="group"]:has-text("sample.mp4")').locator('.animate-spin');
    await expect(firstVideoSpinner).toHaveCount(0, { timeout: 90000 });

    // 1. Capture a screenshot for visual analysis
    await page.screenshot({ path: 'diagnostic-screenshot.png', fullPage: true });

    // 2. Log the console messages
    console.log('--- Browser Console Logs ---');
    console.log(consoleLogs.join('\n'));
    console.log('--------------------------');

    // 3. Find the dropdown trigger and get its coordinates
    const dropdownTrigger = page.getByRole('button', { name: /Trim/i });
    const box = await dropdownTrigger.boundingBox();
    expect(box).not.toBeNull();

    // 4. Use JavaScript to find what element is at the center of the dropdown button
    const elementAtPoint = await page.evaluate(([x, y]) => {
        const elem = document.elementFromPoint(x, y);
        return elem ? `Tag: ${elem.tagName}, ID: ${elem.id}, Classes: ${elem.className}` : 'No element found';
    }, [box!.x + box!.width / 2, box!.y + box!.height / 2]);

    console.log(`--- Element Inspector ---`);
    console.log(`Dropdown is at: (${box!.x}, ${box!.y})`);
    console.log(`Element at center of dropdown: ${elementAtPoint}`);
    console.log(`-----------------------`);

    // The test will "fail" here to ensure we see the output, which is the goal.
    // We are using the test runner as a diagnostic tool.
    expect(elementAtPoint).toContain('BUTTON'); // A placeholder assertion
  });
});
