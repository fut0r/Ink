use serde::Serialize;
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::time::UNIX_EPOCH;

const MARKDOWN_EXTENSIONS: &[&str] = &["md", "markdown"];
const IMAGE_EXTENSIONS: &[&str] = &["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DocumentFile {
    path: String,
    name: String,
    content: String,
    modified_ms: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SaveResult {
    path: String,
    name: String,
    modified_ms: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AssetSaveResult {
    relative_path: String,
    absolute_path: String,
    filename: String,
}

fn modified_ms(path: &Path) -> u64 {
    fs::metadata(path)
        .and_then(|meta| meta.modified())
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn has_allowed_ext(path: &Path, allowed: &[&str]) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| allowed.contains(&ext.to_ascii_lowercase().as_str()))
        .unwrap_or(false)
}

fn is_windows_reserved_name(name: &str) -> bool {
    let stem = name.split('.').next().unwrap_or(name).to_ascii_uppercase();
    matches!(
        stem.as_str(),
        "CON"
            | "PRN"
            | "AUX"
            | "NUL"
            | "COM1"
            | "COM2"
            | "COM3"
            | "COM4"
            | "COM5"
            | "COM6"
            | "COM7"
            | "COM8"
            | "COM9"
            | "LPT1"
            | "LPT2"
            | "LPT3"
            | "LPT4"
            | "LPT5"
            | "LPT6"
            | "LPT7"
            | "LPT8"
            | "LPT9"
    )
}

fn sanitize_single_segment(name: &str, fallback: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|ch| match ch {
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => '-',
            c if c.is_control() => '-',
            c => c,
        })
        .collect();
    let trimmed = cleaned.trim().trim_matches('.');
    if trimmed.is_empty() || trimmed == "." || trimmed == ".." {
        fallback.to_string()
    } else if is_windows_reserved_name(trimmed) {
        format!("{trimmed}-file")
    } else {
        trimmed.to_string()
    }
}

fn validate_safe_markdown_path(raw: &str) -> Result<PathBuf, String> {
    if raw.trim().is_empty() {
        return Err("File path cannot be empty.".into());
    }
    let path = PathBuf::from(raw);
    if !path.is_absolute() {
        return Err("File path must be absolute.".into());
    }
    if path.components().any(|c| matches!(c, Component::ParentDir)) {
        return Err("Relative parent traversal is not allowed.".into());
    }
    if !has_allowed_ext(&path, MARKDOWN_EXTENSIONS) {
        return Err("Only .md and .markdown files are supported.".into());
    }
    Ok(path)
}

#[tauri::command]
fn read_markdown_file(path: String) -> Result<DocumentFile, String> {
    let validated = validate_safe_markdown_path(&path)?;
    let content = fs::read_to_string(&validated)
        .map_err(|e| format!("Failed to read file: {e}"))?;
    let name = validated
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("Untitled.md")
        .to_string();
    Ok(DocumentFile {
        path: validated.to_string_lossy().to_string(),
        name,
        content,
        modified_ms: modified_ms(&validated),
    })
}

#[tauri::command]
fn write_markdown_file(
    path: String,
    content: String,
    expected_modified_ms: Option<u64>,
) -> Result<SaveResult, String> {
    let validated = validate_safe_markdown_path(&path)?;

    if let (Some(expected), true) = (expected_modified_ms, validated.exists()) {
        let current = modified_ms(&validated);
        if expected > 0 && current > 0 && current != expected {
            return Err("EXTERNAL_MODIFICATION: File has been modified outside Ink.".into());
        }
    }

    if let Some(parent) = validated.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create parent directory: {e}"))?;
    }

    fs::write(&validated, content.as_bytes())
        .map_err(|e| format!("Failed to write file: {e}"))?;

    let name = validated
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("Untitled.md")
        .to_string();

    Ok(SaveResult {
        path: validated.to_string_lossy().to_string(),
        name,
        modified_ms: modified_ms(&validated),
    })
}

#[tauri::command]
fn get_file_modified_ms(path: String) -> Result<u64, String> {
    let validated = validate_safe_markdown_path(&path)?;
    if !validated.exists() {
        return Err("FILE_MISSING: File no longer exists on disk.".into());
    }
    Ok(modified_ms(&validated))
}

#[tauri::command]
fn rename_markdown_file(old_path: String, new_path: String) -> Result<SaveResult, String> {
    let from = validate_safe_markdown_path(&old_path)?;
    let to = validate_safe_markdown_path(&new_path)?;
    if !from.exists() {
        return Err("Source file does not exist.".into());
    }
    if to.exists() {
        return Err("A file with that name already exists.".into());
    }
    fs::rename(&from, &to).map_err(|e| format!("Failed to rename file: {e}"))?;
    let name = to
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("Untitled.md")
        .to_string();
    Ok(SaveResult {
        path: to.to_string_lossy().to_string(),
        name,
        modified_ms: modified_ms(&to),
    })
}

#[tauri::command]
fn save_document_asset(
    document_path: String,
    desired_filename: String,
    bytes: Vec<u8>,
) -> Result<AssetSaveResult, String> {
    let doc_path = validate_safe_markdown_path(&document_path)?;
    let parent = doc_path
        .parent()
        .ok_or_else(|| "Document has no parent directory.".to_string())?;
    let stem = doc_path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Document");
    let asset_dir_name = format!("{}.assets", sanitize_single_segment(stem, "Document"));
    let asset_dir = parent.join(&asset_dir_name);

    let safe_name = sanitize_single_segment(&desired_filename, "image.png");
    let candidate_path = Path::new(&safe_name);
    if !has_allowed_ext(candidate_path, IMAGE_EXTENSIONS) {
        return Err("Unsupported image file format.".into());
    }

    fs::create_dir_all(&asset_dir)
        .map_err(|e| format!("Failed to create asset directory: {e}"))?;

    let file_stem = candidate_path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("image");
    let ext = candidate_path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("png");

    let mut filename = format!("{file_stem}.{ext}");
    let mut target = asset_dir.join(&filename);
    let mut counter: u32 = 1;
    while target.exists() {
        filename = format!("{file_stem}-{counter:03}.{ext}");
        target = asset_dir.join(&filename);
        counter += 1;
    }

    fs::write(&target, &bytes).map_err(|e| format!("Failed to write image asset: {e}"))?;

    Ok(AssetSaveResult {
        relative_path: format!("{asset_dir_name}/{filename}"),
        absolute_path: target.to_string_lossy().to_string(),
        filename,
    })
}

#[tauri::command]
fn write_export_file(path: String, content: String) -> Result<(), String> {
    let target = PathBuf::from(&path);
    if !target.is_absolute() {
        return Err("Export path must be absolute.".into());
    }
    if target.components().any(|c| matches!(c, Component::ParentDir)) {
        return Err("Relative parent traversal is not allowed.".into());
    }
    if !has_allowed_ext(&target, &["md", "markdown", "html", "json"]) {
        return Err("Unsupported export file extension.".into());
    }
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create export directory: {e}"))?;
    }
    fs::write(&target, content.as_bytes())
        .map_err(|e| format!("Failed to export file: {e}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            read_markdown_file,
            write_markdown_file,
            get_file_modified_ms,
            rename_markdown_file,
            save_document_asset,
            write_export_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running Ink desktop application");
}
