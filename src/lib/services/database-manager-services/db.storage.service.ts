import { Injectable } from '@angular/core';
import Dexie, {Table} from 'dexie';

@Injectable({
  providedIn: 'root',
})
export class DbService extends Dexie {

  storageDB = "global_storage_db"

  db = new Dexie(this.storageDB)

  get vr() {
    return (this.db.verno === 0) ? 1 : this.db.verno + 1
  }

  get nextVr() {
    return this.vr + 1
  }

  get getTables() {
    return this.db.tables.map(item => item.name)
  }

  async hasDatabase() {
    return await Dexie.exists(this.storageDB).then((res) => {
      this.createNewDatabase()
      return res
    })
  }

  getTable = (table: string) => {
    return this.db.tables.find(item => item.name === table)
  }

  tableExists = (table: string) => {
    return (this.getTables.find(item => item === table)) ? true : false
  }

  constructor() {

      super("global_storage_db")

      this.db = this
      this.open().then(data => {

      }).catch(err => {
        this.createNewDatabase()
      })

  }

  protected async updateTable(table: string, find: { key: string, value: string|number }, data: any) {

    const tableSource = this.getTable(table)

    if(!tableSource || !find || !(find.key || find.value)) return false

    await tableSource?.where(find.key).equals(find.value).first()
    .then(async (rec: any) => {
      const newRec = this.updateObjectKeys(rec, data)
      await tableSource?.update(rec.id, newRec)
    })

    return true

  }

  protected async createNewDatabase() {

    const db = new Dexie('global_storage_db');

    if (!await Dexie.exists(db.name)) {
      db.version(1).stores({})
    }

    await db.open()

  }

  // async createTable(table: string, schema: string) {
  protected async createTable(table: string, schema: string) {

    // console.log('createTable:', table, schema)

    this.hasDatabase().then(async(res) => {

      const tableDef = this.normalizeString(table)
      const schemaDef = this.normalizeString(schema)

      table = tableDef || ''
      schema = schemaDef || ''

      if(table === '' || schema === '') return

      if(!this.db.isOpen()) {
        await this.db.open()
        .then( async () => {
          this.create(table, schema)
          // console.log('OPENED', table)
        })
        .catch(() => {
          // console.log('FAILED', table)
        })

      } else {
        this.create(table, schema)
      }

      const hasTable = this.getTable(table)

      if(!hasTable) {
        setTimeout(() => {
          this.createTable.bind(this, table, schema)
          this.create(table, schema)
        }, 300)
      }

      // console.log('DB HAS', table, hasTable)

    })

  }

  private async create(table: string, schema: string) {

    // console.log('OPEN', this.db.name, this.vr, this.db.verno, 'OPEN',this.db.isOpen())

    if(!this.tableExists(table)) {

      if(this.db.isOpen()) await this.db.close()

      const newSchema: any = { [table]: schema }
      await this.db.version(this.nextVr).stores(newSchema)

      // console.log('Created New Table: ', table, schema)

      if(!this.db.isOpen()) await this.db.open()
    }

  }

  private updateObjectKeys(obj1: any, obj2: any) {

    return Object.keys(obj1).reduce((updatedObj: any, key: any) => {
      updatedObj[key] = obj2.hasOwnProperty(key) ? obj2[key] : obj1[key]
      return updatedObj
    }, {})

  }

  protected async DBOpened() {

    if(!this.db.isOpen()) {
      await this.db.open()
      .then( async () => {
        // console.log('OPENED')
      })
      .catch(async (err) => {
        // console.log('OPENED ERR')
        return false
      })
    } else {
      // console.log('OPENED')
    }

    return true

  }

  private normalizeString(item: string|string[]) {

    if(!item) return

    return Array.isArray(item) ?
      item.map((item: string) => this.cleanString(item)).join()
      : item.split(',').map((item: string) => this.cleanString(item)).join()

  }

  private cleanString(str: string): string {

    const cleanStr = str
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .replace(/\s+/g, '_')

      return cleanStr.trim().toLowerCase()

  }

}
