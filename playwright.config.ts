import {defineConfig,devices} from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: {baseURL:'http://127.0.0.1:15173'},
  projects: [
    {name:'desktop',use:{...devices['Desktop Chrome']}},
    {name:'mobile',use:{...devices['Pixel 7'],defaultBrowserType:'chromium'}}
  ],
  webServer:[
    {command:'node scripts/dev-server.mjs',url:'http://127.0.0.1:18787/api/session',env:{NIYARA_TEST_API:'1'}},
    {command:'npm run dev -- --port 15173 --strictPort',url:'http://127.0.0.1:15173',env:{NIYARA_TEST_API:'1'}}
  ]
});
