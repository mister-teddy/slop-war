// DynamoDB: one table (`PK` string hash key, no sort key, no GSIs), private data only.
//
//   USER#<handle>      the account (email, password hash, verification, digest preference)
//   EMAIL#<lower>      { handle }  uniqueness lock + login-by-email lookup
//   GITHUB#<id>        { handle }  uniqueness lock + GitHub OAuth lookup
//
// Accounts are created with TransactWriteItems + attribute_not_exists(PK) on every item,
// so duplicate handles, emails or GitHub accounts are impossible.

use std::collections::HashMap;

use aws_sdk_dynamodb::Client;
use aws_sdk_dynamodb::types::{AttributeValue, KeysAndAttributes, Put, TransactWriteItem, Update};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct User {
    #[serde(rename = "PK")]
    pub pk: String,
    pub handle: String,
    pub email: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub password_hash: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub github_id: Option<u64>,
    pub email_verified: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub verify_token_hash: Option<String>,
    /// "daily" | "off"
    pub digest_pref: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
struct Lock {
    #[serde(rename = "PK")]
    pk: String,
    handle: String,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Taken {
    Handle,
    Email,
    Github,
}

pub fn user_pk(handle: &str) -> String {
    format!("USER#{handle}")
}
fn email_pk(email: &str) -> String {
    format!("EMAIL#{}", email.to_lowercase())
}
fn github_pk(id: u64) -> String {
    format!("GITHUB#{id}")
}
fn key(pk: String) -> HashMap<String, AttributeValue> {
    HashMap::from([("PK".to_string(), AttributeValue::S(pk))])
}

#[derive(Clone)]
pub struct Db {
    client: Client,
    table: String,
}

impl Db {
    pub fn new(client: Client, table: String) -> Self {
        Self { client, table }
    }

    async fn get<T: for<'de> Deserialize<'de>>(&self, pk: String) -> anyhow::Result<Option<T>> {
        let out = self.client.get_item().table_name(&self.table).set_key(Some(key(pk))).consistent_read(true).send().await?;
        Ok(match out.item {
            Some(item) => Some(serde_dynamo::from_item(item)?),
            None => None,
        })
    }

    pub async fn user(&self, handle: &str) -> anyhow::Result<Option<User>> {
        self.get(user_pk(handle)).await
    }

    pub async fn handle_for_email(&self, email: &str) -> anyhow::Result<Option<String>> {
        Ok(self.get::<Lock>(email_pk(email)).await?.map(|l| l.handle))
    }

    pub async fn handle_for_github(&self, id: u64) -> anyhow::Result<Option<String>> {
        Ok(self.get::<Lock>(github_pk(id)).await?.map(|l| l.handle))
    }

    fn put_new<T: Serialize>(&self, item: &T) -> anyhow::Result<TransactWriteItem> {
        let put = Put::builder()
            .table_name(&self.table)
            .set_item(Some(serde_dynamo::to_item(item)?))
            .condition_expression("attribute_not_exists(PK)")
            .build()?;
        Ok(TransactWriteItem::builder().put(put).build())
    }

    /// Create the account and its locks atomically. `Err(Ok(Taken))` names the clash.
    pub async fn create_user(&self, user: &User) -> anyhow::Result<Result<(), Taken>> {
        let mut items = vec![
            self.put_new(user)?,
            self.put_new(&Lock { pk: email_pk(&user.email), handle: user.handle.clone() })?,
        ];
        if let Some(id) = user.github_id {
            items.push(self.put_new(&Lock { pk: github_pk(id), handle: user.handle.clone() })?);
        }
        let res = self.client.transact_write_items().set_transact_items(Some(items)).send().await;
        match res {
            Ok(_) => Ok(Ok(())),
            Err(e) => {
                let e = e.into_service_error();
                match clash(&e, &[Taken::Handle, Taken::Email, Taken::Github]) {
                    Some(t) => Ok(Err(t)),
                    None => Err(e.into()),
                }
            }
        }
    }

    /// Attach a GitHub account to an existing user (matched by verified email). With
    /// `claim`, the account's email was never verified, so whoever set its password may not
    /// own the address: the password is removed and the email becomes verified.
    pub async fn link_github(&self, handle: &str, github_id: u64, claim: bool) -> anyhow::Result<Result<(), Taken>> {
        let expr = if claim {
            "SET github_id = :g, email_verified = :t REMOVE password_hash, verify_token_hash"
        } else {
            "SET github_id = :g"
        };
        let mut update = Update::builder()
            .table_name(&self.table)
            .set_key(Some(key(user_pk(handle))))
            .update_expression(expr)
            .condition_expression("attribute_exists(PK)")
            .expression_attribute_values(":g", AttributeValue::N(github_id.to_string()));
        if claim {
            update = update.expression_attribute_values(":t", AttributeValue::Bool(true));
        }
        let items = vec![
            self.put_new(&Lock { pk: github_pk(github_id), handle: handle.to_string() })?,
            TransactWriteItem::builder().update(update.build()?).build(),
        ];
        let res = self.client.transact_write_items().set_transact_items(Some(items)).send().await;
        match res {
            Ok(_) => Ok(Ok(())),
            Err(e) => {
                let e = e.into_service_error();
                match clash(&e, &[Taken::Github, Taken::Handle]) {
                    Some(t) => Ok(Err(t)),
                    None => Err(e.into()),
                }
            }
        }
    }

    async fn update(&self, handle: &str, expr: &str, values: &[(&str, AttributeValue)]) -> anyhow::Result<()> {
        let mut req = self
            .client
            .update_item()
            .table_name(&self.table)
            .set_key(Some(key(user_pk(handle))))
            .update_expression(expr)
            .condition_expression("attribute_exists(PK)");
        for (k, v) in values {
            req = req.expression_attribute_values(*k, v.clone());
        }
        req.send().await?;
        Ok(())
    }

    pub async fn mark_verified(&self, handle: &str) -> anyhow::Result<()> {
        self.update(handle, "SET email_verified = :t REMOVE verify_token_hash", &[(":t", AttributeValue::Bool(true))]).await
    }

    pub async fn set_digest_pref(&self, handle: &str, pref: &str) -> anyhow::Result<()> {
        self.update(handle, "SET digest_pref = :p", &[(":p", AttributeValue::S(pref.to_string()))]).await
    }

    /// Fetch many users (missing handles are skipped). BatchGetItem takes 100 keys per call.
    pub async fn users(&self, handles: &[String]) -> anyhow::Result<Vec<User>> {
        let mut users = Vec::new();
        for chunk in handles.chunks(100) {
            let mut pending = Some(
                KeysAndAttributes::builder()
                    .set_keys(Some(chunk.iter().map(|h| key(user_pk(h))).collect()))
                    .consistent_read(true)
                    .build()?,
            );
            let mut attempts = 0;
            while let Some(keys) = pending.take() {
                let out = self.client.batch_get_item().request_items(&self.table, keys).send().await?;
                for item in out.responses.and_then(|mut r| r.remove(&self.table)).unwrap_or_default() {
                    users.push(serde_dynamo::from_item(item)?);
                }
                pending = out.unprocessed_keys.and_then(|mut u| u.remove(&self.table)).filter(|k| !k.keys.is_empty());
                attempts += 1;
                if pending.is_some() {
                    anyhow::ensure!(attempts < 5, "BatchGetItem kept returning unprocessed keys");
                    tokio::time::sleep(std::time::Duration::from_millis(100 << attempts)).await;
                }
            }
        }
        Ok(users)
    }

    /// DynamoDB Local only: create the table if it doesn't exist.
    pub async fn ensure_table(&self) -> anyhow::Result<()> {
        use aws_sdk_dynamodb::types::{AttributeDefinition, KeySchemaElement, KeyType, ProvisionedThroughput, ScalarAttributeType};
        if self.client.describe_table().table_name(&self.table).send().await.is_ok() {
            return Ok(());
        }
        self.client
            .create_table()
            .table_name(&self.table)
            .attribute_definitions(AttributeDefinition::builder().attribute_name("PK").attribute_type(ScalarAttributeType::S).build()?)
            .key_schema(KeySchemaElement::builder().attribute_name("PK").key_type(KeyType::Hash).build()?)
            .provisioned_throughput(ProvisionedThroughput::builder().read_capacity_units(5).write_capacity_units(5).build()?)
            .send()
            .await?;
        tracing::info!("created table {}", self.table);
        Ok(())
    }
}

/// Which item of a cancelled transaction failed its condition (`order` lists what each item locks).
fn clash(e: &aws_sdk_dynamodb::operation::transact_write_items::TransactWriteItemsError, order: &[Taken]) -> Option<Taken> {
    use aws_sdk_dynamodb::operation::transact_write_items::TransactWriteItemsError as E;
    let E::TransactionCanceledException(c) = e else { return None };
    let reasons = c.cancellation_reasons();
    let i = reasons.iter().position(|r| r.code() == Some("ConditionalCheckFailed"))?;
    order.get(i).copied()
}
