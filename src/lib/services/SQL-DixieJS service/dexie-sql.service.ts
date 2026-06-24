import { inject, Injectable } from '@angular/core';
import { from, Observable } from 'rxjs';
import { DexieSqlOptions } from './models/sql-options.model';
import { SqlParser } from './sql-parser';
import { SchemaValidator } from './schema-validator';
import { QueryPlanner } from './query-planner';
import { DexieQueryExecutor } from './dexie-query-executor';

@Injectable({ providedIn: 'root' })
export class DexieSqlService {
  private readonly _parser    = new SqlParser();
  private readonly _validator = inject(SchemaValidator);
  private readonly _planner   = new QueryPlanner();
  private readonly _executor  = inject(DexieQueryExecutor);

  /**
   * Execute a MySQL-syntax SQL SELECT string against the DexieJS IndexedDB database.
   * Returns an Observable that emits the result array and completes, or errors with
   * SqlParseError / SqlValidationError if the query is invalid.
   */
  query(sql: string, options: DexieSqlOptions = {}): Observable<any[]> {
    return from(this._run(sql, options));
  }

  private async _run(sql: string, options: DexieSqlOptions): Promise<any[]> {
    const parsed    = this._parser.parse(sql);
    const validated = await this._validator.validate(parsed, options);
    const plan      = this._planner.plan(validated, options);
    return this._executor.execute(plan);
  }
}
