import { QueryPlanner } from './query-planner';
import { SqlParser } from './sql-parser';
import { SchemaValidator, ValidatedQuery, TableSchemaInfo } from './schema-validator';
import { ExecutionPlanType } from './models/execution-plan.model';
import { SqlValidationError } from './models/sql-errors.model';
import { DexieSqlOptions } from './models/sql-options.model';
import { createUserSchema, createOrderSchema, createProductSchema } from './test-helpers';

describe('QueryPlanner', () => {
  let planner: QueryPlanner;
  let parser: SqlParser;

  const userSchema: TableSchemaInfo = createUserSchema();
  const orderSchema: TableSchemaInfo = createOrderSchema();
  const productSchema: TableSchemaInfo = createProductSchema();

  function makeValidated(sql: string, schemas: Record<string, TableSchemaInfo>, options: DexieSqlOptions = {}): ValidatedQuery {
    const parsed = parser.parse(sql);
    const mainTable = (parsed.ast as any).from?.[0]?.table ?? '';
    const aliases: Record<string, string> = {};
    for (const item of (parsed.ast as any).from ?? []) {
      if (item.table) {
        aliases[item.as ?? item.table] = item.table;
        aliases[item.table] = item.table;
      }
    }
    return { ast: parsed.ast, schemas, aliases };
  }

  beforeEach(() => {
    planner = new QueryPlanner();
    parser = new SqlParser();
  });

  describe('SIMPLE plan', () => {
    it('should generate SIMPLE plan with no WHERE', () => {
      const validated = makeValidated('SELECT * FROM users', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.SIMPLE);
      expect(plan.table).toBe('users');
      expect(plan.primaryStep).toBeNull();
    });

    it('should generate SIMPLE plan with projection but no WHERE', () => {
      const validated = makeValidated('SELECT id, name FROM users', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.SIMPLE);
      expect(plan.projection).toEqual(['id', 'name']);
      expect(plan.primaryStep).toBeNull();
    });

    it('should generate SIMPLE plan with WHERE equals', () => {
      const validated = makeValidated('SELECT * FROM users WHERE id = 1', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.SIMPLE);
      expect(plan.primaryStep).toEqual({ col: 'id', op: 'equals', val: 1 });
    });

    it('should generate SIMPLE plan with WHERE greater than', () => {
      const validated = makeValidated('SELECT * FROM products WHERE price > 10', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('above');
      expect(plan.primaryStep!.val).toBe(10);
    });

    it('should generate SIMPLE plan with WHERE less than or equal', () => {
      const validated = makeValidated('SELECT * FROM products WHERE price <= 50', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('belowOrEqual');
      expect(plan.primaryStep!.val).toBe(50);
    });

    it('should generate SIMPLE plan with WHERE IN', () => {
      const validated = makeValidated('SELECT * FROM users WHERE status IN ("active", "pending")', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('anyOf');
      expect(plan.primaryStep!.val).toEqual(['active', 'pending']);
    });

    it('should generate SIMPLE plan with WHERE NOT IN', () => {
      const validated = makeValidated('SELECT * FROM users WHERE status NOT IN ("banned")', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('noneOf');
      expect(plan.primaryStep!.val).toEqual(['banned']);
    });

    it('should generate SIMPLE plan with WHERE BETWEEN', () => {
      const validated = makeValidated('SELECT * FROM products WHERE price BETWEEN 10 AND 50', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('between');
      expect(plan.primaryStep!.val).toEqual([10, 50]);
    });

    it('should generate SIMPLE plan with WHERE LIKE prefix', () => {
      const validated = makeValidated("SELECT * FROM users WHERE name LIKE 'John%'", { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('startsWith');
      expect(plan.primaryStep!.val).toBe('John');
    });

    it('should generate SIMPLE plan with WHERE LIKE no wildcard', () => {
      const validated = makeValidated("SELECT * FROM users WHERE name LIKE 'John'", { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('equals');
      expect(plan.primaryStep!.val).toBe('John');
    });

    it('should generate SIMPLE plan with WHERE not equal', () => {
      const validated = makeValidated('SELECT * FROM users WHERE status != "active"', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('notEqual');
      expect(plan.primaryStep!.val).toBe('active');
    });

    it('should generate SIMPLE plan with WHERE greater than or equal', () => {
      const validated = makeValidated('SELECT * FROM products WHERE price >= 10', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('aboveOrEqual');
      expect(plan.primaryStep!.val).toBe(10);
    });

    it('should generate SIMPLE plan with WHERE less than', () => {
      const validated = makeValidated('SELECT * FROM products WHERE price < 50', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.primaryStep!.op).toBe('below');
      expect(plan.primaryStep!.val).toBe(50);
    });
  });

  describe('AND_BOUNDED plan', () => {
    it('should generate AND_BOUNDED without compound index', () => {
      const validated = makeValidated('SELECT * FROM products WHERE category = "tools" AND price > 10', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.AND_BOUNDED);
      expect(plan.primaryStep).toBeDefined();
      expect(plan.primaryStep!.col).toBe('category');
      expect(plan.boundedFilters.length).toBe(1);
      expect(plan.boundedFilters[0].col).toBe('price');
    });

    it('should include compoundWarnCols in AND_BOUNDED plan', () => {
      const validated = makeValidated('SELECT * FROM products WHERE category = "tools" AND price > 10', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.compoundWarnCols).toBeDefined();
      expect(plan.compoundWarnCols!.length).toBeGreaterThan(0);
    });
  });

  describe('AND_COMPOUND plan', () => {
    it('should generate AND_COMPOUND with matching compound index', () => {
      const validated = makeValidated('SELECT * FROM users WHERE status = "active" AND role = "admin"', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.AND_COMPOUND);
      expect(plan.compoundIndex).toBe('[status+role]');
      expect(plan.compoundValues).toEqual(['active', 'admin']);
    });
  });

  describe('OR_MERGE plan', () => {
    it('should generate OR_MERGE with two branches', () => {
      const validated = makeValidated('SELECT * FROM users WHERE status = "active" OR role = "admin"', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.OR_MERGE);
      expect(plan.orBranches).toBeDefined();
      expect(plan.orBranches!.length).toBe(2);
      expect(plan.orBranches![0].col).toBe('status');
      expect(plan.orBranches![1].col).toBe('role');
    });

    it('should set dedupeKey from schema PK', () => {
      const validated = makeValidated('SELECT * FROM users WHERE status = "active" OR role = "admin"', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.dedupeKey).toBe('id');
    });
  });

  describe('JOIN_HASH plan', () => {
    it('should generate JOIN_HASH for INNER JOIN', () => {
      const validated = makeValidated(
        'SELECT u.id, o.total FROM users u JOIN orders o ON u.id = o.user_id',
        { users: userSchema, orders: orderSchema }
      );
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.JOIN_HASH);
      expect(plan.joinInfo).toBeDefined();
      expect(plan.joinInfo!.leftTable).toBe('users');
      expect(plan.joinInfo!.rightTable).toBe('orders');
      expect(plan.joinInfo!.leftKey).toBe('id');
      expect(plan.joinInfo!.rightKey).toBe('user_id');
      expect(plan.joinInfo!.joinType).toBe('inner');
    });

    it('should generate JOIN_HASH with joinType left for LEFT JOIN', () => {
      const validated = makeValidated(
        'SELECT u.id, o.total FROM users u LEFT JOIN orders o ON u.id = o.user_id',
        { users: userSchema, orders: orderSchema }
      );
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.JOIN_HASH);
      expect(plan.joinInfo!.joinType).toBe('left');
    });

    it('should include WHERE conditions as boundedFilters in JOIN plan', () => {
      const validated = makeValidated(
        'SELECT * FROM users u JOIN orders o ON u.id = o.user_id WHERE u.status = "active"',
        { users: userSchema, orders: orderSchema }
      );
      const plan = planner.plan(validated);
      expect(plan.type).toBe(ExecutionPlanType.JOIN_HASH);
      expect(plan.boundedFilters.length).toBeGreaterThan(0);
    });
  });

  describe('ORDER BY', () => {
    it('should extract ORDER BY ascending', () => {
      const validated = makeValidated('SELECT * FROM users ORDER BY name ASC', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.orderBy).toEqual({ col: 'name', dir: 'asc' });
    });

    it('should extract ORDER BY descending', () => {
      const validated = makeValidated('SELECT * FROM users ORDER BY name DESC', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.orderBy).toEqual({ col: 'name', dir: 'desc' });
    });
  });

  describe('LIMIT and OFFSET', () => {
    it('should extract LIMIT only', () => {
      const validated = makeValidated('SELECT * FROM users LIMIT 10', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.limit).toBe(10);
      expect(plan.offset).toBeNull();
    });

    it('should extract LIMIT with OFFSET', () => {
      const validated = makeValidated('SELECT * FROM users LIMIT 10 OFFSET 20', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.limit).toBe(10);
      expect(plan.offset).toBe(20);
    });
  });

  describe('projection', () => {
    it('should extract specific columns as projection', () => {
      const validated = makeValidated('SELECT id, name FROM users', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.projection).toEqual(['id', 'name']);
    });

    it('should set projection to null for SELECT *', () => {
      const validated = makeValidated('SELECT * FROM users', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.projection).toBeNull();
    });
  });

  describe('DISTINCT', () => {
    it('should set distinct to true for SELECT DISTINCT', () => {
      const validated = makeValidated('SELECT DISTINCT category FROM products', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.distinct).toBeTrue();
    });

    it('should set distinct to false for SELECT without DISTINCT', () => {
      const validated = makeValidated('SELECT category FROM products', { products: productSchema });
      const plan = planner.plan(validated);
      expect(plan.distinct).toBeFalsy();
    });
  });

  describe('COUNT aggregate', () => {
    it('should detect COUNT(*) aggregate', () => {
      const validated = makeValidated('SELECT COUNT(*) FROM users', { users: userSchema });
      const plan = planner.plan(validated);
      expect(plan.aggregate).toBe('count');
      expect(plan.projection).toBeNull();
    });
  });

  describe('error cases', () => {
    it('should throw SqlValidationError for LIKE with leading wildcard', () => {
      const validated = makeValidated("SELECT * FROM users WHERE name LIKE '%John'", { users: userSchema });
      expect(() => planner.plan(validated)).toThrowError(SqlValidationError, /leading wildcard/);
    });

    it('should throw SqlValidationError for unsupported operator', () => {
      const parsed = parser.parse('SELECT * FROM users WHERE id = 1');
      const ast = parsed.ast as any;
      ast.where.operator = 'UNSUPPORTED_OP';
      const validated: ValidatedQuery = { ast, schemas: { users: userSchema }, aliases: { users: 'users' } };
      expect(() => planner.plan(validated)).toThrowError(SqlValidationError, /Unsupported/);
    });
  });
});
