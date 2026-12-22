import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "../src/db.js";

async function createAdmin() {
  const username = "admin";
  const fullName = "Administrator";
  const password = process.env.ADMIN_INITIAL_PASSWORD;

  try {
    if (!password || password.length < 12) {
      throw new Error("Mat khau phai co it nhat 12 ky tu.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO bs4.admin_users
        (username, full_name, password_hash, role)
       VALUES ($1, $2, $3, 'ADMIN')
       ON CONFLICT (username) DO NOTHING
       RETURNING admin_id, username, full_name, role`,
      [username, fullName, passwordHash]
    );

    if (result.rowCount === 0) {
      console.log("Tai khoan admin da ton tai.");
    } else {
      console.log("Tao tai khoan Admin thanh cong!");
      console.table(result.rows);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

createAdmin();