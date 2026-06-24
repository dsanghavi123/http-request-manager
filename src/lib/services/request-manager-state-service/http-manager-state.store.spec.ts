import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';

import { DataType } from '../../models/data-type.enum';
import { DatabaseStorage } from '../../models/database-storage.model';
import { DatabaseManagerService } from '../database-manager-service';
import { HTTPManagerService } from '../request-manager-services';
import { LocalStorageManagerService } from '../local-storage-manager-service';
import { LoggerService } from '../../services/utils/logger.service';
import { UtilsService } from '../..';
import { HTTPManagerStateService } from './http-manager-state.store';
import { ApiRequest, RequestOptions } from './models';

class MockLocalStorageManagerService {
  private stores: Record<string, any> = {};

  private normalizeStoreName(name: string): string {
    return String(name).trim().toLowerCase().replace(/\s+/g, '_');
  }

  createStore(store: { name: string; data: any }): void {
    this.stores[this.normalizeStoreName(store.name)] = store.data;
  }

  updateStore(store: { name: string; data: any }): void {
    const key = this.normalizeStoreName(store.name);
    this.stores[key] = { ...(this.stores[key] || {}), ...store.data };
  }

  store$(name: string) {
    const value = this.stores[this.normalizeStoreName(name)];
    return of(typeof value === 'undefined' ? null : value);
  }
}

class MockLocalStorageManagerWithTracker {
  stores: Record<string, any> = {};

  private normalizeStoreName(name: string): string {
    return String(name).trim().toLowerCase().replace(/\s+/g, '_');
  }

  createStore(store: { name: string; data: any; options?: any }): void {
    const key = this.normalizeStoreName(store.name);
    if (key in this.stores) return; // no-op if already exists — mirrors real LocalStorageManagerService behaviour
    this.stores[key] = store.data;
  }

  updateStore(store: { name: string; data: any }): void {
    const key = this.normalizeStoreName(store.name);
    this.stores[key] = { ...(this.stores[key] || {}), ...store.data };
  }

  store$(name: string) {
    const value = this.stores[this.normalizeStoreName(name)];
    return of(typeof value === 'undefined' ? null : value);
  }

  storeExists$(name: string) {
    const key = this.normalizeStoreName(name);
    return of(key in this.stores);
  }

  deleteStore(store: { name: string }): void {
    const key = this.normalizeStoreName(store.name);
    delete this.stores[key];
  }
}

/**
 * Same as MockLocalStorageManagerWithTracker but updateStore REPLACES the entry
 * rather than merging. This matches the real LocalStorageManagerService behaviour
 * and is required for clearRequestCacheMetadata to correctly remove requestCache.
 */
class MockLocalStorageManagerReplacing extends MockLocalStorageManagerWithTracker {
  override updateStore(store: { name: string; data: any }): void {
    const key = String(store.name).trim().toLowerCase().replace(/\s+/g, '_');
    this.stores[key] = store.data;
  }
}

describe('HTTPManagerStateService requestCache.queryParams DB gating', () => {
  let service: HTTPManagerStateService<any>;
  let httpManagerService: jasmine.SpyObj<HTTPManagerService<any>>;
  let dbManagerService: jasmine.SpyObj<DatabaseManagerService>;

  beforeEach(() => {
    httpManagerService = jasmine.createSpyObj<HTTPManagerService<any>>(
      'HTTPManagerService',
      [
        'getRequest',
        'connect',
        'subscribeToChannel',
        'sendMessageInChannel',
        'clearConnectionError',
      ],
      {
        error$: of(false),
        isPending$: of(false),
        isPending: new BehaviorSubject<boolean>(false),
        connectionStatus$: of(false),
        messages$: of(null),
        subscribedChannels$: of(new Set<string>()),
      }
    );

    dbManagerService = jasmine.createSpyObj<DatabaseManagerService>('DatabaseManagerService', [
      'createDatabaseTable',
      'databaseExists',
      'hasDatabaseTable',
      'getTableRecords',
      'clearTable',
      'createTableRecords',
      'createTableRecord',
      'updateTableRecord',
      'deleteTableRecord',
    ]);

    httpManagerService.getRequest.and.returnValue(of([{ id: 99, name: 'api' }]));

    dbManagerService.createDatabaseTable.and.returnValue(of(true));
    dbManagerService.databaseExists.and.returnValue(of(true));
    dbManagerService.hasDatabaseTable.and.returnValue(of(true));
    dbManagerService.getTableRecords.and.returnValue(of([{ id: 1, name: 'db' }]));
    dbManagerService.clearTable.and.returnValue(of([]) as any);
    dbManagerService.createTableRecords.and.returnValue(of([]) as any);
    dbManagerService.createTableRecord.and.returnValue(of({} as any));
    dbManagerService.updateTableRecord.and.returnValue(of({} as any));
    dbManagerService.deleteTableRecord.and.returnValue(of(1));

    TestBed.configureTestingModule({
      providers: [
        { provide: HTTPManagerService, useValue: httpManagerService },
        { provide: DatabaseManagerService, useValue: dbManagerService },
        { provide: LocalStorageManagerService, useClass: MockLocalStorageManagerService },
        {
          provide: UtilsService,
          useValue: {
            expires: () => Math.floor(Date.now() / 1000) + 3600,
            hasExpired: () => false,
          }
        },
        {
          provide: LoggerService,
          useValue: {
            debug: () => undefined,
            info: () => undefined,
            warn: () => undefined,
            error: () => undefined,
          }
        },
        {
          provide: HTTPManagerStateService,
          useFactory: () => new HTTPManagerStateService(
            ApiRequest.adapt({ server: 'http://localhost', path: ['oidc', 'api'] }),
            DataType.ARRAY,
            DatabaseStorage.adapt({ table: 'state_table', expiresIn: '1d' })
          ),
        },
      ]
    });

    service = TestBed.inject(HTTPManagerStateService);
  });

  it('should preserve existing store properties (e.g. schema signature) after updateStore call', () => {
    const localStorageMock = TestBed.inject(LocalStorageManagerService) as any;
    const tableName = 'state_table';
    const key = tableName.trim().toLowerCase().replace(/\s+/g, '_');

    localStorageMock['stores'][key] = { schemaSignature: 'abc123', someOtherProp: 'preserved' };

    service.fetchRecords(RequestOptions.adapt({ path: [{ page: 1, size: 10 }] }));

    const stored = localStorageMock['stores'][key];
    expect(stored['schemaSignature']).toBeDefined();
    expect(stored['someOtherProp']).toBe('preserved');
  });

  it('should skip API for GET when requestCache.GET.queryParams already has the param value', () => {
    const localStorageMock = TestBed.inject(LocalStorageManagerService) as any;
    const key = 'state_table';
    localStorageMock['stores'][key] = {
      requestCache: {
        GET: {
          signature: 'sig',
          savedAt: Date.now(),
          path: [{ page: 1, size: 35 }],
          headers: {},
          queryParams: { page: ['1'], size: ['35'] },
          queryParamsExpires: null,
        }
      }
    };

    service.fetchRecords(RequestOptions.adapt({ path: [{ page: 1, size: 35 }] }));

    expect(httpManagerService.getRequest).not.toHaveBeenCalled();
  });

  it('should call API for GET when requestCache.GET.queryParams has no entry for the path query', () => {
    service.fetchRecords(RequestOptions.adapt({ path: [{ page: 2, size: 35 }] }));

    expect(httpManagerService.getRequest).toHaveBeenCalled();
  });

  it('should skip API for STREAM when requestCache.STREAM.queryParams already has the param value', () => {
    const localStorageMock = TestBed.inject(LocalStorageManagerService) as any;
    const key = 'state_table';
    localStorageMock['stores'][key] = {
      requestCache: {
        STREAM: {
          signature: 'sig',
          savedAt: Date.now(),
          path: [{ page: 1 }],
          headers: {},
          queryParams: { page: ['1'] },
          queryParamsExpires: null,
        }
      }
    };

    service.fetchStream(RequestOptions.adapt({ path: [{ page: 1 }] }));

    expect(httpManagerService.getRequest).not.toHaveBeenCalled();
  });

  it('should call API for STREAM when requestCache.STREAM.queryParams has no entry for the path query', () => {
    service.fetchStream(RequestOptions.adapt({ path: [{ page: 2 }] }));

    expect(httpManagerService.getRequest).toHaveBeenCalled();
  });

  it('should call API for GET without database configured regardless of query params', () => {
    httpManagerService.getRequest.calls.reset();

    const noDbService = TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'http://localhost', path: ['ai', 'pagination'] }),
      DataType.ARRAY,
      undefined
    ));

    noDbService.fetchRecords(RequestOptions.adapt({
      path: ['ai/pagination?page=0&size=25'],
    }));

    expect(httpManagerService.getRequest).toHaveBeenCalled();
  });

  it('should call API for STREAM without database configured regardless of query params', () => {
    httpManagerService.getRequest.calls.reset();

    const noDbService = TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'http://localhost', path: ['ai', 'pagination'] }),
      DataType.ARRAY,
      undefined
    ));

    noDbService.fetchStream(RequestOptions.adapt({
      path: ['ai/pagination?page=0&size=25'],
    }));

    expect(httpManagerService.getRequest).toHaveBeenCalled();
  });
});

describe('HTTPManagerStateService tracker refresh race condition', () => {
  let service: HTTPManagerStateService<any>;
  let httpManagerService: jasmine.SpyObj<HTTPManagerService<any>>;
  let dbManagerService: jasmine.SpyObj<DatabaseManagerService>;
  let localStorageManager: MockLocalStorageManagerWithTracker;

  beforeEach(() => {
    httpManagerService = jasmine.createSpyObj<HTTPManagerService<any>>(
      'HTTPManagerService',
      [
        'getRequest',
        'connect',
        'subscribeToChannel',
        'sendMessageInChannel',
        'clearConnectionError',
      ],
      {
        error$: of(false),
        isPending$: of(false),
        isPending: new BehaviorSubject<boolean>(false),
        connectionStatus$: of(false),
        messages$: of(null),
        subscribedChannels$: of(new Set<string>()),
      }
    );

    dbManagerService = jasmine.createSpyObj<DatabaseManagerService>('DatabaseManagerService', [
      'createDatabaseTable',
      'databaseExists',
      'hasDatabaseTable',
      'getTableRecords',
      'clearTable',
      'createTableRecords',
      'createTableRecord',
      'updateTableRecord',
      'deleteTableRecord',
    ]);

    httpManagerService.getRequest.and.returnValue(of([{ id: 99, name: 'api' }]));

    dbManagerService.createDatabaseTable.and.returnValue(of(true));
    dbManagerService.databaseExists.and.returnValue(of(true));
    dbManagerService.hasDatabaseTable.and.returnValue(of(true));
    dbManagerService.getTableRecords.and.returnValue(of([{ id: 1, name: 'db' }]));
    dbManagerService.clearTable.and.returnValue(of([]) as any);
    dbManagerService.createTableRecords.and.returnValue(of([]) as any);
    dbManagerService.createTableRecord.and.returnValue(of({} as any));
    dbManagerService.updateTableRecord.and.returnValue(of({} as any));
    dbManagerService.deleteTableRecord.and.returnValue(of(1));

    localStorageManager = new MockLocalStorageManagerWithTracker();

    TestBed.configureTestingModule({
      providers: [
        { provide: HTTPManagerService, useValue: httpManagerService },
        { provide: DatabaseManagerService, useValue: dbManagerService },
        { provide: LocalStorageManagerService, useValue: localStorageManager },
        {
          provide: UtilsService,
          useValue: {
            expires: () => Math.floor(Date.now() / 1000) + 3600,
            hasExpired: () => false,
          }
        },
        {
          provide: LoggerService,
          useValue: {
            debug: () => undefined,
            info: () => undefined,
            warn: () => undefined,
            error: () => undefined,
          }
        },
      ]
    });
  });

  it('should block duplicate API call on refresh when requestCache.GET.queryParams already has the consumed value', (done: DoneFn) => {
    // Pre-populate store with requestCache.GET.queryParams already containing active=true
    localStorageManager.createStore({
      name: 'new-contacts-cache',
      data: {
        table: 'new-contacts-cache',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        schemaSignature: '["++id","active","name_first","name_last"]',
        requestCache: {
          GET: {
            signature: '{"headers":{},"method":"GET","path":["contacts","location",5,"stream_flattened",{"active":true}],"server":"rest/","stream":true,"streamType":"ai_streaming"}',
            savedAt: Date.now(),
            path: ['contacts', 'location', 5, 'stream_flattened', { active: true }],
            headers: {},
            queryParams: { active: ['true'] },
            queryParamsExpires: null,
          }
        }
      }
    });

    // Create service matching the user's setup:
    // server: 'rest/', path: ['contacts', 'location'], table: 'new-contacts-cache'
    const contactsService = TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'rest/', path: ['contacts', 'location'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table: 'new-contacts-cache', expiresIn: '1d' })
    ));

    // Simulate the user's call: loadContactsByLocation(5, true)
    // which calls: fetchRecords(RequestOptions.adapt({ path: [5, 'stream_flattened', { active: true }] }))
    httpManagerService.getRequest.calls.reset();

    contactsService.fetchRecords(RequestOptions.adapt({
      path: [5, 'stream_flattened', { active: true }]
    }));

    // The tracker should recognize that 'active=true' has already been consumed
    // and block the API call, returning DB data instead
    setTimeout(() => {
      expect(httpManagerService.getRequest).not.toHaveBeenCalled();
      done();
    }, 500);
  });

  it('should allow API call when requestCache.GET has no prior queryParams for the path+query', (done: DoneFn) => {
    // No queryParams in localStorage - fresh page load with no prior visits
    localStorageManager.createStore({
      name: 'new-contacts-cache',
      data: {
        table: 'new-contacts-cache',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
      }
    });

    const contactsService = TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'rest/', path: ['contacts', 'location'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table: 'new-contacts-cache', expiresIn: '1d' })
    ));

    httpManagerService.getRequest.calls.reset();

    contactsService.fetchRecords(RequestOptions.adapt({
      path: [5, 'stream_flattened', { active: true }]
    }));

    // First call - tracker should allow the request since active=true is new
    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      done();
    }, 500);
  });

  it('should block API call when same query param value is already in queryParams but allow a new value', (done: DoneFn) => {
    // requestCache.GET.queryParams already has active=true consumed, but not active=false
    localStorageManager.createStore({
      name: 'new-contacts-cache',
      data: {
        table: 'new-contacts-cache',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: {
            signature: '{"headers":{},"method":"GET","path":["contacts","location",5,"stream_flattened",{"active":true}],"server":"rest/"}',
            savedAt: Date.now(),
            path: ['contacts', 'location', 5, 'stream_flattened', { active: true }],
            headers: {},
            queryParams: { active: ['true'] },
            queryParamsExpires: null,
          }
        }
      }
    });

    const contactsService = TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'rest/', path: ['contacts', 'location'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table: 'new-contacts-cache', expiresIn: '1d' })
    ));

    // First call with active=true - should be BLOCKED (already consumed)
    httpManagerService.getRequest.calls.reset();

    contactsService.fetchRecords(RequestOptions.adapt({
      path: [5, 'stream_flattened', { active: true }]
    }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).not.toHaveBeenCalled();

      // Second call with active=false - should be ALLOWED (new value)
      httpManagerService.getRequest.calls.reset();

      contactsService.fetchRecords(RequestOptions.adapt({
        path: [5, 'stream_flattened', { active: false }]
      }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).toHaveBeenCalled();
        done();
      }, 500);
    }, 500);
  });

  it('should allow API call when path changes even if same query param values were tracked on a different path', (done: DoneFn) => {
    // Pre-populate store with queryParams for location=5&active=true
    localStorageManager.createStore({
      name: 'new-contacts-cache',
      data: {
        table: 'new-contacts-cache',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: {
            signature: '{"headers":{},"method":"GET","path":["contacts","location",5,"stream_flattened",{"active":true}],"server":"rest/","stream":false,"streamType":null}',
            savedAt: Date.now(),
            path: ['contacts', 'location', 5, 'stream_flattened', { active: true }],
            headers: {},
            queryParams: { location: ['5'], active: ['true'] },
            queryParamsExpires: null,
          }
        }
      }
    });

    const contactsService = TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'rest/', path: ['contacts', 'location'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table: 'new-contacts-cache', expiresIn: '1d' })
    ));

    // Call with location=6&active=true — different path, should be ALLOWED
    httpManagerService.getRequest.calls.reset();

    contactsService.fetchRecords(RequestOptions.adapt({
      path: [6, 'stream_flattened', { active: true }]
    }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      done();
    }, 500);
  });

  it('should block API call when same path and same query param values are already tracked', (done: DoneFn) => {
    // Pre-populate store with queryParams for location=5&active=true
    localStorageManager.createStore({
      name: 'new-contacts-cache',
      data: {
        table: 'new-contacts-cache',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: {
            signature: '{"headers":{},"method":"GET","path":["contacts","location",5,"stream_flattened",{"active":true}],"server":"rest/","stream":false,"streamType":null}',
            savedAt: Date.now(),
            path: ['contacts', 'location', 5, 'stream_flattened', { active: true }],
            headers: {},
            queryParams: { location: ['5'], active: ['true'] },
            queryParamsExpires: null,
          }
        }
      }
    });

    const contactsService = TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'rest/', path: ['contacts', 'location'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table: 'new-contacts-cache', expiresIn: '1d' })
    ));

    // Call with location=5&active=true — same path, same params, should be BLOCKED
    httpManagerService.getRequest.calls.reset();

    contactsService.fetchRecords(RequestOptions.adapt({
      path: [5, 'stream_flattened', { active: true }]
    }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).not.toHaveBeenCalled();
      done();
    }, 500);
  });
});

describe('HTTPManagerStateService requestCache.queryParams – unit coverage', () => {
  let httpManagerService: jasmine.SpyObj<HTTPManagerService<any>>;
  let dbManagerService: jasmine.SpyObj<DatabaseManagerService>;
  let localStorageManager: MockLocalStorageManagerWithTracker;

  function buildService(table = 'test-table') {
    return TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'http://localhost', path: ['api'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table, expiresIn: '1d' })
    ));
  }

  beforeEach(() => {
    httpManagerService = jasmine.createSpyObj<HTTPManagerService<any>>(
      'HTTPManagerService',
      ['getRequest', 'connect', 'subscribeToChannel', 'sendMessageInChannel', 'clearConnectionError'],
      {
        error$: of(false),
        isPending$: of(false),
        isPending: new BehaviorSubject<boolean>(false),
        connectionStatus$: of(false),
        messages$: of(null),
        subscribedChannels$: of(new Set<string>()),
      }
    );

    dbManagerService = jasmine.createSpyObj<DatabaseManagerService>('DatabaseManagerService', [
      'createDatabaseTable', 'databaseExists', 'hasDatabaseTable',
      'getTableRecords', 'clearTable', 'createTableRecords',
    ]);

    httpManagerService.getRequest.and.returnValue(of([{ id: 99 }]));
    dbManagerService.createDatabaseTable.and.returnValue(of(true));
    dbManagerService.databaseExists.and.returnValue(of(true));
    dbManagerService.hasDatabaseTable.and.returnValue(of(true));
    dbManagerService.getTableRecords.and.returnValue(of([{ id: 1 }]));
    dbManagerService.clearTable.and.returnValue(of([]) as any);
    dbManagerService.createTableRecords.and.returnValue(of([]) as any);

    localStorageManager = new MockLocalStorageManagerWithTracker();

    TestBed.configureTestingModule({
      providers: [
        { provide: HTTPManagerService, useValue: httpManagerService },
        { provide: DatabaseManagerService, useValue: dbManagerService },
        { provide: LocalStorageManagerService, useValue: localStorageManager },
        {
          provide: UtilsService,
          useValue: { expires: () => Math.floor(Date.now() / 1000) + 3600, hasExpired: () => false }
        },
        {
          provide: LoggerService,
          useValue: { debug: () => undefined, info: () => undefined, warn: () => undefined, error: () => undefined }
        },
      ]
    });
  });

  // 5.1 — first call with a new query param value is allowed; queryParams is populated
  it('should allow first call with new query param value and populate requestCache.GET.queryParams', (done: DoneFn) => {
    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    svc.fetchRecords(RequestOptions.adapt({ path: [{ page: 1 }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      const store = localStorageManager['stores']['test-table'];
      expect(store?.requestCache?.GET?.queryParams?.page).toContain('1');
      done();
    }, 100);
  });

  // 5.2 — repeat call with same param value is blocked
  it('should block repeat call when same query param value is already in requestCache.GET.queryParams', (done: DoneFn) => {
    localStorageManager.createStore({
      name: 'test-table',
      data: {
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: { signature: 'sig', savedAt: Date.now(), path: [{ page: 1 }], headers: {},
                 queryParams: { page: ['1'] }, queryParamsExpires: null }
        }
      }
    });
    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    svc.fetchRecords(RequestOptions.adapt({ path: [{ page: 1 }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).not.toHaveBeenCalled();
      done();
    }, 100);
  });

  // 5.3 — call with a new param value is allowed and appended to queryParams
  it('should allow call with new param value and append it to requestCache.GET.queryParams', (done: DoneFn) => {
    localStorageManager.createStore({
      name: 'test-table',
      data: {
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: { signature: 'sig', savedAt: Date.now(), path: [{ page: 1 }], headers: {},
                 queryParams: { page: ['1'] }, queryParamsExpires: null }
        }
      }
    });
    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    svc.fetchRecords(RequestOptions.adapt({ path: [{ page: 2 }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      const store = localStorageManager['stores']['test-table'];
      expect(store?.requestCache?.GET?.queryParams?.page).toContain('1');
      expect(store?.requestCache?.GET?.queryParams?.page).toContain('2');
      done();
    }, 100);
  });

  // 5.4 — queryParams survives saveRequestCacheMetadata (T4 write does not wipe T2 write)
  it('should preserve queryParams in requestCache.GET after saveRequestCacheMetadata runs at T4', (done: DoneFn) => {
    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    svc.fetchRecords(RequestOptions.adapt({ path: [{ page: 1 }] }));

    setTimeout(() => {
      const store = localStorageManager['stores']['test-table'];
      // queryParams written at T2 (checkTrackerAllowsRequest) must survive T4 (saveRequestCacheMetadata)
      expect(store?.requestCache?.GET?.queryParams).toBeDefined();
      expect(store?.requestCache?.GET?.queryParams?.page).toContain('1');
      // T4 signature field also present, proving both writes coexist
      expect(store?.requestCache?.GET?.signature).toBeDefined();
      done();
    }, 100);
  });

  // 5.5 — expired queryParamsExpires resets queryParams and allows the call
  it('should reset queryParams when queryParamsExpires is in the past and allow the call', (done: DoneFn) => {
    const pastEpoch = Math.floor(Date.now() / 1000) - 1;
    localStorageManager.createStore({
      name: 'test-table',
      data: {
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: { signature: 'sig', savedAt: Date.now(), path: [{ page: 1 }], headers: {},
                 queryParams: { page: ['1'] }, queryParamsExpires: pastEpoch }
        }
      }
    });
    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    // Same value that was "consumed" — allowed because expiry reset cleared queryParams
    svc.fetchRecords(RequestOptions.adapt({ path: [{ page: 1 }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      done();
    }, 100);
  });

  // 5.6 — ignoreQueryParams excludes listed keys from queryParams and the allow/block decision
  it('should exclude ignoreQueryParams keys from queryParams and the block decision', (done: DoneFn) => {
    localStorageManager.createStore({
      name: 'test-table',
      data: {
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: { signature: 'sig', savedAt: Date.now(), path: [{ page: 1 }], headers: {},
                 queryParams: { page: ['1'] }, queryParamsExpires: null }
        }
      }
    });
    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    // page=1 is consumed, but status is ignored — only page is evaluated → blocked
    svc.fetchRecords(RequestOptions.adapt({
      path: [{ page: 1, status: 'active' }],
      ignoreQueryParams: ['status'],
    }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).not.toHaveBeenCalled();
      const store = localStorageManager['stores']['test-table'];
      // status must NOT appear in queryParams
      expect(store?.requestCache?.GET?.queryParams?.status).toBeUndefined();
      done();
    }, 100);
  });

  // 5.7 — STREAM path populates and checks requestCache.STREAM.queryParams
  it('should populate and check requestCache.STREAM.queryParams for stream requests', (done: DoneFn) => {
    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    // First STREAM call — should be allowed and populate STREAM.queryParams
    svc.fetchStream(RequestOptions.adapt({ path: [{ page: 1 }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      const store = localStorageManager['stores']['test-table'];
      expect(store?.requestCache?.STREAM?.queryParams?.page).toContain('1');

      // Second STREAM call with same value — should be blocked
      httpManagerService.getRequest.calls.reset();
      svc.fetchStream(RequestOptions.adapt({ path: [{ page: 1 }] }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).not.toHaveBeenCalled();
        done();
      }, 100);
    }, 100);
  });
});

describe('HTTPManagerStateService getEffectiveParams – path deduplication', () => {
  let httpManagerService: jasmine.SpyObj<HTTPManagerService<any>>;
  let dbManagerService: jasmine.SpyObj<DatabaseManagerService>;
  let localStorageManager: MockLocalStorageManagerWithTracker;

  function buildService(baseServer = 'http://localhost', basePath: any[] = ['ai', 'tests'], tableName = 'dedup-test') {
    return TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: baseServer, path: basePath }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table: tableName, expiresIn: '1d' })
    ));
  }

  beforeEach(() => {
    httpManagerService = jasmine.createSpyObj<HTTPManagerService<any>>(
      'HTTPManagerService',
      ['getRequest', 'postRequest', 'putRequest', 'deleteRequest', 'connect', 'subscribeToChannel', 'sendMessageInChannel', 'clearConnectionError'],
      {
        error$: of(false),
        isPending$: of(false),
        isPending: new BehaviorSubject<boolean>(false),
        connectionStatus$: of(false),
        messages$: of(null),
        subscribedChannels$: of(new Set<string>()),
      }
    );

    httpManagerService.getRequest.and.returnValue(of([{ id: 1 }]));
    httpManagerService.postRequest.and.returnValue(of({ id: 1 }));
    httpManagerService.putRequest.and.returnValue(of({ id: 1 }));
    httpManagerService.deleteRequest.and.returnValue(of({ id: 1 }));

    dbManagerService = jasmine.createSpyObj<DatabaseManagerService>('DatabaseManagerService', [
      'createDatabaseTable', 'databaseExists', 'hasDatabaseTable',
      'getTableRecords', 'clearTable', 'createTableRecords',
      'createTableRecord', 'updateTableRecord', 'deleteTableRecord',
    ]);

    dbManagerService.createDatabaseTable.and.returnValue(of(true));
    dbManagerService.databaseExists.and.returnValue(of(true));
    dbManagerService.hasDatabaseTable.and.returnValue(of(true));
    dbManagerService.getTableRecords.and.returnValue(of([{ id: 1 }]));
    dbManagerService.clearTable.and.returnValue(of([]) as any);
    dbManagerService.createTableRecords.and.returnValue(of([]) as any);
    dbManagerService.createTableRecord.and.returnValue(of({} as any));
    dbManagerService.updateTableRecord.and.returnValue(of({} as any));
    dbManagerService.deleteTableRecord.and.returnValue(of(1));

    localStorageManager = new MockLocalStorageManagerWithTracker();

    TestBed.configureTestingModule({
      providers: [
        { provide: HTTPManagerService, useValue: httpManagerService },
        { provide: DatabaseManagerService, useValue: dbManagerService },
        { provide: LocalStorageManagerService, useValue: localStorageManager },
        {
          provide: UtilsService,
          useValue: { expires: () => Math.floor(Date.now() / 1000) + 3600, hasExpired: () => false }
        },
        {
          provide: LoggerService,
          useValue: { debug: () => undefined, info: () => undefined, warn: () => undefined, error: () => undefined }
        },
      ]
    });
  });

  // --- getEffectiveParams scenarios ---

  it('should return undefined when params exactly match base path', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    // Access private method via (service as any)
    const result = (service as any).getEffectiveParams(['ai', 'tests']);
    expect(result).toBeUndefined();
  });

  it('should return only the extra segments when params start with base path', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    const result = (service as any).getEffectiveParams(['ai', 'tests', 63]);
    expect(result).toEqual([63]);
  });

  it('should return params as-is when they do not start with base path', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    const result = (service as any).getEffectiveParams(['users', 42]);
    expect(result).toEqual(['users', 42]);
  });

  it('should return undefined when params is undefined', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    const result = (service as any).getEffectiveParams(undefined);
    expect(result).toBeUndefined();
  });

  it('should return undefined when params is empty array', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    const result = (service as any).getEffectiveParams([]);
    expect(result).toBeUndefined();
  });

  it('should return params as-is when base path is empty', () => {
    const service = buildService('http://localhost', []);
    const result = (service as any).getEffectiveParams(['ai', 'tests', 63]);
    expect(result).toEqual(['ai', 'tests', 63]);
  });

  it('should handle numeric base path segments correctly', () => {
    const service = buildService('http://localhost', ['ai', 'tests', 5]);
    const result = (service as any).getEffectiveParams(['ai', 'tests', 5, 'stream']);
    expect(result).toEqual(['stream']);
  });

  // --- CRUD method path deduplication scenarios ---

  it('should not duplicate path in createRecord when options.path includes base path', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    httpManagerService.postRequest.and.returnValue(of({ id: 1, name: 'test' }));

    service.createRecord({ id: 1, name: 'test' }, RequestOptions.adapt({ path: ['ai', 'tests'] }));

    const callArgs = httpManagerService.postRequest.calls.mostRecent().args;
    // The second arg is requestOptions (with base path), third arg is effectiveParams
    const requestOptions = callArgs[1] as ApiRequest;
    const effectiveParams = callArgs[2] as any[];

    // effectiveParams should be undefined (same as base path), not ['ai', 'tests']
    expect(effectiveParams).toBeUndefined();
    // requestOptions.path should still be the base path
    expect(requestOptions.path).toEqual(['ai', 'tests']);
  });

  it('should not duplicate path in updateRecord when options.path includes base path plus id', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    httpManagerService.putRequest.and.returnValue(of({ id: 63, name: 'updated' }));

    service.updateRecord({ id: 63, name: 'updated' }, RequestOptions.adapt({ path: ['ai', 'tests', 63] }));

    const callArgs = httpManagerService.putRequest.calls.mostRecent().args;
    const requestOptions = callArgs[1] as ApiRequest;
    const effectiveParams = callArgs[2] as any[];

    // effectiveParams should be [63] (base path stripped), not ['ai', 'tests', 63]
    expect(effectiveParams).toEqual([63]);
    // requestOptions.path should still be the base path
    expect(requestOptions.path).toEqual(['ai', 'tests']);
  });

  it('should not duplicate path in deleteRecord when options.path includes base path plus id', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    httpManagerService.deleteRequest.and.returnValue(of({ id: 63 }));

    service.deleteRecord(RequestOptions.adapt({ path: ['ai', 'tests', 63] }));

    const callArgs = httpManagerService.deleteRequest.calls.mostRecent().args;
    const requestOptions = callArgs[0] as ApiRequest;
    const effectiveParams = callArgs[1] as any[];

    // effectiveParams should be [63] (base path stripped), not ['ai', 'tests', 63]
    expect(effectiveParams).toEqual([63]);
    // requestOptions.path should still be the base path
    expect(requestOptions.path).toEqual(['ai', 'tests']);
  });

  it('should pass through params when they do not overlap with base path', () => {
    const service = buildService('http://localhost', ['ai', 'tests']);
    httpManagerService.putRequest.and.returnValue(of({ id: 42 }));

    service.updateRecord({ id: 42 }, RequestOptions.adapt({ path: ['users', 42] }));

    const callArgs = httpManagerService.putRequest.calls.mostRecent().args;
    const effectiveParams = callArgs[2] as any[];

    // No overlap with base path, so params pass through as-is
    expect(effectiveParams).toEqual(['users', 42]);
  });

  // --- WebSocket message database update bug regression test ---

  it('should write to database when fetchRecord is called with method=UPDATE from WebSocket message', () => {
    const service = buildService('http://localhost', ['ai', 'tests'], 'ws_demo_data');
    
    httpManagerService.getRequest.and.returnValue(of({ id: 63, name: 'updated-from-ws' }));
    dbManagerService.updateTableRecord.and.returnValue(of({ id: 63, name: 'updated-from-ws' }));

    service.fetchRecord(RequestOptions.adapt({ path: ['ai', 'tests', 63] }), 'UPDATE')(of(null));

    expect(dbManagerService.updateTableRecord).toHaveBeenCalledWith(
      'ws_demo_data',
      jasmine.objectContaining({ id: 63, name: 'updated-from-ws' })
    );
  });

  it('should write to database when fetchRecord is called with method=CREATE from WebSocket message', () => {
    const service = buildService('http://localhost', ['ai', 'tests'], 'ws_demo_data');
    
    httpManagerService.getRequest.and.returnValue(of({ id: 99, name: 'created-from-ws' }));
    dbManagerService.createTableRecord.and.returnValue(of({ id: 99, name: 'created-from-ws' }));

    service.fetchRecord(RequestOptions.adapt({ path: ['ai', 'tests', 99] }), 'CREATE')(of(null));

    expect(dbManagerService.createTableRecord).toHaveBeenCalledWith(
      'ws_demo_data',
      jasmine.objectContaining({ id: 99, name: 'created-from-ws' })
    );
  });

  it('should delete from database when fetchRecord is called with method=DELETE from WebSocket message', () => {
    const service = buildService('http://localhost', ['ai', 'tests'], 'ws_demo_data');
    
    httpManagerService.getRequest.and.returnValue(of({ id: 63 }));
    dbManagerService.deleteTableRecord.and.returnValue(of(1));

    service.fetchRecord(RequestOptions.adapt({ path: ['ai', 'tests', 63] }), 'DELETE')(of(null));

    expect(dbManagerService.deleteTableRecord).toHaveBeenCalledWith('ws_demo_data', 63);
  });
});

describe('HTTPManagerStateService requestCache.queryCombinations – combination tracking', () => {
  let httpManagerService: jasmine.SpyObj<HTTPManagerService<any>>;
  let dbManagerService: jasmine.SpyObj<DatabaseManagerService>;
  let localStorageManager: MockLocalStorageManagerWithTracker;

  function buildService(table = 'combo-test') {
    return TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'http://localhost', path: ['api'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table, expiresIn: '1d' })
    ));
  }

  beforeEach(() => {
    httpManagerService = jasmine.createSpyObj<HTTPManagerService<any>>(
      'HTTPManagerService',
      ['getRequest', 'connect', 'subscribeToChannel', 'sendMessageInChannel', 'clearConnectionError'],
      {
        error$: of(false),
        isPending$: of(false),
        isPending: new BehaviorSubject<boolean>(false),
        connectionStatus$: of(false),
        messages$: of(null),
        subscribedChannels$: of(new Set<string>()),
      }
    );

    dbManagerService = jasmine.createSpyObj<DatabaseManagerService>('DatabaseManagerService', [
      'createDatabaseTable', 'databaseExists', 'hasDatabaseTable',
      'getTableRecords', 'clearTable', 'createTableRecords',
    ]);

    httpManagerService.getRequest.and.returnValue(of([{ id: 99 }]));
    dbManagerService.createDatabaseTable.and.returnValue(of(true));
    dbManagerService.databaseExists.and.returnValue(of(true));
    dbManagerService.hasDatabaseTable.and.returnValue(of(true));
    dbManagerService.getTableRecords.and.returnValue(of([{ id: 1 }]));
    dbManagerService.clearTable.and.returnValue(of([]) as any);
    dbManagerService.createTableRecords.and.returnValue(of([]) as any);

    localStorageManager = new MockLocalStorageManagerWithTracker();

    TestBed.configureTestingModule({
      providers: [
        { provide: HTTPManagerService, useValue: httpManagerService },
        { provide: DatabaseManagerService, useValue: dbManagerService },
        { provide: LocalStorageManagerService, useValue: localStorageManager },
        {
          provide: UtilsService,
          useValue: { expires: () => Math.floor(Date.now() / 1000) + 3600, hasExpired: () => false }
        },
        {
          provide: LoggerService,
          useValue: { debug: () => undefined, info: () => undefined, warn: () => undefined, error: () => undefined }
        },
      ]
    });
  });

  // 6.1 — multi-param combinations are tracked independently
  it('should allow different query param combinations independently', (done: DoneFn) => {
    const svc = buildService();

    // First call: location=5&active=true
    svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 5, active: true }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      const getStore = () => localStorageManager['stores']['combo-test'];
      expect(getStore()?.requestCache?.GET?.queryCombinations).toContain('active=true&location=5');

      // Second call: location=5&active=false — new combination, should be allowed
      httpManagerService.getRequest.calls.reset();
      svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 5, active: false }] }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).toHaveBeenCalled();
        expect(getStore()?.requestCache?.GET?.queryCombinations).toContain('active=false&location=5');

        // Third call: location=6&active=true — new combination, should be allowed
        httpManagerService.getRequest.calls.reset();
        svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

        setTimeout(() => {
          expect(httpManagerService.getRequest).toHaveBeenCalled();
          expect(getStore()?.requestCache?.GET?.queryCombinations).toContain('active=true&location=6');

          // Fourth call: location=6&active=false — new combination, should be allowed
          httpManagerService.getRequest.calls.reset();
          svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6, active: false }] }));

          setTimeout(() => {
            expect(httpManagerService.getRequest).toHaveBeenCalled();
            expect(getStore()?.requestCache?.GET?.queryCombinations).toContain('active=false&location=6');

            // Fifth call: location=6&active=false again — same combination, should be blocked
            httpManagerService.getRequest.calls.reset();
            svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6, active: false }] }));

            setTimeout(() => {
              expect(httpManagerService.getRequest).not.toHaveBeenCalled();
              done();
            }, 100);
          }, 100);
        }, 100);
      }, 100);
    }, 100);
  });

  // 6.2 — same param values on different paths are allowed
  it('should allow same query values on different paths', (done: DoneFn) => {
    localStorageManager.createStore({
      name: 'combo-test',
      data: {
        table: 'combo-test',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: {
            signature: 'old-sig',
            savedAt: Date.now(),
            path: ['contacts', 'location', 5],
            headers: {},
            queryCombinations: ['active=true&location=5'],
            queryParams: { location: ['5'], active: ['true'] },
            queryParamsExpires: null,
          }
        }
      }
    });

    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    // Same query values but different path — should be allowed
    svc.fetchRecords(RequestOptions.adapt({ path: ['contacts', 'location', 6, { active: true, location: 5 }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      done();
    }, 100);
  });

  // 6.3 — queryParamsExpires resets combinations and allows the call
  it('should reset queryCombinations when queryParamsExpires is in the past', (done: DoneFn) => {
    const pastEpoch = Math.floor(Date.now() / 1000) - 3600;
    localStorageManager.createStore({
      name: 'combo-test',
      data: {
        table: 'combo-test',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0,0,0,0) + 86400000) / 1000),
        requestCache: {
          GET: {
            signature: 'old-sig',
            savedAt: Date.now(),
            path: ['api'],
            headers: {},
            queryCombinations: ['page=1'],
            queryParams: { page: ['1'] },
            queryParamsExpires: pastEpoch,
          }
        }
      }
    });

    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    // Same combination but expired — should be allowed
    svc.fetchRecords(RequestOptions.adapt({ path: [{ page: 1 }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      const store = localStorageManager['stores']['combo-test'];
      expect(store?.requestCache?.GET?.queryCombinations).toContain('page=1');
      done();
    }, 100);
  });

  // 6.4 — ignoreQueryParams excludes keys from combination string
  it('should exclude ignoreQueryParams from combination tracking', (done: DoneFn) => {
    const svc = buildService();

    // First call with status and page
    svc.fetchRecords(RequestOptions.adapt({ path: [{ page: 1, status: 'active' }], ignoreQueryParams: ['status'] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      const store = localStorageManager['stores']['combo-test'];
      // status should NOT be in the combination string
      expect(store?.requestCache?.GET?.queryCombinations?.[0]).not.toContain('status');
      expect(store?.requestCache?.GET?.queryCombinations?.[0]).toBe('page=1');

      // Second call with same page but different status — should be blocked because status is ignored
      httpManagerService.getRequest.calls.reset();
      svc.fetchRecords(RequestOptions.adapt({ path: [{ page: 1, status: 'inactive' }], ignoreQueryParams: ['status'] }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).not.toHaveBeenCalled();
        done();
      }, 100);
    }, 100);
  });

  // 5.1 — order-invariant matching via URL string path format
  it('should block a duplicate combination regardless of query param order in the URL string', (done: DoneFn) => {
    const svc = buildService();

    // First call: params in one order via URL string
    svc.fetchRecords(RequestOptions.adapt({ path: ['items?active=true&location=6'] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      const getStore = () => localStorageManager['stores']['combo-test'];
      expect(getStore()?.requestCache?.GET?.queryCombinations).toContain('active=true&location=6');

      // Second call: same params but reversed order — should be blocked (same combination)
      httpManagerService.getRequest.calls.reset();
      svc.fetchRecords(RequestOptions.adapt({ path: ['items?location=6&active=true'] }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).not.toHaveBeenCalled();
        done();
      }, 100);
    }, 100);
  });

  // 5.2 — params removed: a subset combination is treated as a new combination
  it('should allow fetch when fewer params are used than in a previously-seen combination', (done: DoneFn) => {
    const svc = buildService();

    // First call: location=6&active=true
    svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();

      // Second call: location=6 only — different (subset) combination, should be allowed
      httpManagerService.getRequest.calls.reset();
      svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6 }] }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).toHaveBeenCalled();
        done();
      }, 100);
    }, 100);
  });

  // 5.3 — params added: a superset combination is treated as a new combination
  it('should allow fetch when more params are used than in a previously-seen combination', (done: DoneFn) => {
    const svc = buildService();

    // First call: location=6 only
    svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6 }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();

      // Second call: location=6&active=true — different (superset) combination, should be allowed
      httpManagerService.getRequest.calls.reset();
      svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).toHaveBeenCalled();
        done();
      }, 100);
    }, 100);
  });
});

describe('HTTPManagerStateService clearDatabase – tracker metadata reset', () => {
  let httpManagerService: jasmine.SpyObj<HTTPManagerService<any>>;
  let dbManagerService: jasmine.SpyObj<DatabaseManagerService>;
  let localStorageManager: MockLocalStorageManagerReplacing;

  function buildService(table = 'clear-test') {
    return TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'http://localhost', path: ['api'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table, expiresIn: '1d' })
    ));
  }

  beforeEach(() => {
    httpManagerService = jasmine.createSpyObj<HTTPManagerService<any>>(
      'HTTPManagerService',
      ['getRequest', 'connect', 'subscribeToChannel', 'sendMessageInChannel', 'clearConnectionError'],
      {
        error$: of(false),
        isPending$: of(false),
        isPending: new BehaviorSubject<boolean>(false),
        connectionStatus$: of(false),
        messages$: of(null),
        subscribedChannels$: of(new Set<string>()),
      }
    );

    dbManagerService = jasmine.createSpyObj<DatabaseManagerService>('DatabaseManagerService', [
      'createDatabaseTable', 'databaseExists', 'hasDatabaseTable',
      'getTableRecords', 'clearTable', 'createTableRecords',
    ]);

    httpManagerService.getRequest.and.returnValue(of([{ id: 99 }]));
    dbManagerService.createDatabaseTable.and.returnValue(of(true));
    dbManagerService.databaseExists.and.returnValue(of(true));
    dbManagerService.hasDatabaseTable.and.returnValue(of(true));
    dbManagerService.getTableRecords.and.returnValue(of([]));
    dbManagerService.clearTable.and.returnValue(of([]) as any);
    dbManagerService.createTableRecords.and.returnValue(of([]) as any);

    localStorageManager = new MockLocalStorageManagerReplacing();

    TestBed.configureTestingModule({
      providers: [
        { provide: HTTPManagerService, useValue: httpManagerService },
        { provide: DatabaseManagerService, useValue: dbManagerService },
        { provide: LocalStorageManagerService, useValue: localStorageManager },
        {
          provide: UtilsService,
          useValue: { expires: () => Math.floor(Date.now() / 1000) + 3600, hasExpired: () => false }
        },
        {
          provide: LoggerService,
          useValue: { debug: () => undefined, info: () => undefined, warn: () => undefined, error: () => undefined }
        },
      ]
    });
  });

  // 3.1 — GET fetch is allowed again after clearDatabase for a previously-seen combination
  it('should allow GET re-fetch after clearDatabase clears tracker metadata', (done: DoneFn) => {
    const svc = buildService();

    svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalledTimes(1);

      svc.clearDatabase();

      httpManagerService.getRequest.calls.reset();
      svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).toHaveBeenCalled();
        done();
      }, 100);
    }, 100);
  });

  // 3.2 — STREAM fetch is allowed again after clearDatabase for a previously-seen combination
  it('should allow STREAM re-fetch after clearDatabase clears tracker metadata', (done: DoneFn) => {
    const svc = buildService();

    svc.fetchStream(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalledTimes(1);

      svc.clearDatabase();

      httpManagerService.getRequest.calls.reset();
      svc.fetchStream(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

      setTimeout(() => {
        expect(httpManagerService.getRequest).toHaveBeenCalled();
        done();
      }, 100);
    }, 100);
  });

  // 3.3 — requestCache is absent from localStorage after clearDatabase
  it('should remove requestCache from localStorage when clearDatabase is called', (done: DoneFn) => {
    const svc = buildService();

    svc.fetchRecords(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

    setTimeout(() => {
      const getStore = () => localStorageManager['stores']['clear-test'];
      expect(getStore()?.requestCache?.GET?.queryCombinations).toContain('active=true&location=6');

      svc.clearDatabase();

      setTimeout(() => {
        expect(getStore()?.requestCache).toBeUndefined();
        done();
      }, 100);
    }, 100);
  });
});

describe('HTTPManagerStateService STREAM tracker – GET parity when DB and state are empty', () => {
  let httpManagerService: jasmine.SpyObj<HTTPManagerService<any>>;
  let dbManagerService: jasmine.SpyObj<DatabaseManagerService>;
  let localStorageManager: MockLocalStorageManagerWithTracker;

  function buildService(table = 'stream-parity-test') {
    return TestBed.runInInjectionContext(() => new HTTPManagerStateService(
      ApiRequest.adapt({ server: 'http://localhost', path: ['api'] }),
      DataType.ARRAY,
      DatabaseStorage.adapt({ table, expiresIn: '1d' })
    ));
  }

  beforeEach(() => {
    httpManagerService = jasmine.createSpyObj<HTTPManagerService<any>>(
      'HTTPManagerService',
      ['getRequest', 'connect', 'subscribeToChannel', 'sendMessageInChannel', 'clearConnectionError'],
      {
        error$: of(false),
        isPending$: of(false),
        isPending: new BehaviorSubject<boolean>(false),
        connectionStatus$: of(false),
        messages$: of(null),
        subscribedChannels$: of(new Set<string>()),
      }
    );

    dbManagerService = jasmine.createSpyObj<DatabaseManagerService>('DatabaseManagerService', [
      'createDatabaseTable', 'databaseExists', 'hasDatabaseTable',
      'getTableRecords', 'clearTable', 'createTableRecords',
    ]);

    httpManagerService.getRequest.and.returnValue(of([{ id: 99 }]));
    dbManagerService.createDatabaseTable.and.returnValue(of(true));
    dbManagerService.databaseExists.and.returnValue(of(true));
    dbManagerService.hasDatabaseTable.and.returnValue(of(true));
    dbManagerService.clearTable.and.returnValue(of([]) as any);
    dbManagerService.createTableRecords.and.returnValue(of([]) as any);

    localStorageManager = new MockLocalStorageManagerWithTracker();

    TestBed.configureTestingModule({
      providers: [
        { provide: HTTPManagerService, useValue: httpManagerService },
        { provide: DatabaseManagerService, useValue: dbManagerService },
        { provide: LocalStorageManagerService, useValue: localStorageManager },
        {
          provide: UtilsService,
          useValue: { expires: () => Math.floor(Date.now() / 1000) + 3600, hasExpired: () => false }
        },
        {
          provide: LoggerService,
          useValue: { debug: () => undefined, info: () => undefined, warn: () => undefined, error: () => undefined }
        },
      ]
    });
  });

  // 4.1 — STREAM calls API when tracker blocks and DB is empty and in-memory state is empty
  it('should call API for STREAM when tracker blocks and DB and state are both empty', (done: DoneFn) => {
    dbManagerService.getTableRecords.and.returnValue(of([]));

    localStorageManager.createStore({
      name: 'stream-parity-test',
      data: {
        table: 'stream-parity-test',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0, 0, 0, 0) + 86400000) / 1000),
        requestCache: {
          STREAM: {
            signature: 'sig',
            savedAt: Date.now(),
            path: [{ location: 6, active: true }],
            headers: {},
            queryCombinations: ['active=true&location=6'],
            queryParams: { location: ['6'], active: ['true'] },
            queryParamsExpires: null,
          }
        }
      }
    });

    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    svc.fetchStream(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).toHaveBeenCalled();
      done();
    }, 100);
  });

  // 4.2 — Regression: STREAM serves from DB when tracker blocks and DB has data (no API call)
  it('should serve from DB for STREAM when tracker blocks and DB has data', (done: DoneFn) => {
    dbManagerService.getTableRecords.and.returnValue(of([{ id: 1 }]));

    localStorageManager.createStore({
      name: 'stream-parity-test',
      data: {
        table: 'stream-parity-test',
        expiresIn: '1d',
        expires: Math.floor((new Date().setHours(0, 0, 0, 0) + 86400000) / 1000),
        requestCache: {
          STREAM: {
            signature: 'sig',
            savedAt: Date.now(),
            path: [{ location: 6, active: true }],
            headers: {},
            queryCombinations: ['active=true&location=6'],
            queryParams: { location: ['6'], active: ['true'] },
            queryParamsExpires: null,
          }
        }
      }
    });

    const svc = buildService();
    httpManagerService.getRequest.calls.reset();

    svc.fetchStream(RequestOptions.adapt({ path: [{ location: 6, active: true }] }));

    setTimeout(() => {
      expect(httpManagerService.getRequest).not.toHaveBeenCalled();
      done();
    }, 100);
  });
});
