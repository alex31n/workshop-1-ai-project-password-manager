import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export default function Register({ onRegisterSuccess }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Simple password strength calculator
  const getPasswordStrength = () => {
    if (!password) return { label: "", val: 0 };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    
    if (score <= 1) return { label: "weak", val: 1 };
    if (score <= 3) return { label: "medium", val: 2 };
    return { label: "strong", val: 3 };
  };

  const strength = getPasswordStrength();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Master password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await invoke("register_master", { password });
      onRegisterSuccess();
    } catch (err) {
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="logo-container">
        <svg className="logo-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>
      
      <h1>Initialize Vault</h1>
      <p className="subtitle">Set a secure master password to protect your credentials.</p>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit} style={{ width: "100%" }}>
        <div className="form-group">
          <label className="form-label">Master Password</label>
          <div className="input-wrapper">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter master password..."
              required
            />
          </div>
          {password && (
            <div className="strength-container">
              <div className={`strength-bar active`} data-strength={strength.label}></div>
              <div className={`strength-bar ${strength.val >= 2 ? "active" : ""}`} data-strength={strength.label}></div>
              <div className={`strength-bar ${strength.val >= 3 ? "active" : ""}`} data-strength={strength.label}></div>
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Confirm Master Password</label>
          <div className="input-wrapper">
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm master password..."
              required
            />
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? "Initializing..." : "Create Vault"}
        </button>
      </form>
    </div>
  );
}
