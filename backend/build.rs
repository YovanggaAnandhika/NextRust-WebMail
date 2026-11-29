use std::path::{Path, PathBuf};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let out_dir = PathBuf::from(std::env::var("OUT_DIR")?);
    println!("cargo:rerun-if-changed=proto");
    println!("cargo:rerun-if-changed=migrations");

    let proto_files = find_proto_files("proto")?;
    if !proto_files.is_empty() {
        tonic_build::configure()
            .file_descriptor_set_path(out_dir.join("dkamail_descriptor.bin"))
            .compile_protos(&proto_files, &["proto"])?;
    } else {
        std::fs::write(out_dir.join("dkamail_descriptor.bin"), [])?;
    }

    Ok(())
}

fn find_proto_files(dir: &str) -> Result<Vec<PathBuf>, std::io::Error> {
    let mut files = Vec::new();
    let root = Path::new(dir);
    if !root.exists() {
        return Ok(files);
    }

    for entry in std::fs::read_dir(root)? {
        let path = entry?.path();
        if path.is_dir() {
            if let Some(sub) = path.to_str() {
                files.extend(find_proto_files(sub)?);
            }
        } else if path.extension().and_then(|e| e.to_str()) == Some("proto") {
            files.push(path);
        }
    }
    files.sort();
    Ok(files)
}
