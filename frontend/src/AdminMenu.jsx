
import { useEffect, useRef, useState } from "react";
import "./AdminMenu.css";

export default function AdminMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutside(event) {
      if (!menuRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKey(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  if (!user) return null;

  return (
    <div className="bs4-account" ref={menuRef}>
      <button
        type="button"
        className="bs4-account-trigger"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="bs4-account-avatar">
          {user.full_name?.charAt(0).toUpperCase() || "A"}
        </span>

        <span className="bs4-account-name">
          <strong>{user.full_name}</strong>
          <small>Quản trị viên</small>
        </span>

        <span>{open ? "⌃" : "⌄"}</span>
      </button>

      {open && (
        <div className="bs4-account-dropdown">
          <div className="bs4-account-heading">
            <strong>{user.full_name}</strong>
            <small>@{user.username}</small>
          </div>

          <div className="bs4-account-info">
            <span>Mã tài khoản</span>
            <strong>#{user.admin_id}</strong>
          </div>

          <div className="bs4-account-info">
            <span>Vai trò</span>
            <strong>{user.role}</strong>
          </div>

          <div className="bs4-account-info">
            <span>Trạng thái phiên</span>
            <strong className="bs4-account-active">
              Đã xác thực
            </strong>
          </div>

          <div className="bs4-account-divider" />

          <button
            type="button"
            className="bs4-account-logout"
            onClick={() => {
              if (window.confirm("Bạn muốn đăng xuất?")) {
                setOpen(false);
                onLogout();
              }
            }}
          >
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
