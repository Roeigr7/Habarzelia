// Made by v2/clients/habarzelia/publish.sh in mydashboard-template. Do not edit.
// server/session.ts
const encoder = new TextEncoder();
const base64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function users(env) {
	if (env.DASHBOARD_USERS) try {
		return JSON.parse(env.DASHBOARD_USERS);
	} catch {
		return {};
	}
	return env.DASHBOARD_PASSWORD ? { "": env.DASHBOARD_PASSWORD } : {};
}
const hmac = async (key, text) => crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", key, {
	name: "HMAC",
	hash: "SHA-256"
}, false, ["sign"]), encoder.encode(text));
async function sign(env, text) {
	const secret = await crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify([users(env), env.SHEET_TOKEN ?? ""])));
	return base64url(await hmac(secret, text));
}
// server/devices.ts
const MARK = "#crm=";
/** The address itself, as the browser knows it. */
const bare = (endpoint) => endpoint.split("#")[0];
/** The sites' own forms call the token by its older name. */
const marked = async (env, endpoint) => `${bare(endpoint)}${MARK}${(await sign({
	...env,
	SHEET_TOKEN: env.SHEET_TOKEN ?? env.SHEET_WEBHOOK_TOKEN
}, `device:${bare(endpoint)}`)).slice(0, 27)}`;
/** Every device once, and whether it registered with today's password. */
async function devices(env, list) {
	const found = /* @__PURE__ */ new Map();
	for (const s of Array.isArray(list) ? list : []) {
		if (!s?.endpoint || !s.keys) continue;
		const trusted = s.endpoint === await marked(env, s.endpoint);
		if (trusted || !found.has(bare(s.endpoint))) found.set(bare(s.endpoint), {
			...s,
			trusted
		});
	}
	return [...found.values()];
}
// server/limit.ts
/** After 10 wrong passwords from one address, sign-in from it is refused for 15 minutes, also with the right one. Whoever is signed in is not affected. */
const SIGN_IN = {
	name: "tries",
	most: 10,
	windowMs: 9e5
};
/** Many phones can share one address of their mobile network, so this is far above what real visitors send, and it ends by itself within the hour. */
const FORM = {
	name: "forms",
	most: 15,
	windowMs: 36e5
};
/** The whole site together, against a flood from many addresses. A site gets a few forms a day. Whoever is refused sees the way to WhatsApp or the phone. */
const SITE = {
	name: "site",
	most: 60,
	windowMs: 36e5
};
/** Of those, forms without a stamp (below): a bot that never opened the page, and the rare visitor whose browser runs no scripts. */
const UNSTAMPED = {
	name: "unstamped",
	most: 10,
	windowMs: 36e5
};
const counts = /* @__PURE__ */ new Map();
/** The address, unreadable. One home or phone gets a whole /64 of IPv6 addresses, so those count as one. */
async function keyOf(limit, address, env) {
	const home = address.includes(":") ? groups(address).slice(0, 4).join(":") : address;
	return `${limit.name}:${await sign(env, `${limit.name}:${home}`)}`;
}
function groups(ip) {
	const [start = "", end] = ip.split("::");
	const first = start.split(":").filter(Boolean);
	const last = (end ?? "").split(":").filter(Boolean);
	return [
		...first,
		...Array(Math.max(0, 8 - first.length - last.length)).fill("0"),
		...last
	];
}
/** Counts first and answers after, so that many at once are counted too. */
async function count(limit, address, env) {
	const key = await keyOf(limit, address, env);
	const now = Date.now();
	for (const [k, c] of counts) if (c.until <= now) counts.delete(k);
	const mine = counts.get(key) ?? {
		count: 0,
		until: now + limit.windowMs
	};
	counts.set(key, mine);
	mine.count += 1;
	let refused = mine.count > limit.most;
	if (!refused) try {
		refused = !!(await env.CRM_COPY?.getWithMetadata(key, "text"))?.value;
	} catch {}
	return {
		key,
		mine,
		refused
	};
}
/** From now on every instance refuses, for one more window. Written once. */
async function refuseEverywhere(limit, key, mine, env) {
	if (mine.kept) return;
	mine.kept = true;
	mine.until = Date.now() + limit.windowMs;
	try {
		await env.CRM_COPY?.put(key, "1", { expirationTtl: limit.windowMs / 1e3 });
	} catch (error) {
		console.error("refusal not kept", error);
	}
}
async function startTry(request, env) {
	const { key, mine, refused } = await count(SIGN_IN, request.headers.get("cf-connecting-ip") ?? "", env);
	return {
		refused,
		right: () => {
			counts.delete(key);
		},
		wrong: async () => {
			if (mine.count >= SIGN_IN.most) await refuseEverywhere(SIGN_IN, key, mine, env);
		}
	};
}
/**
* True when this address has sent too many forms. Call it once for each form that is about to be saved, after its fields were checked.
* Without an address, or when the check itself fails, the form goes through: losing a customer is worse than one more row.
*/
async function tooManyForms(address, env) {
	if (!address) return false;
	try {
		const { key, mine, refused } = await count(FORM, address, env);
		if (mine.count > FORM.most) await refuseEverywhere(FORM, key, mine, env);
		return refused;
	} catch (error) {
		console.error("form not counted", error);
		return false;
	}
}
const STAMP_MS = 9e5;
const used = /* @__PURE__ */ new Map();
async function isStamped(stamp, phone) {
	const [, time] = /^(\d{13})\.\d{1,9}$/.exec(String(stamp ?? "")) ?? [];
	const now = Date.now();
	if (!time || Math.abs(now - Number(time)) > STAMP_MS) return false;
	for (const [s, until] of used) if (until <= now) used.delete(s);
	if (used.has(String(stamp))) return false;
	if (new DataView(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${String(stamp)}|${phone.replace(/\D/g, "")}`))).getUint32(0) >>> 19) return false;
	used.set(String(stamp), now + 2 * STAMP_MS);
	return true;
}
async function tooMany(limit, env) {
	const { key, mine, refused } = await count(limit, "all", env);
	if (mine.count > limit.most) await refuseEverywhere(limit, key, mine, env);
	return refused;
}
/**
* Whether a form that is about to be saved must be refused: 403 when another site sent it, 429 when there are too many, 0 when it may pass.
* One address that floods is stopped first, so it can't use up what the whole site may get. A call without an address comes from the site's own server.
*/
async function refuseForm(request, env, form) {
	const origin = request.headers.get("origin");
	if (origin && origin !== "null" && URL.parse(origin)?.host !== new URL(request.url).host) return 403;
	if (!form.address) return 0;
	if (await tooManyForms(form.address, env)) return 429;
	try {
		if (!await isStamped(form.stamp, form.phone) && await tooMany(UNSTAMPED, env)) return 429;
		return await tooMany(SITE, env) ? 429 : 0;
	} catch (error) {
		console.error("form not counted", error);
		return 0;
	}
}
export { bare, devices, isStamped, refuseForm, startTry, tooManyForms };
