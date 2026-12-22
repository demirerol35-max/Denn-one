// Shared fictional regression cases, never independent evaluation cases.
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('./noor-successor-regressions.json',import.meta.url),'utf8'));
export const {microphone,practice,personalScope}=data;
