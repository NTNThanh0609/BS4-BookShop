
import jwt from "jsonwebtoken";
import { pool } from "../db.js";

export async function requireAdmin(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Bạn chưa đăng nhập."
    });
  }

  let decoded;

  try {
    const token = authorization.slice(7);

    decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    if (
      typeof decoded !== "object" ||
      !/^\d+$/.test(decoded.sub || "") ||
      !Number.isInteger(decoded.token_version)
    ) {
      throw new Error("Invalid token");
    }
  } catch {
    return res.status(401).json({
      success: false,
      message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn."
    });
  }

  try {
    const result = await pool.query(
      `SELECT admin_id, username, full_name,
              role, token_version
       FROM bs4.admin_users
       WHERE admin_id = $1
         AND is_active = TRUE
         AND role = 'ADMIN'`,
      [decoded.sub]
    );

    if (result.rowCount === 0) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền quản trị."
      });
    }

    const user = result.rows[0];

    if (decoded.token_version !== user.token_version) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại."
      });
    }

    req.user = {
      admin_id: user.admin_id,
      username: user.username,
      full_name: user.full_name,
      role: user.role
    };

    next();
  } catch (error) {
    console.error("AUTH ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Lỗi xác thực tài khoản."
    });
  }
}
