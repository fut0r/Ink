import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/source-serif-4/400.css';
import '@fontsource/source-serif-4/400-italic.css';
import '@fontsource/source-serif-4/600.css';
import '@fontsource/source-serif-4/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';

import '@ink/themes/tokens.css';
import '@ink/themes/textures.css';
import '@ink/markdown/preview.css';
import './app.css';

import { mount } from 'svelte';
import App from './App.svelte';
import { isTauri } from './lib/platform.js';

const app = mount(App, {
  target: document.getElementById('app'),
});

if (import.meta.env.PROD && !isTauri() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline cache registration failure should not block the editor.
    });
  });
}

export default app;
