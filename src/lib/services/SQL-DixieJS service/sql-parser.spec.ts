import { SqlParser } from './sql-parser';
import { SqlParseError } from './models/sql-errors.model';

describe('SqlParser', () => {
  let parser: SqlParser;

  beforeEach(() => {
    parser = new SqlParser();
  });

  describe('valid SELECT statements', () => {
    it('should parse SELECT * FROM table', () => {
      const result = parser.parse('SELECT * FROM users');
      expect(result.ast).toBeDefined();
      expect((result.ast as any).type).toBe('select');
      expect(result.tableList).toContain('users');
    });

    it('should parse SELECT with WHERE clause', () => {
      const result = parser.parse('SELECT id, name FROM users WHERE status = "active"');
      expect(result.ast).toBeDefined();
      expect((result.ast as any).where).toBeDefined();
      expect(result.tableList).toContain('users');
      expect(result.columnList).toContain('id');
      expect(result.columnList).toContain('name');
    });

    it('should parse SELECT with JOIN', () => {
      const result = parser.parse('SELECT u.id, o.total FROM users u JOIN orders o ON u.id = o.user_id');
      expect(result.ast).toBeDefined();
      expect(result.tableList).toContain('users');
      expect(result.tableList).toContain('orders');
      const fromItems = (result.ast as any).from;
      expect(fromItems.some((f: any) => f.join)).toBeTrue();
    });

    it('should parse SELECT with ORDER BY and LIMIT', () => {
      const result = parser.parse('SELECT * FROM products ORDER BY price DESC LIMIT 10');
      expect(result.ast).toBeDefined();
      expect((result.ast as any).orderby).toBeDefined();
      expect((result.ast as any).orderby.length).toBeGreaterThan(0);
      expect((result.ast as any).limit).toBeDefined();
    });

    it('should parse SELECT DISTINCT', () => {
      const result = parser.parse('SELECT DISTINCT category FROM products');
      expect(result.ast).toBeDefined();
      expect((result.ast as any).distinct).toBe('DISTINCT');
    });

    it('should parse SELECT with IN clause', () => {
      const result = parser.parse('SELECT * FROM users WHERE status IN ("active", "pending")');
      expect(result.ast).toBeDefined();
      expect((result.ast as any).where.operator).toBe('IN');
    });

    it('should parse SELECT with BETWEEN clause', () => {
      const result = parser.parse('SELECT * FROM products WHERE price BETWEEN 10 AND 50');
      expect(result.ast).toBeDefined();
      expect((result.ast as any).where.operator).toBe('BETWEEN');
    });

    it('should parse SELECT with LIKE clause', () => {
      const result = parser.parse("SELECT * FROM users WHERE name LIKE 'John%'");
      expect(result.ast).toBeDefined();
      expect((result.ast as any).where.operator).toBe('LIKE');
    });

    it('should parse SELECT COUNT(*)', () => {
      const result = parser.parse('SELECT COUNT(*) FROM users');
      expect(result.ast).toBeDefined();
      const columns = (result.ast as any).columns;
      expect(columns).toBeDefined();
      expect(columns.some((c: any) => c.expr?.type === 'aggr_func' && c.expr?.name === 'COUNT')).toBeTrue();
    });
  });

  describe('non-SELECT statements', () => {
    it('should throw SqlParseError for INSERT statement', () => {
      expect(() => parser.parse('INSERT INTO users (id, name) VALUES (1, "test")')).toThrowError(SqlParseError);
    });

    it('should throw SqlParseError for UPDATE statement', () => {
      expect(() => parser.parse('UPDATE users SET name = "updated" WHERE id = 1')).toThrowError(SqlParseError);
    });

    it('should throw SqlParseError for DELETE statement', () => {
      expect(() => parser.parse('DELETE FROM users WHERE id = 1')).toThrowError(SqlParseError);
    });

    it('should throw SqlParseError for CREATE TABLE statement', () => {
      expect(() => parser.parse('CREATE TABLE test (id INT)')).toThrowError(SqlParseError);
    });
  });

  describe('invalid SQL', () => {
    it('should throw SqlParseError for completely invalid SQL', () => {
      expect(() => parser.parse('NOT SQL AT ALL')).toThrowError(SqlParseError);
    });

    it('should throw SqlParseError for empty string', () => {
      expect(() => parser.parse('')).toThrowError(SqlParseError);
    });

    it('should throw SqlParseError for SQL with syntax error', () => {
      expect(() => parser.parse('SELECT FROM WHERE')).toThrowError(SqlParseError);
    });
  });

  describe('table aliases', () => {
    it('should parse table with alias', () => {
      const result = parser.parse('SELECT u.id FROM users u');
      expect(result.tableList).toContain('users');
      expect((result.ast as any).from[0].as).toBe('u');
    });

    it('should parse multiple tables with aliases', () => {
      const result = parser.parse('SELECT u.id, o.total FROM users u, orders o');
      expect(result.tableList).toContain('users');
      expect(result.tableList).toContain('orders');
    });
  });
});
