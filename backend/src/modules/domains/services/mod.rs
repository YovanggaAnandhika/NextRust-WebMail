use crate::db::orm::PageQuery;
use crate::error::{AppError, AppResult};
use crate::mail::crypto::encrypt_at_rest;
use crate::mail::dkim::generate_rsa_dkim_key;
use crate::mail::dns::{build_cloudflare_records, verify_dns_record};
use crate::modules::domains::models::{DomainDnsRecordEntity, DomainEntity};
use crate::modules::domains::repositories::DomainRepository;
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct DomainWithDns {
    pub domain: DomainEntity,
    pub dns_records: Vec<DomainDnsRecordEntity>,
}

#[derive(Debug, Clone)]
pub struct DomainService {
    repo: DomainRepository,
    master_key_hex: String,
}

impl DomainService {
    pub fn new(repo: DomainRepository, master_key_hex: String) -> Self {
        Self {
            repo,
            master_key_hex,
        }
    }

    pub async fn list_domains(&self, page: PageQuery) -> AppResult<(Vec<DomainWithDns>, i64)> {
        let (domains, total) = self.repo.list(page).await?;
        let mut out = Vec::with_capacity(domains.len());
        for domain in domains {
            let dns_records = self.repo.list_dns_records(domain.id).await?;
            out.push(DomainWithDns {
                domain,
                dns_records,
            });
        }
        Ok((out, total))
    }

    pub async fn create_domain(
        &self,
        name: &str,
        mail_host: &str,
        mail_server_ip: &str,
        cloudflare_zone_id: Option<&str>,
    ) -> AppResult<DomainWithDns> {
        let clean_name = name.trim().to_lowercase();
        let clean_host = if mail_host.trim().is_empty() {
            format!("mail.{clean_name}")
        } else {
            mail_host.trim().to_lowercase()
        };

        if clean_name.is_empty() || !clean_name.contains('.') {
            return Err(AppError::InvalidInput("Nama domain tidak valid".into()));
        }

        let domain = self
            .repo
            .create_domain(&clean_name, &clean_host, cloudflare_zone_id)
            .await?;

        let selector = "dkamail";
        let dkim = generate_rsa_dkim_key(selector)?;
        let enc_priv = encrypt_at_rest(
            &self.master_key_hex,
            domain.id,
            dkim.private_key_pem.as_bytes(),
        )?;
        let encoded_priv = format!(
            "{}:{}:{}",
            B64.encode(&enc_priv.salt),
            B64.encode(&enc_priv.nonce),
            B64.encode(&enc_priv.ciphertext)
        );
        self.repo
            .insert_dkim_key(domain.id, &dkim.selector, &dkim.public_key_txt, &encoded_priv)
            .await?;

        let templates = build_cloudflare_records(
            &clean_name,
            &clean_host,
            mail_server_ip,
            &dkim.selector,
            &dkim.public_key_txt,
        );
        let mut dns_records = Vec::with_capacity(templates.len());
        for rec in templates {
            let saved = self
                .repo
                .insert_dns_record(
                    domain.id,
                    &rec.record_type,
                    &rec.host_name,
                    &rec.record_value,
                    rec.priority,
                    rec.proxied,
                )
                .await?;
            dns_records.push(saved);
        }

        Ok(DomainWithDns {
            domain,
            dns_records,
        })
    }

    pub async fn verify_domain_dns(&self, domain_id: Uuid) -> AppResult<DomainWithDns> {
        let domain = self
            .repo
            .find_by_id(domain_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Domain tidak ditemukan".into()))?;
        let records = self.repo.list_dns_records(domain_id).await?;

        let mut all_ok = !records.is_empty();
        for rec in &records {
            let ok = verify_dns_record(&rec.record_type, &rec.host_name, &rec.record_value).await;
            self.repo.update_dns_verification(rec.id, ok).await?;
            if !ok {
                all_ok = false;
            }
        }
        self.repo.mark_domain_verified(domain_id, all_ok).await?;

        let updated_domain = self
            .repo
            .find_by_id(domain_id)
            .await?
            .unwrap_or(domain);
        let updated_records = self.repo.list_dns_records(domain_id).await?;

        Ok(DomainWithDns {
            domain: updated_domain,
            dns_records: updated_records,
        })
    }

    pub async fn update_domain(
        &self,
        domain_id: Uuid,
        mail_host: &str,
        cloudflare_zone_id: Option<&str>,
        is_active: bool,
    ) -> AppResult<DomainWithDns> {
        let domain = self
            .repo
            .update_domain(domain_id, mail_host.trim(), cloudflare_zone_id, is_active)
            .await?;
        let dns_records = self.repo.list_dns_records(domain_id).await?;
        Ok(DomainWithDns {
            domain,
            dns_records,
        })
    }

    pub async fn delete_domain(&self, domain_id: Uuid) -> AppResult<bool> {
        self.repo.delete_domain(domain_id).await
    }
}
