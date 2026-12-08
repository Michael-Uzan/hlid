# Security review: NodeGoat

| | |
|---|---|
| Status | Completed |
| Model | anthropic / claude-sonnet-5-5 |
| Steps | 5 |
| Cost | $0.1142 |
| Duration | 28.4s |
| Generated | 2026-11-29T12:08:45.854Z |

> Every claim cites lines the agent read with `read_file`. The `tool-N` ids point to those calls in `trajectory.jsonl`.

## 1. Attack surface map

### Project overview

**Languages**

- JavaScript (Node.js) server code with HTML/swig templates — `server.js:1-16` _(read by tool-2)_

**Frameworks and runtimes**

- Express 4 with express-session, swig templates via consolidate, MongoDB driver 2.x — `package.json:7-23` _(read by tool-3)_

**How it runs**

- `npm start` runs `node server.js`. The app connects to MongoDB (MONGODB_URI or localhost default) and serves plain HTTP on PORT (default 4000). — `package.json:29-29`, `config/env/all.js:2-3`, `server.js:145-145` _(read by tool-3, tool-4, tool-2)_

### Attack surface

**Entry points**

- HTTP routes: login/signup/logout, profile, contributions, benefits, allocations/:userId, memos, /learn redirect, research, and a tutorial router. Most are behind a session-only isLoggedIn check. — `app/routes/index.js:30-79` _(read by tool-5)_
- /research makes an outbound HTTP request to a URL built from query parameters (SSRF) — `app/routes/research.js:15-16` _(read by tool-9)_

**Trust boundaries**

- Request body and query values reach eval(), a Mongo $where expression, a redirect and an outbound fetch with no sanitization. isLoggedIn only checks that session.userId exists. The admin check is not applied to /benefits. — `app/routes/contributions.js:32-32`, `app/routes/index.js:55-56`, `app/data/allocations-dao.js:77-79` _(read by tool-8, tool-5, tool-10)_

**Secrets and configuration**

- The cookie secret and crypto key are hardcoded in config/env/all.js. The DB URI and port come from environment variables. — `config/env/all.js:2-9` _(read by tool-4)_

**Dependencies**

- Dependencies are deliberately outdated or pinned to old versions (marked 0.3.5, needle 2.2.4, bcrypt-nodejs, swig, mongodb 2.x). The manifest marks them as 'a9 insecure components'. helmet, csurf and dont-sniff-mimetype are installed but their use in server.js is commented out. — `package.json:7-27`, `server.js:7-10` _(read by tool-3, tool-2)_

## 2. Observations (5)

### OBS-1 · eval() on request body fields (server-side code injection)

**Category:** risky-pattern · **Confidence:** high · **Supported by:** tool-8

POST /contributions passes req.body.preTax, afterTax and roth directly to eval(). The check that follows only tests the result for NaN and range, not the input.

**Impact and context:** Any logged-in user can run arbitrary JavaScript in the Node process. That gives access to the DB connection, the filesystem and the environment. The code comments call it intentional (NodeGoat training app). The commented-out parseInt is the fix.

**Evidence**

- `app/routes/contributions.js:30-34`

  ~~~
  const preTax = eval(req.body.preTax);
  const afterTax = eval(req.body.afterTax);
  const roth = eval(req.body.roth);
  ~~~

### OBS-2 · NoSQL/JS injection via $where with unsanitized threshold, plus IDOR on userId

**Category:** risky-pattern · **Confidence:** high · **Supported by:** tool-10, tool-12

The `threshold` query parameter is interpolated into a MongoDB $where JavaScript expression. The route also takes userId from the URL path instead of the session.

**Impact and context:** An authenticated user can inject JavaScript into the DB query. That allows data exfiltration, tautologies and DoS. Changing :userId lets them read other users' allocations (IDOR).

**Evidence**

- `app/data/allocations-dao.js:77-79`

  ~~~
  $where: `this.userId == ${parsedUserId} && this.stocks > '${threshold}'`
  ~~~
- `app/routes/allocations.js:16-21`

  ~~~
  const {
              userId
          } = req.params;
  ~~~

### OBS-3 · SSRF and open redirect from user-supplied URLs

**Category:** missing-validation · **Confidence:** high · **Supported by:** tool-9, tool-5

/research builds a URL from the req.query.url and req.query.symbol parameters, fetches it with needle, and writes the response body back to the client. /learn redirects to req.query.url without validation.

**Impact and context:** An authenticated user can make the server request internal hosts or cloud metadata endpoints and read the responses. The body is returned with Content-Type text/html, so remote content is also reflected. The open redirect can be used for phishing.

**Evidence**

- `app/routes/research.js:14-28`

  ~~~
  const url = req.query.url + req.query.symbol;
              return needle.get(url, (error, newResponse, body) => {
  ~~~
- `app/routes/index.js:70-73`

  ~~~
  return res.redirect(req.query.url);
  ~~~

### OBS-4 · Plaintext password storage and comparison, user enumeration, no session regeneration

**Category:** risky-pattern · **Confidence:** high · **Supported by:** tool-14, tool-7

Passwords are stored as received and compared with ===. Login returns separate "Invalid username" and "Invalid password" messages. The session ID is not regenerated on login.

**Impact and context:** A DB leak exposes every password in plaintext. Attackers can enumerate valid usernames. Session fixation is possible. The password policy is only 1-20 characters.

**Evidence**

- `app/data/user-dao.js:25-25`

  ~~~
  password //received from request param
  ~~~
- `app/data/user-dao.js:61-61`

  ~~~
  return fromDB === fromUser;
  ~~~
- `app/routes/session.js:116-116`

  ~~~
  req.session.userId = user._id;
  ~~~

### OBS-5 · Hardcoded session/crypto secrets; security middleware disabled; autoescape off; HTTP only

**Category:** hardcoded-secret · **Confidence:** high · **Supported by:** tool-4, tool-2

The cookie secret and crypto key are hardcoded in config/env/all.js. In server.js, helmet, csurf, cookie flags and HTTPS are commented out. Swig autoescape is disabled and the server listens over plain HTTP.

**Impact and context:** The known session secret allows cookie forgery or signature bypass. Without CSRF protection, HttpOnly/Secure flags or autoescaping, the app is exposed to CSRF, XSS and cookie theft. Traffic is sent in cleartext.

**Evidence**

- `config/env/all.js:8-9`

  ~~~
  cookieSecret: "session_cookie_secret_key_here",
      cryptoKey: "a_secure_key_for_crypto_here",
  ~~~
- `server.js:78-85`

  ~~~
  secret: cookieSecret,
  ~~~
- `server.js:135-142`

  ~~~
  autoescape: false
  ~~~
- `server.js:144-145`

  ~~~
  http.createServer(app).listen(port
  ~~~

## 3. What was checked

- server.js: middleware, session, templating and listener setup
- package.json: dependencies and scripts
- config/env/all.js: secrets and configuration
- app/routes/index.js: route table and auth middleware
- app/routes/session.js (lines 1-200): login, signup, session handling
- app/routes/contributions.js, research.js, allocations.js, profile.js
- app/data/user-dao.js and allocations-dao.js
- Not read: remaining DAOs and routes (memos, benefits, tutorial, error), the second half of session.js, Dockerfile, CI workflows, and the checked-in artifacts/cert/server.key

## 4. Run record

**Stop:** completed: Agent submitted a fully grounded report

- _No failures._
