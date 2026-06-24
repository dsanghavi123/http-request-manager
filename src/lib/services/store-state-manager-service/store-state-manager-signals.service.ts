import { Injectable, inject, WritableSignal, signal, computed, effect, Injector } from '@angular/core';

import { LocalStorageSignalsManagerService } from '../local-storage-manager-service/local-storage-signals-manager.service';
import { StateStorageOptions } from './models/state-storage-options.model';
import { StateOperationResult } from './models/state-operation-result.model';
import { SettingOptions } from '../local-storage-manager-service';

export interface StateStoreManagerData<T> {}

@Injectable({
  providedIn: 'root'
})
export class StoreStateManagerSignalsService<T extends object = StateStoreManagerData<any>> {

  private localStorageManagerService = inject(LocalStorageSignalsManagerService);
  private injector = inject(Injector);
  private state = signal<T | null>(null);
  private isRestoring = false;
  private settings: StateStorageOptions | null = null;

  private operationResultSignal = signal<StateOperationResult | null>(null)
  readonly operationResult = this.operationResultSignal.asReadonly();

  // Public readonly signals for consumers
  readonly data = this.state.asReadonly();

  // Computed signal for transformed data
  readonly transformedData = computed(() => {
    const s = this.state();
    if (!s || !this.settings?.model) return s;
    return this.settings.model(s);
  });

  constructor() {
  }

  init(options: StateStorageOptions) {
    if (this.settings !== null) return;
    this.settings = options;
    const storeName = options.store ?? 'temp';

    // Create store in localStorage
    this.localStorageManagerService.createStore({
      name: storeName,
      data: options.model ? options.model({}) : {},
      options: options.options ?? SettingOptions.adapt(),
    });

    // Set initial state
    const initialState = (options.model ? options.model({}) : {}) as T;
    this.state.set(initialState);

    // Auto-sync when localStorage data changes
    effect(() => {
      const storeData = this.localStorageManagerService.store(storeName)();
      if (storeData && !this.isRestoring) {
        this.state.set(storeData as T);
      }
    }, { injector: this.injector });
  }

  restoreState() {
    if (!this.settings) return;
    const storeName = this.settings.store ?? 'temp';
    const storeData = this.localStorageManagerService.store(storeName)();
    if (storeData) {
      this.updateData(storeData as Partial<T>);
    }
  }

  updateState(state: Partial<T>) {
    if (this.isRestoring || !this.settings) return;
    const storeName = this.settings.store ?? 'temp';

    this.state.update(current => ({
      ...current!,
      ...state
    } as T));

    // Auto-persist to localStorage
    this.localStorageManagerService.updateStore({
      name: storeName,
      data: this.state()
    });
  }

  updateData(data: Partial<T>) {
    const key = Object.keys(data)[0];
    const currentState = this.state();

    if (!currentState || !key) {
      return;
    }

    const newState = { ...currentState, [key]: data[key as keyof T] } as T;
    this.state.set(newState);
    this.updateState(newState);
  }

  createRecord(key: string, value: any) {
    try {
      this.updateData({ [key]: value } as Partial<T>)
      this.operationResultSignal.set(StateOperationResult.adapt({
        success: true,
        operation: 'CREATE',
        key,
        value,
      }))
    } catch (error: any) {
      this.operationResultSignal.set(StateOperationResult.adapt({
        success: false,
        operation: 'CREATE',
        key,
        error: error?.message || 'Create failed',
      }))
    }
  }

  updateRecord(key: string, value: any) {
    try {
      this.updateData({ [key]: value } as Partial<T>)
      this.operationResultSignal.set(StateOperationResult.adapt({
        success: true,
        operation: 'UPDATE',
        key,
        value,
      }))
    } catch (error: any) {
      this.operationResultSignal.set(StateOperationResult.adapt({
        success: false,
        operation: 'UPDATE',
        key,
        error: error?.message || 'Update failed',
      }))
    }
  }

  deleteRecord(key: string) {
    try {
      const currentState = this.state();
      if (currentState && key in currentState) {
        const { [key]: removed, ...rest } = currentState as any
        this.state.set(rest as T)
        this.updateState(rest as Partial<T>)
      }
      this.operationResultSignal.set(StateOperationResult.adapt({
        success: true,
        operation: 'DELETE',
        key,
      }))
    } catch (error: any) {
      this.operationResultSignal.set(StateOperationResult.adapt({
        success: false,
        operation: 'DELETE',
        key,
        error: error?.message || 'Delete failed',
      }))
    }
  }

  resetState() {
    if (!this.settings) return;
    const storeName = this.settings.store ?? 'temp';
    const initialState = (this.settings.model ? this.settings.model({}) : {}) as T;
    this.state.set(initialState);
    this.localStorageManagerService.updateStore({
      name: storeName,
      data: initialState
    });
  }
}
