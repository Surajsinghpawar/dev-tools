import{t as E}from"./chunk-BWDby8Dh.js";import{t as d}from"./chunk-DcDModlM.js";import{o as p,s as r}from"./chunk-C09FJn09.js";import{t as Y$1}from"./chunk-D4y4mLee.js";import"./chunk-C3IEjXCS.js";import"./chunk-DIUpoe3K.js";import{t as B}from"./chunk-Bx9Sml-s.js";import{$t as nc,Ht as jf,I as $n,Kt as lE,U as DI,Wt as kf,Xt as mE,Y as GE,an as py,fn as sc,h as Ge,kt as cE,nt as Lv,ut as Qo,v as Ue,xt as Xf,yn as w,zt as ic}from"./main-F5GVV4YQ.js";import"./chunk-CSKLgQX_.js";function I(t){let e=r[t]??r.tsql,a=p(`id`,t),r$1=p(`customer_id`,t),s=p(`created_at`,t),n=p(`name`,t),i=p(`orders`,t),b=t===`tsql`?`SELECT TOP (10) ${a}, ${n}
FROM ${i}
ORDER BY ${s} DESC;`:t===`oracle`?`SELECT ${a}, ${n}
FROM ${i}
ORDER BY ${s} DESC
FETCH FIRST 10 ROWS ONLY;
-- Legacy Oracle <= 11g: WHERE ROWNUM <= 10`:`SELECT ${a}, ${n}
FROM ${i}
ORDER BY ${s} DESC
LIMIT 10;`,F=t===`tsql`||t===`oracle`?`SELECT ${a}, ${n}
FROM ${i}
ORDER BY ${s} DESC
OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;`:`SELECT ${a}, ${n}
FROM ${i}
ORDER BY ${s} DESC
LIMIT 10 OFFSET 20;`,P=t===`tsql`?`MERGE INTO ${i} AS target
USING (VALUES (@id, @name)) AS src (${a}, ${n})
ON target.${a} = src.${a}
WHEN MATCHED THEN UPDATE SET ${n} = src.${n}
WHEN NOT MATCHED THEN INSERT (${a}, ${n}) VALUES (src.${a}, src.${n});`:t===`postgres`||t===`sqlite`?`INSERT INTO ${i} (${a}, ${n})
VALUES (${e.paramPrefix.startsWith(`$`)?`$1, $2`:`?1, ?2`})
ON CONFLICT (${a}) DO UPDATE
SET ${n} = EXCLUDED.${n};`:t===`mysql`||t===`mariadb`?`INSERT INTO ${i} (${a}, ${n}) VALUES (?, ?)
ON DUPLICATE KEY UPDATE ${n} = VALUES(${n});`:`MERGE INTO ${i} target
USING (SELECT ${e.paramPrefix.startsWith(`:`)?`:id`:`?`} AS id, ${e.paramPrefix.startsWith(`:`)?`:name`:`?`} AS name${t===`oracle`?` FROM dual`:``}) src
ON (target.${a} = src.id)
WHEN MATCHED THEN UPDATE SET target.${n} = src.name
WHEN NOT MATCHED THEN INSERT (${a}, ${n}) VALUES (src.id, src.name);`,v=t===`tsql`||t===`postgres`||t===`bigquery`?`SELECT ${r$1}, STRING_AGG(${n}, ', ') AS items
FROM ${i}
GROUP BY ${r$1};`:t===`mysql`||t===`mariadb`||t===`sqlite`?`SELECT ${r$1}, GROUP_CONCAT(${n} SEPARATOR ', ') AS items
FROM ${i}
GROUP BY ${r$1};`:`SELECT ${r$1}, LISTAGG(${n}, ', ') WITHIN GROUP (ORDER BY ${n}) AS items
FROM ${i}
GROUP BY ${r$1};`,U=t===`tsql`?`SELECT ${e.currentTimestamp}, DATEADD(DAY, -7, ${e.currentTimestamp}) AS seven_days_ago,
  DATEDIFF(DAY, ${s}, ${e.currentTimestamp}) AS age_days
FROM ${i};`:t===`postgres`?`SELECT ${e.currentTimestamp}, (${e.currentTimestamp} - INTERVAL '7 days') AS seven_days_ago,
  EXTRACT(DAY FROM (${e.currentTimestamp} - ${s})) AS age_days
FROM ${i};`:t===`mysql`||t===`mariadb`?`SELECT ${e.currentTimestamp}, DATE_SUB(${e.currentTimestamp}, INTERVAL 7 DAY) AS seven_days_ago,
  DATEDIFF(${e.currentTimestamp}, ${s}) AS age_days
FROM ${i};`:t===`oracle`?`SELECT ${e.currentTimestamp}, (${e.currentTimestamp} - INTERVAL '7' DAY) AS seven_days_ago
FROM ${i};`:`SELECT ${e.currentTimestamp}, DATE('now', '-7 days') AS seven_days_ago
FROM ${i};`,x=[`-- Identifier Quoting: ${e.quoteStyle} (${e.quoteOpen}col${e.quoteClose})`,`-- Parameter Style:    ${e.paramPrefix}`,`-- Auto-Increment:     ${e.autoIncrementSyntax}`,`-- Pagination:         ${e.paginationSyntax}`,`-- String Concat:      ${e.concatOperator}`,`-- Boolean Literals:   ${e.boolTrue} / ${e.boolFalse}`,`-- .NET Provider:      ${e.dotnetProvider}`].join(`
`);return[{id:`meta`,title:`${e.label} Quick Syntax`,summary:`Identifiers, params, identity, concat & .NET provider`,snippet:x},{id:`topn`,title:`Top N Rows`,summary:`Preferred ${e.label} row limiting`,snippet:b},{id:`page`,title:`Keyset / Offset Pagination`,summary:`Page 3 (skip 20, take 10)`,snippet:F},{id:`upsert`,title:`UPSERT (Insert or Update)`,summary:`Single-statement atomic upsert pattern`,snippet:P},{id:`agg`,title:`String Aggregation`,summary:`Join grouped rows into comma-separated text`,snippet:v},{id:`date`,title:`Current UTC & Date Math`,summary:`Subtract days & compute date diff`,snippet:U}]}var H=(t,e)=>e.id;function Y(t,e){if(t&1&&(Qo(0,`app-editor-panel`,6)(1,`pre`,7),GE(2),nc()()),t&2){let a=e.$implicit,r=mE();kf(`title`,a.title)(`text`,a.snippet)(`hasContent`,!0)(`valid`,!0)(`validLabel`,r.dialectLabel())(`infoLabel`,a.summary)(`showStatusBar`,!0)(`resizable`,!1)(`showOutputActions`,!0)(`outputPayload`,a.snippet)(`downloadFilename`,a.id+`-`+r.dialect()+`.sql`),py(2),Xf(a.snippet)}}var M=class t{dialectService=w(d);dialect=$n(this.dialectService.dialect());dialectLabel=DI(()=>r[this.dialect()]?.label??this.dialect());cards=DI(()=>I(this.dialect()));setDialect(e){this.dialect.set(e),this.dialectService.setDialect(e)}resetSample(){this.setDialect(`tsql`)}static ɵfac=function(a){return new(a||t)};static ɵcmp=Lv({type:t,selectors:[[`app-sql-cheatsheet`]],decls:11,vars:2,consts:[[`toolPath`,`sql-cheatsheet`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[`toolOptions`,``],[3,`dialectChange`,`dialect`],[1,`dt-workspace-grid`],[`mode`,`output`,3,`title`,`text`,`hasContent`,`valid`,`validLabel`,`infoLabel`,`showStatusBar`,`resizable`,`showOutputActions`,`outputPayload`,`downloadFilename`],[1,`code-output`]],template:function(a,r){a&1&&(Qo(0,`app-tool-shell`,0)(1,`div`,1)(2,`button`,2),jf(`click`,function(){return r.resetSample()}),Qo(3,`mat-icon`),GE(4,`auto_fix_high`),nc(),GE(5,` Load Sample `),nc()(),ic(6,3),Qo(7,`app-sql-dialect-selector`,4),jf(`dialectChange`,function(n){return r.setDialect(n)}),nc(),sc(),Qo(8,`div`,5),cE(9,Y,3,12,`app-editor-panel`,6,H),nc()()),a&2&&(kf(`hasOptions`,!0),py(7),kf(`dialect`,r.dialect()),py(2),lE(r.cards()))},dependencies:[Ue,Ge,B,Y$1,E],encapsulation:2})};export{M as SqlCheatsheetTool};