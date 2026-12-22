
import { useState } from "react";
import "./Login.css";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ username, password })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Đăng nhập thất bại."
        );
      }

      onLogin(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bs4-login-page">
      <div className="bs4-login-container">
        <div className="bs4-login-brand">
          <img src="/bs4-logo.svg" alt="BS4" />
          <h1>BS4 BOOKSHOP</h1>
          <p>PAYMENT MANAGEMENT SYSTEM</p>
        </div>

        <form
          className="bs4-login-card"
          onSubmit={handleSubmit}
        >
          <h2>Đăng nhập quản trị</h2>
          <p>Chào mừng bạn trở lại hệ thống BS4.</p>

          {error && (
            <div className="bs4-login-error">
              {error}
            </div>
          )}

          <label htmlFor="admin-username">
            Tên đăng nhập
          </label>

          <input
            id="admin-username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="Nhập tên đăng nhập"
            autoComplete="username"
            required
          />

          <label htmlFor="admin-password">
            Mật khẩu
          </label>

          <div className="bs4-password-field">
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Ẩn" : "Hiện"}
            </button>
          </div>

          <button
            className="bs4-login-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>

          <div className="bs4-login-security">
            Hệ thống xác thực bảo mật
          </div>
        </form>

        <footer>
          BS4 BookShop V1.3 · Group 14 · 2026
        </footer>
      </div>
    </div>
  );
}
