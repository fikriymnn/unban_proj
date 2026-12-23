import { db } from "../apps/api/src/db.ts";
import { kosongkan } from "../apps/api/tests/bantuan.ts";

await kosongkan();
await db.$disconnect();
