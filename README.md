# Revisit Self-Chat Wrapped
Deploy this repository as a Vercel project with no framework preset. Connect a Postgres instance, run schema.sql and set DATABASE_URL to the pooled connection string in the project's environment. Deploy again after changing env vars. Do not put credentials in git.
  
The public homepage polls /api/generations. The metric is distinct participating browser profiles, not people. Browsers that block storage or use another profile cannot be reliably deduplicated. Old aggregate events cannot be mapped to a browser identity, so this count starts fresh.

The optional signup saves emails and consent dates. It does not create an app account or send email. View signups privately in Postgres with SELECT email, consent_at FROM update_signups ORDER BY consent_at DESC; Use a mailing tool with unsubscribe support for sending and remove withdrawn subscribers. Avoid placing the list in a public repo. The endpoints are public write endpoints. Configure host-level rate limiting before high-traffic promotion. The counter can be inflated by a scripted client.

Chat processing remains entirely in browser memory. No sender labels or message contents go to the server.

