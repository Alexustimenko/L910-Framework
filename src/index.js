const path = require("path");
const { createApp } = require("./framework/app");
const { readJsonArray, writeJsonArray, uid } = require("./storage/jsonStore");

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

const DEVICES_PATH = path.join(__dirname, "..", "data", "devices.json");
const CIRCUITS_PATH = path.join(__dirname, "..", "data", "circuits.json");

const app = createApp();


app.use(app.json());


app.use((req, res, next) => {
    const started = Date.now();
    res.on("finish", () => {
        const ms = Date.now() - started;
        console.log(`${req.method} ${req.url} -> ${res.statusCode} (${ms}ms)`);
    });
    next();
});


function randomFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function randomDevice() {
    const names = ["Multimeter", "Soldering Station", "Oscilloscope", "Power Supply", "Wire Stripper"];
    const tagsPool = ["repair", "measure", "lab", "portable", "pro", "budget", "electronics"];

    const tags = Array.from({ length: 3 }, () => randomFrom(tagsPool));

    return {
        id: uid("d_"),
        name: `${randomFrom(names)} ${Math.floor(Math.random() * 900 + 100)}`,
        powerW: Math.floor(Math.random() * 200) + 1,
        isPortable: Math.random() > 0.5,
        manufacturedAt: new Date(Date.now() - Math.floor(Math.random() * 1e10)).toISOString(),
        tags
    };
}

function randomCircuit() {
    const titles = ["LED Driver Circuit", "Amplifier Circuit", "Room Lighting Circuit", "Battery Charger Circuit"];
    const elementsPool = ["resistor", "capacitor", "diode", "MOSFET", "transformer", "breaker", "switch", "LED"];

    const elements = Array.from({ length: 3 }, () => randomFrom(elementsPool));

    return {
        id: uid("c_"),
        title: randomFrom(titles),
        voltageV: randomFrom([5, 9, 12, 24, 48, 110, 220]),
        isActive: Math.random() > 0.5,
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 1e10)).toISOString(),
        elements
    };
}


app.get("/devices", async (req, res, next) => {
    try {
        const list = await readJsonArray(DEVICES_PATH);


        let out = list;
        if (req.query.portable === "true") out = out.filter((x) => x.isPortable === true);
        if (req.query.portable === "false") out = out.filter((x) => x.isPortable === false);

        res.json(out);
    } catch (e) {
        next(e);
    }
});


app.get("/devices/:id", async (req, res, next) => {
    try {
        const list = await readJsonArray(DEVICES_PATH);
        const item = list.find((x) => x.id === req.params.id);
        if (!item) return res.status(404).json({ error: "Device not found" });
        res.json(item);
    } catch (e) {
        next(e);
    }
});


app.post("/devices", async (req, res, next) => {
    try {
        const list = await readJsonArray(DEVICES_PATH);

        const body = req.body && Object.keys(req.body).length ? req.body : randomDevice();


        const item = {
            id: uid("d_"),
            name: String(body.name ?? "Unnamed device"),
            powerW: Number(body.powerW ?? 0),
            isPortable: Boolean(body.isPortable ?? false),
            manufacturedAt: String(body.manufacturedAt ?? new Date().toISOString()),
            tags: Array.isArray(body.tags) ? body.tags.map(String) : []
        };

        list.push(item);
        await writeJsonArray(DEVICES_PATH, list);

        res.status(201).json(item);
    } catch (e) {
        next(e);
    }
});


app.put("/devices/:id", async (req, res, next) => {
    try {
        const list = await readJsonArray(DEVICES_PATH);
        const idx = list.findIndex((x) => x.id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: "Device not found" });

        const body = req.body && Object.keys(req.body).length ? req.body : randomDevice();

        const updated = {
            id: req.params.id,
            name: String(body.name ?? "Unnamed device"),
            powerW: Number(body.powerW ?? 0),
            isPortable: Boolean(body.isPortable ?? false),
            manufacturedAt: String(body.manufacturedAt ?? new Date().toISOString()),
            tags: Array.isArray(body.tags) ? body.tags.map(String) : []
        };

        list[idx] = updated;
        await writeJsonArray(DEVICES_PATH, list);

        res.json(updated);
    } catch (e) {
        next(e);
    }
});


app.patch("/devices/:id", async (req, res, next) => {
    try {
        const list = await readJsonArray(DEVICES_PATH);
        const idx = list.findIndex((x) => x.id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: "Device not found" });

        const current = list[idx];
        const body = req.body || {};

        const tagNoise = `patch_${Date.now()}`;

        const updated = {
            ...current,
            ...(body.name !== undefined ? { name: String(body.name) } : {}),
            ...(body.powerW !== undefined ? { powerW: Number(body.powerW) } : {}),
            ...(body.isPortable !== undefined ? { isPortable: Boolean(body.isPortable) } : {}),
            ...(body.manufacturedAt !== undefined ? { manufacturedAt: String(body.manufacturedAt) } : {}),
            ...(body.tags !== undefined
                ? { tags: Array.isArray(body.tags) ? body.tags.map(String) : current.tags }
                : {}),
            tags: Array.isArray(current.tags) ? [...current.tags, tagNoise] : [tagNoise],
            updatedAt: new Date().toISOString()
        };

        list[idx] = updated;
        await writeJsonArray(DEVICES_PATH, list);

        res.json(updated);
    } catch (e) {
        next(e);
    }
});


app.delete("/devices/:id", async (req, res, next) => {
    try {
        const list = await readJsonArray(DEVICES_PATH);
        const idx = list.findIndex((x) => x.id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: "Device not found" });

        const removed = list.splice(idx, 1)[0];
        await writeJsonArray(DEVICES_PATH, list);

        res.json({ ok: true, removed });
    } catch (e) {
        next(e);
    }
});


app.get("/circuits", async (req, res, next) => {
    try {
        const list = await readJsonArray(CIRCUITS_PATH);
        res.json(list);
    } catch (e) {
        next(e);
    }
});

app.get("/circuits/:id", async (req, res, next) => {
    try {
        const list = await readJsonArray(CIRCUITS_PATH);
        const item = list.find((x) => x.id === req.params.id);
        if (!item) return res.status(404).json({ error: "Circuit not found" });
        res.json(item);
    } catch (e) {
        next(e);
    }
});

app.post("/circuits", async (req, res, next) => {
    try {
        const list = await readJsonArray(CIRCUITS_PATH);

        const body = req.body && Object.keys(req.body).length ? req.body : randomCircuit();

        const item = {
            id: uid("c_"),
            title: String(body.title ?? "Untitled circuit"),
            voltageV: Number(body.voltageV ?? 0),
            isActive: Boolean(body.isActive ?? false),
            createdAt: String(body.createdAt ?? new Date().toISOString()),
            elements: Array.isArray(body.elements) ? body.elements.map(String) : []
        };

        list.push(item);
        await writeJsonArray(CIRCUITS_PATH, list);

        res.status(201).json(item);
    } catch (e) {
        next(e);
    }
});

app.put("/circuits/:id", async (req, res, next) => {
    try {
        const list = await readJsonArray(CIRCUITS_PATH);
        const idx = list.findIndex((x) => x.id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: "Circuit not found" });

        const body = req.body && Object.keys(req.body).length ? req.body : randomCircuit();

        const updated = {
            id: req.params.id,
            title: String(body.title ?? "Untitled circuit"),
            voltageV: Number(body.voltageV ?? 0),
            isActive: Boolean(body.isActive ?? false),
            createdAt: String(body.createdAt ?? new Date().toISOString()),
            elements: Array.isArray(body.elements) ? body.elements.map(String) : []
        };

        list[idx] = updated;
        await writeJsonArray(CIRCUITS_PATH, list);

        res.json(updated);
    } catch (e) {
        next(e);
    }
});


app.patch("/circuits/:id", async (req, res, next) => {
    try {
        const list = await readJsonArray(CIRCUITS_PATH);
        const idx = list.findIndex((x) => x.id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: "Circuit not found" });

        const current = list[idx];
        const body = req.body || {};

        const tick = `tick_${Date.now()}`;

        const updated = {
            ...current,
            ...(body.title !== undefined ? { title: String(body.title) } : {}),
            ...(body.voltageV !== undefined ? { voltageV: Number(body.voltageV) } : {}),
            ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
            ...(body.createdAt !== undefined ? { createdAt: String(body.createdAt) } : {}),
            ...(body.elements !== undefined
                ? { elements: Array.isArray(body.elements) ? body.elements.map(String) : current.elements }
                : {}),
            elements: Array.isArray(current.elements) ? [...current.elements, tick] : [tick],
            updatedAt: new Date().toISOString()
        };

        list[idx] = updated;
        await writeJsonArray(CIRCUITS_PATH, list);

        res.json(updated);
    } catch (e) {
        next(e);
    }
});

app.delete("/circuits/:id", async (req, res, next) => {
    try {
        const list = await readJsonArray(CIRCUITS_PATH);
        const idx = list.findIndex((x) => x.id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: "Circuit not found" });

        const removed = list.splice(idx, 1)[0];
        await writeJsonArray(CIRCUITS_PATH, list);

        res.json({ ok: true, removed });
    } catch (e) {
        next(e);
    }
});


app.use((err, req, res, next) => {
    console.error("ERROR:", err);
    if (res.writableEnded) return;

    res.status(500).json({
        error: "Unhandled error",
        message: String(err && err.message ? err.message : err)
    });
});


app.listen(PORT, () => {
    console.log(`Server started on http://localhost:${PORT}`);
    console.log("Routes:");
    console.log("  /devices, /devices/:id");
    console.log("  /circuits, /circuits/:id");
});
