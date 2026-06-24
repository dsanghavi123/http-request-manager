/* tslint:disable:no-unused-variable */
import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { DebugElement, NO_ERRORS_SCHEMA } from '@angular/core';
import { ToastMessageService } from '@HDCA-ANALYTICS/toast-message';
import { SnackbarStrategy } from '../../../../message-display/strategies/snackbar.strategy';

import { WsMessagingComponent } from './ws-messaging.component';

describe('WsMessagingComponent', () => {
  let component: WsMessagingComponent;
  let fixture: ComponentFixture<WsMessagingComponent>;
  let toastMessageServiceSpy: jasmine.SpyObj<ToastMessageService>;

  beforeEach(waitForAsync(() => {
    toastMessageServiceSpy = jasmine.createSpyObj('ToastMessageService', ['toastMessage']);

    TestBed.configureTestingModule({
      imports: [ HttpClientTestingModule ],
      declarations: [ WsMessagingComponent ],
      schemas: [ NO_ERRORS_SCHEMA ],
      providers: [
        SnackbarStrategy,
        { provide: ToastMessageService, useValue: toastMessageServiceSpy }
      ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(WsMessagingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
