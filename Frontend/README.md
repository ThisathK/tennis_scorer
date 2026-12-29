# Tennisco frontend

Plain HTML, CSS and JavaScript. There is nothing to install or build.

## Run it

Start the backend, from `Backend/`:

    python3 -m uvicorn api:app

Then the frontend, from `Frontend/`:

    python3 serve.py

- Home page: http://127.0.0.1:5500/
- Scorer: http://127.0.0.1:5500/scorer/

`serve.py` serves `public/` and passes `/api/...` on to the backend, so the
browser sees one address and the backend needs no CORS setup. Use
`--host 0.0.0.0` to reach it from a phone on the same Wi-Fi, and `--port` or
`--backend` to change addresses. If the backend isn't running, the scorer
switches to a demo mode that keeps matches in the browser.

The pages use JavaScript modules, so open them through `serve.py`, not by
double-clicking the HTML files.

## Layout

    serve.py                  local server and /api proxy
    public/                   everything the browser can load
      index.html              home page
      scorer/index.html       scorer
      assets/
        css/
          fonts.css           Inter, shared
          tokens.css          colours, shared
          home.css            home page
          scorer/             base, setup screen, scoring screen, dialogs
        js/
          home/scoreboard.js  the try-it scoreboard on the home page
          scorer/
            main.js           starts the scorer
            session.js        whether the backend or demo mode is in use
            api/backend.js    every call to the FastAPI app
            api/demo.js       the same functions, kept in the browser
            rules.js          tennis rules, mirroring Backend/engine
            formats.js        format names and their backend keys
            store.js          localStorage
            dom.js            element lookup
            screens/          setup.js and play.js
        fonts/, images/

If a scoring rule changes in `Backend/engine`, change `rules.js` to match.
