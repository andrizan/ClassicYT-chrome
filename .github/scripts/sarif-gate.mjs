// Fails when a SARIF report has high-severity security alerts: node .github/scripts/sarif-gate.mjs <dir|file> [min]
//
// Counts the results whose rule has a security-severity of at least <min> (default 7.0, i.e. high and critical, as in
// GitHub code scanning) and prints them as annotations. Used for the CodeQL results, whose upload alone never fails
// a build. A false positive can be excluded with a query filter in .github/codeql/codeql-config.yml.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const [target, minArg] = process.argv.slice(2);
if (!target) {
	console.error('usage: node .github/scripts/sarif-gate.mjs <dir|file> [min-security-severity]');
	process.exit(1);
}
const min = Number(minArg ?? 7);
const files = statSync(target).isDirectory()
	? readdirSync(target).filter(name => name.endsWith('.sarif')).map(name => join(target, name))
	: [target];

let blocking = 0;
for (const file of files) {
	for (const run of JSON.parse(readFileSync(file, 'utf8')).runs ?? []) {
		const rules = [run.tool?.driver, ...(run.tool?.extensions ?? [])].flatMap(component => component?.rules ?? []);
		const severityOf = new Map(rules.map(rule => [rule.id, Number(rule.properties?.['security-severity'])]));
		for (const result of run.results ?? []) {
			const ruleId = result.ruleId ?? result.rule?.id;
			const severity = severityOf.get(ruleId);
			if (!(severity >= min)) continue;
			blocking++;
			const location = result.locations?.[0]?.physicalLocation;
			const path = location?.artifactLocation?.uri ?? '';
			const line = location?.region?.startLine ?? 1;
			console.log(`::error file=${path},line=${line}::${ruleId} (security-severity ${severity}): ${result.message?.text ?? ''}`);
		}
	}
}

console.log(`${files.length} SARIF file(s), ${blocking} alert(s) with security-severity >= ${min}`);
process.exitCode = blocking ? 1 : 0;
