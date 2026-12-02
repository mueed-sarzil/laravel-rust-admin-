use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("posts", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("title");
            table.string("slug").unique();
            table.text("excerpt").nullable();
            table.text("body");
            table.string("status").default("draft");
            table.timestamp("published_at").nullable();
            table.timestamps();

            table.index(["user_id", "status"]);
        })
        .await
}
