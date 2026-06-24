import { Parser, TableColumnAst, AST } from 'node-sql-parser/build/mysql';
import { SqlParseError } from './models/sql-errors.model';

export interface ParseResult {
  ast:        AST;
  tableList:  string[];
  columnList: string[];
}

export class SqlParser {
  private readonly _parser = new Parser();

  parse(sql: string): ParseResult {
    let result: TableColumnAst;
    try {
      result = this._parser.parse(sql);
    } catch (e: any) {
      throw new SqlParseError(e.message ?? 'Failed to parse SQL');
    }

    const ast = Array.isArray(result.ast) ? result.ast[0] : result.ast;
    if (!ast) {
      throw new SqlParseError('SQL produced no AST — only SELECT statements are supported');
    }
    if ((ast as any).type !== 'select') {
      throw new SqlParseError('Only SELECT statements are supported');
    }

    const stripPrefix = (list: string[]): string[] =>
      list.map(entry => entry.split('::').pop() ?? entry);

    return {
      ast,
      tableList:  stripPrefix(result.tableList  ?? []),
      columnList: stripPrefix(result.columnList ?? []),
    };
  }
}
