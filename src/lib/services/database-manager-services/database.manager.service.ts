import { Injectable } from '@angular/core';
import { DbService } from './db.storage.service';

import { TableSchemaDef } from './models/table-schema';
import { EMPTY, from, Observable } from 'rxjs';
import { map, mergeMap, switchMap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class DatabaseManagerService extends DbService {

  constructor() { 
    super()
    this.createNewDatabase()
  }

  getDatabaseTables() {
    return from(this.DBOpened()).pipe(
      map(() => this.db.tables.map(item => item.name))
    )
  }

  hasDatabaseTable(table: string): Observable<boolean> {
    return from(this.DBOpened()).pipe(
      map(() => {
        return this.tableExists(this.clean(table))
      })
    )
  }

  getDatabaseTable(table: string): Observable<any> {
    return from(this.DBOpened()).pipe(
      map((res) => {
        this.hasDatabase().then((res) => {

          const tables = this.db.tables
          const found = tables.find(item => item.name === this.clean(table)) || null

          if(!found) {
            console.warn('No Such Table:', this.clean(table))
            return
          } else { 
            return found
          }
          
        })
      })
    )
  }

  getDatabaseTableSchema(table: string): Observable<string[]> {

    return from(this.DBOpened()).pipe(
      mergeMap((res) => this.getDatabaseTable(table)),
      map((dbTable: any) => {
        if(!dbTable) return []
        const cols = dbTable.schema.indexes.map((col: any) => col.name)
        const pri = dbTable.schema.primKey.name
        return [pri, ...cols]
      })
    )

  }

  createDatabaseTable(tableDef: TableSchemaDef) {
    this.createTable(tableDef.table, tableDef.schema)
    return from(this.DBOpened())
  }

  updateDatabaseTableSchema(tableDef: TableSchemaDef) {

  }

  // CRUD
  findTableRecords(table: string, column: string, value: any) {
  
  }

  findTableRecord(table: string, column: string, value: any) {
    
  }

  getTableRecords(table: string) {
    
  }

  getTableRecord(table: string, id: number) {
    
  }

  createTableRecord(table: string, record: any) {
    return this.createTableRecords(table, [record])
    .pipe(
      map((item: any) => item ? item[0] : null))
  }

  createTableRecords(table: string, records: any[]) {

    return this.getDatabaseTable(table).pipe(

      switchMap((tableData: any) => {
        
        if(!tableData) return EMPTY

        return this.getDatabaseTableSchema(table).pipe(

          map((schema: string[]) => {

            const insertRecords = records.map((record: any) => {

              const objectFromSchema: { [key: string]: any } = {}

              schema.forEach((field: string) => {
                const data = (record as any)[field] ?? null
                objectFromSchema[field] = data
              })

              return objectFromSchema

            })

            tableData.bulkPut(insertRecords)
            return insertRecords

          })

        )

      })

    )

  }

  updateTableRecord(table: string, record: any) {
    return this.updateTableRecords(table, [record])
    .pipe(
      map(item => item.length > 0 ? item[0] : null)
    )
  }

  updateTableRecords(table: string, records: any[]) {
    
    return this.getDatabaseTable(table).pipe(

      switchMap((tableData: any) => {

        return this.getDatabaseTableSchema(table).pipe(

          map((schema: string[]) => {

            const insertRecords = records.map((record: any) => {

              const objectFromSchema: { [key: string]: any } = {}

              schema.forEach((field: string) => {
                const data = (record as any)[field] ?? null
                objectFromSchema[field] = data
              })

              return objectFromSchema

            })

            tableData.bulkPut(insertRecords).then(() => console.log('Updated DB'))
            return insertRecords

          })

        )

      })

    )

  }

  deleteTableRecord<T>(table: string, id: number) {
    
  }

  private clean(str: string): string {
    const cleanStr = str
      .replace(/[^a-zA-Z0-9\s]/g, '_') // Replace non-alphanumeric characters except spaces with underscores
      .replace(/\s+/g, '_')            // Replace spaces with underscores
      .toLowerCase()                   // Convert to lowercase
      .trim();                         // Trim leading or trailing spaces
  
    return cleanStr;
  }

}
