# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-12-14

### Added
- RFC 10023 sale signals and asking prices through `domain_for_sale` and optional `include_for_sale` on `whois_lookup` (closes #2).
- Tool annotations: lookups and listings are marked read-only. `refresh_whois_servers` is marked as writing, because it rewrites the local server dictionary.

### Changed
- Bundle the reviewed 1.3.0 parser from a locked local build archive while npm publication is pending. Consumers no longer install the old parser.
- Check single-label sale signals, exclude the entire ARPA tree, and count DNS TXT octets correctly for UTF-8 text.
- The MCP server reports the package version (was fixed at 1.0.0).
- Upgrade `@modelcontextprotocol/sdk` from 0.6 to 1.32 and esbuild to 0.28. `npm audit` reports no known vulnerabilities.

### Security
- `whois_lookup` accepts only plain domain names. URLs, IP addresses, whitespace, line breaks and oversized labels are rejected before a WHOIS socket is opened, and names are sent as canonical ASCII.
- WHOIS server selection reads own dictionary entries only, so TLDs such as `constructor` no longer resolve to object internals.
- `refresh_whois_servers` starts the update script without a shell.
- A failed sale-signal check no longer discards a completed WHOIS result. `list_supported_tlds` validates `limit`.
- The publish workflow now stops when tests fail. Tests previously ran with `continue-on-error`.

## [1.1.0] - 2026-07-11

### Changed
- Replaced the vendored WHOIS parser with `@domaindetails/whois-parser@^1.2.0` — the shared, hardened parser used across DomainDetails. Fixes wrong-line captures, dropped `.ru`/`.jp` status fields, and adds sectioned-format support (.uk, .it, .nl, .ee, .dk, .fi, .at), nameserver/date normalization, IDN punycode and server-specific query formats (DENIC, JPRS, Verisign).

### Added
- `whois_lookup` now reports `available: true` with a message when a domain is unregistered (previously an unhelpful parse of the "no match" text)
- Rate-limit and access-restriction responses (.ch, .es, quota errors) are detected and returned as clear errors instead of empty data
- New parsed fields: `registrarUrl`, `registrarIanaId`, `registrarWhoisServer`, `abuseContactEmail`, `registrantCountry`

## [1.0.0] - 2025-10-30

### Added
- Initial release of whois-mcp
- Native WHOIS protocol implementation (TCP port 43)
- 877+ TLD support with comprehensive WHOIS server dictionary
- 169 ccTLD parsers with format-specific parsing logic
- Three MCP tools:
  - `whois_lookup`: Query domain registration data using proper WHOIS protocol
  - `list_supported_tlds`: List all supported TLDs
  - `refresh_whois_servers`: Update WHOIS server dictionary from IANA
- Comprehensive WHOIS parsing for:
  - Domain name and registration dates (creation, expiration, last modified)
  - Registrar and registry information
  - Registrant, admin, and technical contact information
  - Nameserver information
  - Domain status codes
  - DNSSEC signing status
- Format-specific parsers for diverse ccTLD formats:
  - .gg/.je style with natural language dates
  - .jp style with square bracket format
  - .kr style with dotted dates
  - .ru style with Cyrillic fields
  - .de, .it, .fr, .uk, .au, .nz, .ca and many more
- WHOIS parser integration from simplebytes-com/whois-parser
- Auto-updating WHOIS dictionary via fetch-iana-servers.js
- Model Context Protocol (MCP) integration via stdio transport
- Single-file executable built with esbuild
- GitHub Actions workflow for automated publishing
- Comprehensive documentation with examples
- Claude Desktop integration support

### Technical Details
- Protocol: Native WHOIS (TCP port 43) via Node.js net module
- Parser: Based on whois-parser with 169 ccTLD parsers
- Dictionary: whois_dict.json with 877+ WHOIS server mappings
- Update Script: fetch-iana-servers.js syncs latest TLDs from IANA
- Build: Single-file executable via esbuild
- Transport: MCP stdio for local execution

[1.0.0]: https://github.com/simplebytes-com/whois-mcp/releases/tag/v1.0.0
