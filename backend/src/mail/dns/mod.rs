use hickory_resolver::config::{ResolverConfig, ResolverOpts};
use hickory_resolver::TokioAsyncResolver;

pub struct CloudflareRecordTemplate {
    pub record_type: String,
    pub host_name: String,
    pub record_value: String,
    pub priority: Option<i32>,
    pub proxied: bool,
}

pub fn build_cloudflare_records(
    domain: &str,
    mail_host: &str,
    mail_server_ip: &str,
    dkim_selector: &str,
    dkim_txt_value: &str,
) -> Vec<CloudflareRecordTemplate> {
    let mut records = Vec::new();
    if !mail_server_ip.trim().is_empty() {
        records.push(CloudflareRecordTemplate {
            record_type: "A".into(),
            host_name: mail_host.to_string(),
            record_value: mail_server_ip.trim().to_string(),
            priority: None,
            proxied: false,
        });
    }
    records.push(CloudflareRecordTemplate {
        record_type: "MX".into(),
        host_name: domain.to_string(),
        record_value: mail_host.to_string(),
        priority: Some(10),
        proxied: false,
    });
    records.push(CloudflareRecordTemplate {
        record_type: "TXT".into(),
        host_name: domain.to_string(),
        record_value: format!("v=spf1 mx a:{mail_host} ~all"),
        priority: None,
        proxied: false,
    });
    records.push(CloudflareRecordTemplate {
        record_type: "TXT".into(),
        host_name: format!("{dkim_selector}._domainkey.{domain}"),
        record_value: dkim_txt_value.to_string(),
        priority: None,
        proxied: false,
    });
    records.push(CloudflareRecordTemplate {
        record_type: "TXT".into(),
        host_name: format!("_dmarc.{domain}"),
        record_value: format!("v=DMARC1; p=quarantine; rua=mailto:postmaster@{domain}"),
        priority: None,
        proxied: false,
    });
    records
}

pub async fn verify_dns_record(record_type: &str, host_name: &str, expected: &str) -> bool {
    let resolver = TokioAsyncResolver::tokio(ResolverConfig::cloudflare(), ResolverOpts::default());
    match record_type {
        "MX" => resolver
            .mx_lookup(host_name)
            .await
            .map(|res| {
                res.iter().any(|mx| {
                    mx.exchange()
                        .to_utf8()
                        .trim_end_matches('.')
                        .eq_ignore_ascii_case(expected.trim_end_matches('.'))
                })
            })
            .unwrap_or(false),
        "TXT" => resolver
            .txt_lookup(host_name)
            .await
            .map(|res| {
                res.iter()
                    .any(|txt| txt.to_string().contains(expected.trim()))
            })
            .unwrap_or(false),
        "A" => resolver
            .ipv4_lookup(host_name)
            .await
            .map(|res| res.iter().any(|ip| ip.to_string() == expected.trim()))
            .unwrap_or(false),
        _ => false,
    }
}
