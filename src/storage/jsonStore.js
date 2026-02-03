const fs = require("fs/promises");
const path = require("path");

async function readJsonArray(filePath) {
    try {
        const text = await fs.readFile(filePath, "utf-8");
        const data = JSON.parse(text);
        if (!Array.isArray(data)) throw new Error("JSON must be an array");
        return data;
    } catch (e) {

        if (e && e.code === "ENOENT") {
            await writeJsonArray(filePath, []);
            return [];
        }
        throw e;
    }
}

async function writeJsonArray(filePath, arr) {
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
    const text = JSON.stringify(arr, null, 2);
    await fs.writeFile(filePath, text, "utf-8");
}

function uid(prefix = "") {
    return prefix + Math.random().toString(16).slice(2) + Date.now().toString(16);
}

module.exports = {
    readJsonArray,
    writeJsonArray,
    uid
};
