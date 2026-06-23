use rusqlite::Connection;
use std::fs;
use tauri::Manager;

pub fn init_db(app_handle: &tauri::AppHandle) -> Result<(), String> {
    let app_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;

    // Create app directory if it doesn't exist
    if !app_dir.exists() {
        fs::create_dir_all(&app_dir)
            .map_err(|e| format!("Failed to create app data directory: {}", e))?;
    }

    let db_path = app_dir.join("vault.db");
    let conn = Connection::open(&db_path)
        .map_err(|e| format!("Failed to open database at {:?}: {}", db_path, e))?;

    // Create users table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL
        );",
        [],
    )
    .map_err(|e| format!("Failed to create users table: {}", e))?;

    // Create entries table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            username TEXT NOT NULL,
            encrypted_password TEXT NOT NULL,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );",
        [],
    )
    .map_err(|e| format!("Failed to create entries table: {}", e))?;

    Ok(())
}

pub fn get_db_connection(app_handle: &tauri::AppHandle) -> Result<Connection, String> {
    let app_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;
    let db_path = app_dir.join("vault.db");
    Connection::open(&db_path)
        .map_err(|e| format!("Failed to open database at {:?}: {}", db_path, e))
}

pub fn is_vault_initialized(conn: &Connection) -> Result<bool, String> {
    let count: i64 = conn
        .query_row("SELECT COUNT(*) FROM users", [], |row| row.get(0))
        .map_err(|e| format!("Failed to check users table: {}", e))?;
    Ok(count > 0)
}

pub fn initialize_vault(conn: &Connection, encrypted_sentinel: &str, salt: &str) -> Result<(), String> {
    conn.execute(
        "INSERT INTO users (password_hash, salt) VALUES (?1, ?2)",
        [encrypted_sentinel, salt],
    )
    .map_err(|e| format!("Failed to initialize vault: {}", e))?;
    Ok(())
}

pub fn get_vault_credentials(conn: &Connection) -> Result<Option<(String, String)>, String> {
    let mut stmt = conn
        .prepare("SELECT password_hash, salt FROM users LIMIT 1")
        .map_err(|e| format!("Failed to prepare query: {}", e))?;
    
    let mut rows = stmt
        .query([])
        .map_err(|e| format!("Failed to execute query: {}", e))?;
        
    if let Some(row) = rows.next().map_err(|e| format!("Error fetching row: {}", e))? {
        let encrypted_sentinel: String = row.get(0).map_err(|e| format!("Failed to get encrypted_sentinel: {}", e))?;
        let salt: String = row.get(1).map_err(|e| format!("Failed to get salt: {}", e))?;
        Ok(Some((encrypted_sentinel, salt)))
    } else {
        Ok(None)
    }
}
#[derive(Clone)]
pub struct DbEntry {
    pub id: i32,
    pub name: String,
    pub username: String,
    pub encrypted_password: String,
    pub notes: Option<String>,
    pub created_at: String,
}

pub fn create_entry(conn: &Connection, name: &str, username: &str, encrypted_password: &str, notes: Option<&str>) -> Result<(), String> {
    conn.execute(
        "INSERT INTO entries (name, username, encrypted_password, notes) VALUES (?1, ?2, ?3, ?4)",
        (name, username, encrypted_password, notes),
    )
    .map_err(|e| format!("Failed to create entry: {}", e))?;
    Ok(())
}

pub fn get_entries(conn: &Connection) -> Result<Vec<DbEntry>, String> {
    let mut stmt = conn
        .prepare("SELECT id, name, username, encrypted_password, notes, created_at FROM entries ORDER BY created_at DESC")
        .map_err(|e| format!("Failed to prepare select entries query: {}", e))?;
        
    let entry_iter = stmt
        .query_map([], |row| {
            Ok(DbEntry {
                id: row.get(0)?,
                name: row.get(1)?,
                username: row.get(2)?,
                encrypted_password: row.get(3)?,
                notes: row.get(4)?,
                created_at: row.get(5)?,
            })
        })
        .map_err(|e| format!("Failed to execute select entries query: {}", e))?;
        
    let mut entries = Vec::new();
    for entry in entry_iter {
        entries.push(entry.map_err(|e| format!("Error parsing database row: {}", e))?);
    }
    Ok(entries)
}

pub fn update_entry(conn: &Connection, id: i32, name: &str, username: &str, encrypted_password: &str, notes: Option<&str>) -> Result<(), String> {
    conn.execute(
        "UPDATE entries SET name = ?1, username = ?2, encrypted_password = ?3, notes = ?4 WHERE id = ?5",
        (name, username, encrypted_password, notes, id),
    )
    .map_err(|e| format!("Failed to update entry: {}", e))?;
    Ok(())
}

pub fn delete_entry(conn: &Connection, id: i32) -> Result<(), String> {
    conn.execute("DELETE FROM entries WHERE id = ?1", [id])
        .map_err(|e| format!("Failed to delete entry: {}", e))?;
    Ok(())
}
