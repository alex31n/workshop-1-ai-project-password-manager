# Password Manager - Product Requirements Document (POC)

---

## Executive Summary

**SecureVault** is a Proof of Concept (POC) personal password manager built with Next.js/React and Tauri. It provides a local-only, encrypted password management desktop application. All credentials are encrypted and stored locally on the user's device.

### Core Value Proposition
- **Local-Only Security**: All data is encrypted and stored locally on-device.
- **Master Password Protection**: A master password secures and encrypts all stored credentials.
- **Minimalist UI**: A clean, simple, and clutter-free interface.
- **Zero Friction**: Simple onboarding without registration with third-party servers.

### POC Scope
1. **Registration Page**: Set a master password on the very first launch.
2. **Login Page**: Unlock the vault using the master password on subsequent launches.
3. **Password CRUD**: Create, read (view), update (edit), and delete password entries.
4. **Search**: Filter/search password entries by website name/URL.
5. **Basic Encryption**: Store passwords using standard local encryption (AES-GCM via Rust backend).

---

## User Stories

1. **Set Master Password**: As a first-time user, I want to set a master password so that my vault is initialized and protected.
2. **Unlock Vault**: As a returning user, I want to log in with my master password to decrypt and access my credentials.
3. **Add Entry**: As a user, I want to store a new credential entry (Website Name/URL, Username, Password, Notes).
4. **View & Search**: As a user, I want to view my stored entries and search through them by name/URL.
5. **Edit Entry**: As a user, I want to update an existing credential entry when my password or details change.
6. **Delete Entry**: As a user, I want to delete a credential entry when I no longer need it.

---

## Core Architecture & Directory Structure

```
password-manager/
├── src-tauri/
│   ├── src/
│   │   ├── main.rs            # App entry point & Tauri command setup
│   │   ├── commands.rs        # Tauri command handlers (auth & CRUD)
│   │   ├── encryption.rs      # Basic key derivation & AES-GCM encryption
│   │   └── database.rs        # Simple SQLite storage helper
│   └── Cargo.toml
│
└── src/                       # Next.js/React Frontend
    ├── components/
    │   ├── Register.tsx       # First-launch master password setup
    │   ├── Login.tsx          # Login/unlock screen
    │   ├── Dashboard.tsx      # Main dashboard with search, list, & forms
    │   └── ui/                # Basic minimalist UI components
    └── App.tsx / pages        # Routing and state management
```

### Encryption & Storage Approach (Simplified)
- **Key Derivation**: Derive an encryption key from the master password using PBKDF2 or Argon2.
- **Data Encryption**: Encrypt the credentials payload using authenticated encryption (AES-256-GCM).
- **Database**: A local SQLite database containing two simple tables:
  ```sql
  CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT NOT NULL,
      encrypted_password TEXT NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  ```

---

## Success Criteria

- **Functional**:
  - The application asks the user to register a master password if not yet set.
  - The login screen successfully validates the master password before letting the user in.
  - The user can add, view, search, edit, and delete entries.
- **Aesthetic**:
  - The interface is beautiful, clean, and minimalist, utilizing modern CSS design principles.
- **Security**:
  - Raw credentials must never be stored in plain text inside the SQLite database.
