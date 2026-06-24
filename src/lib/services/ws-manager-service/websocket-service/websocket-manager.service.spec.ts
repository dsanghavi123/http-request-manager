import { TestBed } from '@angular/core/testing';
import { WebSocketManagerService } from './websocket-manager.service';
import { WSOptions } from '../../request-manager-state-service/models/ws-options.model';

/**
 * Helpers to reach the static BehaviorSubjects without casting everywhere.
 */
function staticField<T>(name: string): T {
  return (WebSocketManagerService as any)[name] as T;
}

/**
 * Build a minimal fake WebSocket that lets tests control onopen/onmessage/onclose.
 */
class FakeWebSocket {
  static OPEN = 1;
  static CONNECTING = 0;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState = FakeWebSocket.CONNECTING;
  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  sent: string[] = [];

  send(data: string) { this.sent.push(data); }
  close(code?: number, reason?: string) {
    this.readyState = FakeWebSocket.CLOSED;
    if (this.onclose) {
      this.onclose({ code: code ?? 1000, reason: reason ?? '', wasClean: true } as CloseEvent);
    }
  }

  triggerOpen() {
    this.readyState = FakeWebSocket.OPEN;
    if (this.onopen) this.onopen(new Event('open'));
  }

  triggerMessage(data: object) {
    if (this.onmessage) {
      this.onmessage({ data: JSON.stringify(data) } as MessageEvent);
    }
  }

  triggerClose(code: number, reason = '') {
    this.readyState = FakeWebSocket.CLOSED;
    if (this.onclose) {
      this.onclose({ code, reason, wasClean: code === 1000 } as CloseEvent);
    }
  }
}

const JWT_TOKEN = 'test.jwt.token';
const WS_OPTIONS = WSOptions.adapt({ id: 'test-channel', wsServer: 'ws://localhost:3000', jwtToken: JWT_TOKEN, retry: { times: 3, delay: 1 } });

describe('WebSocketManagerService — auth hard-stop', () => {
  let service: WebSocketManagerService;
  let fakeSocket: FakeWebSocket;
  let originalWebSocket: typeof WebSocket;

  beforeEach(() => {
    // Reset all static state between tests
    (WebSocketManagerService as any).socket = null;
    (WebSocketManagerService as any).isConnectingSubject.next(false);
    (WebSocketManagerService as any).connectionInitialized = false;
    (WebSocketManagerService as any).shouldRetry = true;
    (WebSocketManagerService as any).lastOptions = null;
    (WebSocketManagerService as any).lastJwtToken = '';
    (WebSocketManagerService as any).retryCount = 0;
    (WebSocketManagerService as any).retryDelay = 5000;
    (WebSocketManagerService as any).retrySubscription = null;
    (WebSocketManagerService as any).maxRetries = 10;
    (WebSocketManagerService as any).connectionReadyNotified = false;
    (WebSocketManagerService as any).retryCountSubject.next(0);
    (WebSocketManagerService as any).maxRetriesSubject.next(10);
    (WebSocketManagerService as any).connectionStatus.next(false);
    (WebSocketManagerService as any).connectionError.next(null);
    (WebSocketManagerService as any).subscribedChannels.next(new Set());
    (WebSocketManagerService as any).isSubscribed = false;

    fakeSocket = new FakeWebSocket();
    originalWebSocket = (globalThis as any).WebSocket;
    (globalThis as any).WebSocket = jasmine.createSpy('WebSocket').and.returnValue(fakeSocket);

    TestBed.configureTestingModule({ providers: [WebSocketManagerService] });
    service = TestBed.inject(WebSocketManagerService);
  });

  afterEach(() => {
    (globalThis as any).WebSocket = originalWebSocket;
    TestBed.resetTestingModule();
  });

  // ─── Task 5.1 ──────────────────────────────────────────────────────────────
  it('5.1: JWT_INVALID message → connectionError$ emits error, connectionStatus$ false, no retry', (done) => {
    const errorValues: (string | null)[] = [];
    const statusValues: boolean[] = [];
    const retrySpy = spyOn<any>(service, 'connect').and.callThrough();

    service.connectionError$.subscribe(v => errorValues.push(v));
    service.connectionStatus$.subscribe(v => statusValues.push(v));

    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();

    fakeSocket.triggerMessage({ error: 'JWT_INVALID', message: 'Token expired' });

    setTimeout(() => {
      expect(errorValues).toContain('Invalid or Expired JWT');
      expect(statusValues).toContain(false);
      // connect() should not have been called a second time via retry
      expect((WebSocketManagerService as any).lastOptions).toBeNull();
      done();
    }, 50);
  });

  // ─── Task 5.2 ──────────────────────────────────────────────────────────────
  it('5.2: onclose code 4003 → connectionError$ emits error, no retry', (done) => {
    const errorValues: (string | null)[] = [];
    service.connectionError$.subscribe(v => errorValues.push(v));

    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();
    fakeSocket.triggerClose(4003, 'Token expired');

    setTimeout(() => {
      expect(errorValues).toContain('Invalid or Expired JWT');
      expect((WebSocketManagerService as any).retryCount).toBe(0);
      done();
    }, 50);
  });

  // ─── Task 5.3 ──────────────────────────────────────────────────────────────
  it('5.3: onclose code 4001 → connectionError$ emits error, no retry', (done) => {
    const errorValues: (string | null)[] = [];
    service.connectionError$.subscribe(v => errorValues.push(v));

    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();
    fakeSocket.triggerClose(4001, 'Invalid token');

    setTimeout(() => {
      expect(errorValues).toContain('Invalid or Expired JWT');
      expect((WebSocketManagerService as any).retryCount).toBe(0);
      done();
    }, 50);
  });

  // ─── Task 5.4 ──────────────────────────────────────────────────────────────
  it('5.4: onclose code 4000 → connectionError$ emits error, no retry', (done) => {
    const errorValues: (string | null)[] = [];
    service.connectionError$.subscribe(v => errorValues.push(v));

    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();
    fakeSocket.triggerClose(4000, 'No token provided');

    setTimeout(() => {
      expect(errorValues).toContain('Invalid or Expired JWT');
      expect((WebSocketManagerService as any).retryCount).toBe(0);
      done();
    }, 50);
  });

  // ─── Task 5.5 ──────────────────────────────────────────────────────────────
  it('5.5: onclose code 1006 (network drop) → connectionError$ stays null, retry IS scheduled', (done) => {
    const errorValues: (string | null)[] = [];
    service.connectionError$.subscribe(v => errorValues.push(v));

    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();
    fakeSocket.triggerClose(1006, 'Abnormal closure');

    setTimeout(() => {
      expect(errorValues.every(v => v === null)).toBeTrue();
      expect((WebSocketManagerService as any).retryCount).toBe(1);
      done();
    }, 50);
  });

  // ─── Task 5.6 ──────────────────────────────────────────────────────────────
  it('5.6: connect() after auth error resets connectionError$ to null', (done) => {
    // First connection — auth error
    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();
    fakeSocket.triggerClose(4003, 'Token expired');

    setTimeout(() => {
      expect((WebSocketManagerService as any).connectionError.getValue()).toBe('Invalid or Expired JWT');

      // Second connection attempt (new token) — create a new fake socket for it
      const fakeSocket2 = new FakeWebSocket();
      (globalThis as any).WebSocket = jasmine.createSpy('WebSocket').and.returnValue(fakeSocket2);

      const errorValues: (string | null)[] = [];
      service.connectionError$.subscribe(v => errorValues.push(v));

      service.connect(WS_OPTIONS, 'new.valid.token');

      // BehaviorSubject replays the current value on subscribe (errorValues[0] = old error),
      // then connect() emits null — check the last emitted value is null
      expect(errorValues[errorValues.length - 1]).toBeNull();
      done();
    }, 50);
  });
});

// ─── ws-connection-guard ────────────────────────────────────────────────────
describe('WebSocketManagerService — ws-connection-guard', () => {
  let service: WebSocketManagerService;
  let wsSpy: jasmine.Spy;
  let originalWebSocket: typeof WebSocket;

  beforeEach(() => {
    (WebSocketManagerService as any).socket = null;
    (WebSocketManagerService as any).isConnectingSubject.next(false);
    (WebSocketManagerService as any).connectionInitialized = false;
    (WebSocketManagerService as any).shouldRetry = true;
    (WebSocketManagerService as any).lastOptions = null;
    (WebSocketManagerService as any).lastJwtToken = '';
    (WebSocketManagerService as any).retryCount = 0;
    (WebSocketManagerService as any).retryDelay = 5000;
    (WebSocketManagerService as any).retrySubscription = null;
    (WebSocketManagerService as any).maxRetries = 10;
    (WebSocketManagerService as any).connectionReadyNotified = false;
    (WebSocketManagerService as any).retryCountSubject.next(0);
    (WebSocketManagerService as any).maxRetriesSubject.next(10);
    (WebSocketManagerService as any).connectionStatus.next(false);
    (WebSocketManagerService as any).connectionError.next(null);
    (WebSocketManagerService as any).subscribedChannels.next(new Set());

    originalWebSocket = (globalThis as any).WebSocket;
    wsSpy = jasmine.createSpy('WebSocket');
    (globalThis as any).WebSocket = wsSpy;

    TestBed.configureTestingModule({ providers: [WebSocketManagerService] });
    service = TestBed.inject(WebSocketManagerService);
  });

  afterEach(() => {
    (globalThis as any).WebSocket = originalWebSocket;
    TestBed.resetTestingModule();
  });

  // Task 4.1
  it('4.1: empty wsServer → no WebSocket created, connectionError$ set, isConnecting false', () => {
    const invalidOpts = WSOptions.adapt({ id: 'ch', wsServer: '', jwtToken: 'tok' });
    const errorValues: (string | null)[] = [];
    const connectingValues: boolean[] = [];

    service.connectionError$.subscribe(v => errorValues.push(v));
    service.isConnecting$.subscribe(v => connectingValues.push(v));

    service.connect(invalidOpts, 'tok');

    expect(wsSpy).not.toHaveBeenCalled();
    expect(errorValues.some(v => v !== null)).toBeTrue();
    expect(connectingValues[connectingValues.length - 1]).toBeFalse();
  });

  // Task 4.2
  it('4.2: relative wsServer "ws:" → no WebSocket created, connectionError$ set', () => {
    const invalidOpts = WSOptions.adapt({ id: 'ch', wsServer: 'ws:', jwtToken: 'tok' });
    const errorValues: (string | null)[] = [];

    service.connectionError$.subscribe(v => errorValues.push(v));

    service.connect(invalidOpts, 'tok');

    expect(wsSpy).not.toHaveBeenCalled();
    expect(errorValues.some(v => v !== null)).toBeTrue();
  });

  // Task 4.3
  it('4.3: valid ws:// URL → WebSocket constructor called, connectionError$ null', () => {
    const fakeSocket = new FakeWebSocket();
    let called = false;
    // Replace with a real constructor function so `new WebSocket()` works
    (globalThis as any).WebSocket = function FakeWebSocketCtor() {
      called = true;
      return fakeSocket;
    };

    service.connect(WS_OPTIONS, JWT_TOKEN);

    expect(called).toBeTrue();
    expect((WebSocketManagerService as any).connectionError.getValue()).toBeNull();
  });
});

// ─── ws-connecting-state ─────────────────────────────────────────────────────
describe('WebSocketManagerService — ws-connecting-state', () => {
  let service: WebSocketManagerService;
  let fakeSocket: FakeWebSocket;
  let originalWebSocket: typeof WebSocket;

  function resetStatics() {
    (WebSocketManagerService as any).socket = null;
    (WebSocketManagerService as any).isConnectingSubject.next(false);
    (WebSocketManagerService as any).connectionInitialized = false;
    (WebSocketManagerService as any).shouldRetry = true;
    (WebSocketManagerService as any).lastOptions = null;
    (WebSocketManagerService as any).lastJwtToken = '';
    (WebSocketManagerService as any).retryCount = 0;
    (WebSocketManagerService as any).retryDelay = 100; // fast for tests
    (WebSocketManagerService as any).retrySubscription = null;
    (WebSocketManagerService as any).maxRetries = 3;
    (WebSocketManagerService as any).connectionReadyNotified = false;
    (WebSocketManagerService as any).retryCountSubject.next(0);
    (WebSocketManagerService as any).maxRetriesSubject.next(3);
    (WebSocketManagerService as any).connectionStatus.next(false);
    (WebSocketManagerService as any).connectionError.next(null);
    (WebSocketManagerService as any).subscribedChannels.next(new Set());
    (WebSocketManagerService as any).isSubscribed = false;
  }

  beforeEach(() => {
    resetStatics();
    fakeSocket = new FakeWebSocket();
    originalWebSocket = (globalThis as any).WebSocket;
    (globalThis as any).WebSocket = jasmine.createSpy('WebSocket').and.returnValue(fakeSocket);

    TestBed.configureTestingModule({ providers: [WebSocketManagerService] });
    service = TestBed.inject(WebSocketManagerService);
  });

  afterEach(() => {
    (globalThis as any).WebSocket = originalWebSocket;
    TestBed.resetTestingModule();
  });

  // Task 4.4 — isConnecting stays true after onopen
  it('4.4: isConnecting$ stays true after onopen (TCP handshake is not auth confirmation)', () => {
    const connectingValues: boolean[] = [];
    service.isConnecting$.subscribe(v => connectingValues.push(v));

    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();

    // Last emitted value must still be true — onopen must NOT set it false
    expect(connectingValues[connectingValues.length - 1]).toBeTrue();
    expect((WebSocketManagerService as any).connectionStatus.getValue()).toBeFalse();
  });

  // Task 4.5 — isConnecting stays true through retry wait
  it('4.5: isConnecting$ stays true through retry wait after close code 1006', (done) => {
    const connectingValues: boolean[] = [];
    service.isConnecting$.subscribe(v => connectingValues.push(v));

    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();
    fakeSocket.triggerClose(1006);

    // Immediately after close — still connecting (retry pending)
    setTimeout(() => {
      expect(connectingValues[connectingValues.length - 1]).toBeTrue();
      done();
    }, 20);
  });

  // Task 4.6 — phantom-connect loop eventually exhausts
  it('4.6: phantom-connect (onopen + connected msg + close 1000) × maxRetries → isConnecting false, error set', (done) => {
    const SHORT_OPTS = WSOptions.adapt({ id: 'ch', wsServer: 'ws://localhost:3000', jwtToken: JWT_TOKEN, retry: { times: 3, delay: 0.1 } });
    const sockets: FakeWebSocket[] = [];

    // Must be a real constructor function (not a spy) because the service calls `new WebSocket()`
    (globalThis as any).WebSocket = function FakeWebSocketCtor() {
      const s = new FakeWebSocket();
      sockets.push(s);
      return s;
    };

    const connectingValues: boolean[] = [];
    const errorValues: (string | null)[] = [];
    service.isConnecting$.subscribe(v => connectingValues.push(v));
    service.connectionError$.subscribe(v => errorValues.push(v));

    service.connect(SHORT_OPTS, JWT_TOKEN);

    // Drive each connection attempt: open → connected msg → close(1000)
    function driveNext() {
      const s = sockets[sockets.length - 1];
      if (!s) return;
      s.triggerOpen();
      s.triggerMessage({ type: 'connected' }); // phantom "auth confirmed"
      // Small delay then close so retry timer can fire
      setTimeout(() => {
        if (s.readyState !== FakeWebSocket.CLOSED) s.triggerClose(1000);
      }, 10);
    }

    driveNext();
    setTimeout(driveNext, 130);
    setTimeout(driveNext, 260);
    setTimeout(driveNext, 390);

    // After all retries exhausted + buffer
    setTimeout(() => {
      expect(connectingValues[connectingValues.length - 1]).toBeFalse();
      expect(errorValues.some(v => v !== null)).toBeTrue();
      done();
    }, 600);
  });

  // Task 4.7 — isConnecting goes false when auth confirmed
  it('4.7: isConnecting$ goes false when first valid message received', () => {
    const connectingValues: boolean[] = [];
    const statusValues: boolean[] = [];
    service.isConnecting$.subscribe(v => connectingValues.push(v));
    service.connectionStatus$.subscribe(v => statusValues.push(v));

    service.connect(WS_OPTIONS, JWT_TOKEN);
    fakeSocket.triggerOpen();
    expect(connectingValues[connectingValues.length - 1]).toBeTrue(); // still true after open

    fakeSocket.triggerMessage({ type: 'connected' }); // auth confirmed

    expect(connectingValues[connectingValues.length - 1]).toBeFalse();
    expect(statusValues[statusValues.length - 1]).toBeTrue();
  });
});
