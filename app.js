import { clearToken, download, getToken, openProtectedFile, request, saveToken } from "./api.js";

const root = document.querySelector("#app");
const pageUrls = {};
const routeQueries = {};
let resourceContext = null;
let reportRows = [];
let reportPayload = null;
let masterData = { accounts: [], periods: [], taxCodes: [], withholdingTaxCodes: [], partners: [], inventoryItems: [] };
let usernameTimer;
let signupHumanAnswer = null;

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
			{ route: "/withholding-tax-codes", title: "CWT ATC codes", glyph: "30" },
			{ route: "/business-partners", title: "Customers & suppliers", glyph: "27" },
			{ route: "/inventory-items", title: "Inventory items", glyph: "28" },
			{ route: "/financial-statement-notes", title: "Statement notes", glyph: "29" },
		],
	},
	{
		label: "Reports",
		links: [
			{ route: "/reports/journal", title: "Journal report", glyph: "07" },
			{ route: "/reports/cash-receipts", title: "Cash Receipts Book", glyph: "33" },
			{ route: "/reports/sales-journal", title: "Sales journal", glyph: "08" },
			{ route: "/reports/purchases-journal", title: "Purchases journal", glyph: "09" },
			{ route: "/reports/inventory-book", title: "Inventory book", glyph: "10" },
			{ route: "/reports/audit-trail", title: "Audit trail", glyph: "11" },
			{ route: "/reports/tax-summary", title: "Tax summary", glyph: "12" },
			{ route: "/reports/withholding-2307", title: "BIR Form 2307", glyph: "31" },
			{ route: "/reports/withholding-2306", title: "BIR Form 2306", glyph: "32" },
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
			{ key: "balance_classification", label: "Current / non-current", type: "select", choices: ["CURRENT", "NONCURRENT", "UNCLASSIFIED"], default: "UNCLASSIFIED" },
			{ key: "financial_category", label: "Income statement category", type: "select", choices: ["OPERATING", "INVESTING", "FINANCING", "INCOME_TAX", "DISCONTINUED", "OTHER_COMPREHENSIVE", "UNCLASSIFIED"], default: "UNCLASSIFIED" },
			{ key: "cash_flow_category", label: "Cash-flow category", type: "select", choices: ["OPERATING", "INVESTING", "FINANCING", "UNCLASSIFIED"], default: "UNCLASSIFIED" },
			{ key: "is_cash_equivalent", label: "Cash or cash equivalent", type: "boolean", default: false },
			{ key: "is_active", label: "Active", type: "boolean", default: true },
		],
		columns: ["code", "name", "account_type", "balance_classification", "financial_category", "cash_flow_category", "is_cash_equivalent", "is_active"],
	},
	periods: {
		title: "Accounting periods",
		description: "Generate twelve monthly periods for a fiscal year, then lock or unlock periods manually after review.",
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
			{ key: "classification", label: "Tax treatment", type: "select", choices: ["VATABLE", "ZERO_RATED", "EXEMPT", "WITHHOLDING", "OTHER"], default: "OTHER" },
			{ key: "posting_account", label: "Posting GL account", type: "relation" },
			{ key: "atc_code", label: "ATC code" },
			{ key: "withholding_category", label: "Withholding category", type: "select", choices: ["", "EWHT", "FWHT", "WVAT"], default: "" },
		],
		columns: ["code", "description", "rate", "is_withholding", "classification", "posting_account", "atc_code", "withholding_category"],
	},
	"withholding-tax-codes": {
		title: "CWT ATC codes",
		description: "Maintain the applicable ATC, income-payment classification, and rate. Rates are configured by your accountant; none are assumed by the system.",
		endpoint: "withholding-tax-codes/",
		fields: [
			{ key: "atc_code", label: "ATC code", required: true },
			{ key: "income_payment_classification", label: "Income-payment classification", required: true },
			{ key: "description", label: "Description", required: true },
			{ key: "rate", label: "Rate (%)", type: "number", step: "0.01", required: true },
			{ key: "is_active", label: "Active", type: "boolean", default: true },
			{ key: "withholding_category", label: "Withholding category", type: "select", choices: ["EWHT", "FWHT", "WVAT"], default: "EWHT" },
		],
		columns: ["atc_code", "income_payment_classification", "description", "rate", "withholding_category", "is_active"],
	},
	"business-partners": {
		title: "Customers & suppliers",
		description: "Maintain customer and supplier identities, TINs, and contact details for credit journals and tax schedules.",
		endpoint: "business-partners/",
		fields: [
			{ key: "code", label: "Partner code", required: true },
			{ key: "name", label: "Registered name", required: true },
			{ key: "partner_type", label: "Role", type: "select", choices: ["CUSTOMER", "SUPPLIER", "BOTH"], required: true },
			{ key: "tin", label: "TIN" },
			{ key: "tin_branch", label: "TIN branch code", default: "00000" },
			{ key: "address", label: "Address", type: "textarea" },
			{ key: "email", label: "Email", type: "email" },
			{ key: "phone", label: "Phone" },
			{ key: "is_withholding_agent", label: "Buyer is a withholding agent", type: "boolean", default: false },
			{ key: "is_active", label: "Active", type: "boolean", default: true },
		],
		columns: ["code", "name", "partner_type", "tin", "tin_branch", "email", "is_withholding_agent", "is_active"],
	},
	"inventory-items": {
		title: "Inventory items",
		description: "Set up stock items and their inventory control and cost-of-sales accounts. Movements require an explicit specific unit cost.",
		endpoint: "inventory-items/",
		fields: [
			{ key: "code", label: "Item code", required: true },
			{ key: "name", label: "Item name", required: true },
			{ key: "unit_of_measure", label: "Unit of measure", required: true, default: "unit" },
			{ key: "inventory_account", label: "Inventory asset account", type: "relation", required: true },
			{ key: "cost_of_sales_account", label: "Cost-of-sales account", type: "relation" },
			{ key: "is_active", label: "Active", type: "boolean", default: true },
		],
		columns: ["code", "name", "unit_of_measure", "inventory_account_code", "cost_of_sales_account_code", "is_active"],
	},
	"financial-statement-notes": {
		title: "Financial statement notes",
		description: "Add numbered disclosures that accompany the system-generated statement schedules for a fiscal year.",
		endpoint: "financial-statement-notes/",
		fields: [
			{ key: "fiscal_year", label: "Fiscal year start", type: "number", required: true },
			{ key: "note_number", label: "Note number", type: "number", required: true },
			{ key: "title", label: "Title", required: true },
			{ key: "content", label: "Disclosure", type: "textarea", required: true },
		],
		columns: ["fiscal_year", "note_number", "title", "updated_at"],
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
	"cash-receipts": { title: "Cash Receipts Book", endpoint: "reports/cash-receipts-book/", filters: ["start_date", "end_date", "search"] },
	"sales-journal": { title: "Sales journal", endpoint: "reports/sales-journal/", filters: ["start_date", "end_date", "search"] },
	"purchases-journal": { title: "Purchases journal", endpoint: "reports/purchases-journal/", filters: ["start_date", "end_date", "search"] },
	"inventory-book": { title: "Inventory book", endpoint: "reports/inventory-book/", filters: ["start_date", "end_date", "account_id", "item_id", "search"] },
	"audit-trail": { title: "Audit trail", endpoint: "reports/audit-trail/", filters: ["start_date", "end_date", "search"] },
	"tax-summary": { title: "Tax summary", endpoint: "reports/tax-summary/", filters: ["start_date", "end_date", "tax_code", "search"] },
	"withholding-2307": { title: "BIR Form 2307", endpoint: "reports/withholding-certificates/2307/", filters: ["start_date", "end_date"] },
	"withholding-2306": { title: "BIR Form 2306", endpoint: "reports/withholding-certificates/2306/", filters: ["start_date", "end_date"] },
	ledger: { title: "General ledger", endpoint: "reports/ledger/", filters: ["account_id", "start_date", "end_date", "account_type", "search"] },
	"trial-balance": { title: "Trial balance", endpoint: "reports/trial-balance/", filters: ["as_of", "account_type", "search"] },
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
	account_id: "Account",
	account_type: "Account type",
	tax_code: "Tax code",
	period_id: "Period ID",
	report_year: "Report year",
	as_of: "As of date",
	year: "Taxable year",
	item_id: "Inventory item",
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

function defaultReportDateRange() {
	const year = new Date().getFullYear();
	return {
		start_date: `${year}-01-01`,
		end_date: `${year + 1}-01-01`,
	};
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
	if (route === "/contact") {
		renderContact();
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
	const casReports = [
		["Journal report", "Chronological record of adjustments, corrections, and non-routine entries."],
		["Sales journal", "Credit sales, output VAT, and customer receivables."],
		["Purchases journal", "Credit purchases, input VAT, and supplier payables."],
		["Inventory book", "Stock on hand in units and peso value."],
		["Audit trail", "Tamper-evident log of entries, edits, and deletions."],
		["Tax summary", "VAT and withholding summaries for filing preparation and review."],
		["General ledger", "Transactions summarized by account."],
		["Trial balance", "Debit and credit balances at a point in time."],
		["Financial statements", "PFRS-aligned financial position, comprehensive income, changes in equity, cash flows, and notes."],
		["Generated reports", "BIR-ready report outputs with headers, line summaries, and detailed line items."],
	];
	const birFeatures = [
		{
			group: "Books of accounts",
			title: "GJ, GL, CR, CD, SJ, and PJ",
			description: "General Journal (GJ), General Ledger (GL), Cash Receipts (CR), Cash Disbursements (CD), Sales Journal (SJ), and Purchases Journal (PJ).",
			tags: ["CAS"],
		},
		{
			group: "Accounting periods",
			title: "Periods with clear controls",
			description: "Calendar or fiscal years, monthly periods, posting-period locks, and prior-period locks.",
			tags: ["CAS"],
		},
		{
			group: "VAT and CWT",
			title: "Tax flows mapped to your setup",
			description: "Separate output and input VAT; net-of-VAT CWT basis, a separate “Less: CWT” invoice line, and CWT Receivable/Payable control accounts.",
			tags: ["CAS", "VAT", "CWT"],
		},
		{
			group: "Forms 2306 and 2307",
			title: "Withholding records and support",
			description: "ATC-tagged codes, payor-issued 2307s, received-2307 register and activity trail, and 2306 final-tax certificates.",
			tags: ["2306", "2307"],
		},
		{
			group: "Tax summaries",
			title: "SLSP and SAWT-ready records",
			description: "Tax summaries structured to support Summary Lists of Sales and Purchases (SLSP) and SAWT preparation.",
			tags: ["CAS"],
		},
		{
			group: "EIS / e-invoicing",
			title: "Structured invoice data",
			description: "Electronic invoice and receipt generation with EIS-ready design; live connectivity depends on the configured integration.",
			tags: ["EIS"],
		},
		{
			group: "Audit trail and reports",
			title: "Traceable reporting",
			description: "Tamper-evident activity-log design and BIR-format report outputs, reviewed against each deployment’s requirements.",
			tags: ["CAS"],
		},
		{
			group: "CAS registration support",
			title: "Registration-ready materials",
			description: "PTU/ACKN-ready report formats and documentation support; registration and acceptance are determined by the BIR.",
			tags: ["CAS"],
		},
	];
	root.innerHTML = `<main class="landing">
		<header class="landing-header" id="top">
			<a href="#/" class="landing-brand" aria-label="CAS home">
				<span class="brand-image-frame"><img class="brand-logo" src="./assets/cas-play-mark.png" alt=""></span>
				<span><strong>CAS Advance</strong><small>Accounting, made clearer</small></span>
			</a>
			<nav class="landing-nav" aria-label="Main navigation">
				<a href="#why-private" data-scroll="why-private">Why private</a>
				<a href="#capabilities" data-scroll="capabilities">What you get</a>
				<a href="#story" data-scroll="story">How it works</a>
				<a href="#contact" data-scroll="contact">Contact</a>
			</nav>
			<div class="landing-header-actions">
				<a class="button button--quiet landing-header-action" href="#contact" data-scroll="contact">Discuss your build</a>
				<a class="button landing-header-account" href="#/login">Test demo now</a>
			</div>
		</header>

		<section class="landing-hero">
			<div class="landing-hero-copy">
				<p class="eyebrow"><span class="eyebrow-dot"></span> Built in-house · made for your business</p>
				<p class="landing-credit">Research and development by <strong>Internetwork Quant Probability Information Technology</strong></p>
				<h1>Your books.<br>Your rules.<br><em>Your own accounting system.</em></h1>
				<p class="landing-lede">CAS Advance is our working in-house build. Fund us to develop your own private computerized accounting system — tailored to your workflows, reports, and BIR-ready CAS/EIS requirements.</p>
				<div class="landing-actions">
					<a class="button landing-primary" href="#contact" data-scroll="contact">Fund your private CAS with us <span aria-hidden="true">→</span></a>
					<a class="button landing-secondary" href="#capabilities" data-scroll="capabilities">Explore CAS Advance <span aria-hidden="true">↓</span></a>
				</div>
				<div class="landing-proof-chips" aria-label="Build principles">
					<span>Private deployment</span><span>Tailored workflow</span><span>BIR-ready foundations</span>
				</div>
			</div>
			<div class="ledger-scene" role="img" aria-label="Illustration of a supplier invoice with CWT withheld, recorded in the CAS journal and marked BIR accepted">
				<div class="scene-orbit scene-orbit--one"></div>
				<div class="scene-orbit scene-orbit--two"></div>
				<div class="receipt-slip">
					<div class="receipt-head"><span>SUPPLIER COPY</span><span>NO. 0184</span></div>
					<div class="receipt-rule"></div>
					<strong>Professional services</strong>
					<div class="receipt-line"><span>Service fee</span><span>₱5,000.00</span></div>
					<div class="receipt-line"><span>Less: CWT</span><span>(₱250.00)</span></div>
					<div class="receipt-total"><span>NET PAYABLE</span><strong>₱4,750.00</strong></div>
					<small class="receipt-note">Illustrative only · actual CWT follows the applicable ATC.</small>
					<div class="receipt-stamp">BIR<br>ACCEPTED</div>
				</div>
				<div class="ledger-card">
					<div class="ledger-card-top"><span>CAS <i>·</i> JOURNAL</span><span class="ledger-approval-stamp">BIR APPROVED</span></div>
					<p class="ledger-date">TODAY’S ENTRY <span>GJ-2026-0184</span></p>
					<h2>Tax-deductible business expense</h2>
					<div class="ledger-mini-row"><span>Deductible service expense</span><strong>₱5,000.00</strong></div>
					<div class="ledger-mini-row"><span>CWT payable</span><strong>₱250.00</strong></div>
					<div class="ledger-mini-row"><span>Accounts payable</span><strong>₱4,750.00</strong></div>
					<div class="ledger-balance"><span>Entry check</span><strong><span>✓</span> Debits and credits balance</strong></div>
				</div>
				<p class="scene-caption">A supplier payment with withholding recorded in the journal.</p>
			</div>
		</section>



		<section class="story-section" id="story" aria-labelledby="story-title">
			<div class="story-intro">
				<p class="eyebrow">A considered build, from first brief to handover</p>
				<h2 id="story-title">From brief to private system.</h2>
				<p>We map how your team works, shape the right scope, then build and test your system around real business scenarios.</p>
				<p class="story-report-note">That working flow is the baseline. Your build adapts it to your business.</p>
			</div>
			<div class="story-steps">
				<div class="story-video-panel" id="demo-video">
					<video controls playsinline preload="metadata" aria-label="Ana’s CAS accounting demo">
						<source src="./assets/ana-cas-demo.mp4" type="video/mp4">
						Your browser does not support video playback. <a href="./assets/ana-cas-demo.mp4">Open the demo video.</a>
					</video>
					<p>See how a transaction is recorded, supported, and reviewed in CAS Advance.</p>
				</div>			
				<article class="story-step"><span class="story-step-marker">01</span><span class="story-step-time">DISCOVERY</span><h3>Map how you work</h3><p>Review your entities, COA, books, VAT/CWT flow, approval rules, and reporting needs.</p></article>
				<article class="story-step"><span class="story-step-marker">02</span><span class="story-step-time">BLUEPRINT &amp; SCOPE</span><h3>Set the build plan</h3><p>Define modules, data migration, access roles, and BIR-ready requirements.</p></article>
				<article class="story-step"><span class="story-step-marker">03</span><span class="story-step-time">BUILD</span><h3>Develop and test</h3><p>Build your private CAS on a proven foundation and test it with real scenarios.</p></article>
				<article class="story-step"><span class="story-step-marker">04</span><span class="story-step-time">LAUNCH &amp; HANDOVER</span><h3>Put it in your team’s hands</h3><p>Migrate data, train your team, and support registration and ongoing changes.</p></article>

			</div>
		</section>
		<section class="landing-contact" id="contact" aria-labelledby="contact-title">
			<div class="contact-shell">
				<aside class="contact-aside">
					<p class="eyebrow"><span class="eyebrow-dot"></span> Start a build conversation</p>
					<h2 id="contact-title">Tell us about<br><em>your private CAS.</em></h2>
					<p>Share what your team needs to record, control, and report. We’ll discuss what fits the CAS Advance foundation and what needs a custom build.</p>
					<div class="contact-aside-rule"></div>
					<dl class="contact-details">
						<div><dt>Best for</dt><dd>Private CAS scope, workflows, and reporting needs</dd></div>
						<div><dt>Helpful to include</dt><dd>Company size, current tools, VAT status, modules, and timeline</dd></div>
					</dl>
				</aside>

				<div class="contact-main">
					<div class="contact-card">
						<div class="contact-card-head">
							<div><p class="eyebrow">Tell us about the build</p><h2>What does your team need?</h2></div>
							<span class="contact-mark" aria-hidden="true">CAS</span>
						</div>
						<div class="notice notice--success" id="contact-success" role="status" hidden></div>
						<div class="notice notice--error" id="contact-error" role="alert" hidden></div>
						<form id="contact-form">
							<div class="contact-form-grid">
								<div class="field">
									<label for="contact-name">Name</label>
									<input id="contact-name" name="name" autocomplete="name" required maxlength="120">
								</div>
								<div class="field">
									<label for="contact-email">Email address</label>
									<input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="254">
								</div>
								<div class="field">
									<label for="contact-phone">Phone <span>(optional)</span></label>
									<input id="contact-phone" name="phone" type="tel" autocomplete="tel" maxlength="40">
								</div>
								<div class="field">
									<label for="contact-subject">Subject</label>
									<select id="contact-subject" name="subject" required>
										<option value="">Choose a topic</option>
										<option value="Private CAS build">Private CAS build</option>
										<option value="General inquiry">General inquiry</option>
										<option value="Account setup">Account setup</option>
										<option value="Journal entries">Journal entries</option>
										<option value="Reports and financial statements">Reports and financial statements</option>
										<option value="Compliance and filing">Compliance and filing</option>
										<option value="Technical support">Technical support</option>
									</select>
								</div>
							</div>
							<div class="field">
								<label for="contact-message">Message</label>
								<textarea id="contact-message" name="message" required maxlength="5000" placeholder="What should your system record, control, and report? You can also share your current tools, VAT status, must-have modules, timeline, or budget range."></textarea>
								<p class="field-hint"><span id="contact-message-count">0</span>/5000 characters</p>
							</div>
							<div class="contact-consent">
								<input id="contact-consent" name="consent" type="checkbox" required>
								<label for="contact-consent">I agree to have CAS use this information to respond to my inquiry.</label>
							</div>
							<div class="contact-actions">
								<button class="button contact-submit" type="submit">Send inquiry <span aria-hidden="true">→</span></button>
								<a class="contact-back" href="#top" data-scroll="top">Back to top</a>
							</div>
						</form>
					</div>
				</div>
			</div>
		</section>

		<section class="landing-section private-section" id="why-private" aria-labelledby="private-title">
			<div class="landing-section-inner">
				<div class="landing-section-heading landing-section-heading--stacked">
					<p class="eyebrow">A system that fits your operation</p>
					<h2 id="private-title">Why build your own private system?</h2>
					<p>Off-the-shelf tools force your process into their template. A private system is built around your entity structure, approval flow, chart of accounts, and reporting needs.</p>
				</div>
				<div class="landing-card-grid private-grid">
					<article class="landing-card"><span class="landing-card-index">01</span>
						<h3>Your workflow, not a template</h3><p>Custom approvals, roles, fields, and transaction flow.</p>
					</article>
					<article class="landing-card"><span class="landing-card-index">02</span>
						<h3>Private by design</h3><p>Built for your business, not shared multi-tenant defaults.</p>
					</article>
					<article class="landing-card"><span class="landing-card-index">03</span>
						<h3>Built on a working core</h3><p>CAS Advance demonstrates journals, ledgers, VAT/CWT, periods, audit trail, and reports.</p>
					</article>
					<article class="landing-card"><span class="landing-card-index">04</span>
						<h3>Fund a real asset</h3><p>Invest in a system your team can own and evolve, not just another subscription.</p>
					</article>
				</div>
			</div>
		</section>

		<section class="landing-section reports-section" id="capabilities" aria-labelledby="reports-title">
			<div class="landing-section-inner">
				<div class="landing-section-heading landing-section-heading--stacked">
					<p class="eyebrow">Built on CAS Advance</p>
					<h2 id="reports-title">Complete CAS capabilities, already proven in CAS Advance</h2>
					<p>Your private build can start from the CAS Advance foundation and adapt the parts you need.</p>
				</div>
				<div class="landing-card-grid capability-grid">
					${casReports.map(([title, description], index) => `<article class="landing-card report-card">
						<span class="landing-card-index">${String(index + 1).padStart(2, "0")}</span>
						<h3>${title}</h3>
						<p>${description}</p>
					</article>`).join("")}
				</div>
			</div>
		</section>

		<section class="landing-section bir-section" id="bir-ready" aria-labelledby="bir-title">
			<div class="landing-section-inner">
				<div class="landing-section-heading landing-section-heading--stacked">
					<div class="bir-heading-line">
						<p class="eyebrow">Philippine books · invoicing workflows</p>
						<span class="landing-badge">BIR-ready by design</span>
					</div>
					<h2 id="bir-title">BIR-ready CAS and EIS foundations</h2>
					<p>Built around Philippine books-of-accounts and invoicing rules, so your private system starts compliance-aware.</p>
				</div>
				<div class="landing-card-grid bir-grid">
					${birFeatures.map((feature) => `<article class="landing-card bir-card">
						<div class="landing-card-meta"><span>${feature.group}</span><div class="landing-tags">${feature.tags.map((tag) => `<span>${tag}</span>`).join("")}</div></div>
						<h3>${feature.title}</h3>
						<p>${feature.description}</p>
					</article>`).join("")}
				</div>
				<p class="landing-verification-note">Final BIR registration, PTU, ACKN, or EIS compliance depends on the taxpayer’s configuration, registration status, and applicable BIR requirements.</p>
			</div>
		</section>

		<section class="landing-section audience-section" aria-labelledby="audience-title">
			<div class="landing-section-inner">
				<div class="landing-section-heading landing-section-heading--stacked">
					<p class="eyebrow">Made for teams with a particular way of working</p>
					<h2 id="audience-title">Who this is for</h2>
				</div>
				<div class="landing-card-grid audience-grid">
					<article class="landing-card"><h3>Growing businesses</h3><p>Outgrowing spreadsheets or rigid SaaS tools.</p></article>
					<article class="landing-card"><h3>Groups and multi-entity operations</h3><p>Needing custom controls across companies and teams.</p></article>
					<article class="landing-card"><h3>Accounting firms and CFO teams</h3><p>Looking for a private, client-ready system.</p></article>
				</div>
				<p class="audience-note">Need a standard CAS quickly? We can start from CAS Advance. Need a tailored private system? We scope a build.</p>
			</div>
		</section>

		<section class="landing-close">
			<div class="close-ornament" aria-hidden="true">CAS</div>
			<p class="eyebrow">Built around your operation</p>
			<h2>Fund a system that fits<br>your business.</h2>
			<p>Tell us what your team needs to record, control, and report. We will tell you what can be built from CAS Advance and what needs custom work.</p>
			<a class="button landing-primary" href="#contact" data-scroll="contact">Start scoping your build <span aria-hidden="true">→</span></a>
			<small>CAS supports bookkeeping and filing preparation; confirm filing requirements with your accountant. Final registration depends on the taxpayer’s setup.</small>
		</section>

		<footer class="landing-footer">
			<a href="#/" class="landing-brand" aria-label="CAS home"><span class="brand-image-frame"><img class="brand-logo" src="./assets/cas-play-mark.png" alt=""></span><span><strong>CAS Advance</strong><small>Accounting, made clearer</small></span></a>
			<p>CAS Advance is our in-house build. We also develop private, tailored computerized accounting systems.</p>
			<p>Research and development by Internetwork Quant Probability Information Technology.</p>
			<a href="${hasSession ? "#/dashboard" : "#/login"}">${hasSession ? "Open workspace" : "Sign in"} <span aria-hidden="true">↗</span></a>
		</footer>
	</main>`;


	const message = root.querySelector("#contact-message");
	message?.addEventListener("input", () => {
		root.querySelector("#contact-message-count").textContent = String(message.value.length);
	});
}

function renderContact() {
	renderLanding();
	document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderAuth() {
	const signup = currentRoute() === "/signup";
	const humanCheck = signup
		? { first: Math.floor(Math.random() * 8) + 2, second: Math.floor(Math.random() * 8) + 2 }
		: null;
	signupHumanAnswer = humanCheck ? humanCheck.first + humanCheck.second : null;
	root.innerHTML = `<main class="auth-screen">
		<section class="auth-panel">
			<div class="brand-lockup" style="padding:0;border:0">
				<span class="brand-image-frame"><img class="brand-logo" src="./assets/cas-play-mark.png" alt=""></span><span><span class="brand-name">CAS Advace</span><span class="brand-caption">Accounting ledger</span></span>
			</div>
			<div>
				<p class="eyebrow">Books with a clear trail</p>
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
						<div class="field"><label for="auth-confirm">Confirm password</label><input id="auth-confirm" type="password" name="password2" autocomplete="new-password" required></div>
						<div class="field human-check">
							<label for="auth-human-answer">Human check: what is ${humanCheck.first} + ${humanCheck.second}?</label>
							<input id="auth-human-answer" name="human_verification" type="number" inputmode="numeric" min="0" step="1" autocomplete="off" aria-describedby="signup-human-hint signup-human-error" required>
							<p class="field-hint" id="signup-human-hint">Enter the sum to create your account.</p>
							<p class="field-hint human-check-error" id="signup-human-error" role="alert" hidden>Please check your answer and try again.</p>
						</div>`
						: `<div class="field"><label for="auth-username">Username</label><input id="auth-username" name="username" autocomplete="username" value="casadvance-demo" required></div>
						<div class="field"><label for="auth-password">Password</label><input id="auth-password" type="password" name="password" autocomplete="current-password" value="Prototype$Ledger!2027" required></div>`}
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
	if (field.type === "select" || field.type === "relation") {
		const options = field.options || (field.choices || []).map((choice) => ({ value: choice, label: choice.replaceAll("_", " ") }));
		return `<select id="${esc(id)}" name="${esc(field.key)}" ${required}><option value="">Select…</option>${options.map((option) => `<option value="${esc(option.value)}" ${String(current) === String(option.value) ? "selected" : ""}>${esc(option.label)}</option>`).join("")}</select>`;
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
	if (key === "is_locked" || key === "is_active" || key === "is_withholding" || key === "is_cash_equivalent") {
		return `<span class="pill ${value ? "pill--danger" : ""}">${value ? "Yes" : "No"}</span>`;
	}
	return esc(formatValue(value));
}

async function renderResource(key, prefix = "") {
	let config = resources[key];
	const route = currentRoute();
	const payload = await loadList(config.endpoint);
	const records = recordsFrom(payload);
	if (key === "tax-codes") {
		const accounts = await fetchAll("accounts/");
		config = {
			...config,
			fields: config.fields.map((field) => field.type === "relation" ? {
				...field,
				options: accounts.filter((account) => account.is_active).map((account) => ({
					value: account.id,
					label: `${account.code} · ${account.name}`,
				})),
			} : field),
		};
	}
	if (key === "inventory-items") {
		const accounts = await fetchAll("accounts/");
		config = {
			...config,
			fields: config.fields.map((field) => field.type === "relation" ? {
				...field,
				options: accounts.filter((account) => account.is_active && (field.key !== "inventory_account" || account.account_type === "ASSET") && (field.key !== "cost_of_sales_account" || account.account_type === "EXPENSE"))
					.map((account) => ({ value: account.id, label: `${account.code} · ${account.name}` })),
			} : field),
		};
	}
	resourceContext = { key, config, records };
	const columns = config.columns.map((column) => ({ key: column, label: column.replaceAll("_", " "), render: (row) => recordDisplay(row, column) }));
	const actions = (row) => `<div class="table-actions">
		<button class="button button--quiet" type="button" data-action="edit-record" data-id="${esc(row.id)}">Edit</button>
		<button class="button button--danger" type="button" data-action="delete-record" data-id="${esc(row.id)}">Delete</button>
		${key === "compliance/companies" ? `<button class="button button--quiet" type="button" data-action="company-dashboard" data-id="${esc(row.id)}">Dashboard</button>` : ""}
	</div>`;
	const formTitle = key === "accounts" ? "Account details" : "Add or update a record";
	pageSlot(`${prefix}${heading("Records & controls", config.title, config.description)}
		${key === "periods" ? `<form id="generate-fiscal-year-form" class="filter-row"><div><label for="generate-fiscal-year">Fiscal year start</label><input id="generate-fiscal-year" name="year" type="number" min="2000" max="9999" value="${new Date().getFullYear()}" required></div><div class="toolbar"><button class="button button--small" type="submit">Generate 12 monthly periods</button></div><p class="field-hint">Uses the fiscal-year start month in Business profile. Existing periods and manual lock states are preserved.</p></form>` : ""}
		<div class="dashboard-grid">
		${card("Record list", `<div class="table-wrap">${tableMarkup(records, columns, actions)}</div>${pager(payload, route)}`)}
			${card(formTitle, `<form id="resource-form" data-resource="${esc(key)}">
				<input type="hidden" name="record_id">
				<div class="form-grid${key === "accounts" ? " account-form-grid" : ""}">${formFields(config)}</div>
				<div class="form-actions"><button class="button" type="submit">${key === "accounts" ? "Save account" : "Save record"}</button><button class="button button--quiet" type="button" data-action="clear-record-form">Clear</button></div>
			</form>`)}
			
		</div>`);
}

function bookOptions(selected = "") {
	const types = [["GJ", "General journal"], ["GL", "General ledger"], ["CR", "Cash receipts"], ["CD", "Cash disbursements"], ["SJ", "Sales journal"], ["PJ", "Purchases journal"]];
	return types.map(([value, label]) => `<option value="${value}" ${selected === value ? "selected" : ""}>${label}</option>`).join("");
}

function updateBookPartyFields(form) {
	if (!form) return;
	const bookType = form.querySelector('[name="book_type"]')?.value;
	const settlementField = form.querySelector("[data-settlement-field]");
	const customerField = form.querySelector("[data-customer-field]");
	const supplierField = form.querySelector("[data-supplier-field]");
	const cwtFields = form.querySelectorAll("[data-cwt-fields]");
	const settlement = form.querySelector('[name="settlement_type"]');
	const customer = form.querySelector('[name="customer_id"]');
	const supplier = form.querySelector('[name="supplier_id"]');
	const isSales = bookType === "SJ";
	const isPurchases = bookType === "PJ";
	const wasSpecialBook = ["SJ", "PJ"].includes(form.dataset.lastBookType);
	if ((isSales || isPurchases) && !wasSpecialBook && !settlement.value) {
		settlement.value = "CREDIT";
	}
	form.dataset.lastBookType = bookType;
	settlementField.hidden = !(isSales || isPurchases);
	customerField.hidden = !isSales;
	supplierField.hidden = !isPurchases;
	settlement.required = isSales || isPurchases;
	customer.required = isSales && settlement.value === "CREDIT";
	supplier.required = isPurchases && settlement.value === "CREDIT";
	const showCwtFields = (isSales || isPurchases) && settlement.value === "CREDIT";
	cwtFields.forEach((field) => { field.hidden = !showCwtFields; });
	if (!showCwtFields) {
		form.querySelector('[name="withholding_tax_code_id"]').value = "";
		form.querySelector('[name="cwt_tax_base"]').value = "0.00";
	}
	if (!isSales && !isPurchases) {
		settlement.value = "";
	}
	if (!isSales) customer.value = "";
	if (!isPurchases) supplier.value = "";
}

function lineRowMarkup() {
	const accounts = masterData.accounts.filter((account) => account.is_active).map((account) => `<option value="${esc(account.id)}">${esc(account.code)} · ${esc(account.name)}</option>`).join("");
	const taxes = masterData.taxCodes.map((tax) => `<option value="${esc(tax.id)}">${esc(tax.code)} · ${esc(tax.rate)}%</option>`).join("");
	const items = masterData.inventoryItems.filter((item) => item.is_active).map((item) => `<option value="${esc(item.id)}">${esc(item.code)} · ${esc(item.name)}</option>`).join("");
	const movementTypes = ["RECEIPT", "ISSUE", "CUSTOMER_RETURN", "SUPPLIER_RETURN", "ADJUSTMENT_IN", "ADJUSTMENT_OUT"]
		.map((type) => `<option value="${type}">${type.replaceAll("_", " ").toLowerCase()}</option>`).join("");
	return `<div class="line-row">
		<select name="account" required aria-label="Account"><option value="">Account…</option>${accounts}</select>
		<input name="particulars" aria-label="Particulars" placeholder="Particulars">
		<input name="debit_amount" type="number" min="0" step="0.01" value="0.00" aria-label="Debit">
		<input name="credit_amount" type="number" min="0" step="0.01" value="0.00" aria-label="Credit">
		<select name="tax_code" aria-label="Tax code"><option value="">No tax</option>${taxes}</select>
		<select name="inventory_item" aria-label="Inventory item"><option value="">No inventory item</option>${items}</select>
		<select name="inventory_movement_type" aria-label="Inventory movement"><option value="">Movement…</option>${movementTypes}</select>
		<input name="inventory_quantity" type="number" min="0" step="0.0001" aria-label="Quantity" placeholder="Qty">
		<input name="inventory_unit_cost" type="number" min="0" step="0.000001" aria-label="Specific unit cost" placeholder="Unit cost">
		<button class="button button--quiet button--small" type="button" data-action="remove-line" aria-label="Remove journal line">×</button>
	</div>`;
}

async function renderEntries() {
	const [entriesPayload, accounts, periodsList, taxCodes, withholdingTaxCodes, partners, inventoryItems] = await Promise.all([
		loadList("journal-entries/"),
		fetchAll("accounts/"),
		fetchAll("periods/"),
		fetchAll("tax-codes/"),
		fetchAll("withholding-tax-codes/"),
		fetchAll("business-partners/"),
		fetchAll("inventory-items/"),
	]);
	const entries = recordsFrom(entriesPayload);
	masterData = {
		accounts,
		periods: periodsList,
		taxCodes,
		withholdingTaxCodes,
		partners,
		inventoryItems,
	};
	const periods = masterData.periods.filter((period) => !period.is_locked).map((period) => `<option value="${esc(period.id)}">${esc(period.label || `${period.year}-${period.month}`)}</option>`).join("");
	const accountsReady = masterData.accounts.filter((account) => account.is_active).length > 1 && masterData.periods.some((period) => !period.is_locked);
	const customers = partners.filter((partner) => partner.is_active && ["CUSTOMER", "BOTH"].includes(partner.partner_type));
	const suppliers = partners.filter((partner) => partner.is_active && ["SUPPLIER", "BOTH"].includes(partner.partner_type));
	const customerOptions = customers.map((partner) => `<option value="${esc(partner.id)}">${esc(partner.code)} · ${esc(partner.name)}${partner.is_withholding_agent ? " · withholding agent" : ""}</option>`).join("");
	const supplierOptions = suppliers.map((partner) => `<option value="${esc(partner.id)}">${esc(partner.code)} · ${esc(partner.name)}</option>`).join("");
	const cwtCodeOptions = withholdingTaxCodes.filter((code) => code.is_active).map((code) => `<option value="${esc(code.id)}">${esc(code.atc_code)} · ${esc(code.rate)}% · ${esc(code.income_payment_classification)}</option>`).join("");
	const narrativeExamples = [
		{ label: "GJ — Debit expense", text: "GJ debit PHP 2,000 depreciation expense and credit accumulated depreciation" },
		{ label: "GJ — Credit liability", text: "GJ credit PHP 5,000 accrued utilities payable and debit utilities expense" },
		{ label: "GJ — Correction debit", text: "GJ correcting entry debit PHP 1,500 office supplies expense and credit cash" },
		{ label: "GL — Debit asset", text: "GL debit PHP 20,000 computer equipment and credit cash" },
		{ label: "GL — Credit income", text: "GL credit PHP 12,000 service income and debit accounts receivable" },
		{ label: "GL — Transfer credit", text: "GL debit PHP 10,000 cash in bank and credit cash on hand" },
		{ label: "CR — Debit cash", text: "CR debit PHP 12,500 cash and credit consulting service income" },
		{ label: "CR — Credit income", text: "CR received cash for PHP 7,500 product sales" },
		{ label: "CR — Debit bank", text: "CR received PHP 25,000 in bank for professional fees" },
		{ label: "CD — Debit expense", text: "CD debit PHP 3,000 office supplies expense and credit cash" },
		{ label: "CD — Credit bank", text: "Paid PHP 8,000 utilities by bank transfer" },
		{ label: "CD — Credit accounts payable", text: "Paid PHP 6,000 accounts payable in cash" },
		{ label: "SJ — Debit receivable", text: "SJ debit accounts receivable PHP 18,000 and credit service income" },
		{ label: "SJ — Credit revenue", text: "Billed customer PHP 11,200 for VAT-inclusive sales" },
		{ label: "SJ — Credit CWT", text: "Billed customer PHP 10,000 for services with 2% CWT withheld" },
		{ label: "PJ — Debit inventory", text: "PJ debit PHP 8,000 inventory and credit accounts payable" },
		{ label: "PJ — Credit supplier payable", text: "Purchased office supplies PHP 3,500 on account" },
		{ label: "PJ — Debit expense", text: "PJ debit PHP 5,000 rent expense and credit accounts payable" },
		{ label: "Advance — Credit liability", text: "Received PHP 15,000 advance payment for services not yet earned" },
	];
	pageSlot(`${heading("Books of accounts", "Journal entries", "Record balanced transactions, attach source documents, or use narrative entry assistance.",
		'<a class="button button--quiet" href="#/receipts">Manage receipts</a>')}
		${!accountsReady ? `<div class="notice">Create at least two active accounts and an unlocked accounting period before posting entries. Start with <a href="#/accounts">the chart of accounts</a> and <a href="#/periods">accounting periods</a>.</div>` : ""}
		<div class="dashboard-grid">
			${card("Narrative assistant", `<form id="narrative-form">
				<div class="field"><label>Describe the transaction</label><textarea name="transaction_text" rows="5" required placeholder="Paid 3,000 for office supplies in cash on 2026-02-19"></textarea>
					<p class="field-hint">The assistant prepares the entry from text. Income is credited; cash or Accounts Receivable is debited for cash or credit sales. VAT-inclusive sales separate revenue and Output VAT, CWT is debited to CWT Receivable, and advance payments credit Unearned Revenue. Review the posted entry and attach source images from Receipts &amp; invoices.</p>
					<div class="narrative-examples" role="group" aria-label="Narrative examples">
						<span class="field-hint">Try a sample by book type and debit/credit side:</span>
						${narrativeExamples.map((example) => `<button class="button button--quiet button--small" type="button" data-action="narrative-example" data-example="${esc(example.text)}">${esc(example.label)}</button>`).join("")}
					</div>
					<p class="field-hint">Cash uses the cash account; debit card uses a bank account; “on credit” uses Accounts Payable. Credit cards are not mapped separately by the current backend.</p>
				</div><button class="button button--quiet" type="submit">Create from narrative</button>
			</form>`)}		
			${card("New journal entry", `<form id="journal-form">
				<div class="form-grid">
					<div class="field"><label>Book</label><select name="book_type" required>${bookOptions("GJ")}</select></div>
					<div class="field"><label>Accounting period</label><select name="period_id" required><option value="">Select period…</option>${periods}</select></div>
					<div class="field"><label>Transaction date</label><input type="date" name="transaction_date" value="${todayLocal()}" required></div>
					<div class="field"><label>Reference number</label><input name="reference_no" maxlength="50"></div>
					<div class="field" data-settlement-field hidden><label>Settlement</label><select name="settlement_type"><option value="">Select…</option><option value="CREDIT" selected>Credit</option><option value="CASH">Cash</option></select></div>
					<div class="field" data-customer-field hidden><label>Customer</label><select name="customer_id"><option value="">Select customer…</option>${customerOptions}</select></div>
					<div class="field" data-supplier-field hidden><label>Supplier</label><select name="supplier_id"><option value="">Select supplier…</option>${supplierOptions}</select></div>
					<div class="field" data-cwt-fields hidden><label>Creditable withholding ATC</label><select name="withholding_tax_code_id"><option value="">No CWT</option>${cwtCodeOptions}</select></div>
					<div class="field" data-cwt-fields hidden><label>CWT tax base (PHP)</label><input name="cwt_tax_base" type="number" min="0" step="0.01" value="0.00"><p class="field-hint">Separate from sales, discounts, and VAT base. Sales CWT is only recognized after payment and Form 2307.</p></div>
				</div>
				<div class="field"><label>Description</label><textarea name="description" rows="2" required></textarea></div>
				<div class="card-head"><h3>Journal lines</h3><button class="button button--quiet button--small" type="button" data-action="add-line">Add line</button></div>
				<div class="line-editor" id="line-editor">${lineRowMarkup()}${lineRowMarkup()}</div>
				<p class="field-hint">Inventory receipts/issues/returns/adjustments require an item, quantity, movement type, and specific unit cost matching the stock-account amount. An issue also requires a matching debit to that item's cost-of-sales account. CWT options appear for credit sales and purchases; B2B alone does not make a sale subject to CWT.</p>
				<div class="field"><label>Receipt or invoice image (optional)</label><input type="file" name="receipt_image" accept="image/*"></div>
				<div class="form-actions"><button class="button" type="submit" ${accountsReady ? "" : "disabled"}>Post entry</button></div>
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
	updateBookPartyFields(root.querySelector("#journal-form"));
}

function filterMarkup(fields, values = {}, accountOptions = [], periodOptions = [], taxCodeOptions = [], itemOptions = []) {
	return `<form id="report-filter" class="filter-row">
		${fields.map((key) => {
			const type = ["start_date", "end_date", "as_of"].includes(key) ? "date" : "text";
			const defaults = defaultReportDateRange();
			const value = values[key] || (key === "as_of" ? todayLocal() : defaults[key] || "");
			let control;
			if (key === "book_type") control = `<select name="${key}"><option value="">All books</option>${bookOptions(values[key] || "")}</select>`;
			else if (key === "account_type") control = `<select name="${key}"><option value="">All account types</option>${["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"].map((item) => `<option ${values[key] === item ? "selected" : ""}>${item}</option>`).join("")}</select>`;
			else if (key === "account_id") control = `<select name="${key}"><option value="">All accounts</option>${accountOptions.map((account) => `<option value="${esc(account.id)}" ${String(values[key] || "") === String(account.id) ? "selected" : ""}>${esc(account.code)} — ${esc(account.name)}</option>`).join("")}</select>`;
			else if (key === "item_id") control = `<select name="${key}"><option value="">All inventory items</option>${itemOptions.map((item) => `<option value="${esc(item.id)}" ${String(values[key] || "") === String(item.id) ? "selected" : ""}>${esc(item.code)} — ${esc(item.name)}</option>`).join("")}</select>`;
			else if (key === "period_id") control = `<select name="${key}"><option value="">Default date range</option>${periodOptions.map((period) => `<option value="${esc(period.id)}" ${String(values[key] || "") === String(period.id) ? "selected" : ""}>${esc(period.label || `${period.year}-${String(period.month).padStart(2, "0")}`)} · ${esc(period.start_date)} – ${esc(period.end_date)}</option>`).join("")}</select>`;
			else if (key === "tax_code") control = `<select name="${key}"><option value="">All tax codes</option>${taxCodeOptions.map((taxCode) => `<option value="${esc(taxCode.code)}" ${values[key] === taxCode.code ? "selected" : ""}>${esc(taxCode.code)} — ${esc(taxCode.description)}</option>`).join("")}</select>`;
			else if (key === "report_year") control = `<input name="${key}" type="number" value="${esc(value)}">`;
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
	if (Array.isArray(payload.rows)) return payload.rows;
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

function reportMetrics(payload, slug) {
	const moneyMetric = (label, value) => metric(label, dashboardCurrency(value));
	const countMetric = (label, value) => metric(label, formatValue(value));
	if (slug === "journal" || slug === "cash-receipts" || slug === "sales-journal" || slug === "purchases-journal") {
		return [
			countMetric("Posted entries", payload?.posted_entry_count),
			countMetric("Voided entries", payload?.voided_entry_count),
			moneyMetric("Posted debits", payload?.total_debit),
			moneyMetric("Posted credits", payload?.total_credit),
		].join("");
	}
	if (slug === "inventory-book") {
		return [
			moneyMetric("Inventory debits", payload?.total_debit),
			moneyMetric("Inventory credits", payload?.total_credit),
			countMetric("Tracked items", payload?.item_summary_rows?.length || 0),
			countMetric("Transactions", payload?.count || 0),
		].join("");
	}
	if (slug === "tax-summary") {
		return [
			moneyMetric("Taxable bases", payload?.total_base),
			moneyMetric("Estimated tax", payload?.estimated_tax_total),
			moneyMetric("Recognized CWT", payload?.recognized_cwt_total),
			countMetric("Tagged lines", payload?.count || 0),
			countMetric("CWT events", payload?.cwt_rows?.length || 0),
		].join("");
	}
	if (slug === "withholding-2306" || slug === "withholding-2307") {
		return [
			countMetric("Certificates", payload?.count || 0),
			moneyMetric("Gross income payments", (payload?.rows || []).reduce((sum, row) => sum + Number(row.gross_income_payment || 0), 0)),
			moneyMetric("Tax withheld", (payload?.rows || []).reduce((sum, row) => sum + Number(row.tax_withheld || 0), 0)),
			countMetric("Generation status", payload?.generation_status),
		].join("");
	}
	if (slug === "ledger") {
		if (payload?.account_summary?.account_id) {
			return [
				moneyMetric("Opening balance", payload.opening_balance),
				moneyMetric("Period debits", payload.total_debit),
				moneyMetric("Period credits", payload.total_credit),
				moneyMetric("Closing balance", payload.closing_balance),
			].join("");
		}
		return countMetric("Accounts", payload?.count || 0);
	}
	if (slug === "trial-balance") {
		return [
			moneyMetric("Debit balances", payload?.total_debit),
			moneyMetric("Credit balances", payload?.total_credit),
			moneyMetric("Difference", payload?.difference),
			countMetric("As of", payload?.as_of),
		].join("");
	}
	if (slug === "financial-statements") {
		return [
			moneyMetric("Revenue", payload?.gross_revenue),
			moneyMetric("Expenses", payload?.total_expense),
			moneyMetric("Net income", payload?.net_income),
			moneyMetric("Assets", payload?.total_assets),
			moneyMetric("Liabilities", payload?.total_liabilities),
			moneyMetric("Equity", payload?.total_equity),
		].join("");
	}
	if (slug === "audit-trail") return `${countMetric("Audit events", payload?.count || 0)}${countMetric("Hash chain", payload?.integrity?.is_valid ? "Valid" : "Failed")}`;
	if (slug === "system-generated") return countMetric("Available reports", payload?.count || payload?.results?.length || 0);
	if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "";
	const excluded = new Set(["results", "entries", "rows", "headers", "links", "filters", "definitions", "emptyEntryNumbers", "quarterly_reports", "summary_rows", "report_note", "report", "report_header"]);
	const items = Object.entries(payload).filter(([key, value]) => !excluded.has(key) && ["string", "number", "boolean"].includes(typeof value));
	return items.slice(0, 8).map(([key, value]) => metric(key.replaceAll("_", " ").replace(/[A-Z]/g, (char) => ` ${char}`).trim(), value)).join("");
}

function reportMoneyColumn(key, label) {
	return { key, label, render: (row) => esc(dashboardCurrency(row[key])) };
}

function reportNote(payload) {
	return payload?.report_note ? `<p class="report-note" role="note">${esc(payload.report_note)}</p>` : "";
}

function reportHeaderCard(payload) {
	const header = payload?.report_header;
	if (!header) return "";
	const status = header.header_complete
		? `<span class="pill">Header complete</span>`
		: `<span class="pill pill--danger">Missing ${header.missing_fields.length} BIR header field(s)</span>`;
	return card("CAS report header", `
		<div class="report-header-grid">
			<div><span>Registered name</span><strong>${esc(header.registered_name || "Not configured")}</strong></div>
			<div><span>Registered address</span><strong>${esc(header.registered_address || "Not configured")}</strong></div>
			<div><span>TIN / branch</span><strong>${esc([header.tin, header.tin_branch].filter(Boolean).join(" / ") || "Not configured")}</strong></div>
			<div><span>ACCN / PTU</span><strong>${esc([header.accreditation_number, header.permit_to_use_number].filter(Boolean).join(" / ") || "Not configured")}</strong></div>
			<div><span>Report period</span><strong>${esc(header.period?.start_date || "—")} – ${esc(header.period?.end_date || "—")}</strong></div>
			<div><span>Generated</span><strong>${esc(header.generated_at || "—")} · ${esc(header.generated_by || "")}</strong></div>
		</div>
		${status}
		${header.missing_fields?.length ? `<p class="field-hint">Complete in Business profile: ${esc(header.missing_fields.join(", "))}.</p>` : ""}
		<p class="field-hint">${esc(header.compliance_note || "")}</p>`);
}

function reportBody(slug, payload, rows) {
	const amountColumn = (key = "amount") => reportMoneyColumn(key, "Amount");
	if (slug === "journal" || slug === "cash-receipts" || slug === "sales-journal" || slug === "purchases-journal") {
		const entries = rows;
		const lines = entries.flatMap((entry) => (entry.lines || []).map((line) => ({
			entry_no: entry.entry_no,
			transaction_date: entry.transaction_date,
			account_code: line.account?.code,
			account_name: line.account?.name,
			particulars: line.particulars || entry.description,
			debit_amount: line.debit_amount,
			credit_amount: line.credit_amount,
		})));
		return `${card("Journal entries", tableMarkup(entries, [
			{ key: "entry_no", label: "Entry" },
			{ key: "transaction_date", label: "Date" },
			{ key: "reference_no", label: "Reference" },
			{ key: "book_type_display", label: "Book" },
			{ key: "settlement_type", label: "Settlement", render: (entry) => esc(entry.settlement_type || "Unclassified") },
			{ key: "partner", label: "Customer / supplier", render: (entry) => esc(entry.customer?.name || entry.supplier?.name || "—") },
			{ key: "description", label: "Description" },
			reportMoneyColumn("total_debit", "Debit"),
			reportMoneyColumn("total_credit", "Credit"),
			{ key: "is_voided", label: "Status", render: (entry) => `<span class="pill ${entry.is_voided ? "pill--danger" : ""}">${entry.is_voided ? "Voided" : "Posted"}</span>` },
		]))}
		${card("Journal lines", tableMarkup(lines, [
			{ key: "entry_no", label: "Entry" },
			{ key: "transaction_date", label: "Date" },
			{ key: "account_code", label: "Account" },
			{ key: "account_name", label: "Account name" },
			{ key: "particulars", label: "Particulars" },
			{ key: "inventory_item", label: "Inventory item", render: (line) => esc(line.inventory_item?.name || "—") },
			{ key: "inventory_quantity", label: "Quantity" },
			{ key: "inventory_unit_cost", label: "Specific unit cost", render: (line) => line.inventory_unit_cost == null ? "—" : esc(dashboardCurrency(line.inventory_unit_cost)) },
			reportMoneyColumn("debit_amount", "Debit"),
			reportMoneyColumn("credit_amount", "Credit"),
		]))}${payload?.count !== undefined ? `<p class="field-hint">Showing ${Math.min(payload.count, entries.length)} of ${esc(payload.count)} entries.</p>${pager(payload)}` : ""}`;
	}
	if (slug === "inventory-book") {
		return `${card("Item balances", tableMarkup(payload?.item_summary_rows || [], [
			{ key: "item_code", label: "Item" },
			{ key: "item_name", label: "Description" },
			{ key: "unit_of_measure", label: "Unit" },
			{ key: "opening_quantity", label: "Opening qty" },
			{ key: "quantity_received_issued", label: "Net movement" },
			{ key: "closing_quantity", label: "Closing qty" },
			reportMoneyColumn("closing_value", "Closing value"),
		]))}
		${card("Inventory control-account balances", tableMarkup(payload?.summary_rows || [], [
			{ key: "account_code", label: "Account" },
			{ key: "account_name", label: "Account name" },
			reportMoneyColumn("opening_balance", "Opening"),
			reportMoneyColumn("total_debit", "Debits"),
			reportMoneyColumn("total_credit", "Credits"),
			reportMoneyColumn("closing_balance", "Closing"),
		]))}
		${card("Inventory control-account activity", tableMarkup(rows, [
			{ key: "transaction_date", label: "Date" },
			{ key: "entry_no", label: "Entry" },
			{ key: "account_code", label: "Account" },
			{ key: "item_code", label: "Item" },
			{ key: "movement_type", label: "Movement" },
			{ key: "quantity", label: "Qty" },
			{ key: "unit_cost", label: "Specific cost" },
			{ key: "account_name", label: "Account name" },
			{ key: "particulars", label: "Particulars" },
			reportMoneyColumn("debit_amount", "Debit"),
			reportMoneyColumn("credit_amount", "Credit"),
			reportMoneyColumn("balance_after", "Balance"),
		]))}${pager(payload)}`;
	}
	if (slug === "audit-trail") {
		const integrity = payload?.integrity;
		return `${card("Hash-chain verification", `<p>${integrity?.is_valid ? `<span class="pill">Chain valid</span>` : `<span class="pill pill--danger">Integrity failure</span>`} ${esc(integrity?.checked_events || 0)} events checked${integrity?.first_invalid_sequence ? ` · first invalid sequence ${esc(integrity.first_invalid_sequence)}` : ""}</p><p class="field-hint">${esc(payload?.immutability_note || "")}</p>`)}
		${card("Audit events", tableMarkup(rows, [
			{ key: "sequence", label: "Sequence" },
			{ key: "performed_at", label: "When" },
			{ key: "action", label: "Action" },
			{ key: "object_repr", label: "Record" },
			{ key: "object_id", label: "Record ID" },
			{ key: "changes", label: "Changes" },
			{ key: "performed_by", label: "Performed by" },
			{ key: "event_hash", label: "Event hash" },
		]))}${pager(payload)}`;
	}
	if (slug === "tax-summary") {
		return `${card("Tax-code totals", tableMarkup(payload?.summary_rows || [], [
			{ key: "tax_code", label: "Tax code" },
			{ key: "description", label: "Description" },
			{ key: "classification", label: "Treatment" },
			{ key: "rate", label: "Rate (%)" },
			{ key: "is_withholding", label: "Withholding" },
			{ key: "line_count", label: "Tagged lines" },
			reportMoneyColumn("base_total", "Taxable base"),
			reportMoneyColumn("estimated_tax", "Estimated tax"),
		]))}
		${card("Summary List of Sales (SLS)", tableMarkup(payload?.sls_rows || [], [
			{ key: "transaction_date", label: "Date" },
			{ key: "invoice_number", label: "Invoice" },
			{ key: "partner_name", label: "Customer" },
			{ key: "partner_tin", label: "Customer TIN" },
			{ key: "tax_classification", label: "Treatment" },
			reportMoneyColumn("base_amount", "Sales base"),
			reportMoneyColumn("estimated_tax", "Output tax estimate"),
		]))}
		${card("Summary List of Purchases (SLP)", tableMarkup(payload?.slp_rows || [], [
			{ key: "transaction_date", label: "Date" },
			{ key: "invoice_number", label: "Invoice" },
			{ key: "partner_name", label: "Supplier" },
			{ key: "partner_tin", label: "Supplier TIN" },
			{ key: "tax_classification", label: "Treatment" },
			reportMoneyColumn("base_amount", "Purchase base"),
			reportMoneyColumn("estimated_tax", "Input tax estimate"),
		]))}
		${card("Withholding tax schedule (SAWT support)", tableMarkup(payload?.sawt_rows || [], [
			{ key: "transaction_date", label: "Date" },
			{ key: "invoice_number", label: "Reference" },
			{ key: "partner_name", label: "Counterparty" },
			{ key: "partner_tin", label: "TIN" },
			{ key: "tax_code", label: "Tax code" },
			reportMoneyColumn("base_amount", "Income payment base"),
			reportMoneyColumn("estimated_tax", "Withholding estimate"),
		]))}
		${card("Creditable withholding tax — Form 2307 and credit memos", tableMarkup(payload?.cwt_rows || [], [
			{ key: "tax_point_date", label: "Tax point date" },
			{ key: "invoice_number", label: "Invoice" },
			{ key: "partner_name", label: "Customer / supplier" },
			{ key: "partner_tin", label: "TIN" },
			{ key: "event_type", label: "Event" },
			{ key: "tax_point", label: "Recognition" },
			{ key: "atc_code", label: "ATC" },
			reportMoneyColumn("tax_base", "Tax base"),
			{ key: "rate", label: "Rate (%)" },
			reportMoneyColumn("cwt_amount", "CWT"),
			{ key: "certificate_number", label: "Form 2307 no." },
			{ key: "credit_memo_number", label: "Credit memo no." },
		]))}
		${card("Tagged journal lines", tableMarkup(rows, [
			{ key: "transaction_date", label: "Date" },
			{ key: "entry_no", label: "Entry" },
			{ key: "account_code", label: "Account" },
			{ key: "account_name", label: "Account name" },
			{ key: "tax_code", label: "Tax code" },
			reportMoneyColumn("base_amount", "Base"),
			reportMoneyColumn("estimated_tax", "Estimated tax"),
			{ key: "is_voided", label: "Status", render: (row) => row.is_voided ? `<span class="pill pill--danger">Voided</span>` : `<span class="pill">Posted</span>` },
		]))}${pager(payload)}`;
	}
	if (slug === "withholding-2306" || slug === "withholding-2307") {
		return `${payload?.generation_status !== "READY" ? `<div class="notice">${payload?.generation_status === "NO_DATA" ? "No payor-side withholding transactions are available for this period. " : ""}${payload?.incomplete_partner_names?.length ? `Incomplete partner TIN/branch: ${esc(payload.incomplete_partner_names.join(", "))}. ` : ""}${payload?.missing_atc_descriptions?.length ? `Missing ATC: ${esc(payload.missing_atc_descriptions.join(", "))}. ` : ""}</div>` : ""}
		${payload?.report_note ? `<p class="field-hint">${esc(payload.report_note)}</p>` : ""}
		${card(`BIR Form ${slug.endsWith("2306") ? "2306" : "2307"} certificates`, tableMarkup(rows, [
			{ key: "partner_name", label: "Payee" },
			{ key: "partner_tin", label: "TIN" },
			{ key: "partner_tin_branch", label: "Branch" },
			{ key: "atc_code", label: "ATC" },
			{ key: "income_payment_classification", label: "Income classification" },
			reportMoneyColumn("gross_income_payment", "Gross income payment"),
			reportMoneyColumn("tax_base", "Tax base"),
			reportMoneyColumn("tax_withheld", "Tax withheld"),
		]))}
		<div class="form-actions no-print"><button class="button" type="button" data-action="download-withholding-certificate" data-form="${slug.endsWith("2306") ? "2306" : "2307"}">Download PDF</button></div>
		${pager(payload)}`;
	}
	if (slug === "ledger") {
		if (payload?.account_summary?.account_id) {
			return `${card(`${payload.account_summary.account_code} · ${payload.account_summary.account_name}`, tableMarkup(rows, [
				{ key: "transaction_date", label: "Date" },
				{ key: "entry_no", label: "Entry" },
				{ key: "reference_no", label: "Reference" },
				{ key: "particulars", label: "Particulars" },
				reportMoneyColumn("debit_amount", "Debit"),
				reportMoneyColumn("credit_amount", "Credit"),
				reportMoneyColumn("running_balance", "Running balance"),
			]))}${pager(payload)}`;
		}
		return `${card("Ledger account balances", tableMarkup(rows, [
			{ key: "account_code", label: "Account" },
			{ key: "account_name", label: "Account name" },
			{ key: "account_type", label: "Type" },
			reportMoneyColumn("opening_balance", "Opening"),
			reportMoneyColumn("total_debit", "Debits"),
			reportMoneyColumn("total_credit", "Credits"),
			reportMoneyColumn("closing_balance", "Closing"),
		]))}${pager(payload)}`;
	}
	if (slug === "trial-balance") {
		const status = payload?.filtered
			? `<span class="pill">Filtered subset</span>`
			: payload?.is_balanced
				? `<span class="pill">In balance</span>`
				: `<span class="pill pill--danger">Out of balance</span>`;
		return `${card(`Balances as of ${esc(payload?.as_of || "")} ${status}`, tableMarkup(rows, [
			{ key: "account_code", label: "Account" },
			{ key: "account_name", label: "Account name" },
			{ key: "account_type", label: "Type" },
			reportMoneyColumn("debit_balance", "Debit"),
			reportMoneyColumn("credit_balance", "Credit"),
		]))}${pager(payload)}`;
	}
	if (slug === "financial-statements") {
		const accountColumns = [
			{ key: "account_code", label: "Account" },
			{ key: "account_name", label: "Account name" },
			amountColumn(),
		];
		const balanceStatus = payload?.is_balance_sheet_balanced
			? `<span class="pill">Balances</span>`
			: `<span class="pill pill--danger">Difference ${esc(dashboardCurrency(payload?.balance_sheet_difference))}</span>`;
		const position = payload?.financial_position || {};
		const income = payload?.comprehensive_income_statement || {};
		const changes = payload?.statement_of_changes_in_equity || {};
		const cashFlow = payload?.statement_of_cash_flows || {};
		return `${card(`Statement of comprehensive income · ${esc(payload?.report_period?.start_date || "")} to ${esc(payload?.report_period?.end_date || "")}`, `
			${card("Revenue", tableMarkup(payload?.income_by_account || [], accountColumns))}
			${card("Expenses", tableMarkup(payload?.expense_by_account || [], accountColumns))}
			<div class="report-total"><span>Operating profit</span><strong>${esc(dashboardCurrency(income.operating_profit))}</strong></div>
			<div class="report-total"><span>Profit before tax</span><strong>${esc(dashboardCurrency(income.profit_before_tax))}</strong></div>
			<div class="report-total"><span>Profit for period</span><strong>${esc(dashboardCurrency(income.profit_for_period))}</strong></div>
			<div class="report-total"><span>Other comprehensive income</span><strong>${esc(dashboardCurrency(income.other_comprehensive_income))}</strong></div>
			<div class="report-total"><span>Total comprehensive income</span><strong>${esc(dashboardCurrency(income.total_comprehensive_income))}</strong></div>
			<p class="field-hint">${esc(income.presentation_standard || "")}. Unclassified accounts: ${esc((payload?.missing_account_classifications || []).join(", ") || "none")}.</p>`)}
			${card(`Statement of financial position · as of ${esc(payload?.balance_sheet_as_of || "")}`, `
				<p>${balanceStatus}</p>
				${card("Current assets", tableMarkup(position.current_assets || [], accountColumns))}
				${card("Non-current assets", tableMarkup(position.noncurrent_assets || [], accountColumns))}
				${card("Unclassified assets", tableMarkup(position.unclassified_assets || [], accountColumns))}
				<div class="report-total"><span>Total assets</span><strong>${esc(dashboardCurrency(payload?.total_assets))}</strong></div>
				${card("Current liabilities", tableMarkup(position.current_liabilities || [], accountColumns))}
				${card("Non-current liabilities", tableMarkup(position.noncurrent_liabilities || [], accountColumns))}
				${card("Unclassified liabilities", tableMarkup(position.unclassified_liabilities || [], accountColumns))}
				<div class="report-total"><span>Total liabilities</span><strong>${esc(dashboardCurrency(payload?.total_liabilities))}</strong></div>
				${card("Equity accounts", tableMarkup(payload?.equity_by_account || [], accountColumns))}
				<div class="report-total"><span>Recorded equity</span><strong>${esc(dashboardCurrency(payload?.recorded_equity))}</strong></div>
				<div class="report-total"><span>Accumulated earnings through date</span><strong>${esc(dashboardCurrency(payload?.earnings_to_date))}</strong></div>
				<div class="report-total"><span>Total equity</span><strong>${esc(dashboardCurrency(payload?.total_equity))}</strong></div>
				<div class="report-total"><span>Liabilities and equity</span><strong>${esc(dashboardCurrency(payload?.total_liabilities_and_equity))}</strong></div>`)}
			${card("Statement of changes in equity", `<div class="report-total"><span>Opening equity</span><strong>${esc(dashboardCurrency(changes.opening_equity))}</strong></div>
				<div class="report-total"><span>Owner contributions / other movements</span><strong>${esc(dashboardCurrency(changes.owner_contributions_and_other_movements))}</strong></div>
				<div class="report-total"><span>Profit for period</span><strong>${esc(dashboardCurrency(changes.profit_for_period))}</strong></div>
				<div class="report-total"><span>Other comprehensive income</span><strong>${esc(dashboardCurrency(changes.other_comprehensive_income))}</strong></div>
				<div class="report-total"><span>Closing equity</span><strong>${esc(dashboardCurrency(changes.closing_equity))}</strong></div>
				${tableMarkup(changes.account_movements || [], [
					{ key: "account_code", label: "Equity account" },
					{ key: "account_name", label: "Name" },
					reportMoneyColumn("opening_balance", "Opening"),
					reportMoneyColumn("period_movement", "Movement"),
					reportMoneyColumn("closing_balance", "Closing"),
				])}`)}
			${card("Statement of cash flows · direct method", `<div class="report-total"><span>Operating activities</span><strong>${esc(dashboardCurrency(cashFlow.operating_activities))}</strong></div>
				<div class="report-total"><span>Investing activities</span><strong>${esc(dashboardCurrency(cashFlow.investing_activities))}</strong></div>
				<div class="report-total"><span>Financing activities</span><strong>${esc(dashboardCurrency(cashFlow.financing_activities))}</strong></div>
				<div class="report-total"><span>Unclassified cash flows</span><strong>${esc(dashboardCurrency(cashFlow.unclassified_activities))}</strong></div>
				<div class="report-total"><span>Opening / closing cash</span><strong>${esc(dashboardCurrency(cashFlow.opening_cash_and_cash_equivalents))} / ${esc(dashboardCurrency(cashFlow.closing_cash_and_cash_equivalents))}</strong></div>
				<div class="report-total"><span>Reconciliation</span><strong>${esc(dashboardCurrency(cashFlow.reconciliation_difference))} ${cashFlow.is_reconciled ? "· reconciled" : "· review required"}</strong></div>
				${tableMarkup(cashFlow.rows || [], [
					{ key: "transaction_date", label: "Date" },
					{ key: "entry_no", label: "Entry" },
					{ key: "description", label: "Description" },
					reportMoneyColumn("net_cash_flow", "Net cash"),
					{ key: "category_amounts", label: "Classification", render: (row) => esc(JSON.stringify(row.category_amounts || {})) },
				])}`)}
			${card("Notes to financial statements", tableMarkup(payload?.notes_to_financial_statements || [], [
				{ key: "note_number", label: "Note" },
				{ key: "title", label: "Title" },
				{ key: "content", label: "Disclosure", render: (note) => esc(typeof note.content === "string" ? note.content : JSON.stringify(note.content)) },
			]))}
			${card(`Quarterly income · ${esc(payload?.quarter_report_year || "")}`, tableMarkup(payload?.quarterly_reports || [], [
				{ key: "quarter", label: "Quarter" },
				{ key: "start_date", label: "From" },
				{ key: "end_date", label: "To" },
				reportMoneyColumn("gross_revenue", "Revenue"),
				reportMoneyColumn("total_expense", "Expenses"),
				reportMoneyColumn("net_income", "Net income"),
			]))}`;
	}
	if (slug === "system-generated") {
		return `${card("Available reports", tableMarkup(rows, [
			{ key: "report_name", label: "Report" },
			{ key: "purpose", label: "Purpose" },
			{ key: "source_record_count", label: "Source records" },
			{ key: "report_url", label: "API endpoint" },
			{ key: "route", label: "Open", render: (row) => `<a href="${esc(row.route)}">View report</a>` },
		]))}`;
	}
	return `${card(payload?.report || reports[slug]?.title || "Report", genericObjectTable(rows))}
		${reportExtraTables(payload, rows)}
		${payload?.definitions ? card("Report definitions", `<pre>${esc(JSON.stringify(payload.definitions, null, 2))}</pre>`) : ""}
		${payload?.details ? card("Details", `<pre>${esc(JSON.stringify(payload.details, null, 2))}</pre>`) : ""}`;
}

function metric(label, value) {
	return `<article class="metric-card">
		<div class="metric-label">${esc(label)}</div>
		<div class="metric-value">${esc(formatValue(value))}</div>
	</article>`;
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
	const reportDefaults = defaultReportDateRange();
	const defaultQuery = config.filters.includes("start_date") && config.filters.includes("end_date")
		? `?start_date=${reportDefaults.start_date}&end_date=${reportDefaults.end_date}`
		: "";
	const query = routeQueries[route] || defaultQuery;
	const filterValues = Object.fromEntries(new URLSearchParams(query));
	let accountOptions = [];
	let periodOptions = [];
	let taxCodeOptions = [];
	let itemOptions = [];
	if (config.filters.includes("account_id")) {
		accountOptions = await fetchAll("accounts/");
		if (slug === "inventory-book") accountOptions = accountOptions.filter((account) => account.account_type === "ASSET");
	}
	if (config.filters.includes("period_id")) periodOptions = await fetchAll("periods/");
	if (config.filters.includes("tax_code")) taxCodeOptions = await fetchAll("tax-codes/");
	if (config.filters.includes("item_id")) itemOptions = await fetchAll("inventory-items/");
	const path = pageUrls[route] || `${config.endpoint}${query}`;
	const payload = await request(path);
	reportPayload = payload;
	reportRows = rowsForReport(payload, slug);
	const isBir = slug.startsWith("bir-");
	const actions = `<button class="button button--quiet" type="button" data-action="export-csv" ${reportRows.length ? "" : "disabled"}>Export all CSV</button>
		${isBir ? `<button class="button button--quiet" type="button" data-action="export-json">Export JSON</button>` : ""}
		${slug === "bir-backend" ? `<button class="button button--quiet" type="button" data-action="export-dat">Export DAT</button>` : ""}
		<button class="button button--quiet" type="button" data-action="print">Print / PDF</button>`;
	const summary = reportMetrics(payload, slug);
	pageSlot(`${heading("Books & reports", config.title, "Review the purpose-specific totals and detail, filter by date or account, then export or print.", actions)}
		${filterMarkup(config.filters, filterValues, accountOptions, periodOptions, taxCodeOptions, itemOptions)}
		${summary ? `<div class="metric-grid">${summary}</div>` : ""}
		${reportHeaderCard(payload)}
		${reportNote(payload)}
		${reportBody(slug, payload, reportRows)}`);
}

async function renderReceipts() {
	const route = currentRoute();
	const [payload, eventsPayload, profile] = await Promise.all([
		loadList("reports/receipt-invoices/"),
		loadList("withholding-tax-events/"),
		request("profile/"),
	]);
	const entries = recordsFrom(payload);
	const cwtEvents = recordsFrom(eventsPayload);
	pageSlot(`${heading("Source documents", "Receipts & invoices", "View generated documents, attach receipt images, or download a structured copy.",
		'<a class="button" href="#/entries">Record an entry</a>')}
		${card("Receipt and invoice register", `${tableMarkup(entries, [
			{ key: "entry_no", label: "Entry no." },
			{ key: "transaction_date", label: "Date" },
			{ key: "description", label: "Description" },
			{ key: "reference_no", label: "Reference" },
			{ key: "cwt_disclosure", label: "CWT status", render: (entry) => esc(entry.cwt_disclosure?.recognition_status || "Not applicable") },
			{ key: "receipt_invoice_image", label: "Image", render: (entry) => entry.receipt_invoice_image ? `<span class="pill">Attached</span>` : `<span class="muted">None</span>` },
		], (entry) => `<div class="table-actions">
			<button class="button button--quiet" type="button" data-action="receipt-detail" data-id="${esc(entry.id)}">Preview</button>
			<button class="button button--quiet" type="button" data-action="receipt-pdf" data-id="${esc(entry.id)}">PDF</button>
			<button class="button button--quiet" type="button" data-action="receipt-xml" data-id="${esc(entry.id)}">XML</button>
			${entry.book_type === "SJ" && entry.settlement_type === "CREDIT" && entry.cwt_disclosure?.buyer_is_withholding_agent && Number(entry.cwt_disclosure?.amount) > 0 ? `<button class="button button--quiet" type="button" data-action="record-cwt" data-id="${esc(entry.id)}">Record Form 2307</button><button class="button button--quiet" type="button" data-action="cwt-credit-memo" data-id="${esc(entry.id)}">Corrective credit memo</button>` : ""}
			${entry.receipt_invoice_image ? `<button class="button button--quiet" type="button" data-action="receipt-image" data-id="${esc(entry.id)}">Image</button>` : ""}
			<label class="button button--quiet" for="receipt-${esc(entry.id)}">Attach</label>
			<input id="receipt-${esc(entry.id)}" class="sr-only" type="file" accept="image/*" data-receipt-file="${esc(entry.id)}">
			<button class="button button--small" type="button" data-action="upload-receipt" data-id="${esc(entry.id)}">Upload</button>
		</div>`)}${pager(payload, route)}`)}
		${card("Withholding tax activity", tableMarkup(cwtEvents, [
			{ key: "tax_point_date", label: "Date" },
			{ key: "invoice_entry_no", label: "Invoice" },
			{ key: "event_type", label: "Event" },
			{ key: "atc_code", label: "ATC" },
			{ key: "certificate_number", label: "Form 2307" },
			{ key: "credit_memo_number", label: "Credit memo" },
			{ key: "amount", label: "CWT amount", render: (event) => esc(dashboardCurrency(event.amount)) },
			{ key: "approved_by_username", label: "Approved by", render: (event) => esc(event.approved_by_username || "Pending") },
		], (event) => `<div class="table-actions">
			${event.event_type === "CREDIT_MEMO" && event.registered_with_bir ? `<button class="button button--quiet" type="button" data-action="cwt-memo-download" data-id="${esc(event.id)}">Download memo</button>` : ""}
			${profile.is_staff && !event.approved_by_username ? `<button class="button button--quiet" type="button" data-action="cwt-approve" data-id="${esc(event.id)}">Approve</button>` : ""}
		</div>`))}
		<div class="notice">Receipt PDFs and XML files are generated from posted journal data. Review business and buyer details before issuing documents.</div>`);
}

async function renderProfile() {
	const [profile, accounts] = await Promise.all([request("profile/"), fetchAll("accounts/")]);
	const fields = [
		["business_name", "Business name", "text"],
		["trade_name", "Trade name", "text"],
		["registered_name", "Registered name (BIR COR)", "text"],
		["vat_status", "VAT registration", "select"],
		["tin", "Taxpayer identification number", "text"],
		["tin_branch", "TIN and branch code", "text"],
		["registered_address", "Registered business address", "textarea"],
		["accreditation_number", "CAS accreditation number (ACCN)", "text"],
		["permit_to_use_number", "Permit to Use number (PTU)", "text"],
		["fiscal_year_start_month", "Fiscal-year start month (1–12)", "month"],
		["fiscal_year_variant", "Fiscal-year variant", "readonly-default-k0"],
		["periodicity", "Periodicity / period code", "readonly-default-m"],
		["periods_per_year", "Periods per year", "readonly-default-12"],
		["posting_period_control", "Posting-period control", "readonly-current-only"],
		["is_withholding_agent", "This business is a withholding agent", "boolean"],
		["cwt_receivable_account_id", "CWT receivable asset account", "receivable-account"],
		["cwt_payable_account_id", "CWT payable liability account", "payable-account"],
		["cash_flow_method", "Cash-flow presentation", "readonly"],
		["inventory_valuation_method", "Inventory valuation", "inventory-method"],
	];
	const controls = fields.map(([key, label, type]) => `<div class="field"><label for="profile-${key}">${label}</label>${
		type === "select"
			? `<select id="profile-${key}" name="${key}"><option value="NON-VAT REG TIN" ${profile.vat_status === "NON-VAT REG TIN" ? "selected" : ""}>Non-VAT registered</option><option value="VAT REG TIN" ${profile.vat_status === "VAT REG TIN" ? "selected" : ""}>VAT registered</option></select>`
			: type === "textarea"
				? `<textarea id="profile-${key}" name="${key}" rows="4">${esc(profile[key])}</textarea>`
				: type === "month"
					? `<input id="profile-${key}" name="${key}" type="number" min="1" max="12" value="${esc(profile[key] || 1)}" required>`
					: type.startsWith("readonly-default")
					? `<input id="profile-${key}" value="${esc(type === "readonly-default-k0" ? "K0" : type === "readonly-default-m" ? "M — Monthly" : "12")}" readonly>`
					: type === "readonly-current-only"
					? `<input id="profile-${key}" value="Current period only" readonly>`
					: type === "inventory-method"
						? `<select id="profile-${key}" name="${key}"><option value="FIFO" ${profile[key] === "FIFO" ? "selected" : ""}>FIFO</option><option value="WEIGHTED_AVERAGE" ${profile[key] === "WEIGHTED_AVERAGE" ? "selected" : ""}>Weighted average</option><option value="SPECIFIC" ${profile[key] === "SPECIFIC" ? "selected" : ""}>Specific cost per movement</option></select>`
					: type === "boolean"
						? `<input id="profile-${key}" name="${key}" type="checkbox" value="true" ${profile[key] ? "checked" : ""}>`
						: type === "receivable-account" || type === "payable-account"
							? `<select id="profile-${key}" name="${key}"><option value="">Not configured</option>${accounts.filter((account) => account.is_active && account.account_type === (type === "receivable-account" ? "ASSET" : "LIABILITY")).map((account) => `<option value="${esc(account.id)}" ${String(profile[key] || "") === String(account.id) ? "selected" : ""}>${esc(account.code)} · ${esc(account.name)}</option>`).join("")}</select>`
					: type === "readonly"
						? `<input id="profile-${key}" value="${esc(profile[key] || "—")}" readonly>`
				: `<input id="profile-${key}" name="${key}" value="${esc(profile[key] || "")}">`
		}</div>`).join("");
	pageSlot(`${heading("Settings", "Business profile", "These details are used when preparing receipts, invoices, and tax reports.")}
		<div class="dashboard-grid">
			${card("Business and statutory header", `<form id="profile-form"><div class="form-grid">${controls}</div><p class="field-hint">January is the calendar-year default; choose another start month only for an approved fiscal year. Fiscal-year settings are locked after journal entries exist. Periods are monthly and remain lockable. Inventory valuation defaults to FIFO and cannot change after inventory movements are posted. The Philippine starter COA and tax accounts are editable; CWT receivable/payable mappings use the default codes until you replace them.</p><div class="form-actions"><button class="button" type="submit">Save profile</button></div></form>`)}
			${card("Reporting defaults", `<dl><dt class="muted">Year type</dt><dd>${Number(profile.fiscal_year_start_month) === 1 ? "Calendar" : "Fiscal"}</dd><dt class="muted">Fiscal-year variant</dt><dd>K0</dd><dt class="muted">Periodicity</dt><dd>M · Monthly · 12 periods</dd><dt class="muted">Posting control</dt><dd>Current period open; prior periods locked</dd></dl><p class="field-hint">Generated report headers are marked incomplete until required registered-name, address, TIN, ACCN, and PTU fields are supplied. Report output is not a BIR approval or filing certification.</p>`)}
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
	if (selected === "companies") {
		pageSlot(`${prefix}${await renderDefaultComplianceCompany()}`);
		return;
	}
	await renderResource(`compliance/${selected}`, prefix);
}

async function renderDefaultComplianceCompany() {
	const profile = await request("profile/");
	const name = profile.registered_name || profile.business_name || profile.username;
	const tin = profile.tin || "Not configured";
	const address = profile.registered_address || "Not configured";
	return `${card("Default registered company", `
		<div class="notice">This is the single company used for compliance. Company details are sourced from the registered Business profile.</div>
		<dl>
			<dt>Registered name</dt><dd>${esc(name)}</dd>
			<dt>TIN</dt><dd>${esc(tin)}</dd>
			<dt>Business address</dt><dd>${esc(address)}</dd>
		</dl>
		<p class="field-hint"><a href="#/profile">Update registered business details in Business profile</a>.</p>
	`)}`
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

function reportCsvRows(rows, slug, payload) {
	if (["journal", "sales-journal", "purchases-journal"].includes(slug)) {
		return rows.flatMap((entry) => {
			const lines = entry.lines || [];
			if (!lines.length) {
				return [{
					entry_no: entry.entry_no,
					transaction_date: entry.transaction_date,
					reference_no: entry.reference_no,
					book: entry.book_type_display || entry.book_type,
					description: entry.description,
					status: entry.is_voided ? "Voided" : "Posted",
					total_debit: entry.total_debit,
					total_credit: entry.total_credit,
				}];
			}
			return lines.map((line) => ({
				entry_no: entry.entry_no,
				transaction_date: entry.transaction_date,
				reference_no: entry.reference_no,
				book: entry.book_type_display || entry.book_type,
				description: entry.description,
				status: entry.is_voided ? "Voided" : "Posted",
				account_code: line.account?.code,
				account_name: line.account?.name,
				particulars: line.particulars,
				debit_amount: line.debit_amount,
				credit_amount: line.credit_amount,
			}));
		});
	}
	if (slug === "financial-statements") {
		const sections = [
			["Revenue", payload?.income_by_account],
			["Expense", payload?.expense_by_account],
			["Asset", payload?.assets_by_account],
			["Liability", payload?.liabilities_by_account],
			["Equity", payload?.equity_by_account],
		];
		const details = sections.flatMap(([statement, accounts]) => (accounts || []).map((account) => ({
			statement,
			account_code: account.account_code,
			account_name: account.account_name,
			amount: account.amount,
		})));
		return [
			...details,
			{ statement: "Income statement total", account_name: "Net income", amount: payload?.net_income },
			{ statement: "Balance sheet total", account_name: "Total assets", amount: payload?.total_assets },
			{ statement: "Balance sheet total", account_name: "Total liabilities", amount: payload?.total_liabilities },
			{ statement: "Balance sheet total", account_name: "Total equity", amount: payload?.total_equity },
			...(payload?.quarterly_reports || []).map((quarter) => ({
				statement: quarter.quarter,
				start_date: quarter.start_date,
				end_date: quarter.end_date,
				gross_revenue: quarter.gross_revenue,
				total_expense: quarter.total_expense,
				net_income: quarter.net_income,
			})),
		];
	}
	return rows;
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
	downloadCsv(reportCsvRows(rows, slug, reportPayload), reports[slug]?.title || "cas-report");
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
	if (action === "narrative-example") {
		const input = document.querySelector('#narrative-form [name="transaction_text"]');
		if (input && button.dataset.example) {
			input.value = button.dataset.example;
			input.focus();
		}
		return;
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
	if (action === "record-cwt" || action === "cwt-credit-memo") {
		const [invoice, taxCodes, periods, accounts, profile] = await Promise.all([
			request(`reports/receipt-invoices/${id}/`),
			fetchAll("withholding-tax-codes/"),
			fetchAll("periods/"),
			fetchAll("accounts/"),
			request("profile/"),
		]);
		const taxCode = taxCodes.find((code) => code.atc_code === invoice.cwt_atc_code);
		if (!taxCode) throw new Error("The invoice ATC is not available in CWT code configuration.");
		const openPeriods = periods.filter((period) => !period.is_locked);
		const periodOptions = openPeriods.map((period) => `<option value="${esc(period.id)}">${esc(period.label || `${period.year}-${period.month}`)}</option>`).join("");
		if (action === "record-cwt") {
			const cashAccounts = accounts.filter((account) => account.is_active && account.account_type === "ASSET" && String(account.id) !== String(profile.cwt_receivable_account_id));
			const cashOptions = cashAccounts.map((account) => `<option value="${esc(account.id)}">${esc(account.code)} · ${esc(account.name)}</option>`).join("");
			openDialog(`<h2>Record customer CWT — Form 2307</h2>
				<p class="field-hint">Recognize sales CWT only after payment and receipt of Form 2307. This creates a journal entry: cash received and CWT receivable are debited; accounts receivable is credited.</p>
				<form id="cwt-receipt-form" data-invoice-id="${esc(id)}" data-tax-code-id="${esc(taxCode.id)}">
					<div class="form-grid">
						<div class="field"><label>ATC</label><input value="${esc(taxCode.atc_code)} · ${esc(taxCode.rate)}%" readonly></div>
						<div class="field"><label>Form 2307 eligible base (PHP)</label><input name="tax_base" type="number" min="0.01" step="0.01" max="${esc(invoice.cwt_tax_base)}" required></div>
						<div class="field"><label>Cash received (PHP; enter 0 if fully withheld)</label><input name="cash_received" type="number" min="0" step="0.01" value="0.00" required></div>
						<div class="field"><label>Cash / bank account</label><select name="cash_account_id"><option value="">No cash received</option>${cashOptions}</select></div>
						<div class="field"><label>Payment date</label><input name="payment_date" type="date" value="${todayLocal()}" required></div>
						<div class="field"><label>Accounting period</label><select name="period_id" required><option value="">Select open period…</option>${periodOptions}</select></div>
						<div class="field"><label>Form 2307 certificate number</label><input name="certificate_number" maxlength="100" required></div>
						<div class="field"><label>Form 2307 certificate date</label><input name="certificate_date" type="date" required></div>
					</div>
					<div class="form-actions"><button class="button" type="submit">Post CWT receipt</button></div>
				</form>`);
			return;
		}
		openDialog(`<h2>Corrective CWT credit memo</h2>
			<p class="field-hint">The original invoice remains unchanged. Enter the BIR-registered credit memo reference; this application cannot independently verify BIR registration.</p>
			<form id="cwt-credit-memo-form" data-invoice-id="${esc(id)}" data-tax-code-id="${esc(taxCode.id)}">
				<div class="form-grid">
					<div class="field"><label>ATC</label><input value="${esc(taxCode.atc_code)} · ${esc(taxCode.rate)}%" readonly></div>
					<div class="field"><label>Corrected tax base (PHP)</label><input name="tax_base" type="number" min="0.01" step="0.01" max="${esc(invoice.cwt_tax_base)}" required></div>
					<div class="field"><label>Memo date</label><input name="memo_date" type="date" value="${todayLocal()}" required></div>
					<div class="field"><label>Credit memo number</label><input name="credit_memo_number" maxlength="100" required></div>
					<div class="field"><label>BIR registration reference</label><input name="registration_reference" maxlength="255" required></div>
				</div>
				<label class="field-hint"><input type="checkbox" name="registration_confirmed" required> I confirm this is a BIR-registered credit memo.</label>
				<div class="form-actions"><button class="button" type="submit">Record and download credit memo</button></div>
			</form>`);
		return;
	}
	if (action === "cwt-memo-download") {
		await download(`reports/cwt-credit-memos/${id}/download/`, `cwt-credit-memo-${id}.pdf`);
		return;
	}
	if (action === "cwt-approve") {
		await request(`withholding-tax-events/${id}/approve/`, { method: "POST" });
		notify("CWT event approved and recorded in the audit trail.");
		pageUrls[currentRoute()] = null;
		return render();
	}
	if (action === "download-withholding-certificate") {
		const params = routeQueries[currentRoute()] || "";
		await download(
			`reports/withholding-certificates/${button.dataset.form}/${params ? `${params}&format=pdf` : "?format=pdf"}`,
			`BIR-Form-${button.dataset.form}.pdf`,
		);
		return;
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
	if (form.id === "contact-form") {
		const submitButton = form.querySelector('button[type="submit"]');
		const success = document.querySelector("#contact-success");
		const error = document.querySelector("#contact-error");
		submitButton.disabled = true;
		submitButton.textContent = "Sending…";
		error.hidden = true;
		success.hidden = true;
		try {
			const values = Object.fromEntries(["name", "email", "phone", "subject", "message"].map((key) => [key, data.get(key)]));
			await request("contact/send/", {
				method: "POST",
				data: values,
			});
		} catch (submissionError) {
			error.textContent = submissionError.message || "Your inquiry could not be sent. Please try again.";
			error.hidden = false;
			submitButton.disabled = false;
			submitButton.innerHTML = 'Send inquiry <span aria-hidden="true">→</span>';
			return;
		}
		form.reset();
		root.querySelector("#contact-message-count").textContent = "0";
		success.textContent = "Thank you. Your inquiry has been sent.";
		success.hidden = false;
		submitButton.disabled = false;
		submitButton.innerHTML = 'Send another inquiry <span aria-hidden="true">→</span>';
		return;
	}
	if (form.id === "login-form") {
		const result = await request("auth/token/", { method: "POST", data: Object.fromEntries(data) });
		saveToken(result.token);
		sessionStorage.setItem("cas-username", result.username);
		window.location.hash = "/dashboard";
		return render();
	}
	if (form.id === "signup-form") {
		const answer = data.get("human_verification");
		const humanError = form.querySelector("#signup-human-error");
		if (answer === null || answer.trim() === "" || !Number.isInteger(Number(answer)) || Number(answer) !== signupHumanAnswer) {
			humanError.hidden = false;
			form.elements.human_verification.focus();
			return;
		}
		const values = Object.fromEntries(data);
		delete values.human_verification;
		const result = await request("auth/signup/", { method: "POST", data: values });
		saveToken(result.token);
		sessionStorage.setItem("cas-username", result.username);
		window.location.hash = "/dashboard";
		return render();
	}
	if (form.id === "profile-form") {
		const values = Object.fromEntries(data);
		values.is_withholding_agent = form.elements.is_withholding_agent.checked;
		values.cwt_receivable_account_id = values.cwt_receivable_account_id ? Number(values.cwt_receivable_account_id) : null;
		values.cwt_payable_account_id = values.cwt_payable_account_id ? Number(values.cwt_payable_account_id) : null;
		await request("profile/", { method: "PATCH", data: values });
		return notify("Business profile saved.");
	}
	if (form.id === "cwt-receipt-form") {
		const invoiceId = form.dataset.invoiceId;
		const cashReceived = Number(data.get("cash_received") || 0);
		const values = {
			withholding_tax_code_id: Number(form.dataset.taxCodeId),
			tax_base: Number(data.get("tax_base")).toFixed(2),
			cash_received: cashReceived.toFixed(2),
			cash_account_id: data.get("cash_account_id") ? Number(data.get("cash_account_id")) : null,
			period_id: Number(data.get("period_id")),
			payment_date: data.get("payment_date"),
			certificate_number: data.get("certificate_number"),
			certificate_date: data.get("certificate_date"),
		};
		if (!cashReceived) values.cash_account_id = null;
		await request(`receipt-invoices/${invoiceId}/cwt-receipts/`, { method: "POST", data: values });
		document.querySelector("#detail-dialog")?.close();
		notify("Form 2307 recorded and the CWT receipt journal entry posted.");
		pageUrls[currentRoute()] = null;
		return render();
	}
	if (form.id === "cwt-credit-memo-form") {
		if (!form.elements.registration_confirmed.checked) {
			throw new Error("Confirm the BIR registration reference before recording the credit memo.");
		}
		const invoiceId = form.dataset.invoiceId;
		const event = await request(`receipt-invoices/${invoiceId}/cwt-credit-memos/`, {
			method: "POST",
			data: {
				withholding_tax_code_id: Number(form.dataset.taxCodeId),
				tax_base: Number(data.get("tax_base")).toFixed(2),
				memo_date: data.get("memo_date"),
				credit_memo_number: data.get("credit_memo_number"),
				registration_reference: data.get("registration_reference"),
			},
		});
		document.querySelector("#detail-dialog")?.close();
		notify("Corrective CWT credit memo recorded. The original invoice was not changed.");
		try {
			await download(`reports/cwt-credit-memos/${event.id}/download/`, `cwt-credit-memo-${event.credit_memo_number}.pdf`);
		} catch (error) {
			notify(`Credit memo was recorded, but its PDF download failed: ${error.message}`, true);
		}
		pageUrls[currentRoute()] = null;
		return render();
	}
	if (form.id === "generate-fiscal-year-form") {
		const result = await request("periods/generate-year/", {
			method: "POST",
			data: { year: Number(data.get("year")) },
		});
		notify(`Generated ${result.periods.length} monthly periods for fiscal year ${result.fiscal_year}. Existing periods and locks were preserved.`);
		pageUrls[currentRoute()] = null;
		return render();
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
			else if (field.type === "relation") values[field.key] = value === "" ? null : Number(value);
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
		const lines = [...form.querySelectorAll(".line-row")].map((line) => {
			const read = (key) => line.querySelector(`[name="${key}"]`).value;
			const quantity = read("inventory_quantity");
			const unitCost = read("inventory_unit_cost");
			return {
				account: Number(read("account")),
				particulars: read("particulars"),
				debit_amount: Number(read("debit_amount") || 0).toFixed(2),
				credit_amount: Number(read("credit_amount") || 0).toFixed(2),
				tax_code: read("tax_code") ? Number(read("tax_code")) : null,
				inventory_item: read("inventory_item") ? Number(read("inventory_item")) : null,
				inventory_movement_type: read("inventory_movement_type"),
				inventory_quantity: quantity ? Number(quantity).toFixed(4) : null,
				inventory_unit_cost: unitCost ? Number(unitCost).toFixed(6) : null,
			};
		});
		const values = Object.fromEntries(["book_type", "period_id", "transaction_date", "reference_no", "description", "settlement_type", "customer_id", "supplier_id", "withholding_tax_code_id", "cwt_tax_base"].map((key) => [key, data.get(key)]));
		values.period_id = Number(values.period_id);
		values.customer_id = values.customer_id ? Number(values.customer_id) : null;
		values.supplier_id = values.supplier_id ? Number(values.supplier_id) : null;
		values.withholding_tax_code_id = values.withholding_tax_code_id ? Number(values.withholding_tax_code_id) : null;
		values.cwt_tax_base = Number(values.cwt_tax_base || 0).toFixed(2);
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

root.addEventListener("change", (event) => {
	if (event.target.matches('#journal-form [name="book_type"], #journal-form [name="settlement_type"]')) {
		updateBookPartyFields(event.target.closest("#journal-form"));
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
	if (event.target.matches("#auth-human-answer")) {
		root.querySelector("#signup-human-error").hidden = true;
		return;
	}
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
