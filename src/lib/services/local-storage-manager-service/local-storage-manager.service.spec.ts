import { TestBed } from '@angular/core/testing';
import { LocalStorageManagerService } from './local-storage-manager.service';
import { UtilsService } from '../utils/utils.service';
import { SymmetricalEncryptionService } from '../utils/encryption/symmetrical-encryption.service';
import { EncryptionTestService } from '../utils/encryption/encryption-test.service';
import { AppService } from '../utils/app.service';
import { ObjectMergerService } from '../utils/object-merger.service';

describe('LocalStorageManagerService', () => {
  let service: LocalStorageManagerService;
  let utilsService: jasmine.SpyObj<UtilsService>;
  let encryptionService: jasmine.SpyObj<SymmetricalEncryptionService>;
  let encryptionTestService: jasmine.SpyObj<EncryptionTestService>;
  let appService: jasmine.SpyObj<AppService>;
  let objectMergerService: jasmine.SpyObj<ObjectMergerService>;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    const utilsSpy = jasmine.createSpyObj('UtilsService', ['expires', 'hasExpired', 'generateUUID']);
    const encryptionSpy = jasmine.createSpyObj('SymmetricalEncryptionService', ['encrypt', 'decrypt']);
    const encryptionTestSpy = jasmine.createSpyObj('EncryptionTestService', ['isEncrypted']);
    const appServiceSpy = jasmine.createSpyObj('AppService', [], { appID: 'test-app-id' });
    const objectMergerSpy = jasmine.createSpyObj('ObjectMergerService', ['mergeStorageOptions']);

    utilsSpy.generateUUID.and.returnValue('test-uuid');

    TestBed.configureTestingModule({
      providers: [
        LocalStorageManagerService,
        { provide: UtilsService, useValue: utilsSpy },
        { provide: SymmetricalEncryptionService, useValue: encryptionSpy },
        { provide: EncryptionTestService, useValue: encryptionTestSpy },
        { provide: AppService, useValue: appServiceSpy },
        { provide: ObjectMergerService, useValue: objectMergerSpy }
      ]
    });

    service = TestBed.inject(LocalStorageManagerService);
    utilsService = TestBed.inject(UtilsService) as jasmine.SpyObj<UtilsService>;
    encryptionService = TestBed.inject(SymmetricalEncryptionService) as jasmine.SpyObj<SymmetricalEncryptionService>;
    encryptionTestService = TestBed.inject(EncryptionTestService) as jasmine.SpyObj<EncryptionTestService>;
    appService = TestBed.inject(AppService) as jasmine.SpyObj<AppService>;
    objectMergerService = TestBed.inject(ObjectMergerService) as jasmine.SpyObj<ObjectMergerService>;

    // Setup default spy behaviors
    utilsService.hasExpired.and.returnValue(false);
    utilsService.expires.and.returnValue(0);
    encryptionTestService.isEncrypted.and.returnValue(false);
    encryptionService.encrypt.and.returnValue('encrypted');
    encryptionService.decrypt.and.returnValue('{}');

    // Initialize the store with empty state
    service.setState({
      localStores: [],
      sessionStores: [],
      settings: []
    });
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

});
