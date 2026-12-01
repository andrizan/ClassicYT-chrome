// Writes the release notes of a version: node .github/scripts/release-notes.mjs <version> <out-file>
//
// The notes are the <li> items of the version's entry in changelog.html, as a Markdown list.
import { readFileSync, writeFileSync } from 'node:fs';

const [version, out] = process.argv.slice(2);
if (!version || !out) {
	console.error('usage: node .github/scripts/release-notes.mjs <version> <out-file>');
	process.exit(1);
}

/* Plain text of an item: everything from a "<" up to the next ">" is dropped and neither bracket is ever kept, so
   the notes can't carry HTML (a regex replace done once would turn "<<b>b>" into "<b>"). &lt;, &gt; and &amp; stay
   encoded: Markdown shows them as the characters, while decoding them could turn text back into markup. */
function plainText(html) {
	let text = '';
	let inTag = false;
	for (const char of html) {
		if (char === '<') inTag = true;
		else if (char === '>') inTag = false;
		else if (!inTag) text += char;
	}
	return text.replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

const html = readFileSync('changelog.html', 'utf8');
const marker = `<div class="update"><div>${version}</div>`;
const start = html.indexOf(marker);
if (start < 0) {
	console.error(`::error::changelog.html has no entry for ${version}`);
	process.exit(1);
}
const end = html.indexOf('<div class="update">', start + marker.length);
const items = [...html.slice(start, end < 0 ? undefined : end).matchAll(/<li>([\s\S]*?)<\/li>/g)]
	.map(match => plainText(match[1]).replace(/\s+/g, ' ').trim())
	.filter(Boolean);
if (items.length === 0) {
	console.error(`::error::the changelog entry for ${version} has no items`);
	process.exit(1);
}

const notes = items.map(item => `- ${item}`).join('\n');
writeFileSync(out, `${notes}\n`);
console.log(notes);
