# CAS Advance Frontend

This plain HTML, CSS, and JavaScript frontend is deployed separately from the
Django backend. It is configured to call `https://paratara.com/api/`; the Django
app runs inside the existing host project, using its current user accounts and
default database.

## Deploy

The GitHub Actions workflow deploys the site to GitHub Pages on every push to
`main`. To enable the first deployment, set the repository's Pages source to
**GitHub Actions** under **Settings → Pages → Build and deployment**. You can
also run the workflow manually from the Actions tab.

The `CNAME` file configures the custom domain `casadvance.shop`; configure that
domain's DNS to point to GitHub Pages. Keep `API_BASE_URL: "https://paratara.com"`
in `config.js`. The frontend appends `/api/` to this origin. The host Django
settings allow `https://casadvance.shop` and `https://www.casadvance.shop` for
CORS and CSRF. Serve the UI and API over HTTPS; the UI sends token
authentication headers and does not depend on cross-origin cookies.

For backend setup, migration and backup notes, see
[`../cas_application/INSTALLATION.md`](../cas_application/INSTALLATION.md).
The complete endpoint reference is in
[`../cas_application/API_ENDPOINTS.md`](../cas_application/API_ENDPOINTS.md).

## Local development

Run the host Django project at `http://127.0.0.1:8000` and set
`API_BASE_URL` in `config.js` to that origin. From the repository root, serve
the frontend separately:

```shell
python3 -m http.server 8767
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
