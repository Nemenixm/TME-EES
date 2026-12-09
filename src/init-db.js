import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { pool } from "./db.js";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);
const schemaPath = path.join(currentDirectory, "..", "sql", "schema.sql");

try {
  const schema = await readFile(schemaPath, "utf8");
  await pool.query(schema);
  console.log("Base de datos preparada correctamente.");
} catch (error) {
  console.error("No se pudo preparar la base de datos:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
