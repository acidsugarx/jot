//! <file_navigator>
//! <purpose>Yougile multi-account auth: 2-step login (list companies → create API key) plus `client_for_account` to build a `YougileClient` from a stored account's API key.</purpose>
//! <navigation>
//! - `src-tauri/src/yougile/client.rs` — `YougileClient::get_companies` / `create_api_key` called here.
//! - `src-tauri/src/db/yougile_accounts.rs` — `add_yougile_account_impl` / `get_yougile_account_api_key_impl` persist + read the key.
//! - `src-tauri/src/provider/sync.rs` — `client_for_account` used inside the sync loop.
//!
//! </navigation>
//! <invariants>
//! - `add_account` creates the API key remotely AND persists the account; never persist without a successful key.
//! - API keys live in the DB account row (read via `get_yougile_account_api_key_impl`), not re-derived.
//!
//! </invariants>
//! <touchpoints>
//! - CHANGE key storage → update `client_for_account` and the db account helpers together.
//!
//! </touchpoints>
//!
//! </file_navigator>

use super::client::YougileClient;
use super::models::{Company, YougileAccount};
use crate::db::DatabaseState;

/// Step 1 of login: get companies for credentials
pub async fn login_get_companies(login: &str, password: &str) -> Result<Vec<Company>, String> {
    YougileClient::get_companies(login, password).await
}

/// Step 2 of login: create API key for a specific company and store it
pub async fn add_account(
    db: &DatabaseState,
    login: &str,
    password: &str,
    company_id: &str,
    company_name: &str,
) -> Result<YougileAccount, String> {
    let api_key = YougileClient::create_api_key(login, password, company_id).await?;
    crate::db::add_yougile_account_impl(db, login, company_id, company_name, &api_key)
}

/// Get a YougileClient for a stored account
pub fn client_for_account(db: &DatabaseState, account_id: &str) -> Result<YougileClient, String> {
    let api_key = crate::db::get_yougile_account_api_key_impl(db, account_id)?;
    Ok(YougileClient::new(api_key))
}
