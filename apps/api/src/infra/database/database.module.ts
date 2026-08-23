import { Module, Global, OnApplicationShutdown, Inject } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { drizzle, NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../../db/schema/index.js";
import { DRIZZLE_DB, DATABASE_POOL } from "./database.tokens.js";

export type DrizzleDB = NodePgDatabase<typeof schema>;

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: DATABASE_POOL,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const connectionString =
          configService.get<string>("DATABASE_URL") ||
          "postgres://postgres:postgres@localhost:5432/habit_tracker";
        return new pg.Pool({ connectionString });
      },
    },
    {
      provide: DRIZZLE_DB,
      inject: [DATABASE_POOL],
      useFactory: (pool: pg.Pool) => {
        return drizzle(pool, { schema });
      },
    },
  ],
  exports: [DRIZZLE_DB, DATABASE_POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_POOL) private readonly pool: pg.Pool) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
