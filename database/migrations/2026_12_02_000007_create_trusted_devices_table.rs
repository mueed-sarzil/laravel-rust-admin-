use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("trusted_devices", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("token_hash");
            table.string("name");
            table.string("ip_address").nullable();
            table.timestamp("last_used_at").nullable();
            table.timestamp("expires_at");
            table.timestamps();

            table.index(["user_id", "expires_at"]);
        })
        .await
}
