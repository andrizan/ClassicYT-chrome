// Writes the release notes of a version: node .github/scripts/release-notes.mjs <version> <out-file>
//
// The notes are the <li> items of the version's entry in changelog.html, as a Markdown list.
import { readFileSync, writeFileSync } from 'node:fs';

const [version, out] = process.argv.slice(2);
if (!version || !out) {
	console.error('usage: node .github/scripts/release-notes.mjs <version> <out-file>');
	process.exit(1);
}

const decodeEntities = text => text
	.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const html = readFileSync('changelog.html', 'utf8');
const marker = `<div class="update"><div>${version}</div>`;
const start = html.indexOf(marker);
if (start < 0) {
	console.error(`::error::changelog.html has no entry for ${version}`);
	process.exit(1);
}
const end = html.indexOf('<div class="update">', start + marker.length);
const items = [...html.slice(start, end < 0 ? undefined : end).matchAll(/<li>([\s\S]*?)<\/li>/g)]
	.map(match => decodeEntities(match[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim())
	.filter(Boolean);
if (items.length === 0) {
	console.error(`::error::the changelog entry for ${version} has no items`);
	process.exit(1);
}

const notes = items.map(item => `- ${item}`).join('\n');
writeFileSync(out, `${notes}\n`);
console.log(notes);
