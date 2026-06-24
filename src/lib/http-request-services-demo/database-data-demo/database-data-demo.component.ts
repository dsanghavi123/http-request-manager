import { Component, OnInit, inject, OnDestroy } from '@angular/core';
import { Subject, Observable, ReplaySubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { DataSource } from '@angular/cdk/collections';

import { TableSchemaDef } from '../../services/database-manager-service/models/table-schema';
import { DatabaseManagerService } from '../../services/database-manager-service';
import { DexieSqlService } from '../../services/SQL-DixieJS service/dexie-sql.service';

export interface TableRecord {
  id: number;
  last_name: string;
  age: number;
  amount: number;
}

@Component({
    selector: 'app-database-data-demo',
    templateUrl: './database-data-demo.component.html',
    styleUrls: ['./database-data-demo.component.scss'],
    standalone: false
})
export class DatabaseDataDemoComponent implements OnInit, OnDestroy {

  db  = inject(DatabaseManagerService);
  sql = inject(DexieSqlService);
  private destroy$ = new Subject<void>();

  dataToDisplay: TableRecord[] = [];
  dataSource = new DatabaseDataSource(this.dataToDisplay);
  displayedColumns: string[] = ['id', 'last_name', 'age', 'amount'];

  names = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'];

  // ── SQL Query section ────────────────────────────────────────────────────
  sqlQuery        = 'SELECT * FROM sample_table';
  sqlResults:     any[]    = [];
  sqlResultCols:  string[] = [];
  sqlError:       string | null = null;
  sqlLoading      = false;

  constructor() { }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  addData() {

    const newRecord: TableRecord = {
      id: Math.max(...this.dataToDisplay.map(r => r.id), 0) + 1,
      last_name: this.names[Math.floor(Math.random() * this.names.length)],
      age: Math.floor(Math.random() * 80) + 18,
      amount: Math.floor(Math.random() * 1000)
    };

    this.dataToDisplay = [...this.dataToDisplay, newRecord];
    this.db.createTableRecord('sample_table', newRecord).subscribe(
      () => this.refreshData()
    );

  }

  removeData() {
    if (this.dataToDisplay.length > 0) {
      const removedRecord = this.dataToDisplay[this.dataToDisplay.length - 1];
      this.dataToDisplay = this.dataToDisplay.slice(0, -1);
      this.db.deleteTableRecord('sample_table', removedRecord.id).subscribe(
        () => this.refreshData()
      );
    }
  }

  updateData() {

    if (this.dataToDisplay.length === 0) return;

    const randomIndex = Math.floor(Math.random() * this.dataToDisplay.length);
    const recordToUpdate = this.dataToDisplay[randomIndex];

    const updatedRecord: TableRecord = {
      ...recordToUpdate,
      last_name: this.names[Math.floor(Math.random() * this.names.length)],
      age: Math.floor(Math.random() * 80) + 18,
      amount: Math.floor(Math.random() * 1000)
    };

    this.dataToDisplay = this.dataToDisplay.map((r, index) =>
      index === randomIndex ? updatedRecord : r
    );

    this.db.updateTableRecord('sample_table', updatedRecord).subscribe(
      () => this.refreshData()
    );

  }

  clearAllData() {
    if (this.dataToDisplay.length === 0) return;

    const idsToDelete = this.dataToDisplay.map(r => r.id);
    this.dataToDisplay = [];

    this.db.deleteTableRecords('sample_table', idsToDelete).subscribe(
      () => this.refreshData()
    );
  }

  private refreshData() {
    this.db.getTableRecords('sample_table').subscribe(
      (records: any) => {
        this.dataToDisplay = records || [];
        this.dataSource.setData(this.dataToDisplay);
      }
    );
  }

  ngOnInit() {

    const tableDef = TableSchemaDef.adapt({
      table: 'sample_table',
      schema: '++id, last_name, age, amount'
    });

    this.db.createDatabaseTable(tableDef).subscribe(() => {
      console.log('Database Table Initialized');

      // hasTable
      this.db.hasDatabaseTable('sample_table')
        .subscribe(data => console.log('hasDatabaseTable:', data))

      // Tables
      this.db.getDatabaseTables()
        .subscribe(data => console.log('getDatabaseTables:', data))

      // getTable
      this.db.getDatabaseTable('sample_table')
        .subscribe(data => console.log('getDatabaseTable:', data))

      // Table Schema
      this.db.getDatabaseTableSchema('sample_table')
        .subscribe(data => console.log('getDatabaseTableSchema:', data))

      // Insert Table Records
      const records = [
        { id: 1, age: 12, last_name: 'Bonifacio', amount: 80 },
        { id: 2, age: 15, last_name: 'Johns', amount: 700 },
        { id: 3, age: 22, last_name: 'Kims', amount: 234 },
        { id: 4, age: 45, last_name: 'Harrys', amount: 1200 },
      ]

      this.db.createTableRecords('sample_table', records).subscribe(() => {
        this.refreshData();
      });
    });
  }

  createTable(tableDef: TableSchemaDef) {
    return this.db.createDatabaseTable(tableDef)
  }

  // CRUD
  findTableRecords(table: string, column: string, value: any) {
    return this.db.findTableRecords(table, column, value)
    .pipe(
      tap((data: any) => console.log('findTableRecords:', data))
    )
  }

  findTableRecord(table: string, column: string, value: any) {
    return this.db.findTableRecord(table, column, value)
    .pipe(
      tap((data: any) => console.log('findTableRecord:', data))
    )
  }

  getTableRecords(table: string) {
    return this.db.getTableRecords(table)
    .pipe(
      tap((data: any) => console.log('getTableRecords:', data))
    )
  }

  getTableRecord(table: string, id: number) {
    return this.db.getTableRecord(table, id)
    .pipe(
      tap((data: any) => console.log('getTableRecord:', data))
    )
  }

  createTableRecord<T>(table: string, record: T) {
    return this.db.createTableRecord(table, record)
    .pipe(
      tap((data: any) => console.log('createTableRecord:', data))
    )
  }

  updateTableRecord<T>(table: string, record: T) {
    return this.db.updateTableRecord(table, record)
    .pipe(
      tap((data: any) => console.log('updateTableRecord:', data))
    )
  }

  deleteTableRecord<T>(table: string, id: number) {
    return this.db.deleteTableRecord(table, id)
    .pipe(
      tap((data: any) => console.log('deleteTableRecord:', data))
    )
  }

  runSqlQuery() {
    const q = (this.sqlQuery ?? '').trim();
    if (!q) return;

    this.sqlLoading = true;
    this.sqlError   = null;
    this.sqlResults = [];
    this.sqlResultCols = [];

    this.sql.query(q).subscribe({
      next: rows => {
        this.sqlResults    = rows;
        this.sqlResultCols = rows.length > 0 ? Object.keys(rows[0]) : [];
        this.sqlLoading    = false;
      },
      error: err => {
        this.sqlError   = err?.message ?? String(err);
        this.sqlLoading = false;
      }
    });
  }

}

class DatabaseDataSource extends DataSource<TableRecord> {
  private _dataStream = new ReplaySubject<TableRecord[]>();

  constructor(initialData: TableRecord[]) {
    super();
    this.setData(initialData);
  }

  connect(): Observable<TableRecord[]> {
    return this._dataStream;
  }

  disconnect() {}

  setData(data: TableRecord[]) {
    this._dataStream.next(data);
  }

}
