// Puts the finished markup into the built page, so the words are there before any script runs.
import fs from 'node:fs';
import { render } from '../dist/server/server.js';

const file = 'dist/site/index.html', html = fs.readFileSync(file, 'utf8');
if (!html.includes('<!--page-->')) throw new Error('nowhere to put the page');
fs.writeFileSync(file, html.replace('<!--page-->', () => render()));
fs.rmSync('dist/server', { recursive: true });
console.log(`${file} ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
