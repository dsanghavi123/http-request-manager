import { LocalStorageManagerService } from '../local-storage-manager-service/local-storage-manager.service';
import { inject, Injectable } from '@angular/core';
import { ComponentStore } from '@ngrx/component-store';
import { StateStorageOptions } from './models/state-storage-options.model';
import { StateOperationResult } from './models/state-operation-result.model';
import { BehaviorSubject, Observable, Subscription, take } from 'rxjs';

export interface StateStoreManagerData<T> {}

@Injectable({
  providedIn: 'root'
})
export class StoreStateManagerService<T extends object = StateStoreManagerData<any>> extends ComponentStore<T> {

  localStorageManagerService = inject(LocalStorageManagerService)

  subscriptions = new Subscription
  settings: any = null

  private isRestoring = false

  private operationResult = new BehaviorSubject<StateOperationResult | null>(null)
  operationResult$: Observable<StateOperationResult | null> = this.operationResult.asObservable()

  constructor(
    private options: StateStorageOptions = StateStorageOptions.adapt()
  ) {
    super(StoreStateManagerService.init(options))
    this.init(options)
  }

  private static init(options: StateStorageOptions): any {

    const model = options?.model
    return (model) ? (model as () => any)() : {}

  }

  init(options?: StateStorageOptions) {

    this.settings = options

    this.localStorageManagerService.createStore({
      name: this.settings?.store,
      data: this.settings?.model(),
      options: this.settings?.options,
    })

    this.localStorageManagerService.store$(this.settings?.store)
    .subscribe(data => this.setState(data))

  }

  restoreState(): Subscription {

    return this.localStorageManagerService.store$(this.settings?.store)
    .pipe(take(1))
    .subscribe(data => {
      this.updateData(data)
    })

  }

  updateState(state: any) {
    if(this.isRestoring) return
    this.localStorageManagerService.updateStore({
      name: this.settings?.store,
      data: state
    })

  }

  // Selectors
  readonly data$ = this.select((state: any) => {
    const model = this.options.model;
    return (typeof model === 'function' && !model.prototype) ? model(state) : state
  });

  // Updaters
  readonly updateData = this.updater((state, data: any) => {

    const key = Object.keys(data)[0]
    const hasKey = Object.keys(state).includes(key)

    if (!hasKey) return state
    const newState = { ...state, [key]: data[key] }
    this.updateState(newState)
    return { ...state, ...newState }

  })

  createRecord(key: string, value: any) {
    try {
      this.updateData({ [key]: value })
      this.operationResult.next(StateOperationResult.adapt({
        success: true,
        operation: 'CREATE',
        key,
        value,
      }))
    } catch (error: any) {
      this.operationResult.next(StateOperationResult.adapt({
        success: false,
        operation: 'CREATE',
        key,
        error: error?.message || 'Create failed',
      }))
    }
  }

  updateRecord(key: string, value: any) {
    try {
      this.updateData({ [key]: value })
      this.operationResult.next(StateOperationResult.adapt({
        success: true,
        operation: 'UPDATE',
        key,
        value,
      }))
    } catch (error: any) {
      this.operationResult.next(StateOperationResult.adapt({
        success: false,
        operation: 'UPDATE',
        key,
        error: error?.message || 'Update failed',
      }))
    }
  }

  deleteRecord(key: string) {
    try {
      const currentState = this.get()
      if (currentState && key in currentState) {
        const { [key]: removed, ...rest } = currentState as any
        this.setState(rest as T)
        this.updateState(rest)
      }
      this.operationResult.next(StateOperationResult.adapt({
        success: true,
        operation: 'DELETE',
        key,
      }))
    } catch (error: any) {
      this.operationResult.next(StateOperationResult.adapt({
        success: false,
        operation: 'DELETE',
        key,
        error: error?.message || 'Delete failed',
      }))
    }
  }

}
