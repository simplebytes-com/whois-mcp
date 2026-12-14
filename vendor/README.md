# WHOIS parser build input

The archive is the public package created with npm pack from
[whois-parser 22d77bd](https://github.com/simplebytes-com/whois-parser/tree/22d77bd68a7a165697aa1f854cd7796daf492e3e).
The lockfile contains the SHA-512 integrity check. To reproduce it, check out
that revision in a clean parser checkout and run `npm pack` with npm 12.2.3.
This snapshot includes the JPRS and bounded parsing fixes pending publication.

esbuild bundles the parser into the server. Consumers do not install the
archive or a second copy of the parser. Once the registry has the same
1.3.0 source, replace this dev dependency with the registry version, remove
the snapshot and rerun npm ci, npm test and a tarball installation check.
