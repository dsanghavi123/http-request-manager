import { TestBed } from '@angular/core/testing';
import { SchemaValidator, ValidatedQuery, TableSchemaInfo } from './schema-validator';
import { DatabaseManagerService } from '../database-manager-service/database.manager.service';
import { SqlParseError, SqlValidationError } from './models/sql-errors.model';
import { SqlParser } from './sql-parser';
import { DexieSqlOptions } from './models/sql-options.model';
import { createMockDbManagerService, createUserSchemaArray, createOrderSchemaArray } from './test-helpers';

describe('SchemaValidator', () => {
  let validator: SchemaValidator;
  let mockDbManager: any;
  let parser: SqlParser;

  const userSchemaArr = createUserSchemaArray();
  const orderSchemaArr = createOrderSchemaArray();

  function setupValidator(schemas: Record<string, string[]>, tables: Record<string, any[]> = {}): void {
    mockDbManager = createMockDbManagerService({ schemas, tables });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        SchemaValidator,
        { provide: DatabaseManagerService, useValue: mockDbManager },
      ],
    });
    validator = TestBed.inject(SchemaValidator);
  }

  beforeEach(() => {
    parser = new SqlParser();
  });

  describe('table existence validation', () => {
    it('should throw SqlValidationError for non-existent table', async () => {
      setupValidator({});
      const parsed = parser.parse('SELECT * FROM nonexistent');
      await expectAsync(validator.validate(parsed)).toBeRejectedWithError(SqlValidationError, /Table not found/);
    });

    it('should return ValidatedQuery for valid table', async () => {
      setupValidator({ users: userSchemaArr });
      const parsed = parser.parse('SELECT * FROM users');
      const result = await validator.validate(parsed);
      expect(result.schemas['users']).toBeDefined();
      expect(result.schemas['users'].pk).toBe('id');
    });
  });

  describe('WHERE column indexing validation', () => {
    beforeEach(() => {
      setupValidator({ users: userSchemaArr });
    });

    it('should pass for WHERE on PK column', async () => {
      const parsed = parser.parse('SELECT * FROM users WHERE id = 1');
      await expectAsync(validator.validate(parsed)).toBeResolved();
    });

    it('should pass for WHERE on simple indexed column', async () => {
      const parsed = parser.parse('SELECT * FROM users WHERE status = "active"');
      await expectAsync(validator.validate(parsed)).toBeResolved();
    });

    it('should throw SqlValidationError for WHERE on non-indexed column', async () => {
      const parsed = parser.parse('SELECT * FROM users WHERE email = "test@test.com"');
      await expectAsync(validator.validate(parsed)).toBeRejectedWithError(SqlValidationError, /not indexed/);
    });
  });

  describe('AND condition validation', () => {
    beforeEach(() => {
      setupValidator({ users: userSchemaArr });
    });

    it('should pass for AND with all indexed columns', async () => {
      const parsed = parser.parse('SELECT * FROM users WHERE id = 1 AND status = "active"');
      await expectAsync(validator.validate(parsed)).toBeResolved();
    });

    it('should throw error for AND with one non-indexed column', async () => {
      const parsed = parser.parse('SELECT * FROM users WHERE id = 1 AND email = "test@test.com"');
      await expectAsync(validator.validate(parsed)).toBeRejectedWithError(SqlValidationError, /not indexed/);
    });
  });

  describe('OR condition validation', () => {
    beforeEach(() => {
      setupValidator({ users: userSchemaArr });
    });

    it('should pass for OR with all indexed columns', async () => {
      const parsed = parser.parse('SELECT * FROM users WHERE status = "active" OR role = "admin"');
      await expectAsync(validator.validate(parsed)).toBeResolved();
    });

    it('should throw error for OR with one non-indexed column', async () => {
      const parsed = parser.parse('SELECT * FROM users WHERE status = "active" OR email = "test@test.com"');
      await expectAsync(validator.validate(parsed)).toBeRejectedWithError(SqlValidationError, /not indexed/);
    });
  });

  describe('ORDER BY validation', () => {
    beforeEach(() => {
      setupValidator({ users: userSchemaArr });
    });

    it('should pass for ORDER BY on indexed column', async () => {
      const parsed = parser.parse('SELECT * FROM users ORDER BY id');
      await expectAsync(validator.validate(parsed)).toBeResolved();
    });

    it('should throw error for ORDER BY on non-indexed column', async () => {
      const parsed = parser.parse('SELECT * FROM users ORDER BY email');
      await expectAsync(validator.validate(parsed)).toBeRejectedWithError(SqlValidationError, /not indexed/);
    });
  });

  describe('JOIN ON validation', () => {
    it('should pass for JOIN with indexed columns', async () => {
      setupValidator({ users: userSchemaArr, orders: orderSchemaArr });
      const parsed = parser.parse('SELECT u.id, o.total FROM users u JOIN orders o ON u.id = o.user_id');
      await expectAsync(validator.validate(parsed)).toBeResolved();
    });

    it('should throw error for JOIN with non-indexed right-side key', async () => {
      const orderSchemaNoIndex = ['id', 'status'];
      setupValidator({ users: userSchemaArr, orders: orderSchemaNoIndex });
      const parsed = parser.parse('SELECT u.id, o.total FROM users u JOIN orders o ON u.id = o.total');
      await expectAsync(validator.validate(parsed)).toBeRejectedWithError(SqlValidationError, /must be indexed/);
    });
  });

  describe('strict mode', () => {
    const strictOptions: DexieSqlOptions = { strict: true };

    it('should pass in strict mode with matching compound index', async () => {
      setupValidator({ users: userSchemaArr });
      const parsed = parser.parse('SELECT * FROM users WHERE status = "active" AND role = "admin"');
      await expectAsync(validator.validate(parsed, strictOptions)).toBeResolved();
    });

    it('should throw in strict mode without matching compound index', async () => {
      const productSchemaArr = ['id', 'category', 'price'];
      setupValidator({ products: productSchemaArr });
      const parsed = parser.parse('SELECT * FROM products WHERE category = "tools" AND price > 10');
      await expectAsync(validator.validate(parsed, strictOptions)).toBeRejectedWithError(SqlValidationError, /compound index required/);
    });

    it('should pass in non-strict mode with AND conditions (falls back to AND_BOUNDED)', async () => {
      const productSchemaArr = ['id', 'category', 'price'];
      setupValidator({ products: productSchemaArr });
      const parsed = parser.parse('SELECT * FROM products WHERE category = "tools" AND price > 10');
      await expectAsync(validator.validate(parsed)).toBeResolved();
    });
  });

  describe('alias mapping', () => {
    it('should map table aliases from FROM clause', async () => {
      setupValidator({ users: userSchemaArr, orders: orderSchemaArr });
      const parsed = parser.parse('SELECT u.id FROM users u JOIN orders o ON u.id = o.user_id');
      const result = await validator.validate(parsed);
      expect(result.aliases['u']).toBe('users');
      expect(result.aliases['o']).toBe('orders');
    });

    it('should map table name to itself when no alias', async () => {
      setupValidator({ users: userSchemaArr });
      const parsed = parser.parse('SELECT * FROM users');
      const result = await validator.validate(parsed);
      expect(result.aliases['users']).toBe('users');
    });
  });

  describe('schema parsing', () => {
    it('should parse schema with PK, simple indexes, and compound indexes', async () => {
      setupValidator({ users: userSchemaArr });
      const parsed = parser.parse('SELECT * FROM users');
      const result = await validator.validate(parsed);
      const schema = result.schemas['users'];
      expect(schema.pk).toBe('id');
      expect(schema.simpleIndexes).toContain('status');
      expect(schema.simpleIndexes).toContain('role');
      expect(schema.simpleIndexes).toContain('name');
      expect(schema.compoundIndexes).toContain(jasmine.arrayContaining(['status', 'role']));
    });

    it('should parse schema with only PK', async () => {
      const minimalSchema = ['id'];
      setupValidator({ minimal: minimalSchema });
      const parsed = parser.parse('SELECT * FROM minimal');
      const result = await validator.validate(parsed);
      const schema = result.schemas['minimal'];
      expect(schema.pk).toBe('id');
      expect(schema.simpleIndexes).toEqual([]);
      expect(schema.compoundIndexes).toEqual([]);
    });
  });
});
