import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { DatabaseManagerService } from '../database-manager-service/database.manager.service';
import { DexieSqlOptions } from './models/sql-options.model';
import { SqlValidationError } from './models/sql-errors.model';
import { ParseResult } from './sql-parser';

export interface TableSchemaInfo {
  pk:               string;
  simpleIndexes:    string[];
  compoundIndexes:  string[][];
}

export interface ValidatedQuery {
  ast:     any;
  schemas: Record<string, TableSchemaInfo>;
  aliases: Record<string, string>;
}

@Injectable({ providedIn: 'root' })
export class SchemaValidator {
  private readonly _dbManager = inject(DatabaseManagerService);

  async validate(parsed: ParseResult, options: DexieSqlOptions = {}): Promise<ValidatedQuery> {
    const { ast } = parsed;
    const fromItems: any[] = (ast as any).from ?? [];

    // Build alias map and collect real table names
    const aliases: Record<string, string> = {};
    const tableNames: string[] = [];
    for (const item of fromItems) {
      if (item.table) {
        tableNames.push(item.table);
        aliases[item.as ?? item.table] = item.table;
        aliases[item.table] = item.table;
      }
    }

    if (tableNames.length === 0) {
      throw new SqlValidationError('No tables found in query');
    }

    // Fetch and parse schema for each table
    const schemas: Record<string, TableSchemaInfo> = {};
    for (const tableName of tableNames) {
      const schemaArr = await firstValueFrom(this._dbManager.getDatabaseTableSchema(tableName));
      if (!schemaArr || schemaArr.length === 0) {
        throw new SqlValidationError(`Table not found: "${tableName}"`);
      }
      schemas[tableName] = this._parseSchemaArray(schemaArr);
    }

    const defaultTable = tableNames[0];

    // Validate WHERE columns
    if ((ast as any).where) {
      this._validateWhereNode((ast as any).where, defaultTable, aliases, schemas);
    }

    // Validate ORDER BY columns
    for (const ob of ((ast as any).orderby ?? [])) {
      if (ob.expr?.type === 'column_ref') {
        const tbl = this._resolveTable(ob.expr.table, defaultTable, aliases);
        this._assertIndexed(ob.expr.column, tbl, schemas);
      }
    }

    // Validate JOIN ON columns
    for (const item of fromItems) {
      if (item.join && item.on) {
        this._validateJoinOn(item.on, tableNames, aliases, schemas);
      }
    }

    // Strict mode: AND without compound index → throw
    if (options.strict && (ast as any).where) {
      this._checkStrictAnd((ast as any).where, defaultTable, aliases, schemas);
    }

    return { ast, schemas, aliases };
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────

  private _parseSchemaArray(schemaArr: string[]): TableSchemaInfo {
    const pk = schemaArr[0] ?? '';
    const simpleIndexes:   string[]   = [];
    const compoundIndexes: string[][] = [];

    for (let i = 1; i < schemaArr.length; i++) {
      const s = schemaArr[i];
      if (s.startsWith('[') && s.endsWith(']')) {
        compoundIndexes.push(s.slice(1, -1).split('+'));
      } else {
        simpleIndexes.push(s.replace(/^[*&]/, ''));
      }
    }

    return { pk, simpleIndexes, compoundIndexes };
  }

  private _isIndexed(col: string, tableName: string, schemas: Record<string, TableSchemaInfo>): boolean {
    const schema = schemas[tableName];
    if (!schema) return false;
    return col === schema.pk || schema.simpleIndexes.includes(col);
  }

  private _assertIndexed(col: string, tableName: string, schemas: Record<string, TableSchemaInfo>): void {
    if (!this._isIndexed(col, tableName, schemas)) {
      throw new SqlValidationError(`Column "${col}" on table "${tableName}" is not indexed`);
    }
  }

  private _resolveTable(tableRef: string | null, defaultTable: string, aliases: Record<string, string>): string {
    if (!tableRef) return defaultTable;
    return aliases[tableRef] ?? tableRef;
  }

  private _validateWhereNode(
    node: any,
    defaultTable: string,
    aliases: Record<string, string>,
    schemas: Record<string, TableSchemaInfo>,
  ): void {
    if (!node || node.type !== 'binary_expr') return;

    if (node.operator === 'AND' || node.operator === 'OR') {
      this._validateWhereNode(node.left,  defaultTable, aliases, schemas);
      this._validateWhereNode(node.right, defaultTable, aliases, schemas);
      return;
    }

    if (node.left?.type === 'column_ref') {
      const tbl = this._resolveTable(node.left.table, defaultTable, aliases);
      this._assertIndexed(node.left.column, tbl, schemas);
    }
  }

  private _validateJoinOn(
    onNode:     any,
    tableNames: string[],
    aliases:    Record<string, string>,
    schemas:    Record<string, TableSchemaInfo>,
  ): void {
    if (!onNode || onNode.type !== 'binary_expr' || onNode.operator !== '=') return;

    const l = onNode.left;
    const r = onNode.right;
    if (l?.type !== 'column_ref' || r?.type !== 'column_ref') return;

    const leftTable  = tableNames[0];
    const rightTable = tableNames[tableNames.length - 1];

    // Resolve which ON side belongs to left vs right table
    const lTableResolved = aliases[l.table ?? ''] ?? l.table ?? leftTable;
    const rTableResolved = aliases[r.table ?? ''] ?? r.table ?? rightTable;

    const leftKey  = lTableResolved === leftTable  ? { col: l.column, table: lTableResolved } : { col: r.column, table: rTableResolved };
    const rightKey = lTableResolved === leftTable  ? { col: r.column, table: rTableResolved } : { col: l.column, table: lTableResolved };

    // Left-side key: PK is exempt, otherwise must be indexed
    const leftSchema = schemas[leftKey.table];
    if (leftSchema && leftKey.col !== leftSchema.pk && !leftSchema.simpleIndexes.includes(leftKey.col)) {
      throw new SqlValidationError(`JOIN column "${leftKey.col}" on table "${leftKey.table}" must be indexed`);
    }

    // Right-side key: must be indexed (including PK counts)
    if (!this._isIndexed(rightKey.col, rightKey.table, schemas)) {
      throw new SqlValidationError(`JOIN column "${rightKey.col}" on table "${rightKey.table}" must be indexed`);
    }
  }

  private _checkStrictAnd(
    whereNode:    any,
    defaultTable: string,
    aliases:      Record<string, string>,
    schemas:      Record<string, TableSchemaInfo>,
  ): void {
    if (!whereNode || whereNode.type !== 'binary_expr' || whereNode.operator !== 'AND') return;

    const leafCols = this._flattenAndCols(whereNode, defaultTable, aliases);
    if (leafCols.length < 2) return;

    const tableName = leafCols[0].table;
    const schema    = schemas[tableName];
    if (!schema) return;

    const colNames = leafCols.map(c => c.col);
    const hasCompound = schema.compoundIndexes.some(
      ci => ci.length === colNames.length && colNames.every(c => ci.includes(c)),
    );

    if (!hasCompound) {
      throw new SqlValidationError(
        `Strict mode: compound index required for AND on columns [${colNames.join(', ')}]`,
      );
    }
  }

  private _flattenAndCols(
    node:         any,
    defaultTable: string,
    aliases:      Record<string, string>,
  ): Array<{ table: string; col: string }> {
    if (!node || node.type !== 'binary_expr') return [];
    if (node.operator === 'AND') {
      return [
        ...this._flattenAndCols(node.left,  defaultTable, aliases),
        ...this._flattenAndCols(node.right, defaultTable, aliases),
      ];
    }
    if (node.left?.type === 'column_ref') {
      return [{ table: this._resolveTable(node.left.table, defaultTable, aliases), col: node.left.column }];
    }
    return [];
  }
}
