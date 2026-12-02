use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("payments", |table| {
            table.id();
            // Payment records outlive accounts for audit and reconciliation, so a deleted user only clears the link.
            table.foreign_id("user_id").nullable().references("users").null_on_delete();
            table.string("tran_id").unique();
            table.string("customer_name");
            table.string("customer_email");
            table.string("purpose");
            // Stored in paisa (1 BDT = 100 paisa) so amounts never pass through floating point.
            table.big_integer("amount");
            table.string("currency");
            table.string("status");
            table.string("val_id").nullable();
            table.string("bank_tran_id").nullable();
            table.string("card_type").nullable();
            table.big_integer("store_amount").nullable();
            table.string("risk_level").nullable();
            table.string("risk_title").nullable();
            table.string("failure_reason").nullable();
            table.timestamp("paid_at").nullable();
            table.timestamps();

            table.index(["user_id", "created_at"]);
            table.index(["status", "created_at"]);
        })
        .await
}
