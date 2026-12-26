#!/usr/bin/env node
// Compare .env with .env.example. Prints names only, never values.
const fs = require('node:fs');

/** Returns a Map of variable name -> whether it has a value. */
function parse(text) {
  const vars = new Map();
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][\w.-]*)\s*=\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    let value = m[2].trim();
    const quote = /^["'`]/.exec(value)?.[0];
    if (quote) {
      // A quoted value may continue on later lines, for example a private key.
      const closes = (s) => (quote === '"' ? s.replace(/\\./g, '') : s).includes(quote);
      let body = value.slice(1);
      if (!closes(body)) {
        const end = lines.findIndex((l, n) => n > i && closes(l));
        if (end !== -1) { body = lines.slice(i, end + 1).join('\n'); i = end; }
      }
      value = body.startsWith(quote) ? '' : body;
    } else {
      value = value.replace(/(^|\s)#.*$/, '').trim();
    }
    vars.set(m[1], value !== '');
  }
  return vars;
}

function compare(exampleText, envText) {
  const example = parse(exampleText);
  const env = parse(envText);
  return {
    missing: [...example.keys()].filter((k) => !env.has(k)),
    empty: [...example].filter(([k, filled]) => filled && env.get(k) === false).map(([k]) => k),
    extra: [...env.keys()].filter((k) => !example.has(k)),
  };
}

function main(args) {
  const strict = args.includes('--strict');
  const files = args.filter((a) => a !== '--strict');
  if (files.length > 2 || files.some((f) => f.startsWith('-'))) {
    console.error('Usage: envmatch [--strict] [.env.example] [.env]');
    return 2;
  }
  const [examplePath = '.env.example', envPath = '.env'] = files;
  let result;
  try {
    result = compare(fs.readFileSync(examplePath, 'utf8'), fs.readFileSync(envPath, 'utf8'));
  } catch (e) {
    console.error(e.message);
    return 2;
  }
  const show = (title, names) => names.length && console.log(`${title}:\n${names.map((n) => `  ${n}`).join('\n')}`);
  show(`Missing from ${envPath}`, result.missing);
  show(`Empty in ${envPath}`, result.empty);
  show(`Not documented in ${examplePath}`, result.extra);
  const failed = result.missing.length || result.empty.length || (strict && result.extra.length);
  if (!failed) console.log(`${envPath} has every variable from ${examplePath}`);
  return failed ? 1 : 0;
}

module.exports = { parse, compare, main };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
