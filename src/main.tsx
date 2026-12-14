import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource/press-start-2p/400.css';
import '@fontsource/orbitron/600.css';
import '@fontsource/orbitron/800.css';
import './ui/styles.css';
import { App } from './app';
import { loadStore } from './core/store';

registerSW({ immediate: true });
void loadStore();
render(<App />, document.getElementById('app')!);
