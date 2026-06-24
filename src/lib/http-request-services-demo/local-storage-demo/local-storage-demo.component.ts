import { Component, Inject, inject, OnInit, ViewEncapsulation } from '@angular/core';
import { LocalStorageManagerService, SettingOptions, StorageOption, StorageType } from '../../services/local-storage-manager-service';
import { FormBuilder, Validators } from '@angular/forms';
import { BehaviorSubject, EMPTY, Observable, of } from 'rxjs';
import { ConfigOptions } from '../../models/config-options.model';
import { LocalStorageOptions } from '../../models/config-local-storage-options.model';
import { UtilsService } from '../../services/utils/utils.service';
import { switchMap, tap, map } from 'rxjs/operators';
import { CONFIG_SETTINGS_TOKEN } from '../../models/config-token.model';

@Component({
    selector: 'app-local-storage-demo',
    templateUrl: './local-storage-demo.component.html',
    styleUrls: ['./local-storage-demo.component.scss'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class LocalStorageDemoComponent implements OnInit {

  fb = inject(FormBuilder)
  utils = inject(UtilsService)

  type$ = new BehaviorSubject(StorageType.GLOBAL)
  get type() {
    return (this.typeControl.value) ? +this.typeControl.value : 0
  }

  typeControl = this.fb.control(StorageType.GLOBAL.toString())

  localStorageManagerService = inject(LocalStorageManagerService)

  settings$: Observable<any> = this.localStorageManagerService.settings$

  setting$ = (store: string) => this.localStorageManagerService.setting$(store)

  storageForm = this.fb.group({
    store: this.fb.control<string|null>(null),
    type: 'local',
    settingType: 'local',
    encrypted: false,
    data: this.fb.control<string>('', Validators.required),
  })

  newStoreForm = this.fb.group({
    name: this.fb.control<string|null>(null, Validators.required),
    storage: 'local',
    encrypted: false,
    data: this.fb.control<string>('', Validators.required),
    expiresIn: this.fb.control('0')
  })

  store$?: Observable<any>

  storeData$ = this.storageForm.get('store')?.valueChanges
  .pipe(
    switchMap((data: any) => {
      return data
        ? this.localStorageManagerService.store$(data.name)
        : of('')
    }),
    tap(data => {
      this.storageForm.get('data')?.patchValue(data, { emitEvent: false })
    })
  )

  expiresIn = (epoch: number) => this.utils.expiresIn(epoch)

  get isValid() {
    return this.newStoreForm.valid
  }

  get isValidData() {
    return this.storageForm.valid
  }

  isValidJSON = (str: string) => {
    try {
      JSON.parse(str)
      return true
    } catch (e) {
      return false
    }
  }

  displayedColumns: string[] = ['name', 'id', 'encrypted', 'expires', "option"];

  filterData = (values: SettingOptions[]) => {
    if(!values) return []
    return values.filter((item: any) => item.options.storage === +this.type)
  }

  data$?: Observable<any>

  store: any

  create = false

  storeProps?: LocalStorageOptions
  options?: SettingOptions

  constructor(@Inject(CONFIG_SETTINGS_TOKEN) private configOptions?: ConfigOptions) { }

  ngOnInit() {

    this.storeProps = this.configOptions?.LocalStorageOptions
    this.options = this.storeProps?.options

    if(this.options?.storage) {
      this.typeControl.patchValue(this.options.storage.toString())
      this.typeControl.disable()
    } else {
      this.typeControl.enable()
    }

    if(this.options?.expiresIn) {
      this.newStoreForm.get('expiresIn')?.patchValue(this.options.expiresIn)
      this.newStoreForm.get('expiresIn')?.disable()
    } else {
      this.newStoreForm.get('expiresIn')?.enable()
    }

    if(this.options?.encrypted) {
      this.newStoreForm.get('encrypted')?.patchValue(this.options.encrypted)
      this.newStoreForm.get('encrypted')?.disable()
    } else {
      this.newStoreForm.get('encrypted')?.enable()
    }

  }

  onCreateStore() {

    if(!this.isValid) return

    const store = this.newStoreForm.value
    if(!store.name || store.name === '') return

    const options = { storage: this.type, encrypted: store.encrypted, expiresIn: store.expiresIn }

    this.localStorageManagerService.createStore({
      name: store.name,
      data: store.data,
      options: SettingOptions.adapt(options)
    })

    this.newStoreForm.reset()
    this.create = false
  }

  onUpdateStore(store: any) {

    if(!this.storageForm.valid) return

    const storeData = this.storageForm.value

    const data = JSON.parse(storeData.data || '')

    const type = (storeData.type === 'local') ? StorageType.GLOBAL : StorageType.SESSION

    this.localStorageManagerService.updateStore({
      name: store.name,
      data
    })

  }

  onSelectedRow(store: any) {
    this.store = store
    this.data$ = this.localStorageManagerService.store$(store.name).pipe(map(item => JSON.stringify(item)))
    this.create = false
  }

  onCreate() {
    this.onCancel()
    this.create = true
  }

  onDelete(store: StorageOption) {

    this.localStorageManagerService.deleteStore({
      name: store.name,
    })

    this.onCancel()
  }

  onCancel() {
    this.data$ = EMPTY
    this.store = null
    this.create = false
  }

  onUpdate(store: StorageOption, data: any) {

    this.localStorageManagerService.updateStore({
      name: store.name,
      data: JSON.parse(data)
    })

    this.onCancel()

  }

  onReset() {
    this.localStorageManagerService.resetStore()
  }

}
