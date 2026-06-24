import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Table } from 'dexie';
import { DatabaseManagerService } from '../database-manager-service/database.manager.service';
import { SqlValidationError } from './models/sql-errors.model';
import { ExecutionPlan, ExecutionPlanType, PlanStep } from './models/execution-plan.model';

@Injectable({ providedIn: 'root' })
export class DexieQueryExecutor {
  private readonly _dbManager = inject(DatabaseManagerService);

  async execute(plan: ExecutionPlan): Promise<any[]> {
    switch (plan.type) {
      case ExecutionPlanType.SIMPLE:       return this._executeSimple(plan);
      case ExecutionPlanType.AND_BOUNDED:  return this._executeAndBounded(plan);
      case ExecutionPlanType.AND_COMPOUND: return this._executeAndCompound(plan);
      case ExecutionPlanType.OR_MERGE:     return this._executeOrMerge(plan);
      case ExecutionPlanType.JOIN_HASH:    return this._executeJoinHash(plan);
      default:
        throw new SqlValidationError(`Unknown plan type`);
    }
  }

  // ─── SIMPLE ───────────────────────────────────────────────────────────────

  private async _executeSimple(plan: ExecutionPlan): Promise<any[]> {
    const table = await this._getTable(plan.table);
    let rows: any[];

    if (!plan.primaryStep) {
      rows = await table.toArray();
    } else {
      rows = await this._applyDexieStep(table, plan.primaryStep);
    }

    return this._postProcess(rows, plan);
  }

  // ─── AND_BOUNDED ──────────────────────────────────────────────────────────

  private async _executeAndBounded(plan: ExecutionPlan): Promise<any[]> {
    const table = await this._getTable(plan.table);

    if (plan.compoundWarnCols?.length) {
      console.warn(
        `[DexieSqlService] Consider adding a compound index [${plan.compoundWarnCols.join('+')}] ` +
        `to table "${plan.table}" for full index coverage on AND conditions.`,
      );
    }

    let rows = plan.primaryStep
      ? await this._applyDexieStep(table, plan.primaryStep)
      : await table.toArray();

    // Apply remaining AND conditions as JS filter
    for (const f of plan.boundedFilters) {
      rows = rows.filter(row => this._matchStep(row, f));
    }

    return this._postProcess(rows, plan);
  }

  // ─── AND_COMPOUND ─────────────────────────────────────────────────────────

  private async _executeAndCompound(plan: ExecutionPlan): Promise<any[]> {
    const table = await this._getTable(plan.table);
    const rows  = await (table.where(plan.compoundIndex!) as any).equals(plan.compoundValues!).toArray();
    return this._postProcess(rows, plan);
  }

  // ─── OR_MERGE ─────────────────────────────────────────────────────────────

  private async _executeOrMerge(plan: ExecutionPlan): Promise<any[]> {
    const table    = await this._getTable(plan.table);
    const branches = plan.orBranches ?? [];

    const results = await Promise.all(
      branches.map(branch => this._applyDexieStep(table, branch)),
    );

    // Deduplicate by primary key
    const pk   = plan.dedupeKey ?? 'id';
    const seen = new Map<any, any>();
    for (const batch of results) {
      for (const row of batch) {
        seen.set(row[pk], row);
      }
    }

    return this._postProcess(Array.from(seen.values()), plan);
  }

  // ─── JOIN_HASH ────────────────────────────────────────────────────────────

  private async _executeJoinHash(plan: ExecutionPlan): Promise<any[]> {
    const join = plan.joinInfo!;

    const leftTable  = await this._getTable(join.leftTable);
    const rightTable = await this._getTable(join.rightTable);

    // Fetch left rows (full scan; bounded WHERE filters applied post-join)
    const leftRows = await leftTable.toArray();

    // Extract FK values for right-side lookup
    const fkValues = [...new Set(leftRows.map(r => r[join.leftKey]).filter(v => v != null))];

    // Fetch right rows indexed by join key
    const rightRows: any[] = fkValues.length > 0
      ? await (rightTable.where(join.rightKey) as any).anyOf(fkValues).toArray()
      : [];

    // Build lookup map from rightKey → array of right rows
    const rightMap = new Map<any, any[]>();
    for (const rr of rightRows) {
      const k = rr[join.rightKey];
      if (!rightMap.has(k)) rightMap.set(k, []);
      rightMap.get(k)!.push(rr);
    }

    // Hash join
    const joined: any[] = [];
    for (const lr of leftRows) {
      const matches = rightMap.get(lr[join.leftKey]);
      if (matches?.length) {
        for (const rr of matches) {
          joined.push({ ...lr, ...rr });
        }
      } else if (join.joinType === 'left') {
        joined.push({ ...lr });
      }
    }

    // Apply post-join bounded filters (any WHERE conditions from the query)
    let result = joined;
    for (const f of plan.boundedFilters) {
      result = result.filter(row => this._matchStep(row, f));
    }

    return this._postProcess(result, plan);
  }

  // ─── Post-processing ──────────────────────────────────────────────────────

  private _postProcess(rows: any[], plan: ExecutionPlan): any[] {
    let result = rows;

    // ORDER BY
    if (plan.orderBy) {
      const { col, dir } = plan.orderBy;
      result = [...result].sort((a, b) => {
        const av = a[col];
        const bv = b[col];
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return dir === 'desc' ? -cmp : cmp;
      });
    }

    // LIMIT / OFFSET
    const offset = plan.offset ?? 0;
    const limit  = plan.limit  ?? null;
    if (offset > 0 || limit != null) {
      result = result.slice(offset, limit != null ? offset + limit : undefined);
    }

    // Projection
    if (plan.projection && plan.projection.length > 0) {
      const cols = plan.projection;
      result = result.map(row => {
        const projected: Record<string, any> = {};
        for (const c of cols) projected[c] = row[c];
        return projected;
      });
    }

    // DISTINCT
    if (plan.distinct) {
      const seen = new Set<string>();
      result = result.filter(row => {
        const key = JSON.stringify(row);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    // COUNT(*)
    if (plan.aggregate === 'count') {
      return [{ count: result.length }];
    }

    return result;
  }

  // ─── Dexie step dispatch ──────────────────────────────────────────────────

  private _applyDexieStep(table: Table<any, any>, step: PlanStep): Promise<any[]> {
    const col = step.col;
    const val = step.val;

    switch (step.op) {
      case 'equals':       return table.where(col).equals(val).toArray();
      case 'notEqual':     return table.where(col).notEqual(val).toArray();
      case 'above':        return table.where(col).above(val).toArray();
      case 'aboveOrEqual': return table.where(col).aboveOrEqual(val).toArray();
      case 'below':        return table.where(col).below(val).toArray();
      case 'belowOrEqual': return table.where(col).belowOrEqual(val).toArray();
      case 'between':      return table.where(col).between(val[0], val[1], true, true).toArray();
      case 'anyOf':        return table.where(col).anyOf(val).toArray();
      case 'noneOf':       return table.where(col).noneOf(val).toArray();
      case 'startsWith':   return table.where(col).startsWith(val).toArray();
      default:
        throw new SqlValidationError(`Unsupported Dexie op: "${step.op}"`);
    }
  }

  // ─── JS row predicate ─────────────────────────────────────────────────────

  private _matchStep(row: any, step: PlanStep): boolean {
    const rv = row[step.col];
    const v  = step.val;
    switch (step.op) {
      case 'equals':       return rv === v;
      case 'notEqual':     return rv !== v;
      case 'above':        return rv > v;
      case 'aboveOrEqual': return rv >= v;
      case 'below':        return rv < v;
      case 'belowOrEqual': return rv <= v;
      case 'between':      return rv >= v[0] && rv <= v[1];
      case 'anyOf':        return (v as any[]).includes(rv);
      case 'noneOf':       return !(v as any[]).includes(rv);
      case 'startsWith':   return typeof rv === 'string' && rv.startsWith(v);
      default:             return true;
    }
  }

  // ─── Table accessor ───────────────────────────────────────────────────────

  private async _getTable(tableName: string): Promise<Table<any, any>> {
    const t = await firstValueFrom(this._dbManager.getDatabaseTable(tableName));
    if (!t) throw new SqlValidationError(`Table "${tableName}" not found or not accessible`);
    return t;
  }
}
