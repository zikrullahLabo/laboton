# User and administrator sessions

Customer routes: `/login`, `/register`, `/account`. Administrator sign in: `/admin-login`; protected panel: `/admin`; staff directory: `/admin/users`; customer directory: `/admin/customers`.

Customers authenticate against `tmp_customer`. Staff authenticate against `tmp_users` and `tmp_role`; only active **Super Admin** and **Admin** roles may enter the new panel. Other staff roles are not elevated. Existing staff credentials and role records are unchanged. Administrator login accepts username or email.

Existing staff passwords use the PHP site's salted MD5 format; legacy customer passwords use MD5. Verification uses those hashes without reading stored plaintext credential fields. New customer registrations use salted scrypt and appear in `tmp_customer`. The old PHP customer login cannot verify new scrypt hashes; use the new portal for accounts registered here. No existing hashes were converted.

`LEGACY_SITE_SALT` is stored in ignored `backend/.env`, copied from the existing PHP configuration without displaying it. Inject the same value as a deployment secret; never expose it in frontend settings or source control. `sql/portal-session.sql` creates only `labo_portal_sessions` and has been applied locally. No whole-schema migration or legacy-table alteration was run.

Sessions use random tokens whose SHA-256 hashes are stored in MySQL. The frontend keeps tokens in HttpOnly, SameSite=Lax cookies, Secure in production; browser JavaScript never receives the token. Sessions last eight hours, or `SESSION_DAYS` when Remember Me is selected. Logout revokes the server session and clears the cookie. Revoked rows are retained to prevent TOTP replay; cleanup may remove expired rows only after an extra two-minute grace period.

Staff two-factor settings are preserved. Enrolled accounts must supply an authenticator code. Accounts requiring enrollment or device verification must complete those flows in the existing administration portal; they are not bypassed. Staff passwords, roles and device/two-factor settings remain managed there. Role and active status are rechecked on protected backend requests.

Backend endpoints under `/api/v1/portal`: `POST /login`, `POST /register`, `GET /me`, `POST /logout`, `PATCH /profile`, `GET /admin/users`, `GET /admin/customers`. Frontend `/api/session/*` handlers enforce matching Origin headers on writes. Registration cannot assign staff roles. Directory responses exclude password hashes, SMTP settings, salts and authenticator secrets.

Admin routes have a server-side session and role guard independent of local storage. Staff/customer directories use live database records. Existing catalog editing/settings screens remain labelled local demo tools; they do not gain legacy database write access. Checkout/order flows remain separate.

Checks: backend build, `npm test`, and manual `node check-portal.mjs`. The manual check creates temporary customer/staff fixtures, verifies login, access separation, profile changes, logout, MFA and replay rejection, and removes its fixtures in `finally`. It needs no real account password. Run such fixture checks only in development.
