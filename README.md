# PDFJuggle — MCP server (starter, v0.1.0)

This standalone Node.js 22 service does not modify the existing PDFJuggle website. Its five MCP tools open a browser editor; they do not read chat attachments or process PDF bytes on the MCP server. Files must be selected in the widget. The editor uses pdf-lib bundled into its HTML, with no third-party script CDN or PDF upload. The result is a new copy via a browser download. Password-protected PDFs are unsupported; PDF forms, signatures, bookmarks and metadata may not be preserved. No account or payment is required by the starter.

## Run locally

```
npm install
npm test
npm start
```

Visit http://localhost:8787/editor to test the standalone browser editor; MCP endpoint is http://localhost:8787/mcp. Test all five operations, valid and invalid ranges, corrupt/encrypted PDFs, download, limits, and input ordering. Run `npm audit` and review dependency versions before deploying. Commit the generated package-lock.json and use npm ci for repeatable builds. Do not expose any development server or secret.

## Deploy

Deploy the Node service (or supplied Dockerfile) to a host that supports persistent HTTP services, with public HTTPS and a reverse proxy. Configure DNS for your chosen host. Suggested hostname: mcp.pdfjuggle.com (not verified or deployed). Set PORT as required by your host; point the proxy at the service. Set OPENAI_CHALLENGE_TOKEN to the exact challenge only if requested in the dashboard. Confirm the correct challenge path with the portal. Use an edge rate limiter and request size limit; never log request bodies. Verify connectivity, public HTTPS, and MCP behavior. For production, review availability, dependencies, security and privacy with your website owner. No OAuth is used because the starter does not access accounts or stored user data.

## Test in ChatGPT

Follow https://developers.openai.com/plugins/deploy/submission and https://developers.openai.com/plugins/build/chatgpt-ui. Create a custom MCP connection in an eligible developer workspace, select the published HTTPS /mcp endpoint, scan tools and test the widget. Browser file picker, iframe handshake and blob download must be tested on actual supported hosts (ChatGPT and Codex as applicable); this environment could not verify them. If a host blocks blob downloads, use a supported, explicit user-consented file export flow and update the privacy policy accordingly. Do not claim that a PDF was processed until the user completes processing in the widget.

## Public directory

1. Verify individual or business identity at platform.openai.com. Open https://platform.openai.com/plugins and use a global-data-residency project with Apps Management Write permission.
2. Extract the separate PDFJuggle-directory-draft.zip, edit mcp.json to your real HTTPS endpoint, and ensure author/publisher metadata reflects your verified identity. Rezip the files at the archive root, not inside an enclosing folder. The suggested MCP hostname is a placeholder until you deploy it.
3. Supply your original PDFJuggle logo in the dashboard (or add a square assets/logo.png and set both logo and composerIcon in extensions.com.openai.interface). Minimum 48×48, max 5 MiB; 512×512 PNG is a sensible choice. The inline image was not available as raw bytes in this environment, so no substitute was embedded.
4. Add real, public HTTPS support, privacy policy and terms URLs (supportURL, privacyPolicyURL, termsOfServiceURL). Check that they are accessible to reviewers and accurate. The website returned HTTP 403 here, so its existing policy pages could not be confirmed. Do not submit placeholder URLs. Confirm the publication country settings: the draft requests no country allowlist; availability remains subject to OpenAI and legal requirements.
5. Upload ZIP, choose With MCP, set no authentication, scan tools, resolve validation findings, complete domain ownership challenge if prompted. The ZIP includes five positive and three negative review scenarios, not actual completed test results. Run them and record a reviewer-accessible demo video. Add its URL in Review details or review.demo_recording_url in plugin.json. Verify all required fields and submit for review. After approval, select Publish. Searchability is not guaranteed until publication, and placement for generic PDF keywords is not guaranteed.

## Privacy policy content to review (not a final legal policy)

Describe that the editor uses local device-selected PDFs to perform requested operations, does not send selected PDFs to the PDFJuggle MCP server, creates a new file for local download, and does not require sign-in. Explain any hosting logs, retention, analytics, security, contact address, rights, and applicable jurisdictions based on your real deployment. Explain that ChatGPT separately handles conversation and plugin tool arguments, such as requested page numbers. Do not claim zero logging or retention unless confirmed. Publish real terms and support information as well.

## Verification status

Three page-range unit tests passed; server and widget JavaScript syntax checked. Dependency installation failed in this environment due to DNS/network access, so the server, PDF processing, dependency compatibility, host integration and review cases are not end-to-end verified. This is starter source, not a live or approved plugin.
