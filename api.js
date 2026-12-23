const configuredBase = window.CAS_CONFIG?.API_BASE_URL?.trim() || "";
const apiBase = `${configuredBase.replace(/\/+$/, "")}/api`;
const apiRoot = new URL(`${apiBase}/`, window.location.href);
const tokenKey = "cas-api-token";

export function getToken() {
	return sessionStorage.getItem(tokenKey);
}

export function saveToken(token) {
	sessionStorage.setItem(tokenKey, token);
}

export function clearToken() {
	sessionStorage.removeItem(tokenKey);
}

function errorMessage(payload, statusCode) {
	if (payload && typeof payload === "object") {
		if (typeof payload.detail === "string") return payload.detail;
		return Object.entries(payload)
			.map(([field, messages]) => {
				const message = Array.isArray(messages)
					? messages.map((item) => typeof item === "string" ? item : item.message || String(item)).join(" ")
					: String(messages);
				return `${field}: ${message}`;
			})
			.join(" · ");
	}
	return `Request failed (${statusCode}).`;
}

async function send(path, options = {}) {
	const headers = new Headers(options.headers || {});
	headers.set("Accept", "application/json");
	const token = getToken();
	if (token) headers.set("Authorization", `Token ${token}`);

	let body = options.body;
	if (options.data !== undefined) {
		if (options.data instanceof FormData) {
			body = options.data;
		} else {
			headers.set("Content-Type", "application/json");
			body = JSON.stringify(options.data);
		}
	}

	const url = /^https?:\/\//i.test(path)
		? new URL(path)
		: new URL(`${apiBase}/${path.replace(/^\/+/, "")}`, window.location.href);
	if (url.origin !== apiRoot.origin || !url.pathname.startsWith(apiRoot.pathname)) {
		throw new Error("The API returned a pagination URL outside the configured API base.");
	}

	const response = await fetch(url, {
		method: options.method || "GET",
		headers,
		body,
		credentials: "omit",
	});

	if (response.status === 204) return { response, payload: null };
	if (options.raw && response.ok) return { response, payload: null };
	const contentType = response.headers.get("content-type") || "";
	const payload = contentType.includes("json")
		? await response.json()
		: await response.text();
	if (!response.ok) {
		const error = new Error(errorMessage(payload, response.status));
		error.status = response.status;
		throw error;
	}
	return { response, payload };
}

export async function request(path, options = {}) {
	const { payload } = await send(path, options);
	return payload;
}

export async function download(path, fallbackName) {
	const { response } = await send(path, { raw: true });
	const blob = await response.blob();
	const disposition = response.headers.get("content-disposition") || "";
	const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1] || fallbackName;
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	document.body.append(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
}

export async function openProtectedFile(path) {
	const { response } = await send(path, { raw: true });
	return URL.createObjectURL(await response.blob());
}
