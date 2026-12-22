
import { useEffect, useState } from "react";
import App from "./App.jsx";
import Login from "./Login.jsx";

export default function AuthGate() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  function logout() {
    sessionStorage.removeItem("bs4_token");
    setUser(null);
  }

  useEffect(() => {
    let active = true;

    function handleExpired() {
      logout();
    }

    window.addEventListener(
      "bs4-session-expired",
      handleExpired
    );

    async function checkSession() {
      const token = sessionStorage.getItem("bs4_token");

      try {
        if (!token) return;

        const response = await fetch(
          "http://127.0.0.1:5000/api/auth/me",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Phiên đăng nhập hết hạn");
        }

        if (active) setUser(data.user);
      } catch {
        if (active) logout();
      } finally {
        if (active) setChecking(false);
      }
    }

    checkSession();

    return () => {
      active = false;
      window.removeEventListener(
        "bs4-session-expired",
        handleExpired
      );
    };
  }, []);

  function handleLogin(token, account) {
    sessionStorage.setItem("bs4_token", token);
    setUser(account);
  }

  if (checking) {
    return <div>Đang kiểm tra phiên đăng nhập...</div>;
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <App
      user={user}
      onLogout={logout}
    />
  );
}
