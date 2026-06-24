import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { WsDataControlComponent } from './ws-data-control.component';
import { StateDataRequestService } from '../services/state-data-request.service';
import { BehaviorSubject } from 'rxjs';
import { MatChipsModule } from '@angular/material/chips';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { CommonModule } from '@angular/common';

describe('WsDataControlComponent', () => {
  let component: WsDataControlComponent;
  let fixture: ComponentFixture<WsDataControlComponent>;

  // Mock Data
  const mockUser = { sessionId: 'session-123', name: 'Demo User' };
  const mockUsers = [mockUser, { sessionId: 'session-456', name: 'Other User' }];
  const mockData = [
    { id: 1, spiffe: 'example.com/developer/1111', first_name: 'John', last_name: 'Doe', email: 'john@example.com' },
    { id: 63, spiffe: 'example.com/developer/2222', first_name: 'Demo', last_name: 'User', email: 'demo@example.com' }
  ];
  const mockAction = { content: { user: mockUser, method: 'updated data' } };

  // Subjects to control the observables in the mock service
  const userSubject = new BehaviorSubject<any>(mockUser);
  const usersSubject = new BehaviorSubject<any[]>(mockUsers);
  const userActionSubject = new BehaviorSubject<any>(mockAction);
  const dataSubject = new BehaviorSubject<any[]>(mockData);

  // Mock Service Class
  class MockStateDataRequestService {
    user$ = userSubject.asObservable();
    userList$ = usersSubject.asObservable();
    userAction$ = userActionSubject.asObservable();
    data$ = dataSubject.asObservable();

    updateConnection(server: string, wsServer: string, jwtToken: string, user: any, path: (string|number)[]) {}
    getData() {}
    addData() {}
    updateData(data: any) {}
    deleteData(data: any) {}
  }

  let mockServiceInstance: MockStateDataRequestService;

  beforeEach(async () => {
    // Ensure mock data is available immediately
    dataSubject.next(mockData);
    userSubject.next(mockUser);
    usersSubject.next(mockUsers);
    userActionSubject.next(mockAction);

    // Create mock service instance
    mockServiceInstance = new MockStateDataRequestService();

    // Spy on methods
    spyOn(mockServiceInstance, 'updateConnection');
    spyOn(mockServiceInstance, 'getData');
    spyOn(mockServiceInstance, 'addData');
    spyOn(mockServiceInstance, 'updateData');
    spyOn(mockServiceInstance, 'deleteData');

    await TestBed.configureTestingModule({
      declarations: [WsDataControlComponent],
      imports: [
        CommonModule,
        MatChipsModule,
        MatTableModule,
        MatButtonModule,
        MatDividerModule,
        NoopAnimationsModule
      ],
      providers: [
        { provide: StateDataRequestService, useValue: mockServiceInstance }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(WsDataControlComponent);
    component = fixture.componentInstance;

    // Set required @Input properties
    component.server = 'http://api.test.com';
    component.wsServer = 'ws://ws.test.com';
    component.jwtToken = 'mock-jwt-token';
    component.user = mockUser;
    component.path = ['ai', 'tests'];

    // Ensure initial data is available for table rendering test
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should call updateConnection and getData during initialization', () => {
    expect(mockServiceInstance.updateConnection).toHaveBeenCalledWith(
      component.server,
      component.wsServer,
      component.jwtToken,
      component.user,
      component.path
    );
    expect(mockServiceInstance.getData).toHaveBeenCalled();
  });

  it('should call getData when onGetData is triggered', () => {
    component.onGetData();
    // once during init, once during manual call
    expect(mockServiceInstance.getData).toHaveBeenCalledTimes(2);
  });

  it('should call addData when onAddData is triggered', () => {
    component.onAddData();
    expect(mockServiceInstance.addData).toHaveBeenCalled();
  });

  it('should call updateData with generated random spiffe when onUpdateData is triggered', () => {
    component.onUpdateData(mockData);

    expect(mockServiceInstance.updateData).toHaveBeenCalled();

    const callArgs = (mockServiceInstance.updateData as any).calls.mostRecent().args[0];
    expect(callArgs).toBeDefined();
    expect(callArgs.spiffe).toBeDefined();
    expect(callArgs.spiffe).toMatch(/^example\.com\/developer\/\d{4,5}$/);
    expect(callArgs.id).toBeDefined();
    expect(callArgs.first_name).toBe('Demo');
    expect(callArgs.last_name).toBe('User');
    expect(callArgs.email).toMatch(/^demo\.user\.\d+@example\.com$/);
  });

  it('should call deleteData with the last record when onRemoveData is triggered', () => {
    component.onRemoveData(mockData);
    const lastRecord = mockData[mockData.length - 1];
    expect(mockServiceInstance.deleteData).toHaveBeenCalledWith(lastRecord);
  });

  it('should correctly verify if a user is the current user via isUser', () => {
    const userA = { id: 'AAA' };
    const userB = { id: 'AAA' };
    const userC = { id: 'CCC' };

    expect(component.isUser(userA, userB)).toBeTrue();
    expect(component.isUser(userA, userC)).toBeFalse();
  });

  it('should handle userAction$ timing logic (reset after 3 seconds)', fakeAsync(() => {
    let currentAction: any;
    const sub = component.userAction$.subscribe(val => currentAction = val);

    // 1. Initial state (from BehaviorSubject)
    expect(currentAction).toEqual(mockAction);

    // 2. Push new action
    const newAction = { content: { user: mockUser, method: 'added data' } };
    userActionSubject.next(newAction);
    tick(); // process the pipe
    expect(currentAction).toEqual(newAction);

    // 3. Wait 3 seconds
    tick(3000);
    expect(currentAction).toBeNull();

    sub.unsubscribe();
  }));

  it('should render the table when data is available', fakeAsync(() => {
    // Initial setup
    fixture.detectChanges();
    tick();

    const compiled = fixture.nativeElement as HTMLElement;

    // Multiple rounds of change detection to ensure async pipes resolve
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      tick();
    }

    const table = compiled.querySelector('table');
    expect(table).toBeTruthy();

    // Give Angular Material table more time to render
    fixture.detectChanges();
    tick();

    // Check for table rows (header + data rows)
    const rows = compiled.querySelectorAll('tr');
    expect(rows.length).toBeGreaterThan(1);
  }));

  it('should display "No Data Available" when data list is empty', () => {
    dataSubject.next([]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('No Data Available');
  });
});
