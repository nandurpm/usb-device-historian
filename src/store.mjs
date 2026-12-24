import { DatabaseSync } from "node:sqlite";

export class UsbHistoryStore {
  constructor(path = "usb-device-historian.sqlite") {
    this.db = new DatabaseSync(path);
    this.db.exec(`CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY,name TEXT NOT NULL,manufacturer TEXT NOT NULL,vendor_id TEXT,product_id TEXT,category TEXT NOT NULL,source TEXT NOT NULL,first_seen TEXT NOT NULL,last_seen TEXT NOT NULL,observation_count INTEGER NOT NULL,connected INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT,device_id TEXT NOT NULL,timestamp TEXT NOT NULL,type TEXT NOT NULL,source TEXT NOT NULL);`);
  }
  recordCollected(collected, timestamp = new Date().toISOString()) {
    if (collected.warning || !Array.isArray(collected.devices)) return {observed: 0, disconnected: 0, skipped: true};
    return this.recordSnapshot(collected.devices, timestamp);
  }
  recordSnapshot(devices, timestamp = new Date().toISOString()) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
    const active = this.db.prepare("SELECT id FROM devices WHERE connected = 1").all();
    const seen = new Set(devices.map(device => device.id));
    const connect = this.db.prepare("INSERT INTO events (device_id,timestamp,type,source) VALUES (?,?,?,?)");
    const select = this.db.prepare("SELECT connected FROM devices WHERE id = ?");
    const upsert = this.db.prepare("INSERT INTO devices (id,name,manufacturer,vendor_id,product_id,category,source,first_seen,last_seen,observation_count,connected) VALUES (?,?,?,?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET name=excluded.name,manufacturer=excluded.manufacturer,vendor_id=excluded.vendor_id,product_id=excluded.product_id,category=excluded.category,source=excluded.source,last_seen=excluded.last_seen,observation_count=devices.observation_count+1,connected=1");
    for (const device of devices) { const previous = select.get(device.id); upsert.run(device.id, device.name, device.manufacturer, device.vendorId, device.productId, device.category, device.source, timestamp, timestamp, 1); if (!previous || previous.connected === 0) connect.run(device.id, timestamp, "connected", device.source); }
    const disconnect = this.db.prepare("UPDATE devices SET connected = 0 WHERE id = ?");
    for (const device of active) if (!seen.has(device.id)) { disconnect.run(device.id); connect.run(device.id, timestamp, "disconnected", "snapshot"); }
    this.db.exec("COMMIT");
    return { observed: devices.length, disconnected: active.filter(device => !seen.has(device.id)).length };
    } catch (error) { this.db.exec("ROLLBACK"); throw error; }
  }
  list(search = "") { const like = `%${search.toLowerCase()}%`; return this.db.prepare("SELECT * FROM devices WHERE lower(name) LIKE ? OR lower(manufacturer) LIKE ? OR lower(COALESCE(vendor_id,'')) LIKE ? OR lower(COALESCE(product_id,'')) LIKE ? ORDER BY last_seen DESC").all(like, like, like, like); }
  detail(id) { return { device: this.db.prepare("SELECT * FROM devices WHERE id = ?").get(id), events: this.db.prepare("SELECT * FROM events WHERE device_id = ? ORDER BY timestamp DESC").all(id) }; }
  timeline(id) { return this.db.prepare(id ? "SELECT * FROM events WHERE device_id = ? ORDER BY timestamp DESC" : "SELECT events.*, devices.name FROM events JOIN devices ON devices.id=events.device_id ORDER BY timestamp DESC").all(...(id ? [id] : [])); }
  close() { this.db.close(); }
}
