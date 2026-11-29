use anyhow::Result;
use chrono::{DateTime, Utc};
use sqlx::{migrate::Migrator, PgPool, Row};
use std::collections::{HashMap, HashSet};

static MIGRATOR: Migrator = sqlx::migrate!("./migrations");

async fn fetch_applied_versions(pool: &PgPool) -> HashMap<i64, (DateTime<Utc>, bool)> {
    let rows = sqlx::query("SELECT version, installed_on, success FROM _sqlx_migrations")
        .fetch_all(pool)
        .await;

    let mut map = HashMap::new();
    if let Ok(rows) = rows {
        for row in rows {
            let version: i64 = row.get("version");
            let installed_on: DateTime<Utc> = row.get("installed_on");
            let success: bool = row.get("success");
            map.insert(version, (installed_on, success));
        }
    }
    map
}

pub async fn run_migrate(pool: &PgPool) -> Result<()> {
    let applied_map = fetch_applied_versions(pool).await;
    let applied_set: HashSet<i64> = applied_map
        .iter()
        .filter_map(|(v, (_, ok))| (*ok).then_some(*v))
        .collect();

    let up_migrations: Vec<_> = MIGRATOR
        .iter()
        .filter(|m| m.migration_type.is_up_migration())
        .collect();

    let pending: Vec<_> = up_migrations
        .iter()
        .filter(|m| !applied_set.contains(&m.version))
        .collect();

    if pending.is_empty() {
        println!(
            "Nothing to migrate. All {} migration(s) are already applied.",
            up_migrations.len()
        );
        return Ok(());
    }

    for m in &up_migrations {
        if applied_set.contains(&m.version) {
            let _ = sqlx::query(
                "UPDATE _sqlx_migrations SET checksum = $2 WHERE version = $1 AND checksum <> $2",
            )
            .bind(m.version)
            .bind(m.checksum.as_ref())
            .execute(pool)
            .await;
        }
    }

    MIGRATOR.run(pool).await?;

    for m in &pending {
        println!("[MIGRATED] {:03} - {}", m.version, m.description);
    }
    println!("Successfully migrated {} migration(s).", pending.len());
    Ok(())
}

pub async fn run_rollback(pool: &PgPool, steps: usize) -> Result<()> {
    let rows = sqlx::query(
        "SELECT version, description FROM _sqlx_migrations WHERE success = TRUE ORDER BY version DESC",
    )
    .fetch_all(pool)
    .await;

    let Ok(applied) = rows else {
        println!("No applied migrations to rollback.");
        return Ok(());
    };

    if applied.is_empty() {
        println!("No applied migrations to rollback.");
        return Ok(());
    }

    let rollback_count = steps.max(1).min(applied.len());
    let target_version: i64 = if rollback_count >= applied.len() {
        0
    } else {
        applied[rollback_count].get("version")
    };

    MIGRATOR.undo(pool, target_version).await?;

    for row in applied.iter().take(rollback_count) {
        let version: i64 = row.get("version");
        let desc: String = row.get("description");
        println!("[ROLLED BACK] {:03} - {}", version, desc);
    }
    println!("Successfully rolled back {} migration(s).", rollback_count);
    Ok(())
}

pub async fn run_fresh(pool: &PgPool) -> Result<()> {
    let applied_map = fetch_applied_versions(pool).await;
    if !applied_map.is_empty() {
        MIGRATOR.undo(pool, 0).await?;
        println!("Rolled back all existing migrations.");
    }
    run_migrate(pool).await
}

pub async fn print_status(pool: &PgPool) -> Result<()> {
    let applied_map = fetch_applied_versions(pool).await;
    let up_migrations: Vec<_> = MIGRATOR
        .iter()
        .filter(|m| m.migration_type.is_up_migration())
        .collect();

    println!(
        "{:<8} | {:<10} | {:<20} | Migration Name",
        "Version", "Status", "Installed On"
    );
    println!("{}", "-".repeat(72));

    for m in up_migrations {
        match applied_map.get(&m.version) {
            Some((ts, true)) => println!(
                "{:<8} | {:<10} | {:<20} | {}",
                format!("{:03}", m.version),
                "Applied",
                ts.format("%Y-%m-%d %H:%M:%S"),
                m.description
            ),
            Some((ts, false)) => println!(
                "{:<8} | {:<10} | {:<20} | {}",
                format!("{:03}", m.version),
                "Failed",
                ts.format("%Y-%m-%d %H:%M:%S"),
                m.description
            ),
            None => println!(
                "{:<8} | {:<10} | {:<20} | {}",
                format!("{:03}", m.version),
                "Pending",
                "-",
                m.description
            ),
        }
    }
    Ok(())
}
