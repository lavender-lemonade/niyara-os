import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

const apiPort = process.env.NIYARA_TEST_API === '1' ? 18787 : 8787;
export default defineConfig({
  plugins:[react()],
  server:{
    host:'127.0.0.1',
    fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/*.sqlite*','**/.dev.vars*','**/.wrangler/**']},
    proxy:{'/api':{target:'http://127.0.0.1:'+apiPort,changeOrigin:false}}
  }
});
