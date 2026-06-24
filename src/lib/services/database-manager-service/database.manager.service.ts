import { inject, Injectable } from '@angular/core';
import { DbService } from './db.storage.service';
import { LocalStorageManagerService } from '../local-storage-manager-service/local-storage-manager.service';

import { TableSchemaDef } from './models/table-schema';
import { EMPTY, from, Observable, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class DatabaseManagerService extends DbService {

  private localStorageManager = inject(LocalStorageManagerService);

  constructor() {
    super()
  }

  getDatabaseTables() {
    return from(this.DBOpened()).pipe(
      map(() => this.tables.map((item: any) => item.name))
    )
  }

  databaseExists(): Observable<boolean> {
    return from(this.hasDatabase());
  }

  hasDatabaseTable(table: string): Observable<boolean> {
    const tableName = this.cleanTableName(table);
    return from(this.DBOpened()).pipe(
      map(() => {
        return this.tableExists(tableName)
      })
    )
  }

  getDatabaseTable(table: string): Observable<any> {
    const tableName = this.cleanTableName(table);
    return from(this.DBOpened()).pipe(
      map(() => {
          const found = this.getTable(tableName);
          if(!found) {
            console.warn('No Such Table:', tableName)
            return null;
          }
          return found;
      })
    )
  }

  getDatabaseTableSchema(table: string): Observable<string[]> {
    const tableName = this.cleanTableName(table);
    return this.getDatabaseTable(tableName).pipe(
      map((dbTable: any) => {
        if(!dbTable) return []
        const cols = dbTable.schema.indexes.map((col: any) => col.name)
        const pri = dbTable.schema.primKey.name
        return [pri, ...cols]
      })
    )
  }

  createDatabaseTable(tableDef: TableSchemaDef) {
    const tableName = this.cleanTableName(tableDef.table);
    return from(this.createTable(tableDef.table, tableDef.schema)).pipe(
      switchMap(() => from(this.DBOpened())),
      map((opened) => opened && this.tableExists(tableName)),
      catchError((error) => {
        console.error(`createDatabaseTable: failed for table '${tableName}'`, error);
        return of(false);
      })
    )
  }

  updateDatabaseTableSchema(tableDef: TableSchemaDef) {
    return from(this.createTable(tableDef.table, tableDef.schema)).pipe(
      switchMap(() => this.getDatabaseTable(tableDef.table))
    )
  }

  // CRUD
  findTableRecords(table: string, column: string, value: any) {
    const tableName = this.cleanTableName(table);
    return this.getDatabaseTable(tableName).pipe(
      switchMap((tableData: any) => {
        if (!tableData) {
          console.warn(`findTableRecords: Table '${tableName}' not found`);
          return from([]);
        }
        return from(tableData.where(column).equals(value).toArray());
      })
    );
  }

  findTableRecord(table: string, column: string, value: any) {
    const tableName = this.cleanTableName(table);
    return this.findTableRecords(tableName, column, value).pipe(
      map((records: any) => records && records.length > 0 ? records[0] : null)
    );
  }

  getTableRecords(table: string) {
    const tableName = this.cleanTableName(table);
    return this.getDatabaseTable(tableName).pipe(
      switchMap((tableData: any) => {
        if (!tableData) {
          console.warn(`getTableRecords: Table '${tableName}' not found`);
          return from([]);
        }
        return from(tableData.toArray());
      })
    );
  }

  getTableRecord(table: string, id: number) {
    const tableName = this.cleanTableName(table);
    return this.getDatabaseTable(tableName).pipe(
      switchMap((tableData: any) => {
        if (!tableData) {
          console.warn(`getTableRecord: Table '${tableName}' not found`);
          return from([null]);
        }
        return from(tableData.get(id)).pipe(
          map((record: any) => record || null)
        );
      })
    );
  }

  createTableRecord(table: string, record: any) {
    const tableName = this.cleanTableName(table);
    return this.createTableRecords(tableName, [record])
    .pipe(
      map((item: any) => item ? item[0] : null))
  }

  createTableRecords(table: string, records: any[]) {
    const tableName = this.cleanTableName(table);

    // Keep full object payload; Dexie stores non-indexed properties as well.
    const insertRecords = records.map((record: any) => {
      const payload = { ...(record || {}) };
      if (payload.id === undefined || payload.id === null || payload.id === '') {
        delete payload.id;
      }
      return payload;
    });

    const writeRecords = () => from(this.DBOpened()).pipe(
      switchMap((opened) => {
        if (!opened) {
          // console.error(`createTableRecords: DB not open. Cannot write to '${tableName}'.`);
          return EMPTY;
        }

        const tableInstance = this.getTable(tableName);
        if (!tableInstance) {
          // console.error(`createTableRecords: Table '${tableName}' does not exist in DB version ${this.verno}. Available:`, this.tables.map(t => t.name));
          return EMPTY;
        }

        // console.log(`createTableRecords: Bulk putting ${insertRecords.length} records into ${tableName}`);

        return from(tableInstance.bulkPut(insertRecords)).pipe(
          map(() => insertRecords)
        );
      })
    );

    const recreateMissingTableAndRetry = () => {
      const inferredSchema = this.inferSchemaFromRecords(insertRecords);

      if (!inferredSchema) {
        // console.warn(`createTableRecords: Could not infer schema for '${tableName}'. Retrying after DB reopen.`);
        return from(this.createNewDatabase()).pipe(
          switchMap(() => writeRecords())
        );
      }

      const tableDef = TableSchemaDef.adapt({ table: tableName, schema: inferredSchema });

      return this.createDatabaseTable(tableDef).pipe(
        switchMap((created) => {
          if (!created) {
            // console.warn(`createTableRecords: Failed to recreate table '${tableName}' from inferred schema. Retrying after DB reopen.`);
            return from(this.createNewDatabase()).pipe(
              switchMap(() => writeRecords())
            );
          }

          return writeRecords();
        })
      );
    };

    return writeRecords().pipe(
      catchError((error) => {
        if (!this.isMissingObjectStoreError(error)) {
          throw error;
        }

        return recreateMissingTableAndRetry().pipe(
          catchError((retryError) => {
            if (!this.isMissingObjectStoreError(retryError)) {
              console.error(`createTableRecords: Retry failed for '${tableName}'`, retryError);
              throw retryError;
            }

            console.warn(`createTableRecords: Table '${tableName}' still missing after retry. Deleting DB and reinitializing...`);
            return this.deleteAndReinitialize().pipe(
              switchMap((reinitialized) => {
                if (!reinitialized) {
                  throw retryError;
                }
                const inferredSchema = this.inferSchemaFromRecords(insertRecords);
                if (!inferredSchema) {
                  throw retryError;
                }
                const tableDef = TableSchemaDef.adapt({ table: tableName, schema: inferredSchema });
                return this.createDatabaseTable(tableDef).pipe(
                  switchMap(() => writeRecords())
                );
              }),
              catchError((finalError) => {
                console.error(`createTableRecords: All retries exhausted for '${tableName}'`, finalError);
                throw finalError;
              })
            );
          })
        );
      })
    );
  }

  private inferSchemaFromRecords(records: any[]): string | null {
    if (!Array.isArray(records) || records.length === 0) {
      return null;
    }

    const sample = records.find((record: any) => record && typeof record === 'object');
    if (!sample) {
      return null;
    }

    const fields = Object.keys(sample)
      .filter((key) => key !== 'id')
      .filter((key) => {
        const value = sample[key];
        return value === null || ['string', 'number', 'boolean'].includes(typeof value);
      })
      .sort();

    return ['++id', ...fields].join(', ');
  }

  private isMissingObjectStoreError(error: any): boolean {
    const name = String(error?.name || '').toLowerCase();
    const innerName = String(error?.inner?.name || '').toLowerCase();
    const message = String(error?.message || error?.inner?.message || '').toLowerCase();

    return (
      name.includes('notfounderror') ||
      innerName.includes('notfounderror') ||
      message.includes('object store') ||
      message.includes('one of the specified object stores was not found')
    );
  }

  updateTableRecord(table: string, record: any) {
    const tableName = this.cleanTableName(table);
    console.log(`🔵 updateTableRecord: INPUT table='${table}' CLEANED='${tableName}'`);
    return this.updateTableRecords(tableName, [record])
    .pipe(
      map(item => item.length > 0 ? item[0] : null)
    )
  }

  updateTableRecords(table: string, records: any[]) {

    const tableName = this.cleanTableName(table);
    console.log(`🔵 updateTableRecords: INPUT table='${table}' CLEANED='${tableName}' recordCount=${records.length}`);

    return this.getDatabaseTable(tableName).pipe(

      switchMap((tableData: any) => {

        if (!tableData) {
          console.warn(`❌ updateTableRecords: Table '${tableName}' not found`);
          return EMPTY;
        }
        console.log(`✅ updateTableRecords: Table '${tableName}' FOUND, executing bulkPut with ${records.length} records`);

        const insertRecords = records.map((record: any) => {
          const payload = { ...(record || {}) };
          if (payload.id === undefined || payload.id === null || payload.id === '') {
            delete payload.id;
          }
          return payload;
        });

        return from(tableData.bulkPut(insertRecords)).pipe(
            map(() => insertRecords)
        );

      })

    )

  }

  deleteTableRecord<T>(table: string, id: number) {
    const tableName = this.cleanTableName(table);
    return this.deleteTableRecords(tableName, [id])
    .pipe(
      map(item => item.length > 0 ? item[0] : null)
    )
  }

  deleteTableRecords(table: string, ids: number[]) {
    const tableName = this.cleanTableName(table);
    return this.getDatabaseTable(tableName).pipe(

      switchMap((tableData: any) => {

        return this.getDatabaseTableSchema(tableName).pipe(

          switchMap((schema: string[]) => {

            console.log(`deleteTableRecords: Starting delete of ${ids.length} records from ${table}. IDs:`, ids);

            return from(tableData.bulkDelete(ids)).pipe(
                map(() => ids)
            );

          })

        )

      })

    )

  }

  clearTable(table: string) {

    const tableName = this.cleanTableName(table);

    this.localStorageManager.deleteStore({ name: tableName });

    try {
      const tableInstance = this.table(tableName);
      if (!tableInstance) {
        console.warn(`clearTable: Table '${tableName}' not found`);
        return of([]);
      }

      return from(Promise.resolve().then(() => {
        return tableInstance.clear();
      })).pipe(
        map(() => [])
      );
    } catch (error) {
      console.error(`clearTable: ❌ Error:`, error);
      return of([]);
    }
  }

  clearDatabase(): void {
    this.deleteAndReinitialize().pipe(
      tap(() => this.localStorageManager.clearAllStoredData()),
      catchError((error) => {
        console.error('clearDatabase: ❌ Error clearing database:', error);
        return of(false);
      })
    ).subscribe();
  }

  resetDatabase(): Observable<boolean> {
    return this.deleteAndReinitialize();
  }

}
