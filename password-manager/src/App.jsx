import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import Register from "./components/Register";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import "./App.css";

function App() {
  const [isRegistered, setIsRegistered] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check if vault is initialized/registered on mount
  useEffect(() => {
    async function checkRegistration() {
      try {
        const registered = await invoke("is_registered");
        setIsRegistered(registered);
      } catch (err) {
        console.error("Failed to check registration status:", err);
      } finally {
        setLoading(false);
      }
    }
    checkRegistration();
  }, []);

  if (loading) {
    return (
      <div className="auth-card" style={{ textAlign: "center" }}>
        <h1 style={{ marginBottom: "0px" }}>Loading...</h1>
      </div>
    );
  }

  if (!isRegistered) {
    return (
      <Register
        onRegisterSuccess={() => {
          setIsRegistered(true);
          setUnlocked(true);
        }}
      />
    );
  }

  if (!unlocked) {
    return (
      <Login
        onLoginSuccess={() => {
          setUnlocked(true);
        }}
      />
    );
  }

  return (
    <Dashboard
      onLock={() => {
        setUnlocked(false);
      }}
    />
  );
}

export default App;
