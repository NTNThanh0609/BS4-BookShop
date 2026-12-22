
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { requireAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

// API đăng nhập
router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
    !password ||
    username.length > 50 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      success: false,
      message: "Thông tin đăng nhập không hợp lệ."
    });
  }

  try {
    const result = await pool.query(
      `SELECT admin_id, username, full_name,
              password_hash, role, token_version
       FROM bs4.admin_users
       WHERE username = $1
         AND is_active = TRUE
         AND role = 'ADMIN'`,
      [username.trim()]
    );

    const user = result.rows[0];

    if (
      !user ||
      !(await bcrypt.compare(password, user.password_hash))
    ) {
      return res.status(401).json({
        success: false,
        message: "Sai tài khoản hoặc mật khẩu."
      });
    }

    const token = jwt.sign(
      {
        role: user.role,
        token_version: user.token_version
      },
      process.env.JWT_SECRET,
      {
        subject: String(user.admin_id),
        algorithm: "HS256",
        expiresIn: process.env.JWT_EXPIRES_IN || "8h"
      }
    );

    return res.json({
      success: true,
      message: "Đăng nhập thành công.",
      token,
      user: {
        admin_id: user.admin_id,
        username: user.username,
        full_name: user.full_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể đăng nhập."
    });
  }
});

// API lấy thông tin tài khoản
router.get("/me", requireAdmin, (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

// API đổi mật khẩu
router.post("/change-password", requireAdmin, async (req, res) => {
  const {
    currentPassword,
    newPassword,
    confirmPassword
  } = req.body ?? {};

  if (
    typeof currentPassword !== "string" ||
    typeof newPassword !== "string" ||
    typeof confirmPassword !== "string" ||
    !currentPassword ||
    Buffer.byteLength(currentPassword, "utf8") > 72
  ) {
    return res.status(400).json({
      success: false,
      message: "Thông tin mật khẩu không hợp lệ."
    });
  }

  if (
    newPassword.length < 12 ||
    Buffer.byteLength(newPassword, "utf8") > 72 ||
    !newPassword.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Mật khẩu mới phải có ít nhất 12 ký tự và không vượt quá 72 byte."
    });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Xác nhận mật khẩu không khớp."
    });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({
      success: false,
      message: "Mật khẩu mới phải khác mật khẩu hiện tại."
    });
  }

  try {
    const result = await pool.query(
      `SELECT password_hash, token_version
       FROM bs4.admin_users
       WHERE admin_id = $1
         AND is_active = TRUE
         AND role = 'ADMIN'`,
      [req.user.admin_id]
    );

    const account = result.rows[0];

    if (!account) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản không hợp lệ."
      });
    }

    const validPassword = await bcrypt.compare(
      currentPassword,
      account.password_hash
    );

    if (!validPassword) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không chính xác."
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    const updated = await pool.query(
      `UPDATE bs4.admin_users
       SET password_hash = $1,
           token_version = token_version + 1,
           updated_at = NOW()
       WHERE admin_id = $2
         AND token_version = $3
         AND is_active = TRUE
         AND role = 'ADMIN'`,
      [
        passwordHash,
        req.user.admin_id,
        account.token_version
      ]
    );

    if (updated.rowCount !== 1) {
      return res.status(409).json({
        success: false,
        message: "Tài khoản đã thay đổi. Vui lòng đăng nhập lại."
      });
    }

    return res.json({
      success: true,
      message: "Đổi mật khẩu thành công. Vui lòng đăng nhập lại."
    });

  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật mật khẩu."
    });
  }
});

export default router;
