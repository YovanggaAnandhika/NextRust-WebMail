#[allow(dead_code)]
pub fn normalize_subject(subject: &str) -> String {
    let mut current = subject.trim().to_string();
    loop {
        let lower = current.to_lowercase();
        let stripped = if lower.starts_with("re:") {
            current[3..].trim().to_string()
        } else if lower.starts_with("fwd:") {
            current[4..].trim().to_string()
        } else if lower.starts_with("fw:") {
            current[3..].trim().to_string()
        } else {
            break;
        };
        current = stripped;
    }
    current
}

#[allow(dead_code)]
pub fn extract_snippet(plain_body: &str, max_len: usize) -> String {
    let compact: String = plain_body.split_whitespace().collect::<Vec<_>>().join(" ");
    if compact.len() <= max_len {
        return compact;
    }
    let mut end = max_len;
    while !compact.is_char_boundary(end) && end > 0 {
        end -= 1;
    }
    format!("{}...", &compact[..end])
}
