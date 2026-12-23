# CAS Advace Frontend

This plain HTML, CSS, and JavaScript frontend is deployed separately from the
Django backend. It is configured to call `https://paratara.com/api/`; the Django
app runs inside the existing host project, using its current user accounts and
default database.

## Deploy

1. Publish the complete `cas_frontend/` directory to the static host for
   `casadvance.shop`.
2. Keep `API_BASE_URL: "https://paratara.com"` in `config.js`. The frontend
   appends `/api/` to this origin.
3. The host Django settings allow `https://casadvance.shop` and
   `https://www.casadvance.shop` for CORS and CSRF.
4. Serve the UI and API over HTTPS. The UI sends token authentication headers
   and does not depend on cross-origin cookies.

For backend setup, migration and backup notes, see
[`../cas_application/INSTALLATION.md`](../cas_application/INSTALLATION.md).
The complete endpoint reference is in
[`../cas_application/API_ENDPOINTS.md`](../cas_application/API_ENDPOINTS.md).

## Local development

Run the host Django project at `http://127.0.0.1:8000` and set
`API_BASE_URL` in `config.js` to that origin. Serve this directory separately:

```shell
python3 -m http.server 8767 --directory cas_frontend
```

Open `http://127.0.0.1:8767`; do not open `index.html` through `file://`.

## Authentication and files

The frontend uses `Authorization: Token <key>` and stores the token in
`sessionStorage`. Closing the browser tab does not revoke a token; use **Sign
out** to revoke it on the backend. Tokens do not expire automatically.

Receipt images and compliance documents are transferred through authenticated
API endpoints, not public media URLs. The current compliance records are shared
among authenticated CAS users; add company-level authorization before hosting
unrelated organizations.

The frontend includes the accounting dashboard and entry workflows, reporting,
receipt/invoice generation, compliance management, and Ana's demo video.
