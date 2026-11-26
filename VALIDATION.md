# Validation notes

Run focused checks appropriate to each change. No mandatory checklist, automatic release gate or routine log updates.

Generated reports and screenshots stay local under ignored reports/ and .work/ directories. Historical passes do not establish current release readiness, device performance or accessibility certification. Current contracts belong in source types and component Documentation.

Use npm run build for types and production outputs, npm test for unit tests, npm run lint for source checks, and npm run smoke for the installed package. Browser checks are available through npm run test:browser.
