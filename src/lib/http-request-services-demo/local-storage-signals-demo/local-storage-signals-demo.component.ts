import { Component, Inject, inject, OnInit, ViewEncapsulation, effect, signal, computed } from '@angular/core';
import { LocalStorageSignalsManagerService, SettingOptions, StorageOption, StorageType } from '../../services/local-storage-manager-service';
import { FormBuilder, Validators } from '@angular/forms';
import { ConfigOptions } from '../../models/config-options.model';
import { LocalStorageOptions } from '../../models/config-local-storage-options.model';
import { UtilsService } from '../../services/utils/utils.service';
import { CONFIG_SETTINGS_TOKEN } from '../../models/config-token.model';

@Component({
    selector: 'app-local-storage-signals-demo',
    templateUrl: './local-storage-signals-demo.component.html',
    styleUrls: ['./local-storage-signals-demo.component.scss'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class LocalStorageSignalsDemoComponent implements OnInit {

  fb = inject(FormBuilder)
  utils = inject(UtilsService)

  // store type is driven by the form control
  get type() {
    return (this.typeControl.value) ? +this.typeControl.value : 0;
  }

  typeControl = this.fb.control(StorageType.GLOBAL.toString())

  localStorageManagerService = inject(LocalStorageSignalsManagerService)

  // Use signals directly and computed values for template binding
  readonly settings = computed(() => this.localStorageManagerService.settings());

  // selected store (signal) and its JSON data for template
  storeSelected = signal<StorageOption | null>(null);
  selectedStoreData = computed(() => {
    const s = this.storeSelected();
    if (!s) return '';
    const computed = this.localStorageManagerService.store(s.name);
    return computed ? JSON.stringify(computed()) : '';
  });

  // filtered settings by selected type
  selectedType = signal<number>(StorageType.GLOBAL);
  filteredSettings = computed(() => {
    const values = this.settings() || [];
    return values.filter((item: any) => item.options.storage === +this.selectedType());
  });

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

  // no RxJS Observables here; template uses signals/computed directly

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

  filterData = (values: StorageOption[] | null | undefined) => {
    if(!values) return []
    return values.filter((item: any) => item.options && item.options.storage === +this.type)
  }

  settingFor(name: string) {
    const c = this.localStorageManagerService.setting(name);
    return c ? c() : null;
  }

  // data and selected store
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

    // nothing to synchronize - templates read computed signals directly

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
    this.storeSelected.set(store)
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
    this.storeSelected.set(null)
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
