import { clearToken, download, getToken, openProtectedFile, request, saveToken } from "./api.js";

const root = document.querySelector("#app");
const pageUrls = {};
const routeQueries = {};
let resourceContext = null;
let reportRows = [];
let reportPayload = null;
let masterData = { accounts: [], periods: [], taxCodes: [] };
let usernameTimer;

const navGroups = [
	{
		label: "Workspace",
		links: [{ route: "/dashboard", title: "Overview", glyph: "01" }],
	},
	{
		label: "Books",
		links: [
			{ route: "/entries", title: "Journal entries", glyph: "02" },
			{ route: "/receipts", title: "Receipts & invoices", glyph: "03" },
			{ route: "/accounts", title: "Chart of accounts", glyph: "04" },
			{ route: "/periods", title: "Accounting periods", glyph: "05" },
			{ route: "/tax-codes", title: "Tax codes", glyph: "06" },
		],
	},
	{
		label: "Reports",
		links: [
			{ route: "/reports/journal", title: "Journal report", glyph: "07" },
			{ route: "/reports/sales-journal", title: "Sales journal", glyph: "08" },
			{ route: "/reports/purchases-journal", title: "Purchases journal", glyph: "09" },
			{ route: "/reports/inventory-book", title: "Inventory book", glyph: "10" },
			{ route: "/reports/audit-trail", title: "Audit trail", glyph: "11" },
			{ route: "/reports/tax-summary", title: "Tax summary", glyph: "12" },
			{ route: "/reports/ledger", title: "General ledger", glyph: "13" },
			{ route: "/reports/trial-balance", title: "Trial balance", glyph: "14" },
			{ route: "/reports/financial-statements", title: "Financial statements", glyph: "15" },
			{ route: "/reports/system-generated", title: "Generated reports", glyph: "16" },
			{ route: "/reports/bir-z-reading", title: "BIR Z-Reading", glyph: "17" },
			{ route: "/reports/bir-sales-journal", title: "BIR sales journal", glyph: "18" },
			{ route: "/reports/bir-backend", title: "BIR back-end file", glyph: "19" },
		],
	},
	{
		label: "Compliance",
		links: [
			{ route: "/compliance/companies", title: "Companies", glyph: "20" },
			{ route: "/compliance/compliance-requirements", title: "Requirements", glyph: "21" },
			{ route: "/compliance/submissions", title: "Submissions", glyph: "22" },
			{ route: "/compliance/tax-filings", title: "Tax filings", glyph: "23" },
			{ route: "/compliance/filing-schedules", title: "Filing schedules", glyph: "24" },
			{ route: "/compliance/documents", title: "Documents", glyph: "25" },
		],
	},
	{
		label: "Account",
		links: [{ route: "/profile", title: "Business profile", glyph: "26" }],
	},
];

const resources = {
	accounts: {
		title: "Chart of accounts",
		description: "Maintain the account list used by journal entries and reports.",
		endpoint: "accounts/",
		fields: [
			{ key: "code", label: "Account code", required: true },
			{ key: "name", label: "Account name", required: true },
			{ key: "account_type", label: "Type", type: "select", required: true, choices: ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"] },
			{ key: "notes", label: "Notes", type: "textarea" },
			{ key: "is_active", label: "Active", type: "boolean", default: true },
		],
		columns: ["code", "name", "account_type", "is_active"],
	},
	periods: {
		title: "Accounting periods",
		description: "Create periods and lock them after review to prevent further posting.",
		endpoint: "periods/",
		fields: [
			{ key: "year", label: "Year", type: "number", required: true },
			{ key: "month", label: "Month (1–12)", type: "number", required: true },
			{ key: "is_locked", label: "Locked", type: "boolean", default: false },
		],
		columns: ["label", "start_date", "end_date", "is_locked"],
	},
	"tax-codes": {
		title: "Tax codes",
		description: "Manage tax classifications available on journal lines.",
		endpoint: "tax-codes/",
		fields: [
			{ key: "code", label: "Code", required: true },
			{ key: "description", label: "Description", required: true },
			{ key: "rate", label: "Rate (%)", type: "number", step: "0.01", required: true },
			{ key: "is_withholding", label: "Withholding tax", type: "boolean", default: false },
		],
		columns: ["code", "description", "rate", "is_withholding"],
	},
	"compliance/companies": {
		title: "Compliance companies",
		description: "Maintain the company records used by compliance submissions and filings.",
		endpoint: "compliance/companies/",
		fields: [
			{ key: "name", label: "Company name", required: true },
			{ key: "tin", label: "TIN", required: true },
			{ key: "business_type", label: "Business type", type: "select", required: true, choices: ["SOLE_PROPRIETOR", "FREELANCER", "CORPORATION", "PARTNERSHIP", "OPC"] },
			{ key: "address", label: "Address", type: "textarea", required: true },
			{ key: "email", label: "Email", type: "email", required: true },
			{ key: "contact_number", label: "Contact number" },
		],
		columns: ["name", "tin", "business_type", "email"],
	},
	"compliance/compliance-requirements": {
		title: "Compliance requirements",
		description: "Define recurring requirements, applicability, and due dates.",
		endpoint: "compliance/compliance-requirements/",
		fields: [
			{ key: "title", label: "Title", required: true },
			{ key: "requirement_type", label: "Type", type: "select", required: true, choices: ["REGISTRATION", "VAT_SALES", "FINANCIAL", "WITHHOLDING", "OTHER"] },
			{ key: "description", label: "Description", type: "textarea" },
			{ key: "filing_frequency", label: "Frequency", type: "select", required: true, choices: ["MONTHLY", "QUARTERLY", "ANNUAL", "AS_NEEDED"] },
			{ key: "due_date", label: "Due date", type: "date" },
			{ key: "applicable_to", label: "Applies to", required: true },
			{ key: "is_active", label: "Active", type: "boolean", default: true },
		],
		columns: ["title", "requirement_type", "filing_frequency", "due_date", "is_active"],
	},
	"compliance/submissions": {
		title: "Compliance submissions",
		description: "Track requirement status and reviewer notes for each company.",
		endpoint: "compliance/submissions/",
		fields: [
			{ key: "company", label: "Company ID", type: "number", required: true },
			{ key: "requirement", label: "Requirement ID", type: "number", required: true },
			{ key: "status", label: "Status", type: "select", required: true, choices: ["SUBMITTED", "PENDING", "OVERDUE", "FOR_REVIEW", "MISSING"], default: "PENDING" },
			{ key: "remarks", label: "Remarks", type: "textarea" },
			{ key: "submitted_at", label: "Submitted at", type: "datetime-local" },
			{ key: "reviewed_at", label: "Reviewed at", type: "datetime-local" },
		],
		columns: ["company", "requirement", "status", "submitted_at", "reviewed_at"],
	},
	"compliance/tax-filings": {
		title: "Tax filings",
		description: "Track filing periods, due dates, amounts, and references.",
		endpoint: "compliance/tax-filings/",
		fields: [
			{ key: "company", label: "Company ID", type: "number", required: true },
			{ key: "tax_form", label: "Tax form", required: true },
			{ key: "filing_period", label: "Filing period", required: true },
			{ key: "due_date", label: "Due date", type: "date", required: true },
			{ key: "status", label: "Status", type: "select", required: true, choices: ["SUBMITTED", "PENDING", "OVERDUE", "FOR_REVIEW", "MISSING"], default: "PENDING" },
			{ key: "amount_due", label: "Amount due", type: "number", step: "0.01", default: "0.00" },
			{ key: "submitted_at", label: "Submitted at", type: "datetime-local" },
			{ key: "reference_number", label: "Reference number" },
		],
		columns: ["company", "tax_form", "filing_period", "due_date", "status", "amount_due"],
	},
	"compliance/filing-schedules": {
		title: "Filing schedules",
		description: "Maintain the filing cadence and deadline rules used by your team.",
		endpoint: "compliance/filing-schedules/",
		fields: [
			{ key: "tax_form", label: "Tax form", required: true },
			{ key: "frequency", label: "Frequency", type: "select", required: true, choices: ["MONTHLY", "QUARTERLY", "ANNUAL", "AS_NEEDED"] },
			{ key: "deadline_rule", label: "Deadline rule", required: true },
			{ key: "purpose", label: "Purpose" },
			{ key: "who_files", label: "Who files" },
		],
		columns: ["tax_form", "frequency", "deadline_rule", "purpose", "who_files"],
	},
};

const reports = {
	journal: { title: "Journal report", endpoint: "reports/journal/", filters: ["start_date", "end_date", "book_type", "search"] },
	"sales-journal": { title: "Sales journal", endpoint: "reports/sales-journal/", filters: ["start_date", "end_date", "search"] },
	"purchases-journal": { title: "Purchases journal", endpoint: "reports/purchases-journal/", filters: ["start_date", "end_date", "search"] },
	"inventory-book": { title: "Inventory book", endpoint: "reports/inventory-book/", filters: ["start_date", "end_date", "account_id", "search"] },
	"audit-trail": { title: "Audit trail", endpoint: "reports/audit-trail/", filters: ["start_date", "end_date", "search"] },
	"tax-summary": { title: "Tax summary", endpoint: "reports/tax-summary/", filters: ["start_date", "end_date", "tax_code", "search"] },
	ledger: { title: "General ledger", endpoint: "reports/ledger/", filters: ["account_type", "search"] },
	"trial-balance": { title: "Trial balance", endpoint: "reports/trial-balance/", filters: ["account_type", "search"] },
	"financial-statements": { title: "Financial statements", endpoint: "reports/financial-statements/", filters: ["start_date", "end_date", "period_id", "report_year"] },
	"system-generated": { title: "Generated reports", endpoint: "reports/system-generated/", filters: [] },
	"bir-z-reading": { title: "BIR Z-Reading", endpoint: "reports/bir/z-reading/", filters: ["as_of", "year"] },
	"bir-sales-journal": { title: "BIR electronic sales journal", endpoint: "reports/bir/sales-journal/", filters: ["as_of", "year"] },
	"bir-backend": { title: "BIR back-end sales file", endpoint: "reports/bir/backend/", filters: ["as_of", "year"] },
};

const fieldLabels = {
	start_date: "From date",
	end_date: "To date",
	book_type: "Book",
	search: "Search",
	account_id: "Account ID",
	account_type: "Account type",
	tax_code: "Tax code",
	period_id: "Period ID",
	report_year: "Report year",
	as_of: "Cut-off date",
	year: "Taxable year",
};

function esc(value) {
	return String(value ?? "").replace(/[&<>"']/g, (char) => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		'"': "&quot;",
		"'": "&#39;",
	})[char]);
}

function formatValue(value) {
	if (value === null || value === undefined || value === "") return "—";
	if (typeof value === "boolean") return value ? "Yes" : "No";
	if (typeof value === "object") return JSON.stringify(value);
	return String(value);
}

function todayLocal() {
	const now = new Date();
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function currentRoute() {
	const route = window.location.hash.replace(/^#/, "") || "/";
	return route.startsWith("/") ? route : `/${route}`;
}

function currentUser() {
	return sessionStorage.getItem("cas-username") || "Account";
}

function notify(message, error = false) {
	document.querySelector(".toast")?.remove();
	const toast = document.createElement("div");
	toast.className = `toast${error ? " error" : ""}`;
	toast.setAttribute("role", error ? "alert" : "status");
	toast.textContent = message;
	document.body.append(toast);
	window.setTimeout(() => toast.remove(), 4800);
}

function handleError(error) {
	if (error.status === 401) {
		clearToken();
		sessionStorage.removeItem("cas-username");
		render();
		return;
	}
	notify(error.message || "The request failed.", true);
}

function heading(kicker, title, description, actions = "") {
	return `<header class="page-heading">
		<div><p class="eyebrow">${esc(kicker)}</p><h1>${esc(title)}</h1><p>${esc(description)}</p></div>
		${actions ? `<div class="toolbar no-print">${actions}</div>` : ""}
	</header>`;
}

function card(title, body, extraClass = "") {
	return `<section class="card ${extraClass}"><div class="card-head"><h2>${esc(title)}</h2></div>${body}</section>`;
}

function navIcon(route) {
	const paths = {
		overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
		journal: '<path d="M7 3.5h8l4 4v13H7z"/><path d="M15 3.5v4h4M10 12h6M10 16h6"/>',
		receipt: '<path d="M6 3.5h12v17l-2.5-1.6L13 20.5l-3-1.6-4 1.6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
		ledger: '<path d="M4 5.5h16M4 12h16M4 18.5h16"/><circle cx="7" cy="5.5" r="1"/><circle cx="7" cy="12" r="1"/><circle cx="7" cy="18.5" r="1"/>',
		calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 13h3M8 16h3"/>',
		tax: '<circle cx="7.5" cy="7.5" r="3"/><circle cx="16.5" cy="16.5" r="3"/><path d="m18.5 5.5-13 13"/>',
		report: '<path d="M4 20V11M10 20V5M16 20v-7M22 20H2"/>',
		shield: '<path d="M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6z"/><path d="m9 12 2 2 4-4"/>',
		profile: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.5-3.5 3-5.5 7-5.5s6.5 2 7 5.5"/>',
	};
	let name = "profile";
	if (route === "/dashboard") name = "overview";
	else if (route === "/entries") name = "journal";
	else if (route === "/receipts") name = "receipt";
	else if (route === "/accounts") name = "ledger";
	else if (route === "/periods") name = "calendar";
	else if (route === "/tax-codes") name = "tax";
	else if (route.startsWith("/reports/")) name = "report";
	else if (route.startsWith("/compliance/")) name = "shield";
	return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
}

function navMarkup(route) {
	return navGroups.map((group) => `
		<div class="nav-group">
		<p class="nav-label">${esc(group.label)}</p>
		<nav class="side-nav" aria-label="${esc(group.label)}">
			${group.links.map((item) => {
				const active = route === item.route;
				return `<a href="#${esc(item.route)}" class="${active ? "active" : ""}" ${active ? 'aria-current="page"' : ""}>
					<span class="nav-glyph">${navIcon(item.route)}</span><span>${esc(item.title)}</span>
				</a>`;
			}).join("")}
		</nav>
		</div>`).join("");
}

function shell(route) {
	root.innerHTML = `<div class="app-layout">
		<aside class="sidebar">
			<a href="#/dashboard" class="brand-lockup" style="color:inherit;text-decoration:none">
				<span class="brand-image-frame"><img class="brand-logo" src="./assets/cas-play-mark.png" alt=""></span>
				<span><span class="brand-name">CAS Advace</span><span class="brand-caption">Accounting ledger</span></span>
			</a>
			<div class="sidebar-nav">${navMarkup(route)}</div>
			<div class="sidebar-foot">A clear record for every transaction.<br>Books · Reports · Compliance</div>
		</aside>
		<div class="work-area">
			<header class="topbar">
				<span class="topbar-kicker">Computerized accounting system</span>
				<div class="topbar-user">
					<span class="user-stamp">${esc(currentUser().slice(0, 1).toUpperCase())}</span>
					<span>${esc(currentUser())}</span>
					<button class="button button--quiet button--small" type="button" data-action="logout">Sign out</button>
				</div>
			</header>
			<main class="page-content"><div class="page-slot"></div></main>
		</div>
	</div>
	<dialog id="detail-dialog" class="detail-dialog"><form method="dialog"><button class="button button--quiet button--small" aria-label="Close dialog">Close</button></form><div class="dialog-body"></div></dialog>
	<dialog id="file-dialog" class="file-dialog"><form method="dialog"><button class="button button--quiet button--small" aria-label="Close image">Close</button></form><img alt="Protected receipt image" class="protected-image"></dialog>`;
}

function pageSlot(html) {
	const slot = document.querySelector(".page-slot");
	if (slot) slot.innerHTML = html;
}

function renderError(error) {
	pageSlot(`<div class="notice notice--error" role="alert"><strong>Could not load this page.</strong><br>${esc(error.message || "Please try again.")}</div>
		<button class="button button--quiet" type="button" data-action="refresh">Retry</button>`);
}

async function render() {
	const route = currentRoute();
	if (route === "/") {
		renderLanding();
		return;
	}
	if (!getToken()) {
		renderAuth();
		return;
	}
	shell(route);
	try {
		if (route === "/dashboard") await renderDashboard();
		else if (route === "/entries") await renderEntries();
		else if (route === "/receipts") await renderReceipts();
		else if (route === "/profile") await renderProfile();
		else if (route.startsWith("/reports/")) await renderReport(route.slice("/reports/".length));
		else if (route.startsWith("/compliance/")) await renderCompliance(route.slice("/compliance/".length));
		else if (resources[route.slice(1)]) await renderResource(route.slice(1));
		else pageSlot(`${heading("CAS workspace", "Page not found", "Choose a section from the ledger navigation.")}`);
	} catch (error) {
		if (error.status === 401) {
			clearToken();
			sessionStorage.removeItem("cas-username");
			renderAuth();
		} else {
			renderError(error);
		}
	}
}

function renderLanding() {
	const hasSession = Boolean(getToken());
	root.innerHTML = `<main class="landing">
		<header class="landing-header">
			<a href="#/" class="landing-brand" aria-label="CAS home">
				<span class="brand-image-frame"><img class="brand-logo" src="./assets/cas-play-mark.png" alt=""></span>
				<span><strong>CAS Advace</strong><small>Accounting, made clearer</small></span>
			</a>
			<nav class="landing-nav" aria-label="Main navigation">
				<a href="#story" data-scroll="story">How it works</a>
				<a href="#tools" data-scroll="tools">What you can manage</a>
				<a class="button button--quiet" href="${hasSession ? "#/dashboard" : "#/login"}">${hasSession ? "Open workspace" : "Sign in"}</a>
			</nav>
		</header>

		<section class="landing-hero">
			<div class="landing-hero-copy">
				<p class="eyebrow"><span class="eyebrow-dot"></span> A calmer way to keep the books</p>
				<h1>Every transaction has a story.<br><em>Keep it clear.</em></h1>
				<p class="landing-lede">Record what happened, keep the receipt close, and see how the day adds up — all in one accounting workspace.</p>
				<div class="landing-actions">
					<a class="button landing-primary" href="${hasSession ? "#/dashboard" : "#/signup"}">${hasSession ? "Open my workspace" : "Get started with CAS"} <span aria-hidden="true">→</span></a>
				</div>
				<p class="landing-assurance"><span aria-hidden="true">✓</span> Built for everyday bookkeeping and review</p>
			</div>
			<div class="ledger-scene" role="img" aria-label="Illustration of an office-supplies purchase recorded in the CAS journal with its receipt">
				<div class="scene-orbit scene-orbit--one"></div>
				<div class="scene-orbit scene-orbit--two"></div>
				<div class="receipt-slip">
					<div class="receipt-head"><span>SUPPLIER COPY</span><span>NO. 0184</span></div>
					<div class="receipt-rule"></div>
					<strong>Office supplies</strong>
					<div class="receipt-line"><span>Paper &amp; folders</span><span>₱1,800</span></div>
					<div class="receipt-line"><span>Ink &amp; pens</span><span>₱1,200</span></div>
					<div class="receipt-total"><span>TOTAL</span><strong>₱3,000.00</strong></div>
					<div class="receipt-stamp">RECEIPT<br>ATTACHED</div>
				</div>
				<div class="ledger-card">
					<div class="ledger-card-top"><span>CAS <i>·</i> JOURNAL</span><span class="ledger-live"><i></i> RECORDED</span></div>
					<p class="ledger-date">TODAY’S ENTRY <span>GJ-2026-0184</span></p>
					<h2>Office supplies paid in cash</h2>
					<div class="ledger-mini-row"><span>Office supplies expense</span><strong>₱3,000.00</strong></div>
					<div class="ledger-mini-row"><span>Cash on hand</span><strong>₱3,000.00</strong></div>
					<div class="ledger-balance"><span>Entry check</span><strong><span>✓</span> Debits and credits balance</strong></div>
				</div>
				<div class="scene-note"><span class="scene-note-icon">↗</span><span>One purchase<br><strong>ready to review</strong></span></div>
				<p class="scene-caption">A simple transaction, recorded with its supporting receipt.</p>
			</div>
		</section>

		<section class="landing-proof" id="tools" aria-label="What CAS helps you keep together">
			<div><span class="proof-index">01</span><strong>Transactions</strong><small>Books that add up</small></div>
			<div><span class="proof-index">02</span><strong>Receipts</strong><small>Evidence close at hand</small></div>
			<div><span class="proof-index">03</span><strong>Reports</strong><small>A clearer view to review</small></div>
			<div><span class="proof-index">04</span><strong>Compliance records</strong><small>Important dates in one place</small></div>
		</section>

		<section class="story-section" id="story">
			<div class="story-intro">
				<p class="eyebrow">A day in Ana’s business · 00:45</p>
				<h2>From one receipt<br>to a clearer picture.</h2>
				<button class="button landing-primary story-demo-button" type="button" data-action="play-demo">Watch Ana’s 50-second demo <span aria-hidden="true">▶</span></button>
				<p>Follow a familiar purchase from the moment it happens to the moment Ana reviews her books.</p>
				<a href="${hasSession ? "#/dashboard" : "#/signup"}" class="story-start-link">${hasSession ? "Go to your workspace" : "Start your CAS story"} <span aria-hidden="true">→</span></a>
			</div>
			<div class="story-steps">
				<article class="story-step">
					<div class="story-step-marker"><span>01</span></div>
					<div class="story-step-time">00:00 — 00:06 <span>THE EVERYDAY MOMENT</span></div>
					<h3>A purchase at the end of a busy day.</h3>
					<p>Ana has bought office supplies for her business. The receipt is on her desk, and she needs to record the purchase.</p>
				</article>
				<article class="story-step">
					<div class="story-step-marker"><span>02</span></div>
					<div class="story-step-time">00:06 — 00:15 <span>RECORD IT</span></div>
					<h3>She describes what happened.</h3>
					<p>She enters, “Bought office supplies for 3,000 pesos in cash.” CAS prepares a journal entry and checks that the amounts balance.</p>
				</article>
				<article class="story-step">
					<div class="story-step-marker"><span>03</span></div>
					<div class="story-step-time">00:15 — 00:22 <span>KEEP THE EVIDENCE</span></div>
					<h3>The receipt stays with the record.</h3>
					<p>Ana attaches a photo of the receipt, so the supporting document is easy to find when she needs to review it.</p>
				</article>
				<article class="story-step">
					<div class="story-step-marker"><span>04</span></div>
					<div class="story-step-time">00:22 — 00:31 <span>SEE THE BIGGER PICTURE</span></div>
					<h3>Her books become easier to follow.</h3>
					<p>From her dashboard, Ana can open the ledger and trial balance to review where money came from and where it went.</p>
				</article>
				<article class="story-step">
					<div class="story-step-marker"><span>05</span></div>
					<div class="story-step-time">00:31 — 00:45 <span>PREPARE TO REVIEW</span></div>
					<h3>Reports are ready for a conversation.</h3>
					<p>Ana views financial statements and BIR-oriented reports, then reviews them with her accountant before filing.</p>
				</article>
			</div>
		</section>

		<section class="landing-close">
			<div class="close-ornament" aria-hidden="true">CAS</div>
			<p class="eyebrow">A better view of your books</p>
			<h2>Make room for the work<br>that matters.</h2>
			<p>Keep everyday entries, source documents, and useful reports together in one place.</p>
			<a class="button landing-primary" href="${hasSession ? "#/dashboard" : "#/signup"}">${hasSession ? "Open your workspace" : "Get started with CAS"} <span aria-hidden="true">→</span></a>
			<small>Reports support bookkeeping and review. Confirm filing requirements with your accountant.</small>
		</section>

		<footer class="landing-footer">
			<a href="#/" class="landing-brand" aria-label="CAS home"><span class="brand-image-frame"><img class="brand-logo" src="./assets/cas-play-mark.png" alt=""></span><span><strong>CAS Advace</strong><small>Accounting, made clearer</small></span></a>
			<p>Computerized accounting for clearer records and confident review.</p>
			<a href="${hasSession ? "#/dashboard" : "#/login"}">${hasSession ? "Open workspace" : "Sign in"} <span aria-hidden="true">↗</span></a>
		</footer>
	</main>
	<dialog id="demo-dialog" class="demo-dialog" aria-labelledby="demo-dialog-title">
		<div class="demo-dialog-head">
			<div><p class="eyebrow">A day in Ana’s business</p><h2 id="demo-dialog-title">One purchase. A clearer picture.</h2></div>
			<form method="dialog"><button class="button button--quiet button--small" aria-label="Close demo video">Close</button></form>
		</div>
		<video controls playsinline preload="none" aria-label="Ana’s CAS accounting demo">
			<source src="./assets/ana-cas-demo.mp4" type="video/mp4">
			Your browser does not support video playback. <a href="./assets/ana-cas-demo.mp4">Open the demo video.</a>
		</video>
		<p class="demo-dialog-note">See how Ana records a purchase, keeps its receipt, and reviews her books.</p>
		
	</dialog>`;
	root.querySelector("#demo-dialog").addEventListener("close", () => {
		root.querySelector("#demo-dialog video")?.pause();
	});
}

function renderAuth() {
	const signup = currentRoute() === "/signup";
	root.innerHTML = `<main class="auth-screen">
		<section class="auth-panel">
			<div class="brand-lockup" style="padding:0;border:0">
				<span class="brand-image-frame"><img class="brand-logo" src="./assets/cas-play-mark.png" alt=""></span><span><span class="brand-name">CAS Advace</span><span class="brand-caption">Accounting ledger</span></span>
			</div>
			<div>
				<p class="eyebrow">Books with a clear paper trail</p>
				<h2>Good accounting starts with a careful record.</h2>
				<p>Record transactions, keep your books in view, and prepare the reports and compliance records your business needs.</p>
			</div>
			
		</section>
		<section class="auth-main">
			<div class="auth-card">
				<p class="eyebrow">CAS Advace</p>
				<h1 class="auth-title">${signup ? "Create your account" : "Welcome back"}</h1>
				<p>${signup ? "Create a user account to start organizing your books." : "Sign in to continue to your accounting workspace."}</p>
				<div class="auth-switch">
					<button type="button" class="${signup ? "" : "active"}" data-auth-route="/login">Sign in</button>
					<button type="button" class="${signup ? "active" : ""}" data-auth-route="/signup">Create account</button>
				</div>
				<div class="notice notice--error" id="auth-error" role="alert" hidden></div>
				<form id="${signup ? "signup-form" : "login-form"}">
					${signup ? `<div class="field"><label for="auth-username">Username</label><input id="auth-username" name="username" autocomplete="username" required minlength="1"><p class="field-hint" id="username-status" aria-live="polite"></p></div>
						<div class="field"><label for="auth-email">Email address</label><input id="auth-email" type="email" name="email" autocomplete="email" required></div>
						<div class="field"><label for="auth-password">Password</label><input id="auth-password" type="password" name="password1" autocomplete="new-password" required></div>
						<div class="field"><label for="auth-confirm">Confirm password</label><input id="auth-confirm" type="password" name="password2" autocomplete="new-password" required></div>`
						: `<div class="field"><label for="auth-username">Username</label><input id="auth-username" name="username" autocomplete="username" required></div>
						<div class="field"><label for="auth-password">Password</label><input id="auth-password" type="password" name="password" autocomplete="current-password" required></div>`}
					<button class="button" type="submit" style="width:100%;margin-top:5px">${signup ? "Create account" : "Sign in"}</button>
				</form>
				<p class="field-hint" style="margin-top:15px">Your token is held in this tab. Use Sign out to revoke it from the server.</p>
			</div>
		</section>
	</main>`;
}

async function loadList(path, route = currentRoute()) {
	const url = pageUrls[route] || `${path}${path.includes("?") ? "&" : "?"}page_size=100`;
	return request(url);
}

async function fetchAll(path) {
	let url = `${path}${path.includes("?") ? "&" : "?"}page_size=100`;
	let payload = await request(url);
	const items = [...recordsFrom(payload)];
	while (payload?.next) {
		payload = await request(payload.next);
		items.push(...recordsFrom(payload));
	}
	return items;
}

function recordsFrom(payload) {
	if (Array.isArray(payload)) return payload;
	return payload?.results || [];
}

function pager(payload, route = currentRoute()) {
	if (!payload || (!payload.next && !payload.previous)) return "";
	return `<div class="pagination no-print">
		${payload.previous ? `<button class="button button--quiet button--small" type="button" data-action="page" data-page-url="${esc(payload.previous)}">Previous</button>` : ""}
		<span class="muted">Showing ${Math.min(payload.count || 0, (payload.results || []).length)} of ${esc(payload.count || 0)}</span>
		${payload.next ? `<button class="button button--quiet button--small" type="button" data-action="page" data-page-url="${esc(payload.next)}">Next</button>` : ""}
	</div>`;
}

function tableMarkup(rows, columns, actionMarkup = null) {
	if (!rows.length) return `<div class="empty-state">No records found.</div>`;
	return `<div class="table-wrap"><table><thead><tr>${columns.map((col) => `<th>${esc(col.label)}</th>`).join("")}${actionMarkup ? "<th class=\"no-print\">Actions</th>" : ""}</tr></thead>
		<tbody>${rows.map((row) => `<tr>${columns.map((col) => `<td>${col.render ? col.render(row) : esc(formatValue(row[col.key]))}</td>`).join("")}
			${actionMarkup ? `<td class="no-print">${actionMarkup(row)}</td>` : ""}</tr>`).join("")}</tbody></table></div>`;
}

function dashboardCurrency(value, compact = false) {
	if (value === null || value === undefined || value === "") return "—";
	const amount = Number(value);
	if (!Number.isFinite(amount)) return "—";
	return new Intl.NumberFormat("en-PH", {
		style: "currency",
		currency: "PHP",
		maximumFractionDigits: compact ? 0 : 2,
		...(compact ? { notation: "compact" } : {}),
	}).format(amount);
}

function dashboardDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
	if (!value) return "—";
	const date = new Date(`${value}T00:00:00`);
	return Number.isNaN(date.valueOf()) ? formatValue(value) : new Intl.DateTimeFormat("en-PH", options).format(date);
}

function dashboardMetric(label, value, note, icon, variant) {
	return `<article class="dashboard-stat ${variant}">
		<div class="dashboard-stat-head"><span class="dashboard-stat-icon" aria-hidden="true">${icon}</span><span>${esc(label)}</span></div>
		<strong class="dashboard-stat-value">${esc(value)}</strong>
		<small>${esc(note)}</small>
	</article>`;
}

function dashboardActivityChart(entries) {
	if (!entries.length) {
		return `<div class="dashboard-chart-empty"><strong>No posted entries yet</strong><span>Record your first journal entry to start building an activity view.</span></div>`;
	}

	const width = 680;
	const height = 250;
	const left = 58;
	const right = 18;
	const top = 24;
	const bottom = 205;
	const max = Math.max(...entries.map((entry) => Number(entry.total_debit) || 0), 1);
	const points = entries.map((entry, index) => {
		const amount = Number(entry.total_debit) || 0;
		const progress = entries.length === 1 ? 0.5 : index / (entries.length - 1);
		return {
			x: left + progress * (width - left - right),
			y: bottom - (amount / max) * (bottom - top),
			entry,
		};
	});
	const line = points.map(({ x, y }) => `${x},${y}`).join(" ");
	const area = `M ${points[0].x},${bottom} L ${line.replaceAll(" ", " L ")} L ${points[points.length - 1].x},${bottom} Z`;
	const grid = [0, 1, 2, 3].map((step) => {
		const ratio = step / 3;
		const y = top + ratio * (bottom - top);
		const amount = max * (1 - ratio);
		return `<g class="chart-grid"><line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"/><text x="0" y="${y + 4}">${esc(dashboardCurrency(amount, true))}</text></g>`;
	}).join("");
	const dots = points.map(({ x, y, entry }) => `<circle class="chart-point" cx="${x}" cy="${y}" r="5"><title>${esc(entry.entry_no)}: ${esc(dashboardCurrency(entry.total_debit))}</title></circle>`).join("");
	const labels = points.map(({ x, entry }) => `<text class="chart-date" x="${x}" y="232" text-anchor="middle">${esc(dashboardDate(entry.transaction_date, { month: "short", day: "numeric" }))}</text>`).join("");

	return `<div class="dashboard-chart-wrap">
		<svg class="dashboard-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Debit amounts for the latest ${entries.length} non-voided journal entries">
			<defs><linearGradient id="dashboard-chart-wash" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6b9474" stop-opacity=".24"/><stop offset="1" stop-color="#6b9474" stop-opacity="0"/></linearGradient></defs>
			${grid}<path class="chart-area" d="${area}"/><polyline class="chart-line" points="${line}"/>${dots}${labels}
		</svg>
	</div>`;
}

function recentEntryList(entries) {
	if (!entries.length) {
		return `<div class="dashboard-chart-empty dashboard-entry-empty"><strong>No journal entries yet</strong><span>Record a transaction to see it appear here.</span></div>`;
	}
	return `<ul class="recent-entry-list">${entries.slice(0, 5).map((entry) => `
		<li class="${entry.is_voided ? "is-voided" : ""}">
			<span class="recent-entry-icon" aria-hidden="true">${entry.is_voided ? "×" : "↗"}</span>
			<span class="recent-entry-copy"><strong>${esc(entry.description || "Journal entry")}</strong><small>${esc(entry.entry_no)} · ${esc(dashboardDate(entry.transaction_date))} · ${esc(entry.book_type_display || "Journal")}</small></span>
			<span class="recent-entry-total"><strong>${esc(dashboardCurrency(entry.total_debit))}</strong><small class="${entry.is_voided ? "entry-voided" : ""}">${entry.is_voided ? "Voided" : "Posted"}</small></span>
		</li>`).join("")}</ul>`;
}

async function renderDashboard() {
	const data = await request("dashboard/");
	const recent = data.recent_entries || [];
	const activeRecent = recent.filter((entry) => !entry.is_voided);
	const latest = activeRecent[0];
	const hour = new Date().getHours();
	const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
	pageSlot(`<div class="dashboard-view">
		<header class="dashboard-heading">
			<div>
				<p class="eyebrow">Your books at a glance</p>
				<h1>${greeting}, ${esc(currentUser())}!</h1>
				<p>Here’s what’s happening in your accounting workspace.</p>
			</div>
			<div class="dashboard-date"><span>LOCAL BUSINESS DATE</span><strong>${esc(dashboardDate(todayLocal()))}</strong></div>
		</header>

		<section class="dashboard-metrics" aria-label="Accounting summary">
			${dashboardMetric("Active accounts", formatValue(data.accounts_count), "In your chart of accounts", "▦", "fern")}
			${dashboardMetric("Journal entries", formatValue(data.entries_count), "Recorded in your books", "≣", "brass")}
			${dashboardMetric("Latest amount", latest ? dashboardCurrency(latest.total_debit) : "—", latest ? `Entry ${latest.entry_no}` : "No posted entries yet", "₱", "sage")}
			${dashboardMetric("Latest entry", latest ? dashboardDate(latest.transaction_date, { month: "short", day: "numeric" }) : "—", latest ? latest.entry_no : "No posted entries yet", "◷", "olive")}
		</section>

		<div class="dashboard-main-grid">
			<section class="dashboard-panel dashboard-activity-panel">
				<header class="dashboard-panel-head">
					<div><p class="eyebrow">Journal overview</p><h2>Recent entry amounts</h2></div>
					<a href="#/entries">View journal <span aria-hidden="true">→</span></a>
				</header>
				<p class="dashboard-panel-caption">Debit amounts across your latest non-voided entries</p>
				${dashboardActivityChart(activeRecent.slice(0, 7).reverse())}
			</section>

			<section class="dashboard-panel dashboard-quick-panel">
				<header class="dashboard-panel-head">
					<div><p class="eyebrow">Make it simple</p><h2>Quick actions</h2></div>
					<span class="quick-panel-mark" aria-hidden="true">↗</span>
				</header>
				<div class="dashboard-quick-links">
					<a href="#/entries"><span class="quick-action-icon">+</span><span><strong>Record an entry</strong><small>Enter a transaction</small></span><b aria-hidden="true">→</b></a>
					<a href="#/receipts"><span class="quick-action-icon">▤</span><span><strong>Find a receipt</strong><small>Review source documents</small></span><b aria-hidden="true">→</b></a>
					<a href="#/reports/trial-balance"><span class="quick-action-icon">⌁</span><span><strong>Review balances</strong><small>Open the trial balance</small></span><b aria-hidden="true">→</b></a>
					<a href="#/profile"><span class="quick-action-icon">◇</span><span><strong>Business details</strong><small>Manage your profile</small></span><b aria-hidden="true">→</b></a>
				</div>
			</section>
		</div>

		<div class="dashboard-lower-grid">
			<section class="dashboard-panel dashboard-recent-panel">
				<header class="dashboard-panel-head">
					<div><p class="eyebrow">Your latest records</p><h2>Recent journal entries</h2></div>
					<a href="#/entries">View all <span aria-hidden="true">→</span></a>
				</header>
				${recentEntryList(recent)}
			</section>
			<aside class="dashboard-panel dashboard-review-panel">
				<span class="review-ornament" aria-hidden="true">CAS</span>
				<p class="eyebrow">Ready when you are</p>
				<h2>Keep your books clear and reviewable.</h2>
				<p>Open a report or check your business details whenever it’s time to review.</p>
				<a href="#/reports/financial-statements" class="button">View financial statements <span aria-hidden="true">→</span></a>
			</aside>
		</div>
	</div>`);
}

function fieldControl(field, value = "") {
	const current = value === undefined || value === null ? (field.default ?? "") : value;
	const required = field.required ? "required" : "";
	const id = `record-${field.key}`;
	if (field.type === "boolean") {
		return `<select id="${esc(id)}" name="${esc(field.key)}" ${required}><option value="true" ${current === true || current === "true" ? "selected" : ""}>Yes</option><option value="false" ${current === false || current === "false" ? "selected" : ""}>No</option></select>`;
	}
	if (field.type === "select") {
		return `<select id="${esc(id)}" name="${esc(field.key)}" ${required}><option value="">Select…</option>${field.choices.map((choice) => `<option value="${esc(choice)}" ${String(current) === choice ? "selected" : ""}>${esc(choice.replaceAll("_", " "))}</option>`).join("")}</select>`;
	}
	const type = field.type || "text";
	const inputValue = type === "datetime-local" && current ? String(current).slice(0, 16) : current;
	if (type === "textarea") return `<textarea id="${esc(id)}" name="${esc(field.key)}" ${required}>${esc(inputValue)}</textarea>`;
	return `<input id="${esc(id)}" name="${esc(field.key)}" type="${esc(type)}" value="${esc(inputValue)}" ${field.step ? `step="${esc(field.step)}"` : ""} ${type === "number" ? 'min="0"' : ""} ${required}>`;
}

function formFields(config, record = {}) {
	return config.fields.map((field) => `<div class="field"><label for="record-${esc(field.key)}">${esc(field.label)}</label>${fieldControl(field, record[field.key])}</div>`).join("");
}

function recordDisplay(record, key) {
	const value = record[key];
	if (key === "is_locked" || key === "is_active" || key === "is_withholding") {
		return `<span class="pill ${value ? "pill--danger" : ""}">${value ? "Yes" : "No"}</span>`;
	}
	return esc(formatValue(value));
}

async function renderResource(key, prefix = "") {
	const config = resources[key];
	const route = currentRoute();
	const payload = await loadList(config.endpoint);
	const records = recordsFrom(payload);
	resourceContext = { key, config, records };
	const columns = config.columns.map((column) => ({ key: column, label: column.replaceAll("_", " "), render: (row) => recordDisplay(row, column) }));
	const actions = (row) => `<div class="table-actions">
		<button class="button button--quiet" type="button" data-action="edit-record" data-id="${esc(row.id)}">Edit</button>
		<button class="button button--danger" type="button" data-action="delete-record" data-id="${esc(row.id)}">Delete</button>
		${key === "compliance/companies" ? `<button class="button button--quiet" type="button" data-action="company-dashboard" data-id="${esc(row.id)}">Dashboard</button>` : ""}
	</div>`;
	pageSlot(`${prefix}${heading("Records & controls", config.title, config.description)}
		<div class="dashboard-grid">
			${card("Add or update a record", `<form id="resource-form" data-resource="${esc(key)}">
				<input type="hidden" name="record_id">
				<div class="form-grid">${formFields(config)}</div>
				<div class="form-actions"><button class="button" type="submit">Save record</button><button class="button button--quiet" type="button" data-action="clear-record-form">Clear</button></div>
			</form>`)}
			${card("Record list", `<div class="table-wrap">${tableMarkup(records, columns, actions)}</div>${pager(payload, route)}`)}
		</div>`);
}

function bookOptions(selected = "") {
	const types = [["GJ", "General journal"], ["GL", "General ledger"], ["CR", "Cash receipts"], ["CD", "Cash disbursements"], ["SJ", "Sales journal"], ["PJ", "Purchases journal"]];
	return types.map(([value, label]) => `<option value="${value}" ${selected === value ? "selected" : ""}>${label}</option>`).join("");
}

function lineRowMarkup() {
	const accounts = masterData.accounts.filter((account) => account.is_active).map((account) => `<option value="${esc(account.id)}">${esc(account.code)} · ${esc(account.name)}</option>`).join("");
	const taxes = masterData.taxCodes.map((tax) => `<option value="${esc(tax.id)}">${esc(tax.code)} · ${esc(tax.rate)}%</option>`).join("");
	return `<div class="line-row">
		<select name="account" required aria-label="Account"><option value="">Account…</option>${accounts}</select>
		<input name="particulars" aria-label="Particulars" placeholder="Particulars">
		<input name="debit_amount" type="number" min="0" step="0.01" value="0.00" aria-label="Debit">
		<input name="credit_amount" type="number" min="0" step="0.01" value="0.00" aria-label="Credit">
		<select name="tax_code" aria-label="Tax code"><option value="">No tax</option>${taxes}</select>
		<button class="button button--quiet button--small" type="button" data-action="remove-line" aria-label="Remove journal line">×</button>
	</div>`;
}

async function renderEntries() {
	const [entriesPayload, accounts, periodsList, taxCodes] = await Promise.all([
		loadList("journal-entries/"),
		fetchAll("accounts/"),
		fetchAll("periods/"),
		fetchAll("tax-codes/"),
	]);
	const entries = recordsFrom(entriesPayload);
	masterData = {
		accounts,
		periods: periodsList,
		taxCodes,
	};
	const periods = masterData.periods.filter((period) => !period.is_locked).map((period) => `<option value="${esc(period.id)}">${esc(period.label || `${period.year}-${period.month}`)}</option>`).join("");
	const accountsReady = masterData.accounts.filter((account) => account.is_active).length > 1 && masterData.periods.some((period) => !period.is_locked);
	pageSlot(`${heading("Books of accounts", "Journal entries", "Record balanced transactions, attach source documents, or use narrative entry assistance.",
		'<a class="button button--quiet" href="#/receipts">Manage receipts</a>')}
		${!accountsReady ? `<div class="notice">Create at least two active accounts and an unlocked accounting period before posting entries. Start with <a href="#/accounts">the chart of accounts</a> and <a href="#/periods">accounting periods</a>.</div>` : ""}
		<div class="dashboard-grid">
			${card("New journal entry", `<form id="journal-form">
				<div class="form-grid">
					<div class="field"><label>Book</label><select name="book_type" required>${bookOptions("GJ")}</select></div>
					<div class="field"><label>Accounting period</label><select name="period_id" required><option value="">Select period…</option>${periods}</select></div>
					<div class="field"><label>Transaction date</label><input type="date" name="transaction_date" value="${todayLocal()}" required></div>
					<div class="field"><label>Reference number</label><input name="reference_no" maxlength="50"></div>
				</div>
				<div class="field"><label>Description</label><textarea name="description" rows="2" required></textarea></div>
				<div class="card-head"><h3>Journal lines</h3><button class="button button--quiet button--small" type="button" data-action="add-line">Add line</button></div>
				<div class="line-editor" id="line-editor">${lineRowMarkup()}${lineRowMarkup()}</div>
				<div class="field"><label>Receipt or invoice image (optional)</label><input type="file" name="receipt_image" accept="image/*"></div>
				<div class="form-actions"><button class="button" type="submit" ${accountsReady ? "" : "disabled"}>Post entry</button></div>
			</form>`)}
			${card("Narrative assistant", `<form id="narrative-form">
				<div class="field"><label>Describe the transaction</label><textarea name="transaction_text" rows="5" required placeholder="Paid 3,000 for office supplies in cash on 2026-02-19"></textarea>
					<p class="field-hint">The assistant prepares the entry from text. Review the posted entry and attach source images from Receipts &amp; invoices.</p>
				</div><button class="button button--quiet" type="submit">Create from narrative</button>
			</form>`)}
		</div>
		${card("Posted entries", tableMarkup(entries, [
			{ key: "entry_no", label: "Entry no." },
			{ key: "book_type_display", label: "Book" },
			{ key: "transaction_date", label: "Date" },
			{ key: "description", label: "Description" },
			{ key: "total_debit", label: "Debit" },
			{ key: "total_credit", label: "Credit" },
			{ key: "is_voided", label: "Status", render: (entry) => `<span class="pill ${entry.is_voided ? "pill--danger" : ""}">${entry.is_voided ? "Voided" : "Posted"}</span>` },
		], (entry) => entry.is_voided ? "" : `<button class="button button--danger" type="button" data-action="void-entry" data-id="${esc(entry.id)}">Void</button>`))}${pager(entriesPayload)}`);
}

function filterMarkup(fields, values = {}) {
	return `<form id="report-filter" class="filter-row">
		${fields.map((key) => {
			const type = ["start_date", "end_date", "as_of"].includes(key) ? "date" : "text";
			const value = values[key] || (key === "as_of" ? todayLocal() : "");
			let control;
			if (key === "book_type") control = `<select name="${key}"><option value="">All books</option>${bookOptions(values[key] || "")}</select>`;
			else if (key === "account_type") control = `<select name="${key}"><option value="">All account types</option>${["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"].map((item) => `<option ${values[key] === item ? "selected" : ""}>${item}</option>`).join("")}</select>`;
			else control = `<input name="${key}" type="${type}" value="${esc(value)}">`;
			return `<div><label>${esc(fieldLabels[key] || key)}</label>${control}</div>`;
		}).join("")}
		<div class="toolbar"><button class="button button--small" type="submit">Apply</button><button class="button button--quiet button--small" type="button" data-action="clear-filters">Clear</button></div>
	</form>`;
}

function rowsForReport(payload, slug) {
	if (Array.isArray(payload)) return payload;
	if (!payload || typeof payload !== "object") return [];
	if (Array.isArray(payload.results)) return payload.results;
	if (Array.isArray(payload.entries)) return payload.entries;
	if (Array.isArray(payload.rows)) return payload.rows;
	if (Array.isArray(payload.journal_line_rows)) return payload.journal_line_rows;
	if (Array.isArray(payload.summary_rows)) return payload.summary_rows;
	if (Array.isArray(payload.quarterly_reports)) return payload.quarterly_reports;
	return [];
}

function genericObjectTable(rows) {
	if (!rows.length) return `<div class="empty-state">No rows for the selected filters.</div>`;
	const keys = [...new Set(rows.flatMap((row) => Object.keys(row || {})))].filter((key) => !["lines", "documents"].includes(key));
	const columns = keys.slice(0, 10).map((key) => ({
		key,
		label: key.replaceAll("_", " "),
		render: (row) => esc(formatValue(row[key])),
	}));
	return tableMarkup(rows, columns, null);
}

function reportMetrics(payload) {
	if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "";
	const excluded = new Set(["results", "entries", "rows", "headers", "links", "filters", "definitions", "emptyEntryNumbers", "quarterly_reports"]);
	const items = Object.entries(payload).filter(([key, value]) => !excluded.has(key) && ["string", "number", "boolean"].includes(typeof value));
	return items.slice(0, 8).map(([key, value]) => metric(key.replaceAll("_", " ").replace(/[A-Z]/g, (char) => ` ${char}`).trim(), value)).join("");
}

function reportExtraTables(payload, primaryRows) {
	if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "";
	return Object.entries(payload)
		.filter(([key, value]) => Array.isArray(value) && value.length && value !== primaryRows &&
			typeof value[0] === "object" && value[0] !== null && !["entries", "results", "rows", "headers"].includes(key))
		.map(([key, rows]) => card(key.replaceAll("_", " "), genericObjectTable(rows)))
		.join("");
}

async function renderReport(slug) {
	const config = reports[slug];
	if (!config) {
		pageSlot(`${heading("Reports", "Report not found", "Choose a report from the navigation.")}`);
		return;
	}
	const route = currentRoute();
	const query = routeQueries[route] || "";
	const path = pageUrls[route] || `${config.endpoint}${query}`;
	const payload = await request(path);
	reportPayload = payload;
	reportRows = rowsForReport(payload, slug);
	const resultCount = payload?.count ?? reportRows.length;
	const isBir = slug.startsWith("bir-");
	const actions = `<button class="button button--quiet" type="button" data-action="export-csv" ${reportRows.length ? "" : "disabled"}>Export all CSV</button>
		${isBir ? `<button class="button button--quiet" type="button" data-action="export-json">Export JSON</button>` : ""}
		${slug === "bir-backend" ? `<button class="button button--quiet" type="button" data-action="export-dat">Export DAT</button>` : ""}
		<button class="button button--quiet" type="button" data-action="print">Print / PDF</button>`;
	const summary = reportMetrics(payload);
	const primaryTitle = payload?.report || config.title;
	pageSlot(`${heading("Books & reports", config.title, "Filter the report, export the visible data, or print a review copy.", actions)}
		${filterMarkup(config.filters, Object.fromEntries(new URLSearchParams(query)))}
		${summary ? `<div class="metric-grid">${summary}</div>` : ""}
		${card(primaryTitle, `${genericObjectTable(reportRows)}${payload?.count !== undefined ? `<p class="field-hint">Showing ${Math.min(resultCount, reportRows.length)} of ${esc(resultCount)} records.</p>${pager(payload, route)}` : ""}`)}
		${reportExtraTables(payload, reportRows)}
		${payload?.definitions ? card("Report definitions", `<pre>${esc(JSON.stringify(payload.definitions, null, 2))}</pre>`) : ""}
		${payload?.details ? card("Details", `<pre>${esc(JSON.stringify(payload.details, null, 2))}</pre>`) : ""}`);
}

async function renderReceipts() {
	const route = currentRoute();
	const payload = await loadList("reports/receipt-invoices/");
	const entries = recordsFrom(payload);
	pageSlot(`${heading("Source documents", "Receipts & invoices", "View generated documents, attach receipt images, or download a structured copy.",
		'<a class="button" href="#/entries">Record an entry</a>')}
		${card("Receipt and invoice register", `${tableMarkup(entries, [
			{ key: "entry_no", label: "Entry no." },
			{ key: "transaction_date", label: "Date" },
			{ key: "description", label: "Description" },
			{ key: "reference_no", label: "Reference" },
			{ key: "receipt_invoice_image", label: "Image", render: (entry) => entry.receipt_invoice_image ? `<span class="pill">Attached</span>` : `<span class="muted">None</span>` },
		], (entry) => `<div class="table-actions">
			<button class="button button--quiet" type="button" data-action="receipt-detail" data-id="${esc(entry.id)}">Preview</button>
			<button class="button button--quiet" type="button" data-action="receipt-pdf" data-id="${esc(entry.id)}">PDF</button>
			<button class="button button--quiet" type="button" data-action="receipt-xml" data-id="${esc(entry.id)}">XML</button>
			${entry.receipt_invoice_image ? `<button class="button button--quiet" type="button" data-action="receipt-image" data-id="${esc(entry.id)}">Image</button>` : ""}
			<label class="button button--quiet" for="receipt-${esc(entry.id)}">Attach</label>
			<input id="receipt-${esc(entry.id)}" class="sr-only" type="file" accept="image/*" data-receipt-file="${esc(entry.id)}">
			<button class="button button--small" type="button" data-action="upload-receipt" data-id="${esc(entry.id)}">Upload</button>
		</div>`)}${pager(payload, route)}`)}
		<div class="notice">Receipt PDFs and XML files are generated from posted journal data. Review business and buyer details before issuing documents.</div>`);
}

async function renderProfile() {
	const profile = await request("profile/");
	const fields = [
		["business_name", "Business name", "text"],
		["trade_name", "Trade name", "text"],
		["registered_name", "Registered name (BIR COR)", "text"],
		["vat_status", "VAT registration", "select"],
		["tin_branch", "TIN and branch code", "text"],
		["registered_address", "Registered business address", "textarea"],
	];
	const controls = fields.map(([key, label, type]) => `<div class="field"><label for="profile-${key}">${label}</label>${
		type === "select"
			? `<select id="profile-${key}" name="${key}"><option value="NON-VAT REG TIN" ${profile.vat_status === "NON-VAT REG TIN" ? "selected" : ""}>Non-VAT registered</option><option value="VAT REG TIN" ${profile.vat_status === "VAT REG TIN" ? "selected" : ""}>VAT registered</option></select>`
			: type === "textarea"
				? `<textarea id="profile-${key}" name="${key}" rows="4">${esc(profile[key])}</textarea>`
				: `<input id="profile-${key}" name="${key}" value="${esc(profile[key] || "")}">`
		}</div>`).join("");
	pageSlot(`${heading("Settings", "Business profile", "These details are used when preparing receipts, invoices, and tax reports.")}
		<div class="dashboard-grid">
			${card("Registered business details", `<form id="profile-form"><div class="form-grid">${controls}</div><div class="form-actions"><button class="button" type="submit">Save profile</button></div></form>`)}
			${card("Account", `<dl><dt class="muted">Username</dt><dd>${esc(profile.username)}</dd><dt class="muted">Profile created</dt><dd>${esc(profile.created_at || "—")}</dd></dl>
				<p class="field-hint">Authentication uses a token kept in this browser tab. Signing out asks the backend to revoke it.</p>`)}
		</div>`);
}

function complianceTabs(active) {
	const keys = ["companies", "compliance-requirements", "submissions", "tax-filings", "filing-schedules", "documents"];
	return `<nav class="compliance-tabs" aria-label="Compliance records">${keys.map((key) => {
		const route = `/compliance/${key}`;
		const label = key.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
		return `<a href="#${route}" class="${active === key ? "active" : ""}">${esc(label)}</a>`;
	}).join("")}</nav>`;
}

async function renderCompliance(section) {
	const selected = resources[`compliance/${section}`] ? section : "companies";
	const prefix = `${heading("Compliance records", "Compliance", "Track companies, obligations, submissions, and supporting documents.")}${complianceTabs(selected)}`;
	if (selected === "documents") {
		pageSlot(`${prefix}${await renderDocuments()}`);
		return;
	}
	await renderResource(`compliance/${selected}`, prefix);
}

async function renderDocuments() {
	const [payload, companiesPayload] = await Promise.all([
		loadList("compliance/documents/"),
		fetchAll("compliance/companies/"),
	]);
	const docs = recordsFrom(payload);
	const companies = companiesPayload;
	const companyOptions = companies.map((company) => `<option value="${esc(company.id)}">${esc(company.name)} · ${esc(company.tin)}</option>`).join("");
	return `<div class="dashboard-grid">
		${card("Upload a compliance document", `<form id="document-form">
			<div class="field"><label>Company</label><select name="company" required><option value="">Select company…</option>${companyOptions}</select></div>
			<div class="field"><label>Title</label><input name="title" required></div>
			<div class="field"><label>Document</label><input name="document_file" type="file" required></div>
			<div class="field"><label>Status</label><select name="status"><option>FOR_REVIEW</option><option>SUBMITTED</option><option>PENDING</option><option>OVERDUE</option><option>MISSING</option></select></div>
			<div class="field"><label>Tags</label><input name="tags"></div>
			<div class="field"><label>Remarks</label><textarea name="remarks"></textarea></div>
			<button class="button" type="submit">Upload document</button>
		</form>`)}
		${card("Uploaded documents", `${tableMarkup(docs, [
			{ key: "title", label: "Title" },
			{ key: "company", label: "Company ID" },
			{ key: "status", label: "Status" },
			{ key: "uploaded_at", label: "Uploaded" },
			{ key: "file_size", label: "Bytes" },
		], (doc) => `<button class="button button--quiet" type="button" data-action="document-download" data-id="${esc(doc.id)}">Download</button>`)}${pager(payload)}`)}
	</div>`;
}

function downloadCsv(rows, title) {
	if (!rows.length) {
		notify("There are no rows to export.", true);
		return;
	}
	const keys = [...new Set(rows.flatMap((row) => Object.keys(row || {})))].filter((key) => !["lines", "documents"].includes(key));
	const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
	const csv = [keys.map(quote).join(","), ...rows.map((row) => keys.map((key) => quote(typeof row[key] === "object" ? JSON.stringify(row[key]) : row[key])).join(","))].join("\r\n");
	const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(url);
}

async function downloadCompleteReportCsv() {
	const route = currentRoute();
	const slug = route.slice("/reports/".length);
	let rows = [...reportRows];
	let next = reportPayload?.next;
	while (next) {
		const page = await request(next);
		rows.push(...rowsForReport(page, slug));
		next = page.next;
	}
	downloadCsv(rows, reports[slug]?.title || "cas-report");
}

function downloadJson(value, title) {
	const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(url);
}

function downloadBackendDat() {
	const headers = reportPayload?.headers?.map((header) => header.key) || [];
	const rows = reportPayload?.rows || [];
	if (!headers.length) return notify("The BIR back-end report has no exportable columns.", true);
	const quote = (value) => {
		const text = String(value ?? "");
		return /["|\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
	};
	const lines = [headers.join("|"), ...rows.map((row) => headers.map((key) => quote(row[key])).join("|"))];
	const totalRow = Array(headers.length).fill("");
	const netIndex = headers.indexOf("NET_AMOUNT");
	const vatIndex = headers.indexOf("VAT_AMOUNT");
	totalRow[0] = "TOTAL";
	if (netIndex >= 0) totalRow[netIndex] = reportPayload.totalNetAmount;
	if (vatIndex >= 0) totalRow[vatIndex] = reportPayload.totalVatAmount;
	lines.push(totalRow.map(quote).join("|"));
	const blob = new Blob([lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = "bir-backend-sales.dat";
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(url);
}

function openDialog(content) {
	const dialog = document.querySelector("#detail-dialog");
	dialog.querySelector(".dialog-body").innerHTML = content;
	dialog.showModal();
}

async function clickAction(button) {
	const action = button.dataset.action;
	const id = button.dataset.id;
	if (action === "play-demo") {
		const dialog = document.querySelector("#demo-dialog");
		dialog.showModal();
		return;
	}
	if (action === "refresh") return render();
	if (action === "logout") {
		try {
			await request("auth/token/revoke/", { method: "POST" });
			notify("Signed out. Your API token was revoked.");
		} catch (error) {
			if (error.status !== 401) notify(`Signed out locally; server-side token revocation failed: ${error.message}`, true);
		} finally {
			clearToken();
			sessionStorage.removeItem("cas-username");
			window.location.hash = "/login";
			render();
		}
		return;
	}
	if (action === "page") {
		pageUrls[currentRoute()] = button.dataset.pageUrl;
		return render();
	}
	if (action === "add-line") {
		document.querySelector("#line-editor")?.insertAdjacentHTML("beforeend", lineRowMarkup());
		return;
	}
	if (action === "remove-line") {
		const lines = document.querySelectorAll(".line-row");
		if (lines.length <= 2) return notify("A journal entry needs at least two lines.", true);
		button.closest(".line-row").remove();
		return;
	}
	if (action === "edit-record") {
		const record = resourceContext?.records.find((item) => String(item.id) === id);
		if (!record) return;
		const form = document.querySelector("#resource-form");
		form.elements.record_id.value = record.id;
		for (const field of resourceContext.config.fields) {
			if (form.elements[field.key]) form.elements[field.key].value = record[field.key] ?? "";
		}
		form.scrollIntoView({ behavior: "smooth", block: "center" });
		return;
	}
	if (action === "clear-record-form") {
		document.querySelector("#resource-form")?.reset();
		document.querySelector('#resource-form [name="record_id"]').value = "";
		return;
	}
	if (action === "delete-record") {
		if (!window.confirm("Delete this record? This may be blocked if other records depend on it.")) return;
		const endpoint = resourceContext.config.endpoint;
		await request(`${endpoint}${id}/`, { method: "DELETE" });
		notify("Record deleted.");
		pageUrls[currentRoute()] = null;
		return render();
	}
	if (action === "company-dashboard") {
		const details = await request(`compliance/companies/${id}/dashboard/`);
		return openDialog(`<h2>Company compliance dashboard</h2><pre>${esc(JSON.stringify(details, null, 2))}</pre>`);
	}
	if (action === "void-entry") {
		const reason = window.prompt("Reason for voiding this entry (optional):", "");
		if (reason === null) return;
		await request(`journal-entries/${id}/void/`, { method: "POST", data: { void_reason: reason } });
		notify("Journal entry voided.");
		return render();
	}
	if (action === "upload-receipt") {
		const file = document.querySelector(`[data-receipt-file="${CSS.escape(id)}"]`)?.files?.[0];
		if (!file) return notify("Choose an image before uploading.", true);
		const data = new FormData();
		data.append("image", file);
		await request(`journal-entries/${id}/receipt-image/`, { method: "POST", data });
		notify("Receipt image attached.");
		return render();
	}
	if (action === "receipt-pdf") {
		await download(`reports/receipt-invoices/${id}/download/`, `receipt-invoice-${id}.pdf`);
		return;
	}
	if (action === "receipt-xml") {
		await download(`reports/receipt-invoices/${id}/xml/`, `receipt-invoice-${id}.xml`);
		return;
	}
	if (action === "receipt-detail") {
		const detail = await request(`reports/receipt-invoices/${id}/`);
		return openDialog(`<h2>${esc(detail.document_title || "Receipt details")}</h2><pre>${esc(JSON.stringify(detail, null, 2))}</pre>`);
	}
	if (action === "receipt-image") {
		const url = await openProtectedFile(`journal-entries/${id}/receipt-image/`);
		const dialog = document.querySelector("#file-dialog");
		dialog.querySelector("img").src = url;
		dialog.showModal();
		return;
	}
	if (action === "document-download") {
		await download(`compliance/documents/${id}/download/`, `compliance-document-${id}`);
		return;
	}
	if (action === "export-csv") return downloadCompleteReportCsv();
	if (action === "export-json") return downloadJson(reportPayload, reports[currentRoute().slice("/reports/".length)]?.title || "cas-report");
	if (action === "export-dat") return downloadBackendDat();
	if (action === "print") return window.print();
	if (action === "clear-filters") {
		routeQueries[currentRoute()] = "";
		pageUrls[currentRoute()] = null;
		return render();
	}
}

async function submitForm(form) {
	const data = new FormData(form);
	if (form.id === "login-form") {
		const result = await request("auth/token/", { method: "POST", data: Object.fromEntries(data) });
		saveToken(result.token);
		sessionStorage.setItem("cas-username", result.username);
		window.location.hash = "/dashboard";
		return render();
	}
	if (form.id === "signup-form") {
		const result = await request("auth/signup/", { method: "POST", data: Object.fromEntries(data) });
		saveToken(result.token);
		sessionStorage.setItem("cas-username", result.username);
		window.location.hash = "/dashboard";
		return render();
	}
	if (form.id === "profile-form") {
		const values = Object.fromEntries(data);
		await request("profile/", { method: "PATCH", data: values });
		return notify("Business profile saved.");
	}
	if (form.id === "resource-form") {
		const key = form.dataset.resource;
		const config = resources[key];
		const recordId = data.get("record_id");
		const values = {};
		for (const field of config.fields) {
			const value = data.get(field.key);
			if (value === null) continue;
			if (field.type === "boolean") values[field.key] = value === "true";
			else if (field.type === "number") values[field.key] = value === "" ? null : Number(value);
			else values[field.key] = value;
		}
		await request(`${config.endpoint}${recordId ? `${recordId}/` : ""}`, {
			method: recordId ? "PUT" : "POST",
			data: values,
		});
		notify(recordId ? "Record updated." : "Record created.");
		pageUrls[currentRoute()] = null;
		return render();
	}
	if (form.id === "journal-form") {
		const lines = [...form.querySelectorAll(".line-row")].map((line) => ({
			account: Number(line.querySelector('[name="account"]').value),
			particulars: line.querySelector('[name="particulars"]').value,
			debit_amount: Number(line.querySelector('[name="debit_amount"]').value || 0).toFixed(2),
			credit_amount: Number(line.querySelector('[name="credit_amount"]').value || 0).toFixed(2),
			tax_code: line.querySelector('[name="tax_code"]').value ? Number(line.querySelector('[name="tax_code"]').value) : null,
		}));
		const values = Object.fromEntries(["book_type", "period_id", "transaction_date", "reference_no", "description"].map((key) => [key, data.get(key)]));
		values.period_id = Number(values.period_id);
		values.line_items = lines;
		const result = await request("journal-entries/", { method: "POST", data: values });
		const image = data.get("receipt_image");
		if (image?.size) {
			const upload = new FormData();
			upload.append("image", image);
			try {
				await request(`journal-entries/${result.id}/receipt-image/`, { method: "POST", data: upload });
			} catch (error) {
				pageUrls[currentRoute()] = null;
				await render();
				notify(`Entry ${result.entry_no} posted, but its receipt image failed to upload: ${error.message}`, true);
				return;
			}
		}
		notify(`Entry ${result.entry_no} posted.`);
		pageUrls[currentRoute()] = null;
		return render();
	}
	if (form.id === "narrative-form") {
		const result = await request("ai/journal-entries/", { method: "POST", data: { transaction_text: data.get("transaction_text") } });
		notify(result.message || `Entry ${result.entry?.entry_no || ""} created.`);
		pageUrls[currentRoute()] = null;
		return render();
	}
	if (form.id === "report-filter") {
		const params = new URLSearchParams();
		for (const [key, value] of data.entries()) if (String(value).trim()) params.set(key, value);
		routeQueries[currentRoute()] = params.size ? `?${params}` : "";
		pageUrls[currentRoute()] = null;
		return render();
	}
	if (form.id === "document-form") {
		const upload = new FormData(form);
		await request("compliance/documents/", { method: "POST", data: upload });
		notify("Compliance document uploaded.");
		pageUrls[currentRoute()] = null;
		return render();
	}
}

root.addEventListener("click", async (event) => {
	const scrollLink = event.target.closest("[data-scroll]");
	if (scrollLink) {
		event.preventDefault();
		document.getElementById(scrollLink.dataset.scroll)?.scrollIntoView({ behavior: "smooth", block: "start" });
		return;
	}
	const authRoute = event.target.closest("[data-auth-route]");
	if (authRoute) {
		window.location.hash = authRoute.dataset.authRoute;
		return renderAuth();
	}
	const button = event.target.closest("[data-action]");
	if (!button) return;
	try {
		await clickAction(button);
	} catch (error) {
		handleError(error);
	}
});

root.addEventListener("submit", async (event) => {
	const form = event.target.closest("form");
	if (!form || form.method === "dialog") return;
	event.preventDefault();
	try {
		await submitForm(form);
	} catch (error) {
		if (form.id === "login-form" || form.id === "signup-form") {
			const notice = document.querySelector("#auth-error");
			if (notice) {
				notice.hidden = false;
				notice.textContent = error.message;
			}
		} else {
			handleError(error);
		}
	}
});

root.addEventListener("input", (event) => {
	const input = event.target.closest("#auth-username");
	if (!input || currentRoute() !== "/signup") return;
	window.clearTimeout(usernameTimer);
	const username = input.value.trim();
	const status = document.querySelector("#username-status");
	if (!username) {
		status.textContent = "";
		return;
	}
	usernameTimer = window.setTimeout(async () => {
		try {
			const result = await request(`auth/check-username/?username=${encodeURIComponent(username)}`);
			status.textContent = result.exists ? "This username is already taken." : "Username is available.";
			status.style.color = result.exists ? "var(--danger)" : "var(--fern)";
		} catch (error) {
			status.textContent = `Username check unavailable: ${error.message}`;
		}
	}, 250);
});

window.addEventListener("hashchange", render);
render();
