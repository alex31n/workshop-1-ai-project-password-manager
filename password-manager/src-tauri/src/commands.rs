use crate::database;
use crate::encryption;
use std::sync::Mutex;
use tauri::State;
use rand::RngCore;

pub struct SessionKey(pub Mutex<Option<[u8; 32]>>);

const SENTINEL_TEXT: &str = "master_password_verification";

#[tauri::command]
pub fn is_registered(app_handle: tauri::AppHandle) -> Result<bool, String> {
    let conn = database::get_db_connection(&app_handle)?;
    database::is_vault_initialized(&conn)
}

#[tauri::command]
pub fn register_master(app_handle: tauri::AppHandle, state: State<'_, SessionKey>, password: String) -> Result<String, String> {
    let conn = database::get_db_connection(&app_handle)?;
    if database::is_vault_initialized(&conn)? {
        return Err("Vault is already registered".to_string());
    }
    
    // Generate a random 16-byte salt (hex encoded)
    let mut salt_bytes = [0u8; 16];
    rand::thread_rng().fill_bytes(&mut salt_bytes);
    let salt = hex::encode(salt_bytes);
    
    // Derive key
    let key = encryption::derive_key(&password, &salt);
    
    // Encrypt the sentinel
    let encrypted_sentinel = encryption::encrypt_data(SENTINEL_TEXT, &key)?;
    
    // Store in database
    database::initialize_vault(&conn, &encrypted_sentinel, &salt)?;
    
    // Save in session state
    let mut session = state.0.lock().map_err(|_| "Failed to lock session state")?;
    *session = Some(key);
    
    Ok("Vault registered successfully".to_string())
}

#[tauri::command]
pub fn login_master(app_handle: tauri::AppHandle, state: State<'_, SessionKey>, password: String) -> Result<bool, String> {
    let conn = database::get_db_connection(&app_handle)?;
    let creds = database::get_vault_credentials(&conn)?;
    
    if let Some((encrypted_sentinel, salt)) = creds {
        let key = encryption::derive_key(&password, &salt);
        match encryption::decrypt_data(&encrypted_sentinel, &key) {
            Ok(decrypted) if decrypted == SENTINEL_TEXT => {
                let mut session = state.0.lock().map_err(|_| "Failed to lock session state")?;
                *session = Some(key);
                Ok(true)
            }
            _ => Ok(false),
        }
    } else {
        Err("Vault has not been registered yet".to_string())
    }
}

#[derive(serde::Serialize)]
pub struct DecryptedEntry {
    pub id: i32,
    pub name: String,
    pub username: String,
    pub secret: String,
    pub notes: Option<String>,
    pub created_at: String,
}

#[tauri::command]
pub fn create_entry(
    app_handle: tauri::AppHandle,
    state: State<'_, SessionKey>,
    name: String,
    username: String,
    secret: String,
    notes: Option<String>,
) -> Result<String, String> {
    let session = state.0.lock().map_err(|_| "Failed to lock session state")?;
    let key = session.as_ref().ok_or("Vault is locked")?;
    
    let encrypted_password = encryption::encrypt_data(&secret, key)?;
    
    let conn = database::get_db_connection(&app_handle)?;
    database::create_entry(&conn, &name, &username, &encrypted_password, notes.as_deref())?;
    
    Ok("Entry created successfully".to_string())
}

#[tauri::command]
pub fn read_entries(
    app_handle: tauri::AppHandle,
    state: State<'_, SessionKey>,
) -> Result<Vec<DecryptedEntry>, String> {
    let session = state.0.lock().map_err(|_| "Failed to lock session state")?;
    let key = session.as_ref().ok_or("Vault is locked")?;
    
    let conn = database::get_db_connection(&app_handle)?;
    let db_entries = database::get_entries(&conn)?;
    
    let mut decrypted_entries = Vec::new();
    for entry in db_entries {
        let decrypted_secret = encryption::decrypt_data(&entry.encrypted_password, key)
            .unwrap_or_else(|_| "[Decryption Error]".to_string());
            
        decrypted_entries.push(DecryptedEntry {
            id: entry.id,
            name: entry.name,
            username: entry.username,
            secret: decrypted_secret,
            notes: entry.notes,
            created_at: entry.created_at,
        });
    }
    
    Ok(decrypted_entries)
}

#[tauri::command]
pub fn update_entry(
    app_handle: tauri::AppHandle,
    state: State<'_, SessionKey>,
    id: i32,
    name: String,
    username: String,
    secret: String,
    notes: Option<String>,
) -> Result<String, String> {
    let session = state.0.lock().map_err(|_| "Failed to lock session state")?;
    let key = session.as_ref().ok_or("Vault is locked")?;
    
    let encrypted_password = encryption::encrypt_data(&secret, key)?;
    
    let conn = database::get_db_connection(&app_handle)?;
    database::update_entry(&conn, id, &name, &username, &encrypted_password, notes.as_deref())?;
    
    Ok("Entry updated successfully".to_string())
}

#[tauri::command]
pub fn delete_entry(
    app_handle: tauri::AppHandle,
    id: i32,
) -> Result<String, String> {
    let conn = database::get_db_connection(&app_handle)?;
    database::delete_entry(&conn, id)?;
    
    Ok("Entry deleted successfully".to_string())
}

