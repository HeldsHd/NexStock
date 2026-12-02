import "dotenv/config";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { db } from "./src/db.js";

async function migrate() {
  try {
    const baseSchemaMigration = await readFile(
      resolve(process.cwd(), "migrations", "000_base_schema.sql"),
      "utf8"
    );
    await db.query(baseSchemaMigration);

    const categoriesMigration = await readFile(
      resolve(process.cwd(), "migrations", "001_categories.sql"),
      "utf8"
    );
    await db.query(categoriesMigration);

    const minimumStockMigration = await readFile(
      resolve(process.cwd(), "migrations", "002_minimum_stock.sql"),
      "utf8"
    );
    await db.query(minimumStockMigration);

    const movementsMigration = await readFile(
      resolve(process.cwd(), "migrations", "003_movimentacoes.sql"),
      "utf8"
    );
    await db.query(movementsMigration);

    const productCardMigration = await readFile(
      resolve(process.cwd(), "migrations", "004_product_card_details.sql"),
      "utf8"
    );
    await db.query(productCardMigration);

    const productImagesMigration = await readFile(
      resolve(process.cwd(), "migrations", "005_product_images.sql"),
      "utf8"
    );
    await db.query(productImagesMigration);

    const productImageVersionMigration = await readFile(
      resolve(process.cwd(), "migrations", "006_product_image_version.sql"),
      "utf8"
    );
    await db.query(productImageVersionMigration);

    const storeOwnershipMigration = await readFile(
      resolve(process.cwd(), "migrations", "007_store_ownership.sql"),
      "utf8"
    );
    await db.query(storeOwnershipMigration);

    const userProfileImagesMigration = await readFile(
      resolve(process.cwd(), "migrations", "008_user_profile_images.sql"),
      "utf8"
    );
    await db.query(userProfileImagesMigration);

    const passwordResetMigration = await readFile(
      resolve(process.cwd(), "migrations", "009_required_password_reset.sql"),
      "utf8"
    );
    await db.query(passwordResetMigration);

    console.log("Migrações aplicadas com sucesso.");
  } catch (error) {
    console.error("Erro ao aplicar as migrações:", error);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

void migrate();
