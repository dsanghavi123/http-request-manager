import { Observable, of } from 'rxjs';
import { TableSchemaInfo } from './schema-validator';
import { ExecutionPlan, ExecutionPlanType, PlanStep, JoinInfo } from './models/execution-plan.model';

// ─── Mock Dexie Table ────────────────────────────────────────────────────────

export interface MockWhereChain {
  equals: jasmine.Spy;
  notEqual: jasmine.Spy;
  above: jasmine.Spy;
  aboveOrEqual: jasmine.Spy;
  below: jasmine.Spy;
  belowOrEqual: jasmine.Spy;
  between: jasmine.Spy;
  anyOf: jasmine.Spy;
  noneOf: jasmine.Spy;
  startsWith: jasmine.Spy;
  toArray: jasmine.Spy;
}

export function createMockWhereChain(column: string, returnData: any[] = []): MockWhereChain {
  const filterRows = (op: string, val: any): any[] => {
    const isCompound = column.startsWith('[') && column.endsWith(']');
    const columns = isCompound ? column.slice(1, -1).split('+') : [column];

    return returnData.filter((row) => {
      const value = isCompound ? columns.map((col) => row[col]) : row[column];
      switch (op) {
        case 'equals':
          return isCompound
            ? Array.isArray(val) && columns.every((_, idx) => value[idx] === val[idx])
            : value === val;
        case 'notEqual':
          return isCompound
            ? Array.isArray(val) && columns.some((_, idx) => value[idx] !== val[idx])
            : value !== val;
        case 'above':
          return value > val;
        case 'aboveOrEqual':
          return value >= val;
        case 'below':
          return value < val;
        case 'belowOrEqual':
          return value <= val;
        case 'between':
          return value >= val[0] && value <= val[1];
        case 'anyOf':
          return Array.isArray(val) ? val.includes(value) : false;
        case 'noneOf':
          return Array.isArray(val) ? !val.includes(value) : false;
        case 'startsWith':
          return typeof value === 'string' && value.startsWith(val);
        default:
          return false;
      }
    });
  };

  const chain = {
    equals: jasmine.createSpy('equals').and.callFake((val: any) => ({ toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('equals', val)) })),
    notEqual: jasmine.createSpy('notEqual').and.callFake((val: any) => ({ toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('notEqual', val)) })),
    above: jasmine.createSpy('above').and.callFake((val: any) => ({ toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('above', val)) })),
    aboveOrEqual: jasmine.createSpy('aboveOrEqual').and.callFake((val: any) => ({ toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('aboveOrEqual', val)) })),
    below: jasmine.createSpy('below').and.callFake((val: any) => ({ toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('below', val)) })),
    belowOrEqual: jasmine.createSpy('belowOrEqual').and.callFake((val: any) => ({ toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('belowOrEqual', val)) })),
    between: jasmine.createSpy('between').and.callFake((low: any, high: any) => ({
      toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('between', [low, high]))
    })),
    anyOf: jasmine.createSpy('anyOf').and.callFake((val: any) => ({
      toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('anyOf', val))
    })),
    noneOf: jasmine.createSpy('noneOf').and.callFake((val: any) => ({
      toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('noneOf', val))
    })),
    startsWith: jasmine.createSpy('startsWith').and.callFake((val: any) => ({
      toArray: jasmine.createSpy('toArray').and.resolveTo(filterRows('startsWith', val))
    })),
    toArray: jasmine.createSpy('toArray').and.resolveTo(returnData),
  };
  return chain;
}

export function createMockTable(data: any[] = []): any {
  let whereChain = createMockWhereChain('', data);

  const mockTable = {
    toArray: jasmine.createSpy('toArray').and.resolveTo(data),
    where: jasmine.createSpy('where').and.callFake((column: string) => {
      whereChain = createMockWhereChain(column, data);
      return whereChain;
    }),
    toArraySpy: () => mockTable.toArray,
    get whereChain() { return whereChain; },
  };

  return mockTable;
}

// ─── Mock DatabaseManagerService ─────────────────────────────────────────────

export interface MockDbManagerConfig {
  tables: Record<string, any[]>;
  schemas: Record<string, string[]>;
}

export function createMockDbManagerService(config: MockDbManagerConfig): any {
  const tables: Record<string, any> = {};
  for (const [name, data] of Object.entries(config.tables)) {
    tables[name] = createMockTable(data);
  }

  return {
    getDatabaseTable: jasmine.createSpy('getDatabaseTable').and.callFake((tableName: string) => {
      const table = tables[tableName] ?? null;
      return of(table);
    }),
    getDatabaseTableSchema: jasmine.createSpy('getDatabaseTableSchema').and.callFake((tableName: string) => {
      const schema = config.schemas[tableName] ?? [];
      return of(schema);
    }),
    mockTables: tables,
  };
}

// ─── Sample Schema Factories ─────────────────────────────────────────────────

export function createUserSchema(): TableSchemaInfo {
  return {
    pk: 'id',
    simpleIndexes: ['status', 'role', 'name'],
    compoundIndexes: [['status', 'role']],
  };
}

export function createOrderSchema(): TableSchemaInfo {
  return {
    pk: 'id',
    simpleIndexes: ['user_id', 'status', 'total'],
    compoundIndexes: [['status', 'user_id']],
  };
}

export function createProductSchema(): TableSchemaInfo {
  return {
    pk: 'id',
    simpleIndexes: ['category', 'price', 'name'],
    compoundIndexes: [],
  };
}

export function createUserSchemaArray(): string[] {
  return ['id', 'status', 'role', 'name', '[status+role]'];
}

export function createOrderSchemaArray(): string[] {
  return ['id', 'user_id', 'status', 'total', '[status+user_id]'];
}

export function createProductSchemaArray(): string[] {
  return ['id', 'category', 'price', 'name'];
}

// ─── Sample Data Factories ──────────────────────────────────────────────────

export function createUserData(): any[] {
  return [
    { id: 1, name: 'Alice', status: 'active', role: 'admin' },
    { id: 2, name: 'Bob', status: 'active', role: 'user' },
    { id: 3, name: 'Charlie', status: 'inactive', role: 'user' },
    { id: 4, name: 'Diana', status: 'active', role: 'admin' },
    { id: 5, name: 'Eve', status: 'pending', role: 'user' },
  ];
}

export function createOrderData(): any[] {
  return [
    { id: 101, user_id: 1, status: 'completed', total: 50.0 },
    { id: 102, user_id: 1, status: 'pending', total: 30.0 },
    { id: 103, user_id: 2, status: 'completed', total: 75.0 },
    { id: 104, user_id: 3, status: 'cancelled', total: 20.0 },
  ];
}

export function createProductData(): any[] {
  return [
    { id: 1, name: 'Widget', category: 'tools', price: 10 },
    { id: 2, name: 'Gadget', category: 'electronics', price: 50 },
    { id: 3, name: 'Gizmo', category: 'tools', price: 25 },
    { id: 4, name: 'Thingamajig', category: 'tools', price: 15 },
  ];
}

// ─── Plan Factories ──────────────────────────────────────────────────────────

export function createSimplePlan(overrides?: Partial<ExecutionPlan>): ExecutionPlan {
  return {
    type: ExecutionPlanType.SIMPLE,
    table: 'users',
    primaryStep: null,
    boundedFilters: [],
    ...overrides,
  };
}

export function createAndBoundedPlan(overrides?: Partial<ExecutionPlan>): ExecutionPlan {
  return {
    type: ExecutionPlanType.AND_BOUNDED,
    table: 'users',
    primaryStep: { col: 'status', op: 'equals' as any, val: 'active' },
    boundedFilters: [{ col: 'role', op: 'equals' as any, val: 'admin' }],
    compoundWarnCols: ['status', 'role'],
    ...overrides,
  };
}

export function createAndCompoundPlan(overrides?: Partial<ExecutionPlan>): ExecutionPlan {
  return {
    type: ExecutionPlanType.AND_COMPOUND,
    table: 'users',
    primaryStep: null,
    boundedFilters: [],
    compoundIndex: '[status+role]',
    compoundValues: ['active', 'admin'],
    ...overrides,
  };
}

export function createOrMergePlan(overrides?: Partial<ExecutionPlan>): ExecutionPlan {
  return {
    type: ExecutionPlanType.OR_MERGE,
    table: 'users',
    primaryStep: null,
    boundedFilters: [],
    orBranches: [
      { col: 'status', op: 'equals' as any, val: 'active' },
      { col: 'role', op: 'equals' as any, val: 'admin' },
    ],
    dedupeKey: 'id',
    ...overrides,
  };
}

export function createJoinHashPlan(overrides?: Partial<ExecutionPlan>): ExecutionPlan {
  return {
    type: ExecutionPlanType.JOIN_HASH,
    table: 'users',
    primaryStep: null,
    boundedFilters: [],
    joinInfo: {
      leftTable: 'users',
      rightTable: 'orders',
      leftKey: 'id',
      rightKey: 'user_id',
      joinType: 'inner',
    },
    ...overrides,
  };
}
