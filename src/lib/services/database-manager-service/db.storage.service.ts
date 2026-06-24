import { Injectable } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { from, Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class DbService extends Dexie {

  readonly storageDB = "global_storage_db"

  get db() { return this; }

  private dbReady: Promise<void>;

  constructor() {

    super("global_storage_db");

    this.on('blocked', () => {
        console.warn('Database upgrade blocked! Please close other tabs/windows of this app.');
    });

    this.on('versionchange', () => {
      console.warn('Database version changed in another tab. Closing current database connection to allow upgrade.');
      this.close();
    });

    this.dbReady = this.init();

  }

  private async init() {
    try {
      // Check if database already exists
      const dbExists = await Dexie.exists(this.storageDB);

      if (dbExists) {
        // Database exists - just open it without declaring version
        // This allows Dexie to use the existing schema and version
        console.log(`Database "${this.storageDB}" already exists. Opening with existing schema...`);

        if (!this.isOpen()) {
          await this.open();
        }

        console.log(`✅ Connected to existing database. Current version: ${this.verno}`);
        console.log(`📊 Existing tables: ${this.getTables.join(', ')}`);
      } else {
        // New database - initialize with empty schema at version 1
        console.log(`Creating new database "${this.storageDB}"...`);

        if (this.isOpen()) {
          this.close();
        }

        this.version(1).stores({});
        await this.open();
        console.log(`✅ New database initialized. Current version: ${this.verno}`);
      }
    } catch (err) {
      console.error('Failed to initialize database:', err);
      throw err;
    }
  }

  protected async createNewDatabase() {
    if (this.isOpen()) {
      this.close();
    }
    await this.open();
  }

  get vr() {
    return this.verno;
  }

  get nextVr() {
    const v = this.verno;
    return (isNaN(v) || v === 0) ? 1 : v + 1;
  }

  get getTables() {
    return this.tables.map((table) => table.name);
  }

  async hasDatabase() {
    return await Dexie.exists(this.storageDB);
  }

  getTable(tableName: string): Table<any, any> | undefined {
    try {
        return this.table(tableName);
    } catch (error) {
        return undefined;
    }
  }

  tableExists(tableName: string): boolean {
    return this.tables.some(t => t.name === tableName);
  }

  protected async updateTable(tableName: string, find: { key: string, value: string | number }, data: any): Promise<boolean> {
    const table = this.getTable(tableName);
    if (!table || !find || !find.key) return false;

    try {
      const count = await table.where(find.key).equals(find.value).modify(data);
      return count > 0;
    } catch (error) {
      console.error('Error updating table:', error);
      return false;
    }
  }

  protected async createTable(tableName: string, schema: string) {
    if (!tableName || !schema) return;
    this.dbReady = this.dbReady.then(() => this._doCreateTable(tableName, schema));
    await this.dbReady;
  }

  private async _doCreateTable(tableName: string, schema: string): Promise<void> {
    const safeTableName = this.cleanTableName(tableName);
    const safeSchema = schema.trim();

    const currentSchema = this.getCurrentSchema();
    const existingSchema = currentSchema[safeTableName]?.trim();

    if (this.tableExists(safeTableName) && existingSchema === safeSchema) {
      return;
    }

    console.log('Current Schema before update:', currentSchema);

    currentSchema[safeTableName] = safeSchema;

    const nextVersion = this.verno + 1;
    console.log(`Creating table ${safeTableName}. Upgrading to version ${nextVersion}. New Schema:`, currentSchema);

    if (this.isOpen()) {
      this.close();
    }

    this.version(nextVersion).stores(currentSchema);

    try {
        await this.open();
        const created = this.tables.some(t => t.name === safeTableName);
        if (!created) {
         console.error(`CRITICAL: Table ${safeTableName} was NOT created after upgrade! Tables found:`, this.tables.map(t => t.name));
         throw new Error(`Table '${safeTableName}' was not created after schema upgrade`);
        } else {
             console.log(`Database opened successfully version ${this.verno}. Table ${safeTableName} verified.`);
        }
    } catch (err) {
        console.error('Error opening database after schema update:', err);
      throw err;
    }
  }

  protected async DBOpened() {
    try {
      await this.dbReady;
      return this.isOpen();
    } catch (err) {
      console.error('DBOpened: init failed', err);
      return false;
    }
  }

  private getCurrentSchema(): { [key: string]: string } {
    const schema: { [key: string]: string } = {};

    if (!this.tables || this.tables.length === 0) {
        return schema;
    }

    this.tables.forEach(table => {
      const primKey = table.schema.primKey;
      const indexes = table.schema.indexes;

      let schemaStr = "";

      if (primKey.auto) schemaStr += "++";

      if (Array.isArray(primKey.keyPath)) {
          schemaStr += `[${primKey.keyPath.join('+')}]`;
      } else {
          schemaStr += primKey.keyPath || "";
      }

      indexes.forEach(idx => {
        schemaStr += ",";
        if (idx.unique) schemaStr += "&";
        if (idx.multi) schemaStr += "*";

        if (Array.isArray(idx.keyPath)) {
            schemaStr += `[${idx.keyPath.join('+')}]`;
        } else {
            schemaStr += idx.keyPath || "";
        }
      });

      schema[table.name] = schemaStr;
    });
    return schema;
  }

  protected deleteAndReinitialize(): Observable<boolean> {
    return from(
      this.delete({ disableAutoOpen: false }).then(async () => {
        console.log('[DB] Database deleted. Reopening...');
        try {
          await this.open();
          this.dbReady = Promise.resolve();
          console.log(`[DB] Reopened database. Version: ${this.verno}, Tables: ${this.getTables.join(', ')}`);
          return this.isOpen();
        } catch (openErr) {
          console.error('[DB] Failed to reopen after delete:', openErr);
          return false;
        }
      })
    ).pipe(
      catchError((err) => {
        console.error('[DB] deleteAndReinitialize failed:', err);
        return of(false);
      })
    );
  }

  protected cleanTableName(str: string): string {
    return str
      .replace(/[^a-zA-Z0-9\s_]/g, '')
      .replace(/\s+/g, '_')
      .trim()
      .toLowerCase();
  }

}
