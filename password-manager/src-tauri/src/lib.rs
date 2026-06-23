mod database;
mod encryption;
mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(commands::SessionKey(std::sync::Mutex::new(None)))
        .setup(|app| {
            database::init_db(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::is_registered,
            commands::register_master,
            commands::login_master,
            commands::create_entry,
            commands::read_entries,
            commands::update_entry,
            commands::delete_entry,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
