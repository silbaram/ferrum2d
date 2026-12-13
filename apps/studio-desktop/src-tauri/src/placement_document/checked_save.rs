use std::{
    fs::{self, OpenOptions},
    io::Write,
    path::PathBuf,
    sync::atomic::{AtomicU64, Ordering},
};

use serde_json::Value;

use super::{
    prefab_libraries, read_scene_document, validate_scene_document, CommandResult,
    PlacementDesktopError, MAX_SCENE_DOCUMENT_BYTES,
};

static SAVE_SERIAL: AtomicU64 = AtomicU64::new(0);

/// One file of a save. `expected` is the file as the editor read it; `None` means it must not exist.
pub(super) struct CheckedFile {
    pub(super) path: PathBuf,
    pub(super) document: Value,
    pub(super) expected: Option<Value>,
    /// The scene-relative path of a prefab library; `None` for the scene file itself.
    pub(super) library: Option<String>,
}

impl CheckedFile {
    fn label(&self) -> String {
        match &self.library {
            Some(library) => format!("prefab library '{library}'"),
            None => "scene document".to_owned(),
        }
    }

    fn validate(&self, document: &Value) -> CommandResult<()> {
        match &self.library {
            Some(library) => prefab_libraries::validate(document, library),
            None => validate_scene_document(document),
        }
    }

    fn read(&self) -> CommandResult<Value> {
        match &self.library {
            Some(library) => prefab_libraries::read(&self.path, library),
            None => read_scene_document(&self.path),
        }
    }

    /// External writers do not share our lock, so the file is compared right before it is replaced.
    fn check(&self) -> CommandResult<()> {
        let conflict = |detail: &str| {
            Err(PlacementDesktopError::InvalidDocument(format!(
                "{} {detail}; reload before saving",
                self.label()
            )))
        };
        // A prefab moved into a shared file that is not linked yet would replace a file that is
        // there: the way on is to link that file, not to reload.
        let existing_library = |library: &str| {
            Err(PlacementDesktopError::InvalidDocument(format!(
                "prefab library '{library}' already exists on disk; undo the move, link the file with Link Shared File and move the prefab into it again"
            )))
        };
        match &self.expected {
            Some(expected) => {
                if !same_json(&self.read()?, expected) {
                    return conflict("changed on disk");
                }
            }
            None => {
                if fs::symlink_metadata(&self.path).is_ok() {
                    return match &self.library {
                        Some(library) => existing_library(library),
                        None => conflict("already exists on disk"),
                    };
                }
            }
        }
        Ok(())
    }
}

/// Compare semantic JSON immediately before replacement; external writers do not share our lock.
/// Saves go through `save_checked_files`; tests use this one-file form.
#[cfg(test)]
pub(super) fn save_checked(
    path: &std::path::Path,
    document: Value,
    expected: &Value,
) -> CommandResult<Value> {
    let saved = document.clone();
    save_checked_files(vec![CheckedFile {
        path: path.to_path_buf(),
        document,
        expected: Some(expected.clone()),
        library: None,
    }])?;
    Ok(saved)
}

/// Writes every file or none: all are validated, compared with the disk and written to temporary
/// files before the first one is replaced. Files are replaced in the order given, so a scene
/// listed last never names a prefab its library does not hold yet.
pub(super) fn save_checked_files(files: Vec<CheckedFile>) -> CommandResult<()> {
    let mut staged = Vec::with_capacity(files.len());
    for file in &files {
        file.validate(&file.document)?;
        if let Some(expected) = &file.expected {
            file.validate(expected)?;
        }
        // Check the bytes we actually persist, including indentation and the trailing newline.
        // A compact document can fit the read limit while its pretty representation does not.
        let mut json = serde_json::to_string_pretty(&file.document).map_err(|source| {
            PlacementDesktopError::Json {
                path: file.path.clone(),
                source,
            }
        })?;
        json.push('\n');
        if json.len() as u64 > MAX_SCENE_DOCUMENT_BYTES {
            return Err(PlacementDesktopError::InvalidDocument(format!(
                "Serialized {} exceeds 2 MiB; original file preserved",
                file.label()
            )));
        }
        staged.push(json);
    }
    for file in &files {
        file.check()?;
    }
    let mut temporaries: Vec<PathBuf> = Vec::with_capacity(files.len());
    let result = (|| {
        for (file, json) in files.iter().zip(&staged) {
            if let Some(parent) = file.path.parent() {
                fs::create_dir_all(parent).map_err(|source| PlacementDesktopError::Io {
                    path: parent.to_path_buf(),
                    source,
                })?;
            }
            let serial = SAVE_SERIAL.fetch_add(1, Ordering::Relaxed);
            let temporary = file.path.with_file_name(format!(
                ".ferrum-scene-save-{}-{serial}.tmp",
                std::process::id()
            ));
            let mut handle = OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(&temporary)
                .map_err(|source| PlacementDesktopError::Io {
                    path: temporary.clone(),
                    source,
                })?;
            temporaries.push(temporary.clone());
            if file.expected.is_some() {
                let permissions = fs::metadata(&file.path)
                    .map_err(|source| PlacementDesktopError::Io {
                        path: file.path.clone(),
                        source,
                    })?
                    .permissions();
                handle.set_permissions(permissions).map_err(|source| {
                    PlacementDesktopError::Io {
                        path: temporary.clone(),
                        source,
                    }
                })?;
            }
            handle
                .write_all(json.as_bytes())
                .and_then(|()| handle.sync_all())
                .map_err(|source| PlacementDesktopError::Io {
                    path: temporary.clone(),
                    source,
                })?;
        }
        for file in &files {
            file.check()?;
        }
        for (file, temporary) in files.iter().zip(&temporaries) {
            fs::rename(temporary, &file.path).map_err(|source| PlacementDesktopError::Io {
                path: file.path.clone(),
                source,
            })?;
        }
        Ok(())
    })();
    if result.is_err() {
        for temporary in &temporaries {
            let _ = fs::remove_file(temporary);
        }
    }
    result
}

// Browser JSON.stringify turns 1.0 into 1. Compare their numeric value without
// converting large integer IDs to f64 and hiding an external one-unit change.
fn same_json(left: &Value, right: &Value) -> bool {
    match (left, right) {
        (Value::Object(left), Value::Object(right)) => {
            left.len() == right.len()
                && left
                    .iter()
                    .all(|(key, value)| right.get(key).is_some_and(|other| same_json(value, other)))
        }
        (Value::Array(left), Value::Array(right)) => {
            left.len() == right.len()
                && left
                    .iter()
                    .zip(right)
                    .all(|(left, right)| same_json(left, right))
        }
        (Value::Number(left), Value::Number(right)) if left != right => {
            let (integer, float) = if left.is_f64() {
                (right, left)
            } else {
                (left, right)
            };
            let integer = integer
                .as_i64()
                .map(i128::from)
                .or_else(|| integer.as_u64().map(i128::from));
            match (integer, float.as_f64()) {
                (Some(integer), Some(float)) => float.fract() == 0.0 && float as i128 == integer,
                _ => false,
            }
        }
        _ => left == right,
    }
}
