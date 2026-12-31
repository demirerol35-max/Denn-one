const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests', testMatch: ['recitation.spec.cjs','recitation-shell.spec.cjs','recitation-live-book.spec.cjs','noor-live-mushaf.spec.cjs'], timeout: 30000,
  workers: 1, reporter: 'line',
  webServer: { command: 'python3 -m http.server 8766 --bind 127.0.0.1', url: 'http://127.0.0.1:8766/vision.html', reuseExistingServer: !process.env.CI },
  use: { baseURL: 'http://127.0.0.1:8766', locale: 'fr-FR', viewport: { width: 390, height: 844 },
    serviceWorkers: 'block', screenshot: 'only-on-failure', trace: 'retain-on-failure',
    launchOptions: process.env.MUSHAF_BROWSER_EXECUTABLE ? { executablePath: process.env.MUSHAF_BROWSER_EXECUTABLE } : {} }
});
