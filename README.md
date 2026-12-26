# envmatch

Check that `.env` has every variable listed in `.env.example`. It prints variable names only, never their values. No dependencies.

*`.env` faylida qaysi sozlamalar yetishmayotganini koʻrsatadi. Qiymatlarni chiqarmaydi.*

## Usage

Requires Node.js 20 or newer. Copy `envmatch.js` into your project, then:

```sh
node envmatch.js                          # .env.example against .env
node envmatch.js config.example prod.env  # other files
node envmatch.js --strict                 # also fail on undocumented variables
```

Example output:

```
Missing from .env:
  DATABASE_URL
Empty in .env:
  SMTP_HOST
Not documented in .env.example:
  DEBUG_MODE
```

A variable counts as empty only if the example gives it a value. To check before every start, add this to `package.json`:

```json
"scripts": { "prestart": "node envmatch.js" }
```

Exit codes: 0 when everything matches, 1 when something is missing or empty, 2 when a file cannot be read.

## Known limits

It checks that values exist, not that they are correct. Variables set outside the file, for example by a hosting provider, are not seen.

## License

MIT
