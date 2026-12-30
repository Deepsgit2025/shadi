/* eslint-disable @typescript-eslint/no-explicit-any */
// Lightweight in-memory fallback when node:sqlite is unavailable in edge/worker runtimes.

interface TableStore {
  autoId: number;
  rows: Record<string, any>[];
}

const g = globalThis as unknown as { __shadiMemDb?: Map<string, TableStore> };
if (!g.__shadiMemDb) {
  g.__shadiMemDb = new Map();
}

function getTable(name: string): TableStore {
  const map = g.__shadiMemDb!;
  if (!map.has(name)) {
    map.set(name, { autoId: 0, rows: [] });
  }
  return map.get(name)!;
}

export class MemoryStatement {
  constructor(private sql: string) {}

  run(...params: unknown[]): { lastInsertRowid: number; changes: number } {
    const q = this.sql.trim().replace(/\s+/g, " ");

    // INSERT
    const insMatch = q.match(
      /^INSERT(?:\s+OR\s+(?:REPLACE|IGNORE))?\s+INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i
    );
    if (insMatch) {
      const table = getTable(insMatch[1]);
      const cols = insMatch[2].split(",").map((c) => c.trim());
      const vals = insMatch[3].split(",").map((v) => v.trim());
      const row: Record<string, any> = {};
      let pIdx = 0;
      cols.forEach((col, i) => {
        const v = vals[i];
        if (v === "?") {
          row[col] = params[pIdx++];
        } else if (v?.startsWith("'") && v.endsWith("'")) {
          row[col] = v.slice(1, -1);
        } else if (v !== undefined && !Number.isNaN(Number(v))) {
          row[col] = Number(v);
        } else {
          row[col] = null;
        }
      });
      if (!row.id) {
        table.autoId += 1;
        row.id = table.autoId;
      } else {
        table.autoId = Math.max(table.autoId, Number(row.id));
        const existingIdx = table.rows.findIndex((r) => r.id === row.id);
        if (existingIdx >= 0) {
          if (/OR REPLACE/i.test(q)) {
            table.rows[existingIdx] = row;
            return { lastInsertRowid: row.id, changes: 1 };
          }
          if (/OR IGNORE/i.test(q)) {
            return { lastInsertRowid: row.id, changes: 0 };
          }
        }
      }
      table.rows.push(row);
      return { lastInsertRowid: row.id, changes: 1 };
    }

    // UPDATE
    const updMatch = q.match(/^UPDATE\s+(\w+)\s+SET\s+(.+?)(?:\s+WHERE\s+(.+))?$/i);
    if (updMatch) {
      const table = getTable(updMatch[1]);
      const setParts = updMatch[2].split(",").map((s) => s.trim());
      let pIdx = 0;
      const updates: Record<string, any> = {};
      for (const part of setParts) {
        const [k, rawV] = part.split("=").map((s) => s.trim());
        if (rawV === "?") {
          updates[k] = params[pIdx++];
        } else if (rawV === "NULL") {
          updates[k] = null;
        } else if (rawV?.startsWith("'") && rawV.endsWith("'")) {
          updates[k] = rawV.slice(1, -1);
        } else if (rawV && !Number.isNaN(Number(rawV))) {
          updates[k] = Number(rawV);
        }
      }
      let changes = 0;
      const whereClause = updMatch[3] || "";
      const targetId = whereClause.includes("id = ?") ? params[pIdx] : undefined;
      for (const r of table.rows) {
        if (targetId === undefined || r.id === targetId) {
          Object.assign(r, updates);
          changes++;
        }
      }
      return { lastInsertRowid: 0, changes };
    }

    // DELETE
    const delMatch = q.match(/^DELETE\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+))?$/i);
    if (delMatch) {
      const table = getTable(delMatch[1]);
      const before = table.rows.length;
      if (delMatch[2]?.includes("id = ?")) {
        table.rows = table.rows.filter((r) => r.id !== params[0]);
      } else if (delMatch[2]?.includes("is_demo = 1")) {
        table.rows = table.rows.filter((r) => r.is_demo !== 1);
      }
      return { lastInsertRowid: 0, changes: before - table.rows.length };
    }

    return { lastInsertRowid: 0, changes: 0 };
  }

  get(...params: unknown[]): any {
    const q = this.sql.trim().replace(/\s+/g, " ");
    if (/SELECT COUNT\(\*\)/i.test(q)) {
      const m = q.match(/FROM\s+(\w+)/i);
      const rows = m ? getTable(m[1]).rows : [];
      return { count: rows.length };
    }
    if (/SELECT\s+COALESCE\(SUM/i.test(q)) {
      const guests = getTable("guests").rows;
      return {
        total_headcount: guests.reduce((s, g) => s + Number(g.guest_count || 0), 0),
        confirmed_headcount: guests
          .filter((g) => g.rsvp_status === "Confirmed")
          .reduce((s, g) => s + Number(g.guest_count || 0), 0),
        total_families: guests.length,
      };
    }
    if (/SUM\(CASE WHEN status IN/i.test(q)) {
      const rooms = getTable("rooms").rows;
      return {
        total_rooms: rooms.length,
        booked_rooms: rooms.filter((r) => r.status === "Occupied" || r.status === "Reserved")
          .length,
      };
    }
    if (/AS demo_records/i.test(q)) {
      return { demo_records: 0, live_records: 0 };
    }

    const allRows = this.all(...params);
    return allRows[0];
  }

  all(...params: unknown[]): any[] {
    const q = this.sql.trim().replace(/\s+/g, " ");
    if (/PRAGMA table_info/i.test(q)) return [];
    const m = q.match(/FROM\s+(\w+)/i);
    if (!m) return [];
    let rows = [...getTable(m[1]).rows];

    if (/WHERE\s+lower\(username\)\s*=\s*\?/i.test(q) && params[0]) {
      const u = String(params[0]).toLowerCase();
      rows = rows.filter((r) => String(r.username).toLowerCase() === u);
    } else if (/WHERE\s+id\s*=\s*\?/i.test(q) && params[0] !== undefined) {
      rows = rows.filter((r) => r.id === params[0]);
    } else if (/WHERE\s+share_slug\s*=\s*\?/i.test(q) && params[0]) {
      rows = rows.filter((r) => r.share_slug === params[0]);
    } else if (/WHERE\s+code\s*=\s*\?/i.test(q) && params[0]) {
      rows = rows.filter((r) => r.code === params[0]);
    }

    return rows;
  }
}

export class MemoryDatabase {
  exec(_sql: string) {
    // No-op for DDL in memory mode
  }
  prepare(sql: string) {
    return new MemoryStatement(sql);
  }
  close() {}
}
