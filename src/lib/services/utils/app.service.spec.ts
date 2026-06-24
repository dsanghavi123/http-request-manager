import { TestBed } from '@angular/core/testing';
import { APP_ID } from '@angular/core';
import { AppService } from './app.service';

describe('AppService', () => {
  let service: AppService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AppService,
        { provide: APP_ID, useValue: 'test-app-id' }
      ]
    });
    service = TestBed.inject(AppService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should have appID assigned from APP_ID', () => {
    expect(service.appID).toBe('test-app-id');
  });
});
