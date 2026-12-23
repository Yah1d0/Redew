import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';

import { defineConfig, loadEnv, type UserConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueDevTools from 'vite-plugin-vue-devtools';

const exit = (arg: string): never => {
	console.error(`\x1b[31m${arg}\x1b[0m`);
	process.exit(1);
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const erudaPath = path.resolve(__dirname, 'public/eruda.js');
const erudaExists = fs.existsSync(erudaPath);

export default defineConfig(({ mode }): UserConfig => {
	const env = loadEnv(mode, process.cwd(), '');

	const host = env.HOST ?? exit('env[HOST] is empty');
	const port = +(env.PORT ?? exit('env[PORT] is empty'));

	return {
		server: { host, port, hmr: false, allowedHosts: true },
		base: process.env.BASE_URL ?? '/',

		plugins: [
			{
				name: 'inject-eruda-html',
				transformIndexHtml(html: string) {
					if(!erudaExists) return html;
					return html.replace('</body>', '<script src="/eruda.js"></script>\n<script>eruda.init();</script>\n</body>');
				},
			},
			vue(),
			vueDevTools(),
		],

		resolve: {
			alias: {
				'@': fileURLToPath(new URL('./src', import.meta.url)),
				'lib': fileURLToPath(new URL('./src/lib', import.meta.url)),
				'ver': fileURLToPath(new URL('./src/ver', import.meta.url)),
			},
		},
	};
});
