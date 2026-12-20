import { render } from 'preact';
import '@fontsource/biz-udpgothic/400.css';
import '@fontsource/biz-udpgothic/700.css';
import '@fontsource/dela-gothic-one/400.css';
import '@fontsource/lexend/400.css';
import '@fontsource/lexend/600.css';
import './styles/base.css';
import { App } from './app';

render(<App />, document.getElementById('app')!);
