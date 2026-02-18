const path = require("path");

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

const DATA_DIR = path.join(__dirname, "..", "data");

const DEVICES_PATH = path.join(DATA_DIR, "devices.json");
const CIRCUITS_PATH = path.join(DATA_DIR, "circuits.json");

const JSON_BODY_LIMIT = 1_000_000;

const DEVICE_NAMES = ["Multimeter", "Soldering Station", "Oscilloscope", "Power Supply", "Wire Stripper"];
const DEVICE_TAGS_POOL = ["repair", "measure", "lab", "portable", "pro", "budget", "electronics"];

const CIRCUIT_TITLES = ["LED Driver Circuit", "Amplifier Circuit", "Room Lighting Circuit", "Battery Charger Circuit"];
const CIRCUIT_ELEMENTS_POOL = ["resistor", "capacitor", "diode", "MOSFET", "transformer", "breaker", "switch", "LED"];

module.exports = {
    PORT,
    DATA_DIR,
    DEVICES_PATH,
    CIRCUITS_PATH,
    JSON_BODY_LIMIT,
    DEVICE_NAMES,
    DEVICE_TAGS_POOL,
    CIRCUIT_TITLES,
    CIRCUIT_ELEMENTS_POOL
};
