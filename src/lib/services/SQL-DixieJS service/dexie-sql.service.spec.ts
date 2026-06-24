import { TestBed } from '@angular/core/testing';
import { DexieSqlService } from './dexie-sql.service';
import { DatabaseManagerService } from '../database-manager-service/database.manager.service';
import { SchemaValidator } from './schema-validator';
import { DexieQueryExecutor } from './dexie-query-executor';
import { SqlParseError, SqlValidationError } from './models/sql-errors.model';
import {
  createMockDbManagerService,
  createUserData,
  createOrderData,
  createProductData,
  createUserSchemaArray,
  createOrderSchemaArray,
  createProductSchemaArray,
} from './test-helpers';

describe('DexieSqlService', () => {
  let service: DexieSqlService;
  let mockDbManager: any;

  const userData = createUserData();
  const orderData = createOrderData();
  const productData = createProductData();

  function setupService(
    tables: Record<string, any[]> = {},
    schemas: Record<string, string[]> = {}
  ): void {
    mockDbManager = createMockDbManagerService({ tables, schemas });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        DexieSqlService,
        SchemaValidator,
        DexieQueryExecutor,
        { provide: DatabaseManagerService, useValue: mockDbManager },
      ],
    });
    service = TestBed.inject(DexieSqlService);
  }

  describe('query() Observable behavior', () => {
    beforeEach(() => {
      setupService(
        { users: userData },
        { users: createUserSchemaArray() }
      );
    });

    it('should return Observable that emits result array and completes', (done) => {
      service.query('SELECT * FROM users').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          done();
        },
        error: done.fail,
      });
    });

    it('should emit SqlParseError for invalid SQL', (done) => {
      service.query('NOT VALID SQL').subscribe({
        next: () => done.fail('Expected error'),
        error: (err) => {
          expect(err).toBeInstanceOf(SqlParseError);
          done();
        },
      });
    });

    it('should emit SqlValidationError for non-existent table', (done) => {
      setupService({}, {});
      service.query('SELECT * FROM nonexistent').subscribe({
        next: () => done.fail('Expected error'),
        error: (err) => {
          expect(err).toBeInstanceOf(SqlValidationError);
          expect(err.message).toContain('Table not found');
          done();
        },
      });
    });
  });

  describe('pipeline behavior', () => {
    beforeEach(() => {
      setupService(
        { users: userData },
        { users: createUserSchemaArray() }
      );
    });

    it('should execute full pipeline for simple SELECT WHERE equals', (done) => {
      service.query('SELECT * FROM users WHERE id = 1').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          done();
        },
        error: done.fail,
      });
    });

    it('should stop pipeline at parse error', (done) => {
      service.query('INSERT INTO users VALUES (1, "test")').subscribe({
        next: () => done.fail('Expected error'),
        error: (err) => {
          expect(err).toBeInstanceOf(SqlParseError);
          done();
        },
      });
    });

    it('should stop pipeline at validation error for non-indexed column', (done) => {
      service.query('SELECT * FROM users WHERE email = "test@test.com"').subscribe({
        next: () => done.fail('Expected error'),
        error: (err) => {
          expect(err).toBeInstanceOf(SqlValidationError);
          expect(err.message).toContain('not indexed');
          done();
        },
      });
    });
  });

  describe('options handling', () => {
    it('should throw SqlValidationError in strict mode without compound index', (done) => {
      setupService(
        { products: productData },
        { products: createProductSchemaArray() }
      );
      service.query('SELECT * FROM products WHERE category = "tools" AND price > 10', { strict: true }).subscribe({
        next: () => done.fail('Expected error'),
        error: (err) => {
          expect(err).toBeInstanceOf(SqlValidationError);
          expect(err.message).toContain('compound index required');
          done();
        },
      });
    });

    it('should allow AND conditions without compound index in non-strict mode', (done) => {
      setupService(
        { products: productData },
        { products: createProductSchemaArray() }
      );
      service.query('SELECT * FROM products WHERE category = "tools" AND price > 10').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          done();
        },
        error: done.fail,
      });
    });
  });

  describe('end-to-end query scenarios', () => {
    beforeEach(() => {
      setupService(
        { users: userData, orders: orderData, products: productData },
        {
          users: createUserSchemaArray(),
          orders: createOrderSchemaArray(),
          products: createProductSchemaArray(),
        }
      );
    });

    it('should execute SELECT with AND conditions (compound index)', (done) => {
      service.query('SELECT * FROM users WHERE status = "active" AND role = "admin"').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          result.forEach((row: any) => {
            expect(row.status === 'active' && row.role === 'admin').toBeTrue();
          });
          done();
        },
        error: done.fail,
      });
    });

    it('should execute SELECT with AND conditions (no compound index)', (done) => {
      service.query('SELECT * FROM products WHERE category = "tools" AND price > 10').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          done();
        },
        error: done.fail,
      });
    });

    it('should execute SELECT with OR conditions', (done) => {
      service.query('SELECT * FROM users WHERE status = "active" OR role = "admin"').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          const ids = result.map((r: any) => r.id);
          expect(new Set(ids).size).toBe(ids.length);
          done();
        },
        error: done.fail,
      });
    });

    it('should execute INNER JOIN', (done) => {
      service.query('SELECT u.id, o.total FROM users u JOIN orders o ON u.id = o.user_id').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          done();
        },
        error: done.fail,
      });
    });

    it('should execute LEFT JOIN', (done) => {
      service.query('SELECT u.id, o.total FROM users u LEFT JOIN orders o ON u.id = o.user_id').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          expect(result.length).toBeGreaterThanOrEqual(userData.length);
          done();
        },
        error: done.fail,
      });
    });

    it('should execute ORDER BY with LIMIT', (done) => {
      service.query('SELECT * FROM users ORDER BY name ASC LIMIT 3').subscribe({
        next: (result) => {
          expect(result.length).toBeLessThanOrEqual(3);
          done();
        },
        error: done.fail,
      });
    });

    it('should execute ORDER BY with LIMIT and OFFSET', (done) => {
      service.query('SELECT * FROM users ORDER BY name ASC LIMIT 2 OFFSET 1').subscribe({
        next: (result) => {
          expect(result.length).toBeLessThanOrEqual(2);
          done();
        },
        error: done.fail,
      });
    });

    it('should execute SELECT DISTINCT', (done) => {
      service.query('SELECT DISTINCT status FROM users').subscribe({
        next: (result) => {
          const statuses = result.map((r: any) => r.status);
          expect(new Set(statuses).size).toBe(statuses.length);
          done();
        },
        error: done.fail,
      });
    });

    it('should execute COUNT(*)', (done) => {
      service.query('SELECT COUNT(*) FROM users').subscribe({
        next: (result) => {
          expect(result).toEqual([{ count: userData.length }]);
          done();
        },
        error: done.fail,
      });
    });

    it('should execute WHERE IN', (done) => {
      service.query('SELECT * FROM users WHERE status IN ("active", "pending")').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          result.forEach((row: any) => {
            expect(['active', 'pending']).toContain(row.status);
          });
          done();
        },
        error: done.fail,
      });
    });

    it('should execute WHERE BETWEEN', (done) => {
      service.query('SELECT * FROM products WHERE price BETWEEN 10 AND 30').subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          done();
        },
        error: done.fail,
      });
    });

    it('should execute WHERE LIKE prefix', (done) => {
      service.query("SELECT * FROM users WHERE name LIKE 'A%'").subscribe({
        next: (result) => {
          expect(Array.isArray(result)).toBeTrue();
          done();
        },
        error: done.fail,
      });
    });
  });

  describe('end-to-end error handling', () => {
    it('should emit SqlParseError for invalid SQL', (done) => {
      setupService({}, {});
      service.query('NOT VALID SQL').subscribe({
        next: () => done.fail('Expected error'),
        error: (err) => {
          expect(err).toBeInstanceOf(SqlParseError);
          done();
        },
      });
    });

    it('should emit SqlValidationError for table not found', (done) => {
      setupService({}, {});
      service.query('SELECT * FROM nonexistent').subscribe({
        next: () => done.fail('Expected error'),
        error: (err) => {
          expect(err).toBeInstanceOf(SqlValidationError);
          expect(err.message).toContain('Table not found');
          done();
        },
      });
    });

    it('should emit SqlValidationError for non-indexed column', (done) => {
      setupService(
        { users: userData },
        { users: createUserSchemaArray() }
      );
      service.query('SELECT * FROM users WHERE email = "test@test.com"').subscribe({
        next: () => done.fail('Expected error'),
        error: (err) => {
          expect(err).toBeInstanceOf(SqlValidationError);
          expect(err.message).toContain('not indexed');
          done();
        },
      });
    });
  });
});
