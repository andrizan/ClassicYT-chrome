// Uploads a package to the Chrome Web Store and submits it for review (Chrome Web Store API v2):
//   node .github/scripts/cws.mjs <zip> [--upload-only]
//
// Environment:
//   CWS_PUBLISHER_ID, CWS_EXTENSION_ID       the publisher (Developer Dashboard -> Publisher -> Settings) and the item
//   Credentials, the first that is set wins:
//   CWS_WORKLOAD_IDENTITY_PROVIDER,
//   CWS_SERVICE_ACCOUNT                       keyless: the GitHub Actions OIDC token is exchanged (Workload Identity
//                                             Federation) for a token of the service account added under Account in
//                                             the Dashboard; the job needs "id-token: write"
//   CWS_SERVICE_ACCOUNT_KEY                   a JSON key of that service account
//   CWS_CLIENT_ID, CWS_CLIENT_SECRET,
//   CWS_REFRESH_TOKEN                         an OAuth client and refresh token of the account that owns the item
//   CWS_PUBLISH_TYPE                          DEFAULT_PUBLISH (default: goes live once approved) or STAGED_PUBLISH
//                                             (waits for "Publish" in the Dashboard after approval)
// With nothing set at all it prints a notice and exits 0, so releases work before the store is set up. The API can't
// create items: the first version has to be uploaded in the Dashboard. Every upload needs a higher manifest version.
import { readFileSync, appendFileSync } from 'node:fs';
import { createSign } from 'node:crypto';

const API = 'https://chromewebstore.googleapis.com';
const SCOPE = 'https://www.googleapis.com/auth/chromewebstore';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const UPLOAD_WAIT_MS = 10 * 60 * 1000;
const POLL_MS = 10 * 1000;

const env = process.env;
const [file, ...flags] = process.argv.slice(2);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function fail(message) {
	console.error(`::error::${message}`);
	process.exit(1);
}

function summary(line) {
	console.log(line);
	if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${line}\n`);
}

async function request(method, url, { token, body, contentType } = {}) {
	const headers = {};
	if (token) headers.Authorization = `Bearer ${token}`;
	if (contentType) headers['Content-Type'] = contentType;
	const response = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(120000) });
	const text = await response.text();
	let data;
	try {
		data = text ? JSON.parse(text) : {};
	} catch {
		data = { raw: text };
	}
	if (!response.ok) {
		const reason = data.error?.message || data.error_description || data.error || data.raw || response.statusText;
		fail(`${method} ${new URL(url).pathname} failed with HTTP ${response.status}: ${typeof reason === 'string' ? reason : JSON.stringify(reason)}`);
	}
	return data;
}

const base64url = value => Buffer.from(value).toString('base64url');

/* JWT bearer grant (RFC 7523) signed with the service account's private key. */
async function serviceAccountToken(json) {
	let key;
	try {
		key = JSON.parse(json);
	} catch {
		fail('CWS_SERVICE_ACCOUNT_KEY is not valid JSON');
	}
	if (!key.client_email || !key.private_key) fail('CWS_SERVICE_ACCOUNT_KEY has no client_email or private_key');
	const tokenUrl = key.token_uri || TOKEN_URL;
	const now = Math.floor(Date.now() / 1000);
	const unsigned = `${base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${base64url(JSON.stringify({
		iss: key.client_email, scope: SCOPE, aud: tokenUrl, iat: now, exp: now + 3600
	}))}`;
	const signature = createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url');
	const body = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` });
	return (await request('POST', tokenUrl, { body, contentType: 'application/x-www-form-urlencoded' })).access_token;
}

/* Workload Identity Federation: GitHub's OIDC token -> federated token (STS) -> service account token. */
async function federatedToken() {
	if (!env.ACTIONS_ID_TOKEN_REQUEST_URL || !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN) {
		fail('no GitHub OIDC token available: the job needs "permissions: id-token: write"');
	}
	const provider = env.CWS_WORKLOAD_IDENTITY_PROVIDER.replace(/^(https:)?\/\/iam\.googleapis\.com\//, '');
	const oidcUrl = new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
	oidcUrl.searchParams.set('audience', `https://iam.googleapis.com/${provider}`);
	const { value: subjectToken } = await request('GET', oidcUrl.href, { token: env.ACTIONS_ID_TOKEN_REQUEST_TOKEN });
	const sts = await request('POST', 'https://sts.googleapis.com/v1/token', {
		contentType: 'application/json',
		body: JSON.stringify({
			audience: `//iam.googleapis.com/${provider}`,
			grantType: 'urn:ietf:params:oauth:grant-type:token-exchange',
			requestedTokenType: 'urn:ietf:params:oauth:token-type:access_token',
			scope: 'https://www.googleapis.com/auth/cloud-platform',
			subjectTokenType: 'urn:ietf:params:oauth:token-type:jwt',
			subjectToken
		})
	});
	const account = encodeURIComponent(env.CWS_SERVICE_ACCOUNT);
	const { accessToken } = await request('POST', `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${account}:generateAccessToken`, {
		token: sts.access_token,
		contentType: 'application/json',
		body: JSON.stringify({ scope: [SCOPE], lifetime: '1800s' })
	});
	return accessToken;
}

async function refreshTokenGrant() {
	const body = new URLSearchParams({
		grant_type: 'refresh_token',
		client_id: env.CWS_CLIENT_ID,
		client_secret: env.CWS_CLIENT_SECRET,
		refresh_token: env.CWS_REFRESH_TOKEN
	});
	return (await request('POST', TOKEN_URL, { body, contentType: 'application/x-www-form-urlencoded' })).access_token;
}

if (!file) fail('usage: node .github/scripts/cws.mjs <zip> [--upload-only]');
const wifVars = ['CWS_WORKLOAD_IDENTITY_PROVIDER', 'CWS_SERVICE_ACCOUNT'];
const oauthVars = ['CWS_CLIENT_ID', 'CWS_CLIENT_SECRET', 'CWS_REFRESH_TOKEN'];
const configured = ['CWS_PUBLISHER_ID', 'CWS_EXTENSION_ID', ...wifVars, 'CWS_SERVICE_ACCOUNT_KEY', ...oauthVars].filter(name => env[name]);
if (configured.length === 0) {
	console.log('::notice::Chrome Web Store is not configured (no CWS_* settings); skipping the upload.');
	process.exit(0);
}
for (const name of ['CWS_PUBLISHER_ID', 'CWS_EXTENSION_ID']) {
	if (!env[name]) fail(`${name} is not set`);
}
const allSet = names => names.every(name => env[name]);
const getToken = allSet(wifVars) ? federatedToken
	: env.CWS_SERVICE_ACCOUNT_KEY ? () => serviceAccountToken(env.CWS_SERVICE_ACCOUNT_KEY)
	: allSet(oauthVars) ? refreshTokenGrant
	: fail('no complete set of Chrome Web Store credentials: see the comment at the top of .github/scripts/cws.mjs');
const publishType = env.CWS_PUBLISH_TYPE || 'DEFAULT_PUBLISH';
if (!['DEFAULT_PUBLISH', 'STAGED_PUBLISH'].includes(publishType)) fail(`unknown CWS_PUBLISH_TYPE ${publishType}`);

const item = `publishers/${encodeURIComponent(env.CWS_PUBLISHER_ID)}/items/${encodeURIComponent(env.CWS_EXTENSION_ID)}`;
const token = await getToken();
if (!token) fail('the token endpoint returned no access token');

const upload = await request('POST', `${API}/upload/v2/${item}:upload`, { token, body: readFileSync(file), contentType: 'application/zip' });
let state = upload.uploadState;
const deadline = Date.now() + UPLOAD_WAIT_MS;
while (state === 'IN_PROGRESS' && Date.now() < deadline) {
	console.log('upload is being processed...');
	await sleep(POLL_MS);
	state = (await request('GET', `${API}/v2/${item}:fetchStatus`, { token })).lastAsyncUploadState;
}
if (state !== 'SUCCEEDED') fail(`upload ended in state ${state ?? 'unknown'}: ${JSON.stringify(upload)}`);
summary(`Uploaded ${file} to the Chrome Web Store${upload.crxVersion ? ` (version ${upload.crxVersion})` : ''}.`);

if (flags.includes('--upload-only')) process.exit(0);

const result = await request('POST', `${API}/v2/${item}:publish`, { token, body: JSON.stringify({ publishType }), contentType: 'application/json' });
summary(`Submitted for review (${publishType}): item state ${result.state ?? 'unknown'}.`);
for (const warning of result.warningInfo?.warnings ?? []) {
	console.log(`::warning::${warning.reason}: ${warning.description}`);
}
