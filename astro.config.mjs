// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://gruposalud.com.ar',
  output: 'static',
  session: false, // sin binding KV "SESSION" (Pitfall 3)
  adapter: cloudflare({ imageService: 'compile' }), // sin binding IMAGES
});
