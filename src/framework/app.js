const http = require("http");
const { URL } = require("url");
const { JSON_BODY_LIMIT } = require("../config");

function compilePath(path) {

    const keys = [];
    const pattern = path
        .split("/")
        .filter(Boolean)
        .map((part) => {
            if (part.startsWith(":")) {
                keys.push(part.slice(1));
                return "([^/]+)";
            }

            return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("/");

    const regex = new RegExp("^/" + pattern + "/?$");
    return { regex, keys };
}

function createApp() {
    const middlewares = [];
    const errorMiddlewares = [];
    const routes = [];

    function enhanceReqRes(req, res) {

        const u = new URL(req.url, "http://localhost");
        req.query = Object.fromEntries(u.searchParams.entries());


        req.params = {};


        req.body = undefined;


        res.status = function (code) {
            res.statusCode = code;
            return res;
        };


        res.send = function (data) {
            if (data === undefined) {
                res.end();
                return;
            }


            if (Buffer.isBuffer(data)) {
                if (!res.getHeader("Content-Type")) {
                    res.setHeader("Content-Type", "application/octet-stream");
                }
                res.end(data);
                return;
            }


            if (typeof data === "object") {
                return res.json(data);
            }


            if (!res.getHeader("Content-Type")) {
                res.setHeader("Content-Type", "text/plain; charset=utf-8");
            }
            res.end(String(data));
        };


        res.json = function (obj) {
            if (!res.getHeader("Content-Type")) {
                res.setHeader("Content-Type", "application/json; charset=utf-8");
            }
            res.end(JSON.stringify(obj));
        };
    }

    function matchRoute(method, pathname) {
        for (const r of routes) {
            if (r.method !== method) continue;
            const m = pathname.match(r.compiled.regex);
            if (!m) continue;

            const params = {};
            r.compiled.keys.forEach((k, idx) => {
                params[k] = decodeURIComponent(m[idx + 1]);
            });

            return { route: r, params };
        }
        return null;
    }

    function runChain(chain, req, res, done) {
        let i = 0;
        function next(err) {
            if (res.writableEnded) return;

            if (err) return done(err);
            const fn = chain[i++];
            if (!fn) return done();

            try {
                fn(req, res, next);
            } catch (e) {
                done(e);
            }
        }
        next();
    }

    function runErrorChain(err, req, res) {
        let i = 0;
        function next(nextErr) {
            const current = nextErr || err;
            const fn = errorMiddlewares[i++];

            if (!fn) {

                if (!res.writableEnded) {
                    res.statusCode = 500;
                    res.setHeader("Content-Type", "application/json; charset=utf-8");
                    res.end(
                        JSON.stringify({
                            error: "Internal Server Error",
                            message: String(current && current.message ? current.message : current)
                        })
                    );
                }
                return;
            }

            try {
                fn(current, req, res, next);
            } catch (e) {
                next(e);
            }
        }
        next(err);
    }

    function handler(req, res) {
        enhanceReqRes(req, res);

        const u = new URL(req.url, "http://localhost");
        const pathname = u.pathname;

        const found = matchRoute(req.method, pathname);
        const routeHandlers = found ? found.route.handlers : null;

        if (found) req.params = found.params;

        const chain = [...middlewares, ...(routeHandlers || [])];

        runChain(chain, req, res, (err) => {
            if (err) return runErrorChain(err, req, res);

            if (!routeHandlers) {
                if (!res.writableEnded) {
                    res.status(404).json({ error: "Not Found", path: pathname, method: req.method });
                }
                return;
            }


            if (!res.writableEnded) {
                res.status(204).send();
            }
        });
    }


    const app = {};

    app.use = function (fn) {

        if (typeof fn !== "function") throw new TypeError("middleware must be a function");
        if (fn.length === 4) errorMiddlewares.push(fn);
        else middlewares.push(fn);
        return app;
    };

    function register(method, path, ...handlers) {
        if (!path || typeof path !== "string") throw new TypeError("path must be a string");
        if (handlers.length === 0) throw new TypeError("handler is required");
        handlers.forEach((h) => {
            if (typeof h !== "function") throw new TypeError("handler must be a function");
        });

        routes.push({
            method: method.toUpperCase(),
            path,
            compiled: compilePath(path),
            handlers
        });
        return app;
    }

    app.get = (path, ...handlers) => register("GET", path, ...handlers);
    app.post = (path, ...handlers) => register("POST", path, ...handlers);
    app.put = (path, ...handlers) => register("PUT", path, ...handlers);
    app.patch = (path, ...handlers) => register("PATCH", path, ...handlers);
    app.delete = (path, ...handlers) => register("DELETE", path, ...handlers);


    app.json = function () {
        return function (req, res, next) {
            const method = req.method.toUpperCase();
            if (method === "GET" || method === "HEAD") return next();

            const ct = String(req.headers["content-type"] || "");
            const isJson = ct.includes("application/json") || ct.includes("application/*+json");

            if (!isJson) {

                return next();
            }

            let raw = "";
            req.on("data", (chunk) => {
                raw += chunk;

                if (raw.length > JSON_BODY_LIMIT) {
                    raw = "";
                    res.statusCode = 413;
                    res.setHeader("Content-Type", "application/json; charset=utf-8");
                    res.end(JSON.stringify({ error: "Payload Too Large" }));
                    req.destroy();
                }
            });

            req.on("end", () => {
                if (res.writableEnded) return;
                if (!raw) {
                    req.body = {};
                    return next();
                }
                try {
                    req.body = JSON.parse(raw);
                    next();
                } catch (e) {
                    res.status(400).json({ error: "Invalid JSON" });
                }
            });

            req.on("error", (e) => next(e));
        };
    };

    app.listen = function (port, cb) {
        const server = http.createServer(handler);
        server.listen(port, cb);
        return server;
    };

    return app;
}

module.exports = { createApp };
