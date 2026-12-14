import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { CallToolResultSchema, ListToolsResultSchema } from '@modelcontextprotocol/sdk/types.js';
import { WhoisClient } from '../src/whois-client.js';
import { ListTLDsTool, WhoisLookupTool } from '../src/whois-tools.js';

const path = relative => fileURLToPath(new URL(relative, import.meta.url));
const pkg = JSON.parse(readFileSync(path('../package.json'), 'utf8'));
const CR = String.fromCharCode(13), LF = String.fromCharCode(10);

test('lookups reject anything that is not a plain domain before opening a socket', async () => {
  const client = new WhoisClient();
  for (const input of ['example.com' + CR + LF + 'help', 'http://example.com', 'example.com/path', 'user@example.com',
    '127.0.0.1', 'example', '-h example.com', 'exa mple.com', 'a'.repeat(64) + '.com', '', null, 42, {}]) {
    await assert.rejects(client.lookupDomain(input), Error, JSON.stringify(input));
  }
});

test('server selection uses own string entries only', async () => {
  const client = new WhoisClient();
  for (const tld of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) assert.equal(client.getWhoisServer(tld), null, tld);
  assert.equal(typeof client.getWhoisServer('COM'), 'string');
  const result = await client.lookupDomain('example.constructor');
  assert.equal(result.found, false);
  assert.match(result.error, /No WHOIS server found/);
});

test('a failing sale-signal check keeps the WHOIS result and list limits are validated', async () => {
  const lookup = new WhoisLookupTool({ lookupDomain: async domain => ({ domain, found: true, parsed: { registrar: 'Synthetic' } }) });
  // Not a DNS name, so the sale check rejects, while the stubbed WHOIS result is kept.
  const result = await lookup.execute({ domain: 'not a domain', include_for_sale: true });
  assert.equal(result.registrar, 'Synthetic');
  assert.deepEqual(result.for_sale, { status: 'unknown', prices: [] });
  const list = new ListTLDsTool({ getAvailableTLDs: () => ['a', 'b', 'c'] });
  assert.equal((await list.execute({ limit: 2 })).returnedCount, 2);
  assert.equal((await list.execute()).returnedCount, 3);
  for (const limit of [0, -1, 1.5, '2']) await assert.rejects(list.execute({ limit }));
});

for (const entrypoint of ['../src/index.js', '../build/index.js']) {
  test(`${entrypoint}: reports the package version, annotates tools and rejects bad input over stdio`, { timeout: 10000 }, async () => {
    const transport = new StdioClientTransport({ command: process.execPath, args: [path(entrypoint)], env: {}, stderr: 'pipe' });
    const client = new Client({ name: 'synthetic-safety-client', version: '1.0.0' }, { capabilities: {} });
    try {
      await client.connect(transport);
      assert.deepEqual(client.getServerVersion(), { name: 'whois-mcp', version: pkg.version });
      const { tools } = await client.request({ method: 'tools/list' }, ListToolsResultSchema);
      assert.deepEqual(tools.map(tool => [tool.name, tool.annotations?.readOnlyHint]),
        [['whois_lookup', true], ['refresh_whois_servers', false], ['list_supported_tlds', true], ['domain_for_sale', true]]);
      for (const tool of tools) assert.equal(tool.inputSchema.additionalProperties, false, tool.name);
      for (const [name, args] of [
        ['whois_lookup', { domain: 'example.com' + CR + LF + 'help' }],
        ['whois_lookup', { domain: 'https://example.com' }],
        ['whois_lookup', {}],
        ['domain_for_sale', { domain: 'example.com/x' }],
        ['list_supported_tlds', { limit: -5 }],
        ['unknown_tool', {}],
      ]) {
        const result = await client.request({ method: 'tools/call', params: { name, arguments: args } }, CallToolResultSchema);
        assert.equal(result.isError, true, name + ' ' + JSON.stringify(args));
      }
      const listed = await client.request({ method: 'tools/call', params: { name: 'list_supported_tlds', arguments: { limit: 3 } } }, CallToolResultSchema);
      assert.equal(JSON.parse(listed.content[0].text).returnedCount, 3);
    } finally {
      await client.close();
    }
  });
}

test('the build parser handles wrapped JPRS redaction and access denials', async () => {
  const { parseWhoisData, isRateLimited } = await import('@domaindetails/whois-parser');
  const contact = 'Contact Information:\n[Postal Address] Tokyo\n    Japan\n    REDACTED\n    hidden\n[Postal code] 100-0000';
  assert.equal(parseWhoisData(contact, 'test.jp').jprs.publicContact.address, 'Tokyo\nJapan');
  assert.equal(isRateLimited('access will only be enabled for\r\n        IP addresses authorised by the registry'), true);
});
