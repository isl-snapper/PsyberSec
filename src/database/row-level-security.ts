import { Injectable } from '@nestjs/common';
import type { JwtClaims } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

type Transaction = Parameters<
  Parameters<NodePgDatabase['transaction']>[0]
>[0];

// Use this when you want a Drizzle query to respect the exact same row
// level security policies the Supabase REST API already enforces, instead
// of manually re-writing "WHERE user_id = ..." (and risking forgetting it)
// on every query. It runs the query inside a transaction, tells Postgres
// "treat this as the authenticated role with these specific JWT claims",
// then runs your callback — so the database itself, not application code,
// decides what rows come back.
//
// Both settings are scoped to the transaction only and never leak onto the
// next query on a pooled connection.

@Injectable()
export class RowLevelSecurity {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  asUser<T>(
    claims: JwtClaims,
    work: (tx: Transaction) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`
        select set_config('request.jwt.claims', ${JSON.stringify(claims)}, true),
               set_config('role', 'authenticated', true)
      `);
      return work(tx);
    });
  }
}
