export type ColumnsOf<Tables> = { [Table in keyof Tables]: { [Column in keyof Tables[Table]]: true } };
