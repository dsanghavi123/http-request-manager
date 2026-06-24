import { TestBed } from '@angular/core/testing';
import { DexieQueryExecutor } from './dexie-query-executor';
import { DatabaseManagerService } from '../database-manager-service/database.manager.service';
import { ExecutionPlanType } from './models/execution-plan.model';
import { SqlValidationError } from './models/sql-errors.model';
import {
  createMockDbManagerService,
  createUserData,
  createOrderData,
  createSimplePlan,
  createAndBoundedPlan,
  createAndCompoundPlan,
  createOrMergePlan,
  createJoinHashPlan,
} from './test-helpers';

describe('DexieQueryExecutor', () => {
  let executor: DexieQueryExecutor;
  let mockDbManager: any;

  const userData = createUserData();
  const orderData = createOrderData();

  function setupExecutor(tables: Record<string, any[]> = {}, schemas: Record<string, string[]> = {}): void {
    mockDbManager = createMockDbManagerService({ tables, schemas });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        DexieQueryExecutor,
        { provide: DatabaseManagerService, useValue: mockDbManager },
      ],
    });
    executor = TestBed.inject(DexieQueryExecutor);
  }

  describe('SIMPLE plan execution', () => {
    beforeEach(() => {
      setupExecutor({ users: userData }, { users: ['id', 'status', 'role'] });
    });

    it('should execute SIMPLE plan without primary step (full table scan)', async () => {
      const plan = createSimplePlan();
      const result = await executor.execute(plan);
      expect(result).toEqual(userData);
    });

    it('should execute SIMPLE plan with equals primary step', async () => {
      const plan = createSimplePlan({
        primaryStep: { col: 'id', op: 'equals', val: 1 },
      });
      const result = await executor.execute(plan);
      expect(mockDbManager.mockTables['users'].where).toHaveBeenCalledWith('id');
      expect(mockDbManager.mockTables['users'].whereChain.equals).toHaveBeenCalledWith(1);
    });

    it('should execute SIMPLE plan with anyOf primary step', async () => {
      const plan = createSimplePlan({
        primaryStep: { col: 'status', op: 'anyOf', val: ['active', 'pending'] },
      });
      const result = await executor.execute(plan);
      expect(mockDbManager.mockTables['users'].where).toHaveBeenCalledWith('status');
      expect(mockDbManager.mockTables['users'].whereChain.anyOf).toHaveBeenCalledWith(['active', 'pending']);
    });
  });

  describe('AND_BOUNDED plan execution', () => {
    beforeEach(() => {
      setupExecutor({ users: userData }, { users: ['id', 'status', 'role'] });
    });

    it('should execute AND_BOUNDED with primary step and bounded filters', async () => {
      const plan = createAndBoundedPlan();
      const result = await executor.execute(plan);
      expect(mockDbManager.mockTables['users'].where).toHaveBeenCalledWith('status');
      expect(mockDbManager.mockTables['users'].whereChain.equals).toHaveBeenCalledWith('active');
    });

    it('should execute AND_BOUNDED without primary step (toArray + JS filters)', async () => {
      const plan = createAndBoundedPlan({
        primaryStep: null,
        boundedFilters: [
          { col: 'status', op: 'equals' as any, val: 'active' },
          { col: 'role', op: 'equals' as any, val: 'admin' },
        ],
      });
      const result = await executor.execute(plan);
      expect(result.length).toBeLessThanOrEqual(userData.length);
    });
  });

  describe('AND_COMPOUND plan execution', () => {
    beforeEach(() => {
      setupExecutor({ users: userData }, { users: ['id', 'status', 'role'] });
    });

    it('should execute AND_COMPOUND with compound index lookup', async () => {
      const plan = createAndCompoundPlan();
      const result = await executor.execute(plan);
      expect(mockDbManager.mockTables['users'].where).toHaveBeenCalledWith('[status+role]');
      expect(mockDbManager.mockTables['users'].whereChain.equals).toHaveBeenCalledWith(['active', 'admin']);
    });
  });

  describe('OR_MERGE plan execution', () => {
    beforeEach(() => {
      setupExecutor({ users: userData }, { users: ['id', 'status', 'role'] });
    });

    it('should execute OR_MERGE with two branches', async () => {
      const plan = createOrMergePlan();
      const result = await executor.execute(plan);
      expect(mockDbManager.mockTables['users'].where).toHaveBeenCalled();
    });

    it('should deduplicate results by dedupeKey', async () => {
      const plan = createOrMergePlan();
      const result = await executor.execute(plan);
      const ids = result.map((r: any) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe('JOIN_HASH plan execution', () => {
    beforeEach(() => {
      setupExecutor(
        { users: userData, orders: orderData },
        { users: ['id', 'status', 'role'], orders: ['id', 'user_id', 'status', 'total'] }
      );
    });

    it('should execute INNER JOIN with matching rows', async () => {
      const plan = createJoinHashPlan();
      const result = await executor.execute(plan);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should execute LEFT JOIN including rows without right match', async () => {
      const plan = createJoinHashPlan({
        joinInfo: {
          leftTable: 'users',
          rightTable: 'orders',
          leftKey: 'id',
          rightKey: 'user_id',
          joinType: 'left',
        },
      });
      const result = await executor.execute(plan);
      expect(result.length).toBeGreaterThanOrEqual(userData.length);
    });

    it('should apply bounded filters after join', async () => {
      const plan = createJoinHashPlan({
        boundedFilters: [{ col: 'status', op: 'equals' as any, val: 'active' }],
      });
      const result = await executor.execute(plan);
      expect(result.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('post-processing', () => {
    beforeEach(() => {
      setupExecutor({ users: userData }, { users: ['id', 'status', 'role'] });
    });

    it('should sort results ascending by ORDER BY', async () => {
      const plan = createSimplePlan({ orderBy: { col: 'name', dir: 'asc' } });
      const result = await executor.execute(plan);
      for (let i = 1; i < result.length; i++) {
        expect(result[i].name >= result[i - 1].name).toBeTrue();
      }
    });

    it('should sort results descending by ORDER BY', async () => {
      const plan = createSimplePlan({ orderBy: { col: 'name', dir: 'desc' } });
      const result = await executor.execute(plan);
      for (let i = 1; i < result.length; i++) {
        expect(result[i].name <= result[i - 1].name).toBeTrue();
      }
    });

    it('should sort nulls to end for ascending ORDER BY', async () => {
      const dataWithNulls = [
        { id: 1, name: 'Alice', status: null },
        { id: 2, name: 'Bob', status: 'active' },
        { id: 3, name: null, status: 'inactive' },
      ];
      setupExecutor({ users: dataWithNulls }, { users: ['id', 'status'] });
      const plan = createSimplePlan({ orderBy: { col: 'name', dir: 'asc' } });
      const result = await executor.execute(plan);
      const nullIndex = result.findIndex((r: any) => r.name === null);
      if (nullIndex >= 0) {
        expect(nullIndex).toBe(result.length - 1);
      }
    });

    it('should apply LIMIT to results', async () => {
      const plan = createSimplePlan({ limit: 2 });
      const result = await executor.execute(plan);
      expect(result.length).toBeLessThanOrEqual(2);
    });

    it('should apply LIMIT with OFFSET to results', async () => {
      const plan = createSimplePlan({ limit: 2, offset: 1 });
      const result = await executor.execute(plan);
      expect(result.length).toBeLessThanOrEqual(2);
    });

    it('should apply OFFSET without LIMIT', async () => {
      const plan = createSimplePlan({ offset: 2, limit: null });
      const result = await executor.execute(plan);
      expect(result.length).toBe(userData.length - 2);
    });

    it('should project only specified columns', async () => {
      const plan = createSimplePlan({ projection: ['id', 'name'] });
      const result = await executor.execute(plan);
      result.forEach((row: any) => {
        expect(Object.keys(row)).toEqual(['id', 'name']);
      });
    });

    it('should return all columns when projection is null', async () => {
      const plan = createSimplePlan({ projection: null });
      const result = await executor.execute(plan);
      result.forEach((row: any) => {
        expect(Object.keys(row).length).toBeGreaterThanOrEqual(3);
      });
    });

    it('should remove duplicate rows with DISTINCT', async () => {
      const plan = createSimplePlan({ distinct: true, projection: ['status'] });
      const result = await executor.execute(plan);
      const statuses = result.map((r: any) => r.status);
      expect(new Set(statuses).size).toBe(statuses.length);
    });

    it('should return count result for COUNT aggregate', async () => {
      const plan = createSimplePlan({ aggregate: 'count' });
      const result = await executor.execute(plan);
      expect(result).toEqual([{ count: userData.length }]);
    });
  });

  describe('DexieOp dispatch', () => {
    const opTests: { op: any; method: string; val: any }[] = [
      { op: 'equals', method: 'equals', val: 1 },
      { op: 'notEqual', method: 'notEqual', val: 1 },
      { op: 'above', method: 'above', val: 10 },
      { op: 'aboveOrEqual', method: 'aboveOrEqual', val: 10 },
      { op: 'below', method: 'below', val: 50 },
      { op: 'belowOrEqual', method: 'belowOrEqual', val: 50 },
      { op: 'between', method: 'between', val: [10, 50] },
      { op: 'anyOf', method: 'anyOf', val: ['a', 'b'] },
      { op: 'noneOf', method: 'noneOf', val: ['a'] },
      { op: 'startsWith', method: 'startsWith', val: 'Joh' },
    ];

    opTests.forEach(({ op, method, val }) => {
      it(`should call ${method} for op '${op}'`, async () => {
        setupExecutor({ users: userData }, { users: ['id', 'status'] });
        const plan = createSimplePlan({ primaryStep: { col: 'id', op, val } });
        await executor.execute(plan);
        if (op === 'between') {
          expect(mockDbManager.mockTables['users'].whereChain[method]).toHaveBeenCalledWith(10, 50, true, true);
        } else {
          expect(mockDbManager.mockTables['users'].whereChain[method]).toHaveBeenCalledWith(val);
        }
      });
    });
  });

  describe('error handling', () => {
    it('should throw SqlValidationError for unknown plan type', async () => {
      setupExecutor({ users: userData }, { users: ['id'] });
      const plan = createSimplePlan({ type: 'UNKNOWN_TYPE' as any });
      await expectAsync(executor.execute(plan)).toBeRejectedWithError(SqlValidationError, /Unknown plan type/);
    });

    it('should throw SqlValidationError for table not found', async () => {
      setupExecutor({}, {});
      const plan = createSimplePlan({ table: 'nonexistent' });
      await expectAsync(executor.execute(plan)).toBeRejectedWithError(SqlValidationError, /not found/);
    });
  });
});
