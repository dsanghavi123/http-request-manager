# LoggerService

Centralized logging service for the `http-request-manager` library.

## Overview

The `LoggerService` provides controlled logging that automatically adapts based on the Angular build mode:

- **Development Mode**: Debug and info logs are enabled
- **Production Mode**: Only warnings and errors are logged

This ensures verbose logging during development while keeping production builds clean and performant.

## Features

- ✅ **Automatic Mode Detection**: Uses Angular's `isDevMode()` to determine logging behavior
- ✅ **No Configuration Required**: Works out of the box - consuming apps don't need to configure anything
- ✅ **Multiple Log Levels**: `debug`, `info`, `warn`, `error`
- ✅ **Context-Aware**: Each log includes a context identifier for easy filtering
- ✅ **Type-Safe**: Full TypeScript support

## Usage

### Inject the Service

```typescript
import { LoggerService } from 'http-request-manager';

@Component({ ... })
export class MyComponent {
  private logger = inject(LoggerService);
  
  doSomething() {
    this.logger.debug('MyComponent', 'Starting operation');
  }
}
```

### Log Levels

#### Debug (Development Only)

Use for detailed diagnostic information, state changes, connection events:

```typescript
this.logger.debug('WebSocket', 'Connected to server', { 
  server: 'ws://localhost:3000',
  sessionId: 'abc123' 
});
```

**Output in Dev Mode:**
```
[HTTP-MGR DEBUG] WebSocket: Connected to server { server: 'ws://localhost:3000', sessionId: 'abc123' }
```

**Output in Prod Mode:**
```
(no output)
```

#### Info (Development Only)

Use for important operational messages and successful operations:

```typescript
this.logger.info('HTTP', 'Request completed successfully', {
  url: '/api/users',
  status: 200,
  duration: '125ms'
});
```

**Output in Dev Mode:**
```
[HTTP-MGR INFO] HTTP: Request completed successfully { url: '/api/users', status: 200, duration: '125ms' }
```

**Output in Prod Mode:**
```
(no output)
```

#### Warning (Always Shown)

Use for potential issues, deprecated usage, recoverable errors:

```typescript
this.logger.warn('Cache', 'Cache miss for key', { key: 'user_profile' });
```

**Output (All Modes):**
```
[HTTP-MGR WARN] Cache: Cache miss for key { key: 'user_profile' }
```

#### Error (Always Shown)

Use for actual errors, failures, exceptions:

```typescript
this.logger.error('Database', 'Connection failed', error);
```

**Output (All Modes):**
```
[HTTP-MGR ERROR] Database: Connection failed Error: Connection timeout...
```

## Log Output Format

All logs follow a consistent format:

```
[HTTP-MGR <LEVEL>] <Context>: <Message> <Optional Data>
```

- **LEVEL**: DEBUG, INFO, WARN, or ERROR
- **Context**: Component, service, or feature name (e.g., 'WebSocket', 'HTTP', 'StateStore')
- **Message**: Descriptive message
- **Data**: Optional object with additional details

## When to Use Each Level

| Level | When to Use | Production Output |
|-------|-------------|-------------------|
| `debug` | Detailed diagnostics, state changes, connection events | ❌ Hidden |
| `info` | Successful operations, important milestones | ❌ Hidden |
| `warn` | Recoverable errors, deprecated usage, potential issues | ✅ Shown |
| `error` | Actual failures, exceptions, critical issues | ✅ Shown |

## Examples

### WebSocket Connection

```typescript
import { LoggerService } from 'http-request-manager';

@Injectable({ providedIn: 'root' })
export class MyWebSocketService {
  private logger = inject(LoggerService);

  connect(url: string) {
    this.logger.debug('WebSocket', 'Attempting connection', { url });
    
    this.socket = new WebSocket(url);
    
    this.socket.onopen = () => {
      this.logger.info('WebSocket', '📡 Connected successfully');
    };
    
    this.socket.onerror = (error) => {
      this.logger.error('WebSocket', 'Connection error', error);
    };
  }
}
```

### HTTP Request

```typescript
import { LoggerService } from 'http-request-manager';

@Injectable({ providedIn: 'root' })
export class HttpService {
  private logger = inject(LoggerService);

  fetchData(id: string) {
    this.logger.debug('HTTP', 'Fetching data', { id });
    
    return this.http.get(`/api/data/${id}`).pipe(
      tap(data => {
        this.logger.info('HTTP', 'Data fetched successfully', { id, count: data.length });
      }),
      catchError(error => {
        this.logger.error('HTTP', 'Fetch failed', { id, error });
        throw error;
      })
    );
  }
}
```

### State Management

```typescript
import { LoggerService } from 'http-request-manager';

@Injectable()
export class StateStore extends ComponentStore<State> {
  private logger = inject(LoggerService);

  updateItem(item: Item) {
    this.logger.debug('StateStore', 'Updating item', { id: item.id });
    
    this.patchState({ items: [...this.state().items, item] });
    
    this.logger.info('StateStore', 'Item updated', { 
      itemId: item.id,
      totalItems: this.state().items.length 
    });
  }
}
```

## Migration Guide

### Before (Using console.*)

```typescript
console.log('WebSocket connected');
console.error('Error:', error);
console.warn('Warning message');
```

### After (Using LoggerService)

```typescript
this.logger.debug('WebSocket', 'Connected');
this.logger.error('WebSocket', 'Connection error', error);
this.logger.warn('WebSocket', 'Connection unstable');
```

## Benefits

### 1. Automatic Production Optimization

No need to manually strip console statements - debug and info logs are automatically hidden in production builds.

### 2. Consistent Formatting

All logs follow the same format, making them easy to filter and search in browser console.

### 3. Context-Aware

Each log includes context, making it easy to identify the source:
```
[HTTP-MGR DEBUG] WebSocket: Connected
[HTTP-MGR DEBUG] HTTP: Request sent
[HTTP-MGR DEBUG] StateStore: State updated
```

### 4. Type Safety

Full TypeScript support with proper typing for all parameters.

### 5. Future-Proof

Easy to extend with additional features:
- Remote logging
- Log aggregation
- Performance monitoring
- Custom formatters

## API Reference

### LoggerService

#### Methods

##### `debug(context: string, message: string, data?: any): void`

Logs debug information (development mode only).

##### `info(context: string, message: string, data?: any): void`

Logs informational messages (development mode only).

##### `warn(context: string, message: string, data?: any): void`

Logs warnings (always shown).

##### `error(context: string, message: string, data?: any): void`

Logs errors (always shown).

##### `isDebugEnabled(): boolean`

Returns `true` if debug mode is enabled (development mode).

##### `isDebugEnabled(): boolean`

Returns `true` if debug mode is enabled (development mode). Useful for conditionally executing debug-only logic.

```typescript
if (this.logger.isDebugEnabled()) {
  // Only run expensive debug operations when debug is enabled
  this.performExpensiveDebugOperation();
}
```

## Debug Mode Control

### `HTTP_MGR_DEBUG` localStorage Flag

The logger checks a `HTTP_MGR_DEBUG` localStorage flag to determine if debug logging should be enabled. This allows fine-grained control over logging even within development mode.

**Default behavior:**
- In **development mode**: Debug and info logs are enabled by default (flag defaults to `true` if not set)
- In **production mode**: Only warnings and errors are shown (flag is ignored)

**Controlling debug output:**

```typescript
// Enable debug logging (in browser console)
localStorage.setItem('HTTP_MGR_DEBUG', 'true');

// Disable debug logging
localStorage.setItem('HTTP_MGR_DEBUG', 'false');

// Remove the flag (reverts to default behavior)
localStorage.removeItem('HTTP_MGR_DEBUG');
```

**Accepted values for disabling:**
- `'0'`, `'false'`, `'off'`, `'no'` — disables debug/info logging
- Any other value or missing flag — enables debug/info logging (in dev mode)

**Example: Temporarily suppress debug logs in development**

```typescript
// In browser console during development:
localStorage.setItem('HTTP_MGR_DEBUG', 'false');
// Refresh the page — debug and info logs will be suppressed

// To re-enable:
localStorage.removeItem('HTTP_MGR_DEBUG');
// Refresh the page — debug and info logs will appear again
```

## Implementation Details

The service uses Angular's `isDevMode()` function to automatically detect the build mode:

```typescript
import { isDevMode } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoggerService {
  private debugMode = isDevMode();
  
  debug(context: string, message: string, data?: any) {
    if (this.debugMode) {
      console.log(`[HTTP-MGR DEBUG] ${context}: ${message}`, data);
    }
  }
  // ... other methods
}
```

This means:
- No configuration needed from consuming apps
- Automatic behavior based on build type
- Zero runtime overhead in production (debug/info checks are false)

## Related Documentation

- [`HTTP Manager README`](HTTP_MANAGER_README.md)
- [`WebSocket Manager README`](WS_MANAGER_README.md)
- [`Architecture`](ARCHITECTURE.md)
