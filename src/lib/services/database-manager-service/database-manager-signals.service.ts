import { inject, Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { finalize, tap } from 'rxjs/operators';

import { DatabaseManagerService } from './database.manager.service';
import { TableSchemaDef } from './models/table-schema';

@Injectable({
  providedIn: 'root'
})
export class DatabaseManagerSignalsService {

  private readonly dbManager = inject(DatabaseManagerService);

  private readonly isPendingSignal = signal<boolean>(false);
  private readonly tablesSignal = signal<string[]>([]);
  private readonly databaseReadySignal = signal<boolean>(false);

  readonly isPending = this.isPendingSignal.asReadonly();
  readonly tables = this.tablesSignal.asReadonly();
  readonly databaseReady = this.databaseReadySignal.asReadonly();

  getDatabaseTables(): Observable<string[]> {
    this.isPendingSignal.set(true);
    return this.dbManager.getDatabaseTables().pipe(
      tap((t) => this.tablesSignal.set(t)),
      finalize(() => this.isPendingSignal.set(false))
    );
  }

  databaseExists(): Observable<boolean> {
    this.isPendingSignal.set(true);
    return this.dbManager.databaseExists().pipe(
      tap((exists) => this.databaseReadySignal.set(exists)),
      finalize(() => this.isPendingSignal.set(false))
    );
  }

  hasDatabaseTable(table: string): Observable<boolean> {
    this.isPendingSignal.set(true);
    return this.dbManager.hasDatabaseTable(table).pipe(
      finalize(() => this.isPendingSignal.set(false))
    );
  }

  getDatabaseTable(table: string): Observable<any> {
    this.isPendingSignal.set(true);
    return this.dbManager.getDatabaseTable(table).pipe(
      finalize(() => this.isPendingSignal.set(false))
    );
  }

  getDatabaseTableSchema(table: string): Observable<string[]> {
    this.isPendingSignal.set(true);
    return this.dbManager.getDatabaseTableSchema(table).pipe(
      finalize(() => this.isPendingSignal.set(false))
    );
  }

  createDatabaseTable(tableDef: TableSchemaDef): Observable<boolean> {
    this.isPendingSignal.set(true);
    return this.dbManager.createDatabaseTable(tableDef).pipe(
      tap(() => this.getDatabaseTables().subscribe()),
      finalize(() => this.isPendingSignal.set(false))
    );
  }

  updateDatabaseTableSchema(tableDef: TableSchemaDef): Observable<any> {
    this.isPendingSignal.set(true);
    return this.dbManager.updateDatabaseTableSchema(tableDef).pipe(
      finalize(() => this.isPendingSignal.set(false))
    );
  }
}
