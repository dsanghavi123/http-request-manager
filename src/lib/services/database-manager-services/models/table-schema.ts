export interface TableSchemaDefInterface {
  table: string
  schema: string
}

export class TableSchemaDef implements TableSchemaDefInterface {
  constructor(
    public table = 'unknown',
    public schema: string = '',
  ) {}

  static adapt(item?: any): TableSchemaDef {

    const schemaArray = (item?.schema && Array.isArray(item.schema)) ? item.schema : item.schema.split(',')
    const schema = schemaArray.map((item: string) => this.cleanString(item)).join()

    return new TableSchemaDef(
      (item?.table) ? this.cleanString(item.table) : 'unknown',
      schema,
    )

  }

  static cleanString(str: string): string {
    const camelCaseSplit = str.replace(/([a-z])([A-Z])/g, '$1 $2')
  
    const cleanStr = camelCaseSplit
      .replace(/[^a-zA-Z0-9\s]/g, '')  // Remove non-alphanumeric characters except spaces
      .toLowerCase()                   // Convert to lowercase
      .trim();                         // Trim any leading or trailing spaces
  
    return cleanStr;
  }

}
