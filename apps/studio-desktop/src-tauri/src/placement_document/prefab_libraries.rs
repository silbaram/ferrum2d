//! Prefab library files a scene lists in `sceneComposition.prefabLibraries`. The host only finds,
//! reads and writes them; merging their prefabs into the scene is the SDK's job in the web view.
use std::{
    fs,
    io::Read,
    path::{Component, Path, PathBuf},
};

use serde::Deserialize;
use serde_json::{Map, Value};

use super::{CommandResult, PlacementDesktopError, MAX_SCENE_DOCUMENT_BYTES};

pub(super) const PREFAB_LIBRARY_FORMAT: &str = "ferrum2d.consumer.prefab-library";
const MAX_LIBRARIES: usize = 32;

/// One library file of a save request. `expected_document` is the file as it was read; without it
/// the file must not exist yet.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrefabLibrarySave {
    pub(super) path: String,
    pub(super) document: Value,
    #[serde(default)]
    pub(super) expected_document: Option<Value>,
}

fn invalid(detail: impl Into<String>) -> PlacementDesktopError {
    PlacementDesktopError::InvalidDocument(detail.into())
}

/// The library paths a scene lists, as written. Mirrors the SDK's path rule.
pub(super) fn listed(document: &Value) -> CommandResult<Vec<String>> {
    let Some(list) = document
        .get("sceneComposition")
        .and_then(|composition| composition.get("prefabLibraries"))
    else {
        return Ok(Vec::new());
    };
    let list = list
        .as_array()
        .ok_or_else(|| invalid("sceneComposition.prefabLibraries must be an array"))?;
    if list.len() > MAX_LIBRARIES {
        return Err(invalid(format!(
            "sceneComposition.prefabLibraries lists more than {MAX_LIBRARIES} files"
        )));
    }
    let mut paths = Vec::with_capacity(list.len());
    for entry in list {
        let path = entry
            .as_str()
            .ok_or_else(|| invalid("sceneComposition.prefabLibraries must list strings"))?;
        validate_path(path)?;
        if paths.iter().any(|known| known == path) {
            return Err(invalid(format!("prefab library '{path}' is listed twice")));
        }
        paths.push(path.to_owned());
    }
    Ok(paths)
}

fn validate_path(path: &str) -> CommandResult<()> {
    let bad = |reason: &str| invalid(format!("prefab library path '{path}' {reason}"));
    if path.is_empty() || path.len() > 1024 {
        return Err(bad("must be a non-empty path"));
    }
    if path.starts_with('/')
        || path
            .chars()
            .any(|c| c.is_control() || ['\\', ':', '?', '#'].contains(&c))
    {
        return Err(bad(
            "must be relative to the scene file and separate folders with '/'",
        ));
    }
    if path.split('/').any(|part| part.is_empty() || part == ".") {
        return Err(bad("must not contain empty or '.' path segments"));
    }
    if !path.ends_with(".json") || path.ends_with("/.json") || path == ".json" {
        return Err(bad("must name a .json file"));
    }
    Ok(())
}

/// Where a listed library is on disk. The file, or for a new file its nearest existing folder,
/// must be inside one of `roots`; a link that leaves them is refused by canonicalizing first.
pub(super) fn resolve(scene: &Path, library: &str, roots: &[PathBuf]) -> CommandResult<PathBuf> {
    validate_path(library)?;
    let outside = || {
        PlacementDesktopError::InvalidDocumentPath(format!(
            "prefab library '{library}' is outside the opened project folder"
        ))
    };
    let mut path = scene.parent().map(Path::to_path_buf).ok_or_else(outside)?;
    for part in library.split('/') {
        if part == ".." {
            if !path.pop() {
                return Err(outside());
            }
        } else {
            path.push(part);
        }
    }
    // Canonicalize the part that exists, then put the rest back.
    let mut existing = path.clone();
    let mut rest = Vec::new();
    while fs::symlink_metadata(&existing).is_err() {
        let Some(name) = existing.file_name().map(|name| name.to_owned()) else {
            return Err(outside());
        };
        rest.push(name);
        if !existing.pop() {
            return Err(outside());
        }
    }
    let mut resolved = existing
        .canonicalize()
        .map_err(|source| PlacementDesktopError::Io {
            path: existing.clone(),
            source,
        })?;
    for name in rest.iter().rev() {
        resolved.push(name);
    }
    if resolved
        .components()
        .any(|component| matches!(component, Component::ParentDir))
        || !roots.iter().any(|root| resolved.starts_with(root))
    {
        return Err(outside());
    }
    Ok(resolved)
}

pub(super) fn validate(document: &Value, library: &str) -> CommandResult<()> {
    let bad = |reason: &str| invalid(format!("prefab library '{library}': {reason}"));
    let object = document
        .as_object()
        .ok_or_else(|| bad("must be an object"))?;
    if object.get("format").and_then(Value::as_str) != Some(PREFAB_LIBRARY_FORMAT) {
        return Err(bad("format must be ferrum2d.consumer.prefab-library"));
    }
    if object.get("version").and_then(Value::as_i64) != Some(1) {
        return Err(bad("version must be 1"));
    }
    if !object.get("prefabs").is_some_and(Value::is_object) {
        return Err(bad("prefabs must be an object"));
    }
    if let Some(key) = object
        .keys()
        .find(|key| !["format", "version", "prefabs"].contains(&key.as_str()))
    {
        return Err(bad(&format!(
            "'{key}' is not part of a prefab library; the file holds format, version and prefabs"
        )));
    }
    Ok(())
}

pub(super) fn read(path: &Path, library: &str) -> CommandResult<Value> {
    let metadata = fs::symlink_metadata(path).map_err(|source| PlacementDesktopError::Io {
        path: path.to_path_buf(),
        source,
    })?;
    if !metadata.is_file() {
        return Err(invalid(format!(
            "prefab library '{library}' is not a regular file"
        )));
    }
    let file = fs::File::open(path).map_err(|source| PlacementDesktopError::Io {
        path: path.to_path_buf(),
        source,
    })?;
    let mut source = Vec::new();
    file.take(MAX_SCENE_DOCUMENT_BYTES + 1)
        .read_to_end(&mut source)
        .map_err(|source| PlacementDesktopError::Io {
            path: path.to_path_buf(),
            source,
        })?;
    if source.len() as u64 > MAX_SCENE_DOCUMENT_BYTES {
        return Err(invalid(format!("prefab library '{library}' exceeds 2 MiB")));
    }
    let document =
        serde_json::from_slice::<Value>(&source).map_err(|source| PlacementDesktopError::Json {
            path: path.to_path_buf(),
            source,
        })?;
    validate(&document, library)?;
    Ok(document)
}

/// Every library the scene lists, keyed by the path the scene lists it under.
pub(super) fn read_listed(
    scene: &Path,
    document: &Value,
    roots: &[PathBuf],
) -> CommandResult<Map<String, Value>> {
    let mut libraries = Map::new();
    for library in listed(document)? {
        let path = resolve(scene, &library, roots)?;
        libraries.insert(library.clone(), read(&path, &library)?);
    }
    Ok(libraries)
}
