import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {writingPlugin} from './scripts/writing/server.mjs';
import {fileURLToPath} from 'node:url';
export default defineConfig(({command})=>{
 const local=command==='serve'&&process.env.TCC_WRITING_LOCAL==='1';
 return {plugins:[react(),tailwindcss(),...(local?[writingPlugin(fileURLToPath(new URL('.',import.meta.url)))]:[])],base:'/tcc-dashboard/',define:{__LOCAL_WRITING__:JSON.stringify(local)},server:{fs:{deny:['.env','.env.*','**/.git/**','**/escrita/**','**/backups-escrita/**','**/writing-template/**','**/*.pdf']}}};
});
