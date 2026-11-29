use crate::config::AppConfig;
use crate::{db, seeders};
use sqlx::PgPool;

/// Parses CLI arguments and executes one-off maintenance commands if present.
/// Returns `Ok(true)` when a CLI command ran and the process should exit.
pub async fn try_handle_cli(pool: &PgPool, config: &AppConfig) -> anyhow::Result<bool> {
    let args: Vec<String> = std::env::args().collect();
    let Some(cmd) = args.get(1).map(|s| s.as_str()) else {
        return Ok(false);
    };

    let has_seed = args
        .iter()
        .skip(2)
        .any(|a| matches!(a.as_str(), "seed" | "--seed" | "--seeder"));
    let has_demo = args
        .iter()
        .skip(2)
        .any(|a| matches!(a.as_str(), "seed:demo" | "--seed:demo"));

    match cmd {
        "migrate" | "--migrate" | "--migration" => {
            db::migrator::run_migrate(pool).await?;
            if has_demo {
                seeders::run_demo(pool, &config.master_encryption_key, &config.storage_root).await?;
            } else if has_seed {
                seeders::run_all(pool).await?;
            }
            Ok(true)
        }
        "migrate:rollback" | "--migrate:rollback" => {
            let steps = args
                .get(2)
                .and_then(|s| s.strip_prefix("--steps=").unwrap_or(s).parse::<usize>().ok())
                .unwrap_or(1);
            db::migrator::run_rollback(pool, steps).await?;
            Ok(true)
        }
        "migrate:fresh" | "--migrate:fresh" => {
            db::migrator::run_fresh(pool).await?;
            if has_demo {
                seeders::run_demo(pool, &config.master_encryption_key, &config.storage_root).await?;
            } else if has_seed {
                seeders::run_all(pool).await?;
            }
            Ok(true)
        }
        "migrate:status" | "--migrate:status" => {
            db::migrator::print_status(pool).await?;
            Ok(true)
        }
        "seed" | "--seed" | "--seeder" => {
            seeders::run_all(pool).await?;
            tracing::info!("Seeder akun & RBAC selesai.");
            Ok(true)
        }
        "seed:demo" | "--seed:demo" => {
            seeders::run_demo(pool, &config.master_encryption_key, &config.storage_root).await?;
            tracing::info!("Seeder demo (100 email + kontak + domain) selesai.");
            Ok(true)
        }
        _ => Ok(false),
    }
}
