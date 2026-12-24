use std::{
    fs,
    io::{self, Write},
    path::Path,
    sync::Mutex,
};

use tauri::{Manager, WebviewWindow};
use tempfile::NamedTempFile;

const TOKEN_FILE: &str = "apple-music-user-token";
static CREDENTIAL_LOCK: Mutex<()> = Mutex::new(());

async fn with_store<T: Send + 'static>(
    window: WebviewWindow,
    action: impl FnOnce(&Path) -> io::Result<T> + Send + 'static,
) -> Result<T, String> {
    if window.label() != "main" {
        return Err("Credentials can only be accessed from the main window.".to_owned());
    }

    let dir = window
        .path()
        .app_local_data_dir()
        .map_err(|_| "Could not locate the app's local data folder.".to_owned())?;

    tauri::async_runtime::spawn_blocking(move || {
        let _guard = CREDENTIAL_LOCK.lock().map_err(|_| {
            "The credential store is unavailable. Please restart the app.".to_owned()
        })?;
        action(&dir).map_err(|_| "Could not access the local user token file.".to_owned())
    })
    .await
    .map_err(|_| "The credential operation failed. Please try again.".to_owned())?
}

fn read_token(dir: &Path) -> io::Result<Option<String>> {
    match fs::read_to_string(dir.join(TOKEN_FILE)) {
        Ok(token) if token.trim().is_empty() => Ok(None),
        Ok(token) => Ok(Some(token)),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(error),
    }
}

fn write_token(dir: &Path, token: &str) -> io::Result<()> {
    fs::create_dir_all(dir)?;
    let mut file = NamedTempFile::new_in(dir)?;
    file.write_all(token.as_bytes())?;
    file.persist(dir.join(TOKEN_FILE))?;
    Ok(())
}

fn delete_token(dir: &Path) -> io::Result<()> {
    match fs::remove_file(dir.join(TOKEN_FILE)) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(()),
        result => result,
    }
}

#[tauri::command]
pub async fn native_auth_get_token(window: WebviewWindow) -> Result<Option<String>, String> {
    with_store(window, read_token).await
}

#[tauri::command]
pub async fn native_auth_set_token(window: WebviewWindow, token: String) -> Result<(), String> {
    if token.trim().is_empty() {
        return Err("Please provide a user token.".to_owned());
    }

    with_store(window, move |dir| write_token(dir, &token)).await
}

#[tauri::command]
pub async fn native_auth_delete_token(window: WebviewWindow) -> Result<(), String> {
    with_store(window, delete_token).await
}
