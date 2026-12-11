export const env: NodeJS.ProcessEnv;
export type SqlResult<T=Record<string,unknown>>={results:T[];meta:{changes:number;last_row_id:number};success:boolean};
export class SqlStatement {readonly sql:string;readonly values:unknown[];bind(...values:unknown[]):SqlStatement;all<T=any>():Promise<SqlResult<T>>;first<T=any>(column?:string):Promise<T|null>;run():Promise<SqlResult>;}
export class SqlDatabase {constructor(connection?:any,poolFactory?:()=>any);prepare(sql:string):SqlStatement;execute(sql:string,values?:unknown[]):Promise<SqlResult>;transaction<T>(work:(tx:SqlDatabase)=>Promise<T>):Promise<T>;batch(statements:SqlStatement[]):Promise<SqlResult[]>;close():Promise<void>;}
export function database():SqlDatabase;
export function nativeSql(sql:string):string;
export function acquireLease(db:SqlDatabase,id:string,token:string,expires:number,now?:number):Promise<boolean>;
export class PrivateFiles {constructor(root?:string);directory():Promise<string>;filename(key:string):Promise<string>;put(key:string,value:ArrayBuffer|ArrayBufferView|string|ReadableStream<Uint8Array>,options?:{httpMetadata?:{contentType?:string}}):Promise<void>;get(key:string):Promise<{body:Uint8Array<ArrayBuffer>;size:number;httpMetadata:{contentType:string};arrayBuffer():Promise<ArrayBuffer>;text():Promise<string>;json<T=any>():Promise<T>}|null>;delete(key:string):Promise<void>;inboxDirectory():Promise<string>;listInbox():Promise<{name:string;size:number}[]>;inboxInfo(name:string):Promise<{name:string;size:number;stream(start?:number,end?:number):ReadableStream<Uint8Array>}|null>;binaryFilename(key:string):Promise<string>;importInbox(name:string,key:string):Promise<{size:number}>;binaryInfo(key:string):Promise<{size:number;stream(start:number,end:number):ReadableStream<Uint8Array>}|null>;deleteBinary(key:string):Promise<void>;restoreInbox(name:string,key:string):Promise<void>;}
export function clientIp(req:Request):string;
export function requestOrigin(req:Request):string;
