# Models Reference Guide

Comprehensive reference for all data models used in the HTTP Request Manager library.

## Model Pattern

All models follow a consistent pattern with an interface and implementation class:

```typescript
export interface ModelNameInterface {
  property1: string;
  property2?: number;
  property3: SomeType;
}

export class ModelNameModel implements ModelNameInterface {
  constructor(
    public property1: string = '',
    public property2?: number,
    public property3: SomeType
  ) {}

  static adapt(item?: any): ModelNameModel {
    return new ModelNameModel(
      item?.property1,
      item?.property2,
      item?.property3 ? SomeType.adapt(item.property3) : SomeType.adapt()
    );
  }
}
```

**Key Features:**
- ✅ Interface + Class pattern
- ✅ Public constructor parameters
- ✅ Default values for required fields
- ✅ Static `adapt()` method for transformation
- ✅ Type safety with TypeScript

---

## HTTP Request Models

### ApiRequest

Configuration for HTTP requests.

```typescript
export interface ApiRequestInterface {
  server: string;
  path?: any[];
  headers?: any;
  adapter?: any;
  mapper?: any;
  polling?: number;
  retry?: RetryOptions;
  stream?: boolean;
  streamType?: StreamType;
  displayError?: boolean;
  displaySuccess?: boolean;
  successMessage?: string;
  errorMessage?: string;
  saveAs?: string;
  fileContentHeader?: string;
  ws?: WSOptions;
  env?: string;
  uploadFiles?: File | File[];
  uploadFieldName?: string;
  uploadHttpMethod?: 'POST' | 'PUT';
  allowedTypes?: string[];
  maxFileSize?: number;
  maxTotalSize?: number;
}

export class ApiRequest implements ApiRequestInterface {
  constructor(
    public server = '',
    public path?: any[],
    public headers?: any,
    public adapter?: any,
    public mapper?: any,
    public polling?: number,
    public retry?: RetryOptions,
    public stream?: boolean,
    public streamType?: StreamType,
    public displayError?: boolean,
    public displaySuccess?: boolean,
    public successMessage?: string,
    public errorMessage?: string,
    public saveAs?: string,
    public fileContentHeader?: string,
    public ws?: WSOptions,
    public env?: string,
    public uploadFiles?: File | File[],
    public uploadFieldName?: string,
    public uploadHttpMethod?: 'POST' | 'PUT',
    public allowedTypes?: string[],
    public maxFileSize?: number,
    public maxTotalSize?: number,
  ) {}

  static adapt(item?: any): ApiRequest {
    const server = Array.isArray(item?.server) ? item.server.join('/') : item?.server || '';
    return new ApiRequest(
      server,
      item?.path ? item.path : [],
      item?.headers ? item.headers : {},
      item?.adapter,
      item?.mapper,
      item?.polling ? Math.floor(item.polling) : 0,
      item?.retry ? RetryOptions.adapt(item.retry) : RetryOptions.adapt(),
      item?.stream ? item.stream : false,
      item?.streamType || StreamType.AI_STREAMING,
      item?.displayError ? item.displayError : false,
      item?.displaySuccess ? item.displaySuccess : false,
      item?.successMessage,
      item?.errorMessage,
      item?.saveAs,
      item?.fileContentHeader,
      item?.ws,
      item?.env || 'dev',
      item?.uploadFiles,
      item?.uploadFieldName,
      item?.uploadHttpMethod,
      Array.isArray(item?.allowedTypes) ? item.allowedTypes : [],
      item?.maxFileSize,
      item?.maxTotalSize,
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `server` | `string` | `''` | Base URL or server key for the request |
| `path` | `any[]` | `[]` | Path segments to append to URL |
| `headers` | `any` | `{}` | Custom headers for the request |
| `adapter` | `Function` | `undefined` | Transform incoming response data |
| `mapper` | `Function` | `undefined` | Transform outgoing request payload |
| `polling` | `number` | `0` | Polling interval in seconds (0 = disabled) |
| `retry` | `RetryOptions` | `{ times: 0, delay: 3 }` | Retry configuration |
| `stream` | `boolean` | `false` | Enable streaming response handling |
| `streamType` | `StreamType` | `AI_STREAMING` | Streaming format: `NDJSON`, `SSE`, or `AI_STREAMING` |
| `displayError` | `boolean` | `false` | Show error toast notification |
| `displaySuccess` | `boolean` | `false` | Show success toast notification |
| `successMessage` | `string` | `undefined` | Custom success toast message |
| `errorMessage` | `string` | `undefined` | Custom error toast message |
| `saveAs` | `string` | `undefined` | Filename for file downloads |
| `fileContentHeader` | `string` | `undefined` | Content-Disposition header value for downloads |
| `ws` | `WSOptions` | `undefined` | WebSocket configuration for real-time sync |
| `env` | `string` | `'dev'` | Environment for WebSocket channel naming |
| `uploadFiles` | `File \| File[]` | `undefined` | Files to upload (set internally by `uploadRequest`) |
| `uploadFieldName` | `string` | `undefined` | Form-data field name for uploaded files |
| `uploadHttpMethod` | `'POST' \| 'PUT'` | `undefined` | HTTP method for upload requests |
| `allowedTypes` | `string[]` | `[]` | Allowed MIME types for upload validation |
| `maxFileSize` | `number` | `undefined` | Maximum per-file size in bytes |
| `maxTotalSize` | `number` | `undefined` | Maximum total upload size in bytes |

**Usage:**
```typescript
const request = ApiRequest.adapt({
  server: 'https://api.example.com',
  path: ['users', 123],
  headers: { 'Authorization': 'Bearer token' },
  adapter: User.adapt,
  retry: { times: 3, delay: 2 }
});
```

### RequestOptions

Extended request configuration for state manager methods (`fetchRecords`, `fetchStream`, etc.).

```typescript
export interface RequestOptionsInterface {
  path: any[];
  headers: any;
  forceRefresh?: boolean;
  ignoreQueryParams?: string[];
  queryParamsExpiresIn?: string | number;
  watchParams?: string[];
  watchExpiresAt?: number;
}

export class RequestOptions implements RequestOptionsInterface {
  constructor(
    public path: any[] = [],
    public headers = {},
    public forceRefresh?: boolean,
    public ignoreQueryParams?: string[],
    public queryParamsExpiresIn?: string | number,
    public watchParams?: string[],
    public watchExpiresAt?: number,
  ) {}

  static adapt(item?: any): RequestOptions {
    return new RequestOptions(
      item?.path,
      item?.headers,
      item?.forceRefresh,
      Array.isArray(item?.ignoreQueryParams) ? item.ignoreQueryParams : [],
      item?.queryParamsExpiresIn,
      item?.watchParams,
      item?.watchExpiresAt,
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `path` | `any[]` | `[]` | URL path segments |
| `headers` | `any` | `{}` | Custom HTTP headers |
| `forceRefresh` | `boolean` | `undefined` | Bypass query tracking and always make the API request |
| `ignoreQueryParams` | `string[]` | `[]` | Query parameter keys to exclude from request-change tracking |
| `queryParamsExpiresIn` | `string \| number` | `undefined` | Expiry duration for tracked query values (e.g., `'10s'`, `'5mn'`, `'1h'`) |
| `watchParams` | `string[]` | `undefined` | Specific query keys to watch for change detection (variation mode) |
| `watchExpiresAt` | `number` | `undefined` | Epoch timestamp when tracked values expire |

**Usage:**
```typescript
service.fetchRecords(RequestOptions.adapt({
  path: ['users'],
  ignoreQueryParams: ['page', 'size'],
  queryParamsExpiresIn: '10s',
  forceRefresh: false
}));
```

**Scope and behavior:**
- Database enabled (`DatabaseStorage` configured): tracker is active and can prevent repeated identical API calls until expiry resets tracked values.
- Database disabled: tracker is not enabled; requests go straight to API.
- `forceRefresh: true` bypasses tracking and always makes the API request.

---

## Configuration Models

### ConfigOptions

Global library configuration passed via `forRoot()`.

```typescript
export interface ConfigOptionsInterface {
  httpRequestOptions?: ConfigHTTPOptions;
  LocalStorageOptions?: LocalStorageOptions;
}

export class ConfigOptions implements ConfigOptionsInterface {

  constructor(
    public httpRequestOptions?: ConfigHTTPOptions,
    public LocalStorageOptions?: LocalStorageOptions,
  ) {}

  static adapt(item?: any): ConfigOptions {
    return new ConfigOptions(
      (item?.httpRequestOptions) ? ConfigHTTPOptions.adapt(item.httpRequestOptions) : undefined,
      (item?.LocalStorageOptions) ? LocalStorageOptions.adapt(item.LocalStorageOptions) : undefined,
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `httpRequestOptions` | `ConfigHTTPOptions` | `undefined` | HTTP service configuration |
| `LocalStorageOptions` | `LocalStorageOptions` | `undefined` | LocalStorage configuration |

### ConfigHTTPOptions

HTTP service configuration.

```typescript
export interface ConfigHTTPOptionsInterface {
  server: string;
  path?: any[];
  headers?: any;
  polling?: number;
  retry?: RetryOptions;
  stream?: boolean;
  displayError?: boolean;
  displaySuccess?: boolean;
}

export class ConfigHTTPOptions implements ConfigHTTPOptionsInterface {

  constructor(
    public server = '',
    public path?: any[],
    public headers?: any,
    public polling?: number,
    public retry?: RetryOptions,
    public stream?: boolean,
    public displayError?: boolean,
    public displaySuccess?: boolean,
  ) {}

  static adapt(item?: any): ConfigHTTPOptions {
    const server = Array.isArray(item?.server) ? item.server.join('/') : item?.server || '';
    const retryOptions = item?.retry ? RetryOptions.adapt(item.retry) : RetryOptions.adapt();

    return new ConfigHTTPOptions(
      server,
      (item?.path) ? item.path : [],
      (item?.headers) ? item.headers : {},
      item?.polling ? Math.floor(item.polling) : 0,
      retryOptions,
      (item?.stream) ? item.stream : false,
      (item?.displayError) ? item.displayError : false,
      (item?.displaySuccess) ? item.displaySuccess : false,
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `server` | `string` | `''` | Base URL or server key (supports array join) |
| `path` | `any[]` | `[]` | Default path segments to append to URL |
| `headers` | `any` | `{}` | Default headers for all requests |
| `polling` | `number` | `0` | Default polling interval in seconds (0 = disabled) |
| `retry` | `RetryOptions` | `RetryOptions.adapt()` | Default retry configuration |
| `stream` | `boolean` | `false` | Enable streaming response handling by default |
| `displayError` | `boolean` | `false` | Show error toast by default |
| `displaySuccess` | `boolean` | `false` | Show success toast by default |

**Usage:**
```typescript
HttpRequestManagerModule.forRoot({
  httpRequestOptions: {
    server: 'https://api.example.com',
    retry: { times: 3, delay: 2 },
    displayError: true
  }
})
```

### ConfigLocalStorageOptions

LocalStorage configuration.

```typescript
export interface LocalStorageOptionsInterface {
  storageName?: string;
  storageSettingsName?: string;
  options?: SettingOptions;
}

export class LocalStorageOptions implements LocalStorageOptionsInterface {

  constructor(
    public storageName?: string,
    public storageSettingsName?: string,
    public options?: SettingOptions,
  ) {}

  static adapt(item?: any): LocalStorageOptions {
    return new LocalStorageOptions(
      (item?.storageName) ? item.storageName : 'storage',
      (item?.storageSettingsName) ? item.storageSettingsName : 'global-storage',
      (item?.options) ? SettingOptions.adapt(item.options) : SettingOptions.adapt(),
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `storageName` | `string` | `'storage'` | Name for the localStorage database |
| `storageSettingsName` | `string` | `'global-storage'` | Name for the global settings store |
| `options` | `SettingOptions` | `SettingOptions.adapt()` | Default storage settings |

### ConfigToken

Injection token type for configuration.

```typescript
import { InjectionToken } from "@angular/core";
import { ConfigOptions } from "./config-options.model";

export const CONFIG_SETTINGS_TOKEN = new InjectionToken<ConfigOptions>('http.config');
```

**Usage:**
```typescript
constructor(
  @Inject(CONFIG_SETTINGS_TOKEN) private config?: ConfigOptions
) {
  // Use config
}
```

---

## State Management Models

### DataType

Enum for data structure types.

```typescript
export enum DataType {
  ANY = 0,
  ARRAY,
  OBJECT
}
```

| Value | Numeric | Description |
|-------|---------|-------------|
| `ANY` | `0` | Any data type |
| `ARRAY` | `1` | Array of records |
| `OBJECT` | `2` | Single object |

**Usage:**
```typescript
// For list of records
super(request, DataType.ARRAY);

// For single object
super(request, DataType.OBJECT);
```

### DatabaseStorage

IndexedDB caching configuration.

```typescript
export interface DatabaseStorageInterface {
  table: string;
  expiresIn: string;
}

export class DatabaseStorage implements DatabaseStorageInterface {

  constructor(
    public table = '',
    public expiresIn: string = '',
  ) {}

  static adapt(item?: any): DatabaseStorage {
    if(!item?.table) return undefined;

    return new DatabaseStorage(
      item?.table,
      item?.expiresIn,
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `table` | `string` | `''` | IndexedDB table name |
| `expiresIn` | `string` | `''` | Expiry duration string (e.g., `'1h'`, `'24h'`, `'7d'`) |

> **Note:** `adapt()` returns `undefined` if `table` is not provided, allowing optional database caching.

**Usage:**
```typescript
super(
  ApiRequest.adapt({ path: ['users'] }),
  DataType.ARRAY,
  DatabaseStorage.adapt({
    table: 'users',
    expiresIn: '1h'
  })
);
```

### StateStorageOptions

Persistent state configuration for StoreStateManagerService.

```typescript
export interface StateStorageOptionsInterface {
  store?: string;
  options?: SettingOptions;
  model?: (state: any) => any;
}

export class StateStorageOptions implements StateStorageOptionsInterface {

  constructor(
    public store?: string,
    public options?: SettingOptions,
    public model?: (state: any) => any
  ) {}

  static adapt(item?: any): StateStorageOptions {
    return new StateStorageOptions(
      item?.store ?? 'temp',
      item?.options ? SettingOptions.adapt(item.options) : SettingOptions.adapt(),
      item?.model
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `store` | `string` | `'temp'` | Storage key name for the state |
| `options` | `SettingOptions` | `SettingOptions.adapt()` | Storage settings (encryption, expiry, etc.) |
| `model` | `(state: any) => any` | `undefined` | Adapter function to transform stored state |

**Usage:**
```typescript
export class AppStateService extends StoreStateManagerService<AppState> {
  constructor() {
    super(StateStorageOptions.adapt({
      store: 'app-state',
      options: {
        storage: StorageType.GLOBAL,
        encrypted: true,
        expiresIn: '24h'
      },
      model: AppState.adapt,
      version: 1
    }));
  }
}
```

### StateOperationResult

Result of a state CRUD operation emitted by StoreStateManagerService.

```typescript
export interface StateOperationResultInterface {
  success: boolean;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  key?: string;
  value?: any;
  timestamp: number;
  error?: string;
}

export class StateOperationResult implements StateOperationResultInterface {
  constructor(
    public success: boolean = false,
    public operation: 'CREATE' | 'UPDATE' | 'DELETE' = 'UPDATE',
    public key?: string,
    public value?: any,
    public timestamp: number = Date.now(),
    public error?: string,
  ) {}

  static adapt(item?: any): StateOperationResult {
    return new StateOperationResult(
      item?.success ?? false,
      item?.operation || 'UPDATE',
      item?.key,
      item?.value,
      item?.timestamp || Date.now(),
      item?.error,
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `success` | `boolean` | `false` | Whether the operation succeeded |
| `operation` | `'CREATE' \| 'UPDATE' \| 'DELETE'` | `'UPDATE'` | Type of CRUD operation |
| `key` | `string` | `undefined` | Storage key that was affected |
| `value` | `any` | `undefined` | Value that was stored or retrieved |
| `timestamp` | `number` | `Date.now()` | Epoch timestamp of the operation |
| `error` | `string` | `undefined` | Error message if operation failed |

---

## WebSocket Models

### WSOptions

WebSocket connection configuration.

```typescript
export interface WSOptionsInterface {
    id: string,
    wsServer: string,
    jwtToken: string,
    permissions?: string[],
    channels?: string[],
    wsUpdateChannels?: string[],
    user?: any,
    retry?: RetryOptions
}

export class WSOptions implements WSOptionsInterface {

  constructor(
    public id: string = '',
    public wsServer: string = '',
    public jwtToken: string = '',
    public permissions?: string[],
    public channels?: string[],
    public wsUpdateChannels?: string[],
    public user?: any,
    public retry?: RetryOptions
  ) {}

  static adapt(item?: any): WSOptions {
    return new WSOptions(
      item?.id,
      item?.wsServer,
      item?.jwtToken,
      (item?.permissions) ? item.permissions.split(',').map((p: string) => p.trim()) : [],
      item?.channels,
      item?.wsUpdateChannels,
      item?.user,
      item?.retry
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `id` | `string` | `''` | Unique connection identifier |
| `wsServer` | `string` | `''` | WebSocket server URL |
| `jwtToken` | `string` | `''` | JWT authentication token |
| `permissions` | `string[]` | `[]` | Comma-separated permissions (parsed from string) |
| `channels` | `string[]` | `undefined` | Channels to subscribe to |
| `wsUpdateChannels` | `string[]` | `undefined` | Channels for receiving update messages |
| `user` | `any` | `undefined` | User information object |
| `retry` | `RetryOptions` | `undefined` | Retry configuration for reconnection |

**Usage:**
```typescript
const wsOptions = WSOptions.adapt({
  id: 'connection-1',
  wsServer: 'ws://localhost:8080',
  jwtToken: 'my-jwt-token',
  permissions: 'read,write',
  channels: ['notifications', 'updates']
});

wsManager.connect(wsOptions);
```

### StreamType

Enum for streaming response types.

```typescript
export enum StreamType {
  JSON = 'json',
  NDJSON = 'ndjson',
  AI_STREAMING = 'ai_streaming',
  EVENT_STREAM = 'event_stream',
  AUTO = 'auto'
}
```

| Value | Description |
|-------|-------------|
| `JSON` | Standard JSON response |
| `NDJSON` | Newline-delimited JSON streaming |
| `AI_STREAMING` | AI-specific streaming format (default) |
| `EVENT_STREAM` | Server-Sent Events format |
| `AUTO` | Auto-detect streaming format |

### ChannelType

Enum for channel prefixes.

```typescript
export enum ChannelType {
  STATE = 'SYS',           // System/state channel (CRUD operations)
  PUBLIC = 'PUB',          // Public messaging (chat/broadcast)
  NOTIFICATION = 'MES',    // Notification channel (persistent messages)
  CUSTOM = ''              // No prefix (raw channel name)
}
```

| Value | Prefix | Description |
|-------|--------|-------------|
| `STATE` | `SYS` | Private state sync channel |
| `PUBLIC` | `PUB` | Public messaging channel |
| `NOTIFICATION` | `MES` | Persistent notification channel |
| `CUSTOM` | *(none)* | Raw channel name with no prefix |

**Usage:**
```typescript
const privateChannel = createChannelName(ChannelType.STATE, 'user-123');
// Result: 'SYS-user-123'

const publicChannel = createChannelName(ChannelType.PUBLIC, 'general');
// Result: 'PUB-general'

const notificationChannel = createChannelName(ChannelType.NOTIFICATION, 'alerts');
// Result: 'MES-alerts'

const customChannel = createChannelName(ChannelType.CUSTOM, 'my-channel');
// Result: 'my-channel'
```

### ChannelMessage

WebSocket message structure received from the server.

```typescript
export interface ChannelMessageInterface {
    messageId?: number,
    channel?: string,
    isReplay?: boolean,
    sessionId: any,
    content: any,
    timestamp?: string,
}

export class ChannelMessage implements ChannelMessageInterface {

  constructor(
    public messageId?: number,
    public channel?: string,
    public isReplay?: boolean,
    public sessionId: any = null,
    public content: any = null,
    public timestamp?: string,
  ) {}

  static adapt(item?: any): ChannelMessage {
    return new ChannelMessage(
      item?.messageId,
      item?.channel,
      item?.isReplay,
      item?.sessionId || item?.id,  // Support both for backward compatibility
      item?.content,
      item?.timestamp,
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `messageId` | `number` | `undefined` | Sequential ID per channel |
| `channel` | `string` | `undefined` | Channel name |
| `isReplay` | `boolean` | `undefined` | Replay indicator for reconnected messages |
| `sessionId` | `any` | `null` | Session/user identifier (supports `id` for backward compat) |
| `content` | `any` | `null` | Message payload |
| `timestamp` | `string` | `undefined` | Message timestamp |

### ChannelMessageData

Channel data structure containing users list.

```typescript
export interface ChannelMessageInterface {
    channel: string,
    users: UserMessage[],
}

export class ChannelMessage implements ChannelMessageInterface {

  constructor(
    public channel: string,
    public users: UserMessage[] = [],
  ) {}

  static adapt(item?: any): ChannelMessage {
    return new ChannelMessage(
      item?.channel,
      (item?.users) ? item?.users.map((userItem: any) => UserMessage.adapt(userItem)) : [],
    )
  }
}
```

> **Note:** `ChannelMessageData` uses the same `ChannelMessageInterface` / `ChannelMessage` class name but with a different shape (channel + users). It is used for listing channel members.

### ChannelInfo

Channel metadata with subscription capability.

```typescript
export interface ChannelInfoInterface {
  name: string
  canSubscribe: boolean
}

export class ChannelInfo implements ChannelInfoInterface {

  constructor(
    public name = '',
    public canSubscribe = false,
  ) {}

  static adapt(item?: any): ChannelInfo {
    // Handle string input (backward compatibility with old server responses)
    if (typeof item === 'string') {
      return new ChannelInfo(item, true);  // Assume subscribable
    }

    // Handle object input (new server responses)
    // Default canSubscribe to true if not specified (backward compat)
    return new ChannelInfo(
      item?.name,
      item?.canSubscribe ?? true,
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `name` | `string` | `''` | Channel name |
| `canSubscribe` | `boolean` | `false` | Whether the channel allows subscription |

> **Note:** `adapt()` supports both string and object inputs for backward compatibility.

### StateMessage

Message type for private state synchronization over WebSocket.

```typescript
export interface StateMessageInterface {
  sessionId: { id: string; ldap?: string; name?: string; email?: string };
  content: any;
}

export class StateMessage implements StateMessageInterface {
  constructor(
    public sessionId: { id: string; ldap?: string; name?: string; email?: string } = { id: '' },
    public content: any = {}
  ) {}

  static adapt(item?: any): StateMessage {
    return new StateMessage(
      item?.sessionId,
      item?.content
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `sessionId` | `{ id: string; ldap?: string; name?: string; email?: string }` | `{ id: '' }` | User session identifier |
| `content` | `any` | `{}` | State data payload |

**Usage:**
```typescript
wsMessageService.sendStateMessage(['users', '123'], StateMessage.adapt({
  sessionId: { id: 'user-1', name: 'John' },
  content: { status: 'online' }
}));
```

### PublicMessage

Message type for public channel broadcasting over WebSocket.

```typescript
export interface PublicMessageInterface {
  sessionId: { id: string; ldap?: string; name?: string; email?: string };
  content: { message: string; [key: string]: any };
}

export class PublicMessage implements PublicMessageInterface {
  constructor(
    public sessionId: { id: string; ldap?: string; name?: string; email?: string } = { id: '' },
    public content: { message: string; [key: string]: any } = { message: '' }
  ) {}

  static adapt(item?: any): PublicMessage {
    return new PublicMessage(
      item?.sessionId,
      item?.content
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `sessionId` | `{ id: string; ldap?: string; name?: string; email?: string }` | `{ id: '' }` | User session identifier |
| `content` | `{ message: string; [key: string]: any }` | `{ message: '' }` | Message payload (must include `message` key) |

**Usage:**
```typescript
wsMessageService.sendPublicMessage('general', PublicMessage.adapt({
  sessionId: { id: 'user-1', name: 'John' },
  content: { message: 'Hello everyone!' }
}));
```

### NotificationMessage

Message type for persistent notification delivery over WebSocket.

```typescript
export interface NotificationMessageInterface {
  sessionId: { id: string; ldap?: string; name?: string; email?: string; color?: string };
  message: string;
  [key: string]: any;
}

export class NotificationMessage implements NotificationMessageInterface {
  sessionId: { id: string; ldap?: string; name?: string; email?: string; color?: string };
  message: string;
  [key: string]: any;

  constructor(
    sessionId: { id: string; ldap?: string; name?: string; email?: string; color?: string } = { id: '' },
    message: string = '',
    additionalProperties: any = {}
  ) {
    this.sessionId = sessionId;
    this.message = message;
    Object.assign(this, additionalProperties);
  }

  static adapt(item?: any): NotificationMessage {
    return new NotificationMessage(
      item?.sessionId,
      item?.message,
      item
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `sessionId` | `{ id: string; ldap?: string; name?: string; email?: string; color?: string }` | `{ id: '' }` | User session identifier with optional color |
| `message` | `string` | `''` | Notification message text |
| `[key: string]` | `any` | — | Additional dynamic properties spread onto the instance |

**Usage:**
```typescript
wsMessageService.sendNotification('alerts', NotificationMessage.adapt({
  sessionId: { id: 'system', name: 'Admin' },
  message: 'System maintenance at midnight',
  priority: 'high'
}));
```

### WSUser

WebSocket user information.

```typescript
export interface WSUserInterface {
    id: string,
    ldap?: string,
    name?: string,
    email?: string,
    [key: string]: any,
}

export class WSUser implements WSUserInterface {

  constructor(
    public id: string = '',
    public ldap: string = '',
    public name: string = '',
    public email: string = '',
  ) {}

  static adapt(item?: any): WSUser {
    const user = new WSUser(
      item?.id || item?.sessionId,  // Support both for backward compatibility
      item?.ldap,
      item?.name,
      item?.email,
    );
    // Copy any additional properties
    if (item) {
      Object.keys(item).forEach(key => {
        if (!['id', 'sessionId', 'ldap', 'name', 'email'].includes(key)) {
          (user as any)[key] = item[key];
        }
      });
    }
    return user;
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `id` | `string` | `''` | User identifier (supports `sessionId` for backward compat) |
| `ldap` | `string` | `''` | LDAP username |
| `name` | `string` | `''` | Display name |
| `email` | `string` | `''` | Email address |
| `[key: string]` | `any` | — | Additional dynamic properties copied from source |

> **Note:** `adapt()` supports both `id` and `sessionId` fields for backward compatibility, and copies any extra properties from the source object.

### CommunicationType

Enum for WebSocket message types.

```typescript
export enum CommunicationType {
  MESSAGE,
  ALERT,
  OTHER
}
```

| Value | Numeric | Description |
|-------|---------|-------------|
| `MESSAGE` | `0` | Standard message |
| `ALERT` | `1` | Alert/notification message |
| `OTHER` | `2` | Other message type |

---

## Storage Models

### StorageType

Enum for storage scope.

```typescript
export enum StorageType {
  GLOBAL,   // localStorage (numeric: 0)
  SESSION,  // sessionStorage (numeric: 1)
  DB        // IndexedDB (numeric: 2)
}
```

| Value | Numeric | Storage | Description |
|-------|---------|---------|-------------|
| `GLOBAL` | `0` | `localStorage` | Persistent browser storage |
| `SESSION` | `1` | `sessionStorage` | Session-scoped storage |
| `DB` | `2` | `IndexedDB` | Database storage |

### SettingOptions

Storage configuration options.

```typescript
export interface SettingOptionsInterface {
  storage?: StorageType;
  expires?: number;
  expiresIn?: string;
  encrypted?: boolean;
}

export class SettingOptions implements SettingOptionsInterface {

  constructor(
    public storage?: StorageType,
    public expires?: number,
    public expiresIn?: string,
    public encrypted?: boolean,
  ) {}

  static adapt(item?: any): SettingOptions {
    const storage = (typeof item?.storage !== 'undefined' && item?.storage !== null) ? Number(item.storage) : StorageType.GLOBAL;
    const expires = (typeof item?.expires !== 'undefined' && item?.expires !== null) ? Number(item.expires) : 0;
    const expiresIn = (typeof item?.expiresIn !== 'undefined' && item?.expiresIn !== null) ? item.expiresIn : '';
    const encrypted = (typeof item?.encrypted !== 'undefined' && item?.encrypted !== null) ? Boolean(item.encrypted) : false;

    return new SettingOptions(
      storage,
      expires,
      expiresIn,
      encrypted,
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `storage` | `StorageType` | `StorageType.GLOBAL` | Storage scope (`GLOBAL`, `SESSION`, or `DB`) |
| `expires` | `number` | `0` | Expiry timestamp (0 = no expiry) |
| `expiresIn` | `string` | `''` | Expiry duration string (e.g., `'7d'`, `'24h'`, `'10s'`) |
| `encrypted` | `boolean` | `false` | Whether data is encrypted in storage |

**Usage:**
```typescript
// Encrypted localStorage with 7-day expiration
SettingOptions.adapt({
  storage: StorageType.GLOBAL,
  encrypted: true,
  expiresIn: '7d'
});

// Unencrypted sessionStorage
SettingOptions.adapt({
  storage: StorageType.SESSION,
  encrypted: false
});
```

### StorageData

Internal storage data structure.

```typescript
export interface StorageDataInterface {
  id?: string;
  data?: any;
}

export class StorageData implements StorageDataInterface {

  constructor(
    public id?: string,
    public data?: any,
  ) {}

  static adapt(item?: any): StorageData {
    return new StorageData(
      (item?.id) ? item.id : crypto.randomUUID(),
      (item?.data) ? item.data : null
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `id` | `string` | `crypto.randomUUID()` | Unique identifier (auto-generated if not provided) |
| `data` | `any` | `null` | Stored data payload |

### StorageOption

Individual storage entry with metadata.

```typescript
export interface StorageOptionInterface {
  id?: string;
  name: string;
  data?: any;
  options?: SettingOptions;
}

export class StorageOption implements StorageOptionInterface {

  constructor(
    public id?: string,
    public name: string = 'untitled',
    public data?: any,
    public options?: SettingOptions,
  ) {}

  static adapt(item?: any): StorageOption {
    return new StorageOption(
      (item?.id) ? item.id : crypto.randomUUID(),
      (item?.name) ? item.name.toLowerCase() : 'untitled',
      item?.data,
      (item?.options) ? SettingOptions.adapt(item.options) : SettingOptions.adapt(),
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `id` | `string` | `crypto.randomUUID()` | Unique identifier (auto-generated if not provided) |
| `name` | `string` | `'untitled'` | Storage entry name (lowercased) |
| `data` | `any` | `undefined` | Stored data payload |
| `options` | `SettingOptions` | `SettingOptions.adapt()` | Storage settings for this entry |

### GlobalStoreOptions

Global storage configuration with encryption and store list.

```typescript
export interface GlobalStoreOptionsInterface {
  encryption?: boolean;
  expiresIn?: string;
  expires?: number;
  stores: StorageOption[]|null;
}

export class GlobalStoreOptions implements GlobalStoreOptionsInterface {

  constructor(
    public encryption = false,
    public expiresIn?: string,
    public expires?: number,
    public stores: StorageOption[]|null = [],
  ) {}

  static adapt(item?: any): GlobalStoreOptions {
    return new GlobalStoreOptions(
      (item?.encryption) ? item.encryption : false,
      (item?.expiresIn) ? item.expiresIn : '',
      (item?.expires) ? item.expires : 0,
      (item?.stores) ? item.stores.map((item: any) => StorageOption.adapt(item)) : []
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `encryption` | `boolean` | `false` | Whether encryption is enabled for all stores |
| `expiresIn` | `string` | `''` | Expiry duration string for all stores |
| `expires` | `number` | `0` | Expiry timestamp for all stores |
| `stores` | `StorageOption[] \| null` | `[]` | List of storage entries |

---

## Database Models

### TableSchemaDef

IndexedDB table schema definition.

```typescript
export interface TableSchemaDefInterface {
  table: string;
  schema: string;
}

export class TableSchemaDef {
  constructor(
    public table: string,
    public schema: string
  ) {}

  static adapt(item?: any): TableSchemaDef {
    return new TableSchemaDef(
      item?.table,
      item?.schema
    );
  }
}
```

**Usage:**
```typescript
const userTable = TableSchemaDef.adapt({
  table: 'users',
  schema: '++id, name, email, age, createdAt'
});

dbManager.createDatabaseTable(userTable).subscribe();
```

### Schema Examples

```typescript
// Simple auto-increment ID
'++id'

// Multiple indexes
'++id, name, email'

// Compound index
'++id, [category+status]'

// Multi-entry index
'++id, tags' // tags is an array

// Full schema example
'++id, name, email, &username, [firstName+lastName], tags'
```

---

## Retry & Error Models

### RetryOptions

Retry configuration for HTTP requests.

```typescript
export interface RetryOptionsInterface {
  times?: number;  // total request to be made including initial request
  delay?: number;  // seconds (<= 3 default 3 seconds)
}

export class RetryOptions implements RetryOptionsInterface {

  constructor(
    public times = 0,
    public delay = 3,
  ) {}

  static adapt(item?: any): RetryOptions {
    return new RetryOptions(
      item?.times,
      item?.delay
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `times` | `number` | `0` | Total number of requests to make (including initial; 0 = no retry) |
| `delay` | `number` | `3` | Delay between retries in seconds |

**Usage:**
```typescript
// Retry 3 times with 2 second delay
RetryOptions.adapt({ times: 3, delay: 2 });

// No retry
RetryOptions.adapt({ times: 0 });

// Default retry
RetryOptions.adapt(); // { times: 0, delay: 3 }
```

### ErrorDisplaySettings

Error display configuration for interceptors.

```typescript
export interface ErrorDisplaySettingsInterface {
  displayTime: number;
  position: string;
}

export class ErrorDisplaySettings implements ErrorDisplaySettingsInterface {

  constructor(
    public displayTime = 3 * 1000,
    public position = 'top'
  ) {}

  static adapt(item?: any): ErrorDisplaySettings {
    return new ErrorDisplaySettings(
      (item?.displayTime) ? item.displayTime * 1000 : 3 * 1000,
      item?.position,
    )
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `displayTime` | `number` | `3000` (3 seconds) | Duration to display error messages (in ms; input is in seconds, multiplied by 1000) |
| `position` | `string` | `'top'` | Position of error display on screen |

### ToastColors

Enum for toast notification colors (from `toast-message` library).

```typescript
export enum ToastColors {
  SUCCESS = '#006B31', // green
  ERROR = '#CC0000',   // red
  INFO = '#02559F',    // blue
  WARN = '#FFC20E',    // orange
  NOTIFY = '#080808',  // black
  GENERAL = '#f5f5f5', // light
}
```

| Value | Color | Hex | Description |
|-------|-------|-----|-------------|
| `SUCCESS` | Green | `#006B31` | Success message toast |
| `ERROR` | Red | `#CC0000` | Error message toast |
| `INFO` | Blue | `#02559F` | Informational toast |
| `WARN` | Orange | `#FFC20E` | Warning toast |
| `NOTIFY` | Black | `#080808` | Notification toast |
| `GENERAL` | Light gray | `#f5f5f5` | General/default toast |

**Usage:**
```typescript
import { ToastColors, ToastDisplay } from 'toast-message';

toastService.show(ToastDisplay.adapt({
  message: 'Operation succeeded',
  color: ToastColors.SUCCESS
}));
```

---

## Utility Models

### ObjectMerger

Deep merge configuration.

```typescript
export interface MergeOptions {
  clone?: boolean;
  mergeArrays?: boolean;
  customMerge?: (key: string, target: any, source: any) => any;
}
```

**Usage:**
```typescript
const merged = objectMerger.deepMerge(obj1, obj2, {
  clone: true,
  mergeArrays: false
});
```

### HeadersConfig

Header configuration.

```typescript
export interface HeadersConfig {
  'Content-Type'?: string;
  'Accept-Language'?: string;
  'Current-Date'?: string;
  'Authorization'?: string;
  [key: string]: string | undefined;
}
```

---

## Model Adapters Pattern

All models use the `adapt()` pattern for safe transformation:

```typescript
// Basic adaptation
const user = User.adapt(apiResponse);

// With nested objects
const order = Order.adapt({
  ...data,
  customer: Customer.adapt(data.customer),
  items: data.items.map(item => OrderItem.adapt(item))
});

// With defaults
const config = ConfigOptions.adapt(userProvided || {});

// Array adaptation
const users = response.users.map(u => User.adapt(u));
```

### Adapter Functions

Adapters can be passed to HTTP requests:

```typescript
const request = ApiRequest.adapt({
  path: ['users'],
  adapter: User.adapt  // Transform response
});

httpManager.getRequest(request).subscribe();
// data$ will emit User[] instead of raw JSON
```

### Custom Adapters

Create adapters for your models:

```typescript
export interface ProductInterface {
  id: number;
  name: string;
  price: number;
  category: Category;
}

export class Product implements ProductInterface {
  constructor(
    public id: number = 0,
    public name: string = '',
    public price: number = 0,
    public category: Category
  ) {}

  static adapt(item?: any): Product {
    return new Product(
      item?.id,
      item?.name,
      item?.price,
      item?.category ? Category.adapt(item.category) : Category.adapt()
    );
  }
}
```

---

## Batch Request Models

### BatchOptions

Configuration for batch request execution.

```typescript
export interface BatchOptionsInterface {
  mode?: 'sequential' | 'parallel';
  stopOnError?: boolean;
  concurrency?: number;
  ignoreErrors?: boolean;
  logErrors?: boolean;
  displaySuccess?: boolean;
  displayError?: boolean;
}

export class BatchOptions implements BatchOptionsInterface {
  constructor(
    public mode: 'sequential' | 'parallel' = 'sequential',
    public stopOnError: boolean = false,
    public concurrency: number = 3,
    public ignoreErrors: boolean = false,
    public logErrors: boolean = true,
    public displaySuccess?: boolean,
    public displayError?: boolean,
  ) {}

  static adapt(item?: any): BatchOptions {
    return new BatchOptions(
      item?.mode ?? 'sequential',
      item?.stopOnError ?? false,
      item?.concurrency ?? 3,
      item?.ignoreErrors ?? false,
      item?.logErrors !== false,
      item?.displaySuccess ?? false,
      item?.displayError ?? false,
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `mode` | `'sequential' \| 'parallel'` | `'sequential'` | Execution mode for batch requests |
| `stopOnError` | `boolean` | `false` | Stop batch execution on first error |
| `concurrency` | `number` | `3` | Max parallel requests (parallel mode only) |
| `ignoreErrors` | `boolean` | `false` | Continue batch execution regardless of errors |
| `logErrors` | `boolean` | `true` | Log errors to console during batch execution |
| `displaySuccess` | `boolean` | `false` | Show success toast for each completed request |
| `displayError` | `boolean` | `false` | Show error toast for each failed request |

### BatchProgress

Progress tracking for batch operations.

```typescript
export interface BatchProgress {
  total: number;
  pending: number;
  completed: number;
  failed: number;
  percent: number;
}
```

**Properties:**

| Property | Type | Description |
|----------|------|-------------|
| `total` | `number` | Total number of requests in the batch |
| `pending` | `number` | Number of requests still pending |
| `completed` | `number` | Number of successfully completed requests |
| `failed` | `number` | Number of failed requests |
| `percent` | `number` | Completion percentage (0–100) |

> **Note:** `BatchProgress` is an interface only (no class). Use the `calculateBatchProgress()` utility function to compute progress from an array of `BatchRequestState` items.

### BatchRequestState

Per-request state within a batch operation. This is a discriminated union type.

```typescript
export type BatchRequestState<T> = 
  | BatchPendingState
  | BatchSuccessState<T>
  | BatchErrorState;

export interface BatchPendingState {
  index: number;
  request: any;
  isPending: true;
  data?: undefined;
  error?: undefined;
}

export interface BatchSuccessState<T> {
  index: number;
  request: any;
  isPending: false;
  data: T;
  error?: undefined;
}

export interface BatchErrorState {
  index: number;
  request: any;
  isPending: false;
  data?: undefined;
  error: any;
}
```

**Type guard functions:**

```typescript
isPendingState<T>(state: BatchRequestState<T>): state is BatchPendingState
isSuccessState<T>(state: BatchRequestState<T>): state is BatchSuccessState<T>
isErrorState<T>(state: BatchRequestState<T>): state is BatchErrorState
```

**BatchPendingState properties:**

| Property | Type | Description |
|----------|------|-------------|
| `index` | `number` | Position in the batch array |
| `request` | `any` | Original request configuration |
| `isPending` | `true` | Discriminator — always `true` for pending state |
| `data` | `undefined` | No data available yet |
| `error` | `undefined` | No error available yet |

**BatchSuccessState properties:**

| Property | Type | Description |
|----------|------|-------------|
| `index` | `number` | Position in the batch array |
| `request` | `any` | Original request configuration |
| `isPending` | `false` | Discriminator — always `false` for completed state |
| `data` | `T` | Successful response data |
| `error` | `undefined` | No error for success state |

**BatchErrorState properties:**

| Property | Type | Description |
|----------|------|-------------|
| `index` | `number` | Position in the batch array |
| `request` | `any` | Original request configuration |
| `isPending` | `false` | Discriminator — always `false` for completed state |
| `data` | `undefined` | No data for error state |
| `error` | `any` | Error details |

### BatchResult

Result of a single request within a batch.

```typescript
export interface BatchResultInterface<T = any> {
  request: any;
  success: boolean;
  data?: T;
  error?: any;
  index: number;
  timestamp: number;
}

export class BatchResult<T = any> implements BatchResultInterface<T> {
  constructor(
    public request: any,
    public success: boolean,
    public data?: T,
    public error?: any,
    public index: number = 0,
    public timestamp: number = Date.now(),
  ) {}

  static adapt<T>(item?: any): BatchResult<T> {
    return new BatchResult<T>(
      item?.request,
      item?.success ?? false,
      item?.data,
      item?.error,
      item?.index ?? 0,
      item?.timestamp ?? Date.now(),
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `request` | `any` | — | Original request configuration |
| `success` | `boolean` | `false` | Whether the request succeeded |
| `data` | `T` | `undefined` | Response data (if successful) |
| `error` | `any` | `undefined` | Error details (if failed) |
| `index` | `number` | `0` | Position in the batch array |
| `timestamp` | `number` | `Date.now()` | Epoch timestamp when result was created |

---

## Upload Models

### UploadValidationErrorModel

Error returned when upload validation fails.

```typescript
export interface InvalidFileInfoInterface {
  fileName: string;
  fileSize: number;
  fileType: string;
  errors: string[];
}

export class InvalidFileInfoModel implements InvalidFileInfoInterface {
  constructor(
    public fileName: string = '',
    public fileSize: number = 0,
    public fileType: string = '',
    public errors: string[] = []
  ) {}

  static adapt(item?: any): InvalidFileInfoModel {
    return new InvalidFileInfoModel(
      item?.fileName,
      item?.fileSize,
      item?.fileType,
      Array.isArray(item?.errors) ? item.errors : []
    );
  }
}

export interface UploadValidationErrorInterface {
  invalidFiles: InvalidFileInfoModel[];
  validFilesCount: number;
  totalFilesCount: number;
}

export class UploadValidationErrorModel implements UploadValidationErrorInterface {
  constructor(
    public invalidFiles: InvalidFileInfoModel[] = [],
    public validFilesCount: number = 0,
    public totalFilesCount: number = 0
  ) {}

  static adapt(item?: any): UploadValidationErrorModel {
    return new UploadValidationErrorModel(
      Array.isArray(item?.invalidFiles) ? item.invalidFiles.map((f: any) => InvalidFileInfoModel.adapt(f)) : [],
      item?.validFilesCount,
      item?.totalFilesCount
    );
  }
}
```

**InvalidFileInfoModel properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `fileName` | `string` | `''` | Name of the invalid file |
| `fileSize` | `number` | `0` | Size of the file in bytes |
| `fileType` | `string` | `''` | MIME type of the file |
| `errors` | `string[]` | `[]` | List of validation error messages for this file |

**UploadValidationErrorModel properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `invalidFiles` | `InvalidFileInfoModel[]` | `[]` | List of files that failed validation |
| `validFilesCount` | `number` | `0` | Number of files that passed validation |
| `totalFilesCount` | `number` | `0` | Total number of files submitted for upload |

---

## Query Parameter Tracking Models

### QueryParamsTrackerOptions

Options for the query parameter tracking system.

```typescript
export interface QueryParamsTrackerOptionsInterface {
  mode?: 'exact' | 'variation';
  watchParams?: string[];
  watchExpiresAt?: string | number;
  watchParamsExpire?: string | number;
}

export class QueryParamsTrackerOptionsModel implements QueryParamsTrackerOptionsInterface {
  constructor(
    public mode?: 'exact' | 'variation',
    public watchParams?: string[],
    public watchExpiresAt?: string | number,
    public watchParamsExpire?: string | number
  ) {}

  static adapt(item?: any): QueryParamsTrackerOptionsModel {
    return new QueryParamsTrackerOptionsModel(
      item?.mode,
      Array.isArray(item?.watchParams) ? item.watchParams : [],
      item?.watchExpiresAt,
      item?.watchParamsExpire
    );
  }
}
```

**Properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `mode` | `'exact' \| 'variation'` | `undefined` | Tracking mode: `exact` matches full query hash, `variation` watches individual param values |
| `watchParams` | `string[]` | `[]` | Specific query parameter keys to watch for changes |
| `watchExpiresAt` | `string \| number` | `undefined` | Epoch timestamp or duration string when tracked values expire |
| `watchParamsExpire` | `string \| number` | `undefined` | Alternative expiry duration for watched params (e.g., `'10s'`, `'5mn'`) |

### NormalizedRequestOptions

Internal normalized representation of request options.

```typescript
export type QueryValue = string;
export type NormalizedQueryParams = Record<string, QueryValue>;

export interface NormalizedRequestOptionsInterface {
  pathKey: string;
  query: NormalizedQueryParams;
  hasQuery: boolean;
}
```

### PathTrackerState

Per-path tracking state for consumed query values.

```typescript
export interface PathTrackerStateInterface {
  watchExpiresAt?: number;
  consumedValuesByKey: Record<string, QueryValue[]>;
}
```

### QueryTrackerState

Top-level state for the query parameter tracking system.

```typescript
export interface QueryTrackerStateInterface {
  paths: Record<string, PathTrackerStateInterface>;
}
```

---

## Operation Models

### OperationResultModel

Result of a CRUD operation emitted after state changes.

```typescript
export interface OperationResultInterface {
  success: boolean;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
}

export class OperationResultModel implements OperationResultInterface {
  constructor(
    public success: boolean = false,
    public operation: 'CREATE' | 'UPDATE' | 'DELETE' = 'UPDATE',
  ) {}

  static adapt(item?: any): OperationResultModel {
    return new OperationResultModel(
      item?.success ?? false,
      item?.operation || 'UPDATE',
    );
  }
}
```

---

## Related Documentation

- [`Complete API Reference`](COMPLETE_API_REFERENCE.md) - Full API with methods
- [`HTTP Manager`](HTTP_MANAGER_README.md) - HTTP service usage
- [`State Manager`](HTTP_STATE_MANAGER_README.md) - State management
- [`Architecture`](ARCHITECTURE.md) - System architecture
