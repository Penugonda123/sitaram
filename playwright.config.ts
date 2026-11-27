import {defineConfig} from '@playwright/test';
export default defineConfig({
  use:{baseURL:'http://127.0.0.1:3100',viewport:{width:320,height:640},launchOptions:{executablePath:process.env.WEDDING_CHROMIUM}},
  webServer:{env:{WEDDING_LOCAL_STUDIO:'1'},command:'npm start -- --hostname 127.0.0.1 --port 3100',url:'http://127.0.0.1:3100',timeout:30000}
});
