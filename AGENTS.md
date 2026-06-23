# Global Rules for AI Agents

This document provides guidance to AI agents when working with code in this repository.

## Project Overview

This is a monorepo containing multiple projects:

1. **password-manager** - A Tauri-based application for password management using Next.js/React for the frontend and Rust for the backend. **This is currently the active development focus.**
2. **rtk (Rust Token Killer)** - A CLI proxy that minimizes LLM token consumption by filtering and compressing command outputs.
3. **mattpocock-skills** - A dependency providing skills for LLM agents.

---

## Tech Stack

| Technology | Purpose | Project |
|------------|---------|---------|
| **Rust** | Main backend language for rtk and password-manager | Both |
| **Tauri** | Desktop application framework/shell | password-manager |
| **Next.js / React**| Frontend framework | password-manager |
| **Vanilla CSS / Tailwind** | UI styling | password-manager |
| **SQLite** | Local encrypted credential database | password-manager |
| **Argon2 / PBKDF2** | Master key derivation function | password-manager |
| **AES-256-GCM** | Authenticated data encryption | password-manager |
| **Clap** | CLI argument parsing | rtk |

---

## Commands

### Password Manager Development
```bash
# Navigate to project
cd password-manager

# Run in development mode (starts frontend and Tauri window)
npm run tauri dev

# Build the desktop application
npm run tauri build
```

### RTK Development
```bash
cargo build                    # Build the project
rtk cargo build               # Build with token optimization
rtk proxy <command>           # Execute command without filtering (for metrics)
rtk rewrite <command>         # Rewrite command for LLM agents
rtk init                      # Initialize hooks for LLM agents
```

---

## Project Structure

```
password-manager/              # Desktop Password Manager
├── src-tauri/                 # Tauri backend (Rust)
│   ├── src/
│   │   ├── main.rs            # Entry point & Command routing
│   │   ├── commands.rs        # Tauri IPC commands
│   │   ├── encryption.rs      # Cryptographic helpers
│   │   └── database.rs        # SQLite DB schema & queries
│   └── Cargo.toml
└── src/                       # Frontend app (Next.js/React)
    ├── components/            # UI components (Register, Login, Dashboard)
    └── styles/                # CSS styling

rtk/                           # Rust Token Killer CLI
├── src/                       # CLI source code
└── Cargo.toml
```

---

## Code Patterns & Guidelines

### Password Manager (POC)
- **Aesthetics**: UI must be modern, minimalist, responsive, and look premium.
- **Local Security**: Never transmit master passwords or plaintext credentials over the network. All encryption must happen locally in the Rust backend.
- **Simplicity**: Maintain a focused set of features. Do not add unnecessary complexities beyond secure storage, CRUD, search, registration, and login.
- **Error Handling**: Propagate errors gracefully using Tauri commands, displaying human-friendly messages in the UI.

### Validation & Linting
Ensure all code compiles, formatting is correct, and tests pass:
- Run `cargo fmt --all` and `cargo clippy` on Rust backends.
- Ensure frontend typescript compiles and passes lint checks.
