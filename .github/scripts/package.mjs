// Packages the extension for the Chrome Web Store: node .github/scripts/package.mjs [out-dir]
//
// Writes <out-dir>/classicyt-<version>.zip (default out-dir: dist). Run from the repository root.
// Only the files listed in INCLUDE are packaged. Before writing, it checks that:
//   - every file manifest.json refers to is part of the package;
//   - every packaged .js file parses and every .json file is valid JSON.
// Entries are sorted and carry a fixed timestamp, so the same sources always give the same ZIP.
// Needs Node 22 or newer (zlib.crc32).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, appendFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { deflateRawSync, crc32 } from 'node:zlib';
import { Script } from 'node:vm';

const INCLUDE = [
	'manifest.json',
	'LICENSE',
	'background.js',
	'page-bridge.js',
	'initial-setup.js',
	'main.js',
	'styles.css',
	'ui.css',
	'popup.html',
	'popup.js',
	'config.html',
	'config.js',
	'changelog.html',
	'changelog.js',
	'helpers',
	'_locales',
	'images'
];

function walk(path) {
	if (!statSync(path).isDirectory()) return [path];
	return readdirSync(path).flatMap(name => walk(posix.join(path, name)));
}

function fail(message) {
	console.error(`::error::${message}`);
	process.exit(1);
}

const files = [...new Set(INCLUDE.flatMap(walk))].sort();
const packaged = new Set(files);
const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));

/* Every path manifest.json refers to; a trailing /* (web_accessible_resources) means "at least one file in there". */
const referenced = [
	...Object.values(manifest.icons ?? {}),
	...Object.values(manifest.action?.default_icon ?? {}),
	manifest.action?.default_popup,
	manifest.background?.service_worker,
	...(manifest.content_scripts ?? []).flatMap(script => [...(script.js ?? []), ...(script.css ?? [])]),
	...(manifest.web_accessible_resources ?? []).flatMap(entry => entry.resources),
	manifest.default_locale && `_locales/${manifest.default_locale}/messages.json`
].filter(Boolean);

for (const path of referenced) {
	const found = path.endsWith('/*') ? files.some(file => file.startsWith(path.slice(0, -1))) : packaged.has(path);
	if (!found) fail(`manifest.json refers to ${path}, which is not in the package`);
}

for (const file of files) {
	const source = readFileSync(file, 'utf8');
	try {
		if (file.endsWith('.js')) new Script(source, { filename: file });
		if (file.endsWith('.json')) JSON.parse(source);
	} catch (error) {
		fail(`${file}: ${error.message}`);
	}
}

/* A plain ZIP writer: deflate where it helps, UTF-8 names, 1980-01-01 00:00 as the time of every entry. */
const DOS_TIME = 0;
const DOS_DATE = (0 << 9) | (1 << 5) | 1;
const UTF8_NAMES = 0x0800;
const local = [];
const central = [];
let offset = 0;

for (const file of files) {
	const data = readFileSync(file);
	const deflated = deflateRawSync(data, { level: 9 });
	const [method, body] = deflated.length < data.length ? [8, deflated] : [0, data];
	const name = Buffer.from(file, 'utf8');
	const crc = crc32(data);

	const header = Buffer.alloc(30);
	header.writeUInt32LE(0x04034b50, 0);
	header.writeUInt16LE(20, 4);
	header.writeUInt16LE(UTF8_NAMES, 6);
	header.writeUInt16LE(method, 8);
	header.writeUInt16LE(DOS_TIME, 10);
	header.writeUInt16LE(DOS_DATE, 12);
	header.writeUInt32LE(crc, 14);
	header.writeUInt32LE(body.length, 18);
	header.writeUInt32LE(data.length, 22);
	header.writeUInt16LE(name.length, 26);
	header.writeUInt16LE(0, 28);
	local.push(header, name, body);

	const entry = Buffer.alloc(46);
	entry.writeUInt32LE(0x02014b50, 0);
	entry.writeUInt16LE(20, 4);
	entry.writeUInt16LE(20, 6);
	entry.writeUInt16LE(UTF8_NAMES, 8);
	entry.writeUInt16LE(method, 10);
	entry.writeUInt16LE(DOS_TIME, 12);
	entry.writeUInt16LE(DOS_DATE, 14);
	entry.writeUInt32LE(crc, 16);
	entry.writeUInt32LE(body.length, 20);
	entry.writeUInt32LE(data.length, 24);
	entry.writeUInt16LE(name.length, 28);
	entry.writeUInt32LE(offset, 42);
	central.push(entry, name);

	offset += header.length + name.length + body.length;
}

const centralSize = central.reduce((size, part) => size + part.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);

const outDir = process.argv[2] || 'dist';
const out = join(outDir, `classicyt-${manifest.version}.zip`);
mkdirSync(outDir, { recursive: true });
writeFileSync(out, Buffer.concat([...local, ...central, end]));
console.log(`${out}: ${files.length} files, ${offset + centralSize + end.length} bytes`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `file=${out}\n`);
