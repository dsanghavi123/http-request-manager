import { SqlValidationError } from './models/sql-errors.model';
import { DexieSqlOptions } from './models/sql-options.model';
import {
  ExecutionPlan,
  ExecutionPlanType,
  DexieOp,
  PlanStep,
  JoinInfo,
} from './models/execution-plan.model';
import { ValidatedQuery, TableSchemaInfo } from './schema-validator';

export class QueryPlanner {

  plan(validated: ValidatedQuery, options: DexieSqlOptions = {}): ExecutionPlan {
    const { ast, schemas, aliases } = validated;
    const fromItems: any[] = (ast as any).from ?? [];
    const mainTable  = fromItems[0]?.table ?? '';
    const dedupeKey  = schemas[mainTable]?.pk ?? 'id';
    const basePlan   = this._buildBasePlanExtras(ast, mainTable, dedupeKey);

    // ── JOIN ────────────────────────────────────────────────────────────────
    const joinItem = fromItems.find((f: any) => f.join);
    if (joinItem) {
      return this._buildJoinPlan(ast, fromItems, joinItem, schemas, aliases, mainTable, basePlan);
    }

    const where = (ast as any).where;

    // ── No WHERE ─────────────────────────────────────────────────────────────
    if (!where) {
      return { ...basePlan, type: ExecutionPlanType.SIMPLE, primaryStep: null, boundedFilters: [] };
    }

    // ── OR ──────────────────────────────────────────────────────────────────
    if (where.operator === 'OR') {
      return this._buildOrPlan(where, basePlan, aliases, mainTable);
    }

    // ── AND ──────────────────────────────────────────────────────────────────
    if (where.operator === 'AND') {
      return this._buildAndPlan(where, basePlan, schemas, aliases, mainTable, options);
    }

    // ── Single condition ────────────────────────────────────────────────────
    const step = this._nodeToStep(where, aliases, mainTable);
    return { ...basePlan, type: ExecutionPlanType.SIMPLE, primaryStep: step, boundedFilters: [] };
  }

  // ─── AND ──────────────────────────────────────────────────────────────────

  private _buildAndPlan(
    where:        any,
    basePlan:     Partial<ExecutionPlan> & { table: string },
    schemas:      Record<string, TableSchemaInfo>,
    aliases:      Record<string, string>,
    mainTable:    string,
    _options:     DexieSqlOptions,
  ): ExecutionPlan {
    const conditions = this._flattenAnd(where);
    const cols       = conditions.map((c: any) => c.left?.column as string).filter(Boolean);
    const schema     = schemas[mainTable];

    // Check for matching compound index
    const matchedCompound = schema?.compoundIndexes.find(
      ci => ci.length === cols.length && cols.every(c => ci.includes(c)),
    );

    if (matchedCompound) {
      const orderedValues = matchedCompound.map(ciCol => {
        const cond = conditions.find((c: any) => c.left?.column === ciCol);
        return this._extractValue(cond.right, cond.operator);
      });
      return {
        ...basePlan,
        type:           ExecutionPlanType.AND_COMPOUND,
        primaryStep:    null,
        boundedFilters: [],
        compoundIndex:  `[${matchedCompound.join('+')}]`,
        compoundValues: orderedValues,
      } as ExecutionPlan;
    }

    // Pragmatic: first condition → Dexie, rest → JS filter
    const primaryStep     = this._nodeToStep(conditions[0], aliases, mainTable);
    const boundedFilters  = conditions.slice(1).map((c: any) => this._nodeToStep(c, aliases, mainTable));

    return {
      ...basePlan,
      type:             ExecutionPlanType.AND_BOUNDED,
      primaryStep,
      boundedFilters,
      compoundWarnCols: cols,
    } as ExecutionPlan;
  }

  // ─── OR ───────────────────────────────────────────────────────────────────

  private _buildOrPlan(
    where:        any,
    basePlan:     Partial<ExecutionPlan> & { table: string },
    aliases:      Record<string, string>,
    mainTable:    string,
  ): ExecutionPlan {
    const branches  = this._flattenOr(where);
    const orBranches = branches.map((b: any) => this._nodeToStep(b, aliases, mainTable));
    return {
      ...basePlan,
      type:           ExecutionPlanType.OR_MERGE,
      primaryStep:    null,
      boundedFilters: [],
      orBranches,
    } as ExecutionPlan;
  }

  // ─── JOIN ─────────────────────────────────────────────────────────────────

  private _buildJoinPlan(
    ast:        any,
    fromItems:  any[],
    joinItem:   any,
    schemas:    Record<string, TableSchemaInfo>,
    aliases:    Record<string, string>,
    mainTable:  string,
    basePlan:   Partial<ExecutionPlan> & { table: string },
  ): ExecutionPlan {
    const rightTable = joinItem.table as string;
    const onNode     = joinItem.on;
    const joinType   = (joinItem.join as string).toLowerCase().includes('left') ? 'left' : 'inner';

    // Resolve join keys from ON clause
    const l = onNode?.left;
    const r = onNode?.right;

    const lTableResolved = aliases[l?.table ?? ''] ?? l?.table ?? mainTable;
    const rTableResolved = aliases[r?.table ?? ''] ?? r?.table ?? rightTable;

    let leftKey: string, rightKey: string;
    if (lTableResolved === mainTable) {
      leftKey  = l?.column ?? '';
      rightKey = r?.column ?? '';
    } else {
      leftKey  = r?.column ?? '';
      rightKey = l?.column ?? '';
    }

    const joinInfo: JoinInfo = { leftTable: mainTable, rightTable, leftKey, rightKey, joinType };

    // WHERE conditions become post-join bounded filters
    const where = (ast as any).where;
    const boundedFilters: PlanStep[] = [];
    if (where) {
      this._flattenAnd(where.operator === 'AND'
        ? where
        : { type: 'binary_expr', operator: 'AND', left: where, right: null })
        .filter(Boolean)
        .forEach((c: any) => boundedFilters.push(this._nodeToStep(c, aliases, mainTable)));
    }

    return {
      ...basePlan,
      type: ExecutionPlanType.JOIN_HASH,
      primaryStep: null,
      boundedFilters: where ? (where.operator === 'AND' ? boundedFilters : [this._nodeToStep(where, aliases, mainTable)]) : [],
      joinInfo,
    } as ExecutionPlan;
  }

  // ─── Base plan extras (ORDER BY, LIMIT, OFFSET, projection, etc.) ─────────

  private _buildBasePlanExtras(ast: any, mainTable: string, dedupeKey: string): Partial<ExecutionPlan> & { table: string } {
    const plan: Partial<ExecutionPlan> & { table: string } = { table: mainTable, dedupeKey };

    // ORDER BY
    const orderby: any[] = ast.orderby ?? [];
    if (orderby.length > 0) {
      const ob = orderby[0];
      plan.orderBy = {
        col: ob.expr?.column ?? '',
        dir: ob.type?.toUpperCase() === 'DESC' ? 'desc' : 'asc',
      };
    }

    // LIMIT / OFFSET
    if (ast.limit) {
      const vals: any[] = ast.limit.value ?? [];
      if (ast.limit.seperator === 'offset' && vals.length === 2) {
        plan.limit  = vals[0].value;
        plan.offset = vals[1].value;
      } else if (vals.length === 1) {
        plan.limit  = vals[0].value;
        plan.offset = null;
      }
    }

    // Projection
    const columns: any[] = ast.columns;
    if (columns && columns !== '*' as any) {
      // COUNT(*)
      const countCol = columns.find((c: any) => c.expr?.type === 'aggr_func' && c.expr?.name === 'COUNT');
      if (countCol) {
        plan.aggregate  = 'count';
        plan.projection = null;
      } else {
        const projected = columns
          .filter((c: any) => c.expr?.type === 'column_ref' && c.expr?.column !== '*')
          .map((c: any) => c.expr.column as string);
        plan.projection = projected.length > 0 ? projected : null;
      }
    } else {
      plan.projection = null;
    }

    // DISTINCT
    plan.distinct = ast.distinct === 'DISTINCT';

    return plan;
  }

  // ─── Node → PlanStep ──────────────────────────────────────────────────────

  private _nodeToStep(node: any, aliases: Record<string, string>, defaultTable: string): PlanStep {
    if (!node || node.type !== 'binary_expr' || node.left?.type !== 'column_ref') {
      throw new SqlValidationError(`Unsupported WHERE condition structure`);
    }

    const col = node.left.column as string;
    const { op, val } = this._mapOperator(node.operator, node.right);
    return { col, op, val };
  }

  private _mapOperator(astOp: string, rightNode: any): { op: DexieOp; val: any } {
    switch (astOp) {
      case '=':   return { op: 'equals',        val: this._extractValue(rightNode, astOp) };
      case '!=':
      case '<>':  return { op: 'notEqual',       val: this._extractValue(rightNode, astOp) };
      case '>':   return { op: 'above',          val: this._extractValue(rightNode, astOp) };
      case '>=':  return { op: 'aboveOrEqual',   val: this._extractValue(rightNode, astOp) };
      case '<':   return { op: 'below',          val: this._extractValue(rightNode, astOp) };
      case '<=':  return { op: 'belowOrEqual',   val: this._extractValue(rightNode, astOp) };
      case 'BETWEEN': {
        const vals: any[] = rightNode?.value ?? [];
        return { op: 'between', val: [vals[0]?.value, vals[1]?.value] };
      }
      case 'IN':      return { op: 'anyOf',  val: (rightNode?.value ?? []).map((v: any) => v.value) };
      case 'NOT IN':  return { op: 'noneOf', val: (rightNode?.value ?? []).map((v: any) => v.value) };
      case 'LIKE': {
        const raw = String(rightNode?.value ?? '');
        if (raw.startsWith('%')) {
          throw new SqlValidationError('LIKE with leading wildcard is not supported');
        }
        if (raw.includes('%')) {
          const pctIdx = raw.indexOf('%');
          if (pctIdx !== raw.length - 1) {
            throw new SqlValidationError('LIKE with leading wildcard is not supported');
          }
          return { op: 'startsWith', val: raw.slice(0, -1) };
        }
        // No wildcard — treat as equals
        return { op: 'equals', val: raw };
      }
      default:
        throw new SqlValidationError(`Unsupported SQL operator: "${astOp}"`);
    }
  }

  private _extractValue(node: any, _op: string): any {
    return node?.value ?? null;
  }

  // ─── WHERE tree helpers ───────────────────────────────────────────────────

  private _flattenAnd(node: any): any[] {
    if (!node) return [];
    if (node.type === 'binary_expr' && node.operator === 'AND') {
      return [...this._flattenAnd(node.left), ...this._flattenAnd(node.right)];
    }
    return [node];
  }

  private _flattenOr(node: any): any[] {
    if (!node) return [];
    if (node.type === 'binary_expr' && node.operator === 'OR') {
      return [...this._flattenOr(node.left), ...this._flattenOr(node.right)];
    }
    return [node];
  }
}
