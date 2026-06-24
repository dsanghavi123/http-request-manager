# Local Storage Signals Manager Service

The `LocalStorageSignalsManagerService` provides signal-based local and session storage management with encryption, expiration, and automatic persistence for Angular 19+ applications.

## Overview

This service is the signal-based alternative to `LocalStorageManagerService`. The public API is **store-based**: you create named stores, read them through computed signals, and update them by replacing store data. It does **not** expose a per-key `signal()` / `setSignal()` helper API.

### Key Features

- Signal-first selectors via `store(name)`, `stores`, `setting(name)`, and `settings`
- Automatic persistence to `localStorage` or `sessionStorage`
- Optional encryption for sensitive store data
- Expiration support with automatic cleanup
- Compatible with store-oriented app state such as preferences, sessions, and carts

## Installation

```typescript
import { HttpRequestManagerModule } from 'http-request-manager';

@NgModule({
  imports: [
    HttpRequestManagerModule.forRoot({
      LocalStorageOptions: {
        storageName: 'my-app-data',
        storageSettingsName: 'my-app-settings',
        options: {
          encrypted: false,
          expiresIn: '7d'
        }
      }
    })
  ]
})
export class AppModule {}
```

## Dependencies

| Package | Purpose |
|---------|----------|
| Angular 19+ signals | Signal-based reactive state management primitives |

## Basic Usage

### Preferences Store Example

```typescript
import { Component, computed, inject } from '@angular/core';
import {
  LocalStorageSignalsManagerService,
  StorageType
} from 'http-request-manager';

interface PreferencesState {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  notifications: boolean;
  lastUpdated: string;
}

const defaultPreferences = (): PreferencesState => ({
  theme: 'light',
  language: 'en',
  notifications: true,
  lastUpdated: new Date().toISOString()
});

@Component({
  selector: 'app-user-preferences',
  template: `
    <div>
      <p>Theme: {{ theme() }}</p>
      <p>Language: {{ language() }}</p>
      <p>Notifications: {{ notifications() ? 'On' : 'Off' }}</p>
      <button (click)="setTheme('dark')">Dark</button>
      <button (click)="setTheme('light')">Light</button>
    </div>
  `
})
export class UserPreferencesComponent {
  private storage = inject(LocalStorageSignalsManagerService);
  private readonly storeName = 'user-preferences';

  preferencesStore = this.storage.store(this.storeName);

  preferences = computed(
    () => this.preferencesStore() ?? defaultPreferences()
  );

  theme = computed(() => this.preferences().theme);
  language = computed(() => this.preferences().language);
  notifications = computed(() => this.preferences().notifications);

  constructor() {
    if (!this.storage.storeExists(this.storeName)()) {
      this.storage.createStore({
        name: this.storeName,
        data: defaultPreferences(),
        options: {
          storage: StorageType.GLOBAL,
          encrypted: false,
          expiresIn: '30d'
        }
      });
    }
  }

  setTheme(theme: PreferencesState['theme']) {
    const current = this.preferences();

    this.storage.updateStore({
      name: this.storeName,
      data: {
        ...current,
        theme,
        lastUpdated: new Date().toISOString()
      }
    });
  }
}
```

## API Reference

### Store Mutators

#### `createStore(store: { name: string; data: any; options: SettingOptions })`

Creates a new named store if one does not already exist.

```typescript
storage.createStore({
  name: 'user-settings',
  data: { theme: 'light', language: 'en' },
  options: {
    storage: StorageType.GLOBAL,
    encrypted: false,
    expiresIn: '30d'
  }
});
```

#### `setStore(store: { id: string; name: string; data: any; options: SettingOptions })`

Low-level setter for replacing a store entry using an explicit store id.

```typescript
storage.setStore({
  id: 'abc123',
  name: 'user-settings',
  data: { theme: 'dark', language: 'fr' },
  options: { storage: StorageType.GLOBAL }
});
```

#### `updateStore(store: { name: string; data: any })`

Replaces the stored data for an existing named store.

```typescript
storage.updateStore({
  name: 'user-settings',
  data: {
    theme: 'dark',
    language: 'fr'
  }
});
```

#### `deleteStore(store: { name: string })`

Removes a named store.

```typescript
storage.deleteStore({ name: 'user-settings' });
```

#### `resetStore()`

Clears all managed stores and settings.

```typescript
storage.resetStore();
```

### Computed Selectors

#### `stores`

Returns all store settings as a computed signal.

```typescript
allStores = this.storage.stores;
allStores();
```

#### `store(name: string)`

Returns a computed signal for the named store's data.

```typescript
userSettings = this.storage.store('user-settings');
userSettings();
```

#### `settings`

Returns all store settings as a computed signal.

```typescript
settings = this.storage.settings;
settings();
```

#### `setting(name: string)`

Returns a computed signal for one store setting definition.

```typescript
setting = this.storage.setting('user-settings');
setting();
```

#### `storeExists(name: string)`

Returns a computed signal indicating whether a named store exists.

```typescript
exists = this.storage.storeExists('user-settings');
exists();
```

## Storage Options

### `SettingOptions`

```typescript
interface SettingOptions {
  storage?: StorageType;
  encrypted?: boolean;
  expiresIn?: string;
  expires?: number;
}
```

### `StorageType`

```typescript
enum StorageType {
  GLOBAL = 'global',
  SESSION = 'session'
}
```

## Common Patterns

### Session Store

```typescript
storage.createStore({
  name: 'session',
  data: {
    token: 'abc123',
    userId: 'u-1'
  },
  options: {
    storage: StorageType.SESSION,
    encrypted: true,
    expiresIn: '24h'
  }
});
```

### Cart Store

```typescript
const cartStore = storage.store('cart');

storage.createStore({
  name: 'cart',
  data: [],
  options: {
    storage: StorageType.GLOBAL,
    encrypted: false
  }
});

const cartItems = computed(() => cartStore() ?? []);

function addItem(item: any) {
  storage.updateStore({
    name: 'cart',
    data: [...cartItems(), item]
  });
}
```

## Migration from the Observable Version

### Before

```typescript
private storage = inject(LocalStorageManagerService);

preferences$ = this.storage.store$('user-preferences');

savePreferences(data: any) {
  this.storage.updateStore({
    name: 'user-preferences',
    data
  });
}
```

### After

```typescript
private storage = inject(LocalStorageSignalsManagerService);

preferencesStore = this.storage.store('user-preferences');
preferences = computed(() => this.preferencesStore() ?? {});

savePreferences(data: any) {
  this.storage.updateStore({
    name: 'user-preferences',
    data
  });
}
```

## Notes

- The service restores persisted state during its own initialization. You do not need to call `retrieveState()` from consuming components.
- Use `updateStore()` when you want to replace a store's current payload with merged application state.
- Use encryption for tokens, session payloads, and sensitive user data.

## Related Documentation

- [Signal Services Index](./SIGNAL_SERVICES_README.md)
- [Non-Signal Local Storage](./LOCAL_STORAGE_README.md)
- [Encryption Guide](./ENCRYPTION_README.md)
- [Store State Signals](./STORE_STATE_SIGNALS_README.md)
