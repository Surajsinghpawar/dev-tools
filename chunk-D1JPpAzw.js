import{t as E}from"./chunk-rFq6I8Bl.js";import{o as i,r as N,s as p}from"./chunk-BCnJxISX.js";import{t as Q}from"./chunk-Sl-WuBSE.js";import{r as ee}from"./chunk-BPw5nY0U.js";import"./chunk-C_6HI-wW.js";import{Dt as h,Ft as jC,G as Qz,Gt as ni,I as LS,K as Ra,L as MS,M as Id,Nt as ib,Ot as ha,Yt as q,Zt as qm,bt as cy,dt as _a,nt as Wz,ut as _S,v as Cd,x as Dd}from"./main-ZZ2ZUXDZ.js";function I(t){let e=i[t]??i.tsql,a=N(`id`,t),r=N(`customer_id`,t),s=N(`created_at`,t),n=N(`name`,t),i$1=N(`orders`,t),b=t===`tsql`?`SELECT TOP (10) ${a}, ${n}
FROM ${i$1}
ORDER BY ${s} DESC;`:t===`oracle`?`SELECT ${a}, ${n}
FROM ${i$1}
ORDER BY ${s} DESC
FETCH FIRST 10 ROWS ONLY;
-- Legacy Oracle <= 11g: WHERE ROWNUM <= 10`:`SELECT ${a}, ${n}
FROM ${i$1}
ORDER BY ${s} DESC
LIMIT 10;`,F=t===`tsql`||t===`oracle`?`SELECT ${a}, ${n}
FROM ${i$1}
ORDER BY ${s} DESC
OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;`:`SELECT ${a}, ${n}
FROM ${i$1}
ORDER BY ${s} DESC
LIMIT 10 OFFSET 20;`,P=t===`tsql`?`MERGE INTO ${i$1} AS target
USING (VALUES (@id, @name)) AS src (${a}, ${n})
ON target.${a} = src.${a}
WHEN MATCHED THEN UPDATE SET ${n} = src.${n}
WHEN NOT MATCHED THEN INSERT (${a}, ${n}) VALUES (src.${a}, src.${n});`:t===`postgres`||t===`sqlite`?`INSERT INTO ${i$1} (${a}, ${n})
VALUES (${e.paramPrefix.startsWith(`$`)?`$1, $2`:`?1, ?2`})
ON CONFLICT (${a}) DO UPDATE
SET ${n} = EXCLUDED.${n};`:t===`mysql`||t===`mariadb`?`INSERT INTO ${i$1} (${a}, ${n}) VALUES (?, ?)
ON DUPLICATE KEY UPDATE ${n} = VALUES(${n});`:`MERGE INTO ${i$1} target
USING (SELECT ${e.paramPrefix.startsWith(`:`)?`:id`:`?`} AS id, ${e.paramPrefix.startsWith(`:`)?`:name`:`?`} AS name${t===`oracle`?` FROM dual`:``}) src
ON (target.${a} = src.id)
WHEN MATCHED THEN UPDATE SET target.${n} = src.name
WHEN NOT MATCHED THEN INSERT (${a}, ${n}) VALUES (src.id, src.name);`,v=t===`tsql`||t===`postgres`||t===`bigquery`?`SELECT ${r}, STRING_AGG(${n}, ', ') AS items
FROM ${i$1}
GROUP BY ${r};`:t===`mysql`||t===`mariadb`||t===`sqlite`?`SELECT ${r}, GROUP_CONCAT(${n} SEPARATOR ', ') AS items
FROM ${i$1}
GROUP BY ${r};`:`SELECT ${r}, LISTAGG(${n}, ', ') WITHIN GROUP (ORDER BY ${n}) AS items
FROM ${i$1}
GROUP BY ${r};`,U=t===`tsql`?`SELECT ${e.currentTimestamp}, DATEADD(DAY, -7, ${e.currentTimestamp}) AS seven_days_ago,
  DATEDIFF(DAY, ${s}, ${e.currentTimestamp}) AS age_days
FROM ${i$1};`:t===`postgres`?`SELECT ${e.currentTimestamp}, (${e.currentTimestamp} - INTERVAL '7 days') AS seven_days_ago,
  EXTRACT(DAY FROM (${e.currentTimestamp} - ${s})) AS age_days
FROM ${i$1};`:t===`mysql`||t===`mariadb`?`SELECT ${e.currentTimestamp}, DATE_SUB(${e.currentTimestamp}, INTERVAL 7 DAY) AS seven_days_ago,
  DATEDIFF(${e.currentTimestamp}, ${s}) AS age_days
FROM ${i$1};`:t===`oracle`?`SELECT ${e.currentTimestamp}, (${e.currentTimestamp} - INTERVAL '7' DAY) AS seven_days_ago
FROM ${i$1};`:`SELECT ${e.currentTimestamp}, DATE('now', '-7 days') AS seven_days_ago
FROM ${i$1};`,x=[`-- Identifier Quoting: ${e.quoteStyle} (${e.quoteOpen}col${e.quoteClose})`,`-- Parameter Style:    ${e.paramPrefix}`,`-- Auto-Increment:     ${e.autoIncrementSyntax}`,`-- Pagination:         ${e.paginationSyntax}`,`-- String Concat:      ${e.concatOperator}`,`-- Boolean Literals:   ${e.boolTrue} / ${e.boolFalse}`,`-- .NET Provider:      ${e.dotnetProvider}`].join(`
`);return[{id:`meta`,title:`${e.label} Quick Syntax`,summary:`Identifiers, params, identity, concat & .NET provider`,snippet:x},{id:`topn`,title:`Top N Rows`,summary:`Preferred ${e.label} row limiting`,snippet:b},{id:`page`,title:`Keyset / Offset Pagination`,summary:`Page 3 (skip 20, take 10)`,snippet:F},{id:`upsert`,title:`UPSERT (Insert or Update)`,summary:`Single-statement atomic upsert pattern`,snippet:P},{id:`agg`,title:`String Aggregation`,summary:`Join grouped rows into comma-separated text`,snippet:v},{id:`date`,title:`Current UTC & Date Math`,summary:`Subtract days & compute date diff`,snippet:U}]}var H=(t,e)=>e.id;function Y(t,e){if(t&1&&(ha(0,`app-editor-panel`,6)(1,`pre`,7),ib(2),Dd()()),t&2){let a=e.$implicit,r=LS();qm(`title`,a.title)(`text`,a.snippet)(`hasContent`,!0)(`valid`,!0)(`validLabel`,r.dialectLabel())(`infoLabel`,a.summary)(`showStatusBar`,!0)(`resizable`,!1)(`showOutputActions`,!0)(`outputPayload`,a.snippet)(`downloadFilename`,a.id+`-`+r.dialect()+`.sql`),jC(2),cy(a.snippet)}}var M=class t{dialectService=h(p);dialect=q(this.dialectService.dialect());dialectLabel=Ra(()=>i[this.dialect()]?.label??this.dialect());cards=Ra(()=>I(this.dialect()));setDialect(e){this.dialect.set(e),this.dialectService.setDialect(e)}resetSample(){this.setDialect(`tsql`)}static ɵfac=function(a){return new(a||t)};static ɵcmp=ni({type:t,selectors:[[`app-sql-cheatsheet`]],decls:11,vars:2,consts:[[`toolPath`,`sql-cheatsheet`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[`toolOptions`,``],[3,`dialectChange`,`dialect`],[1,`dt-workspace-grid`],[`mode`,`output`,3,`title`,`text`,`hasContent`,`valid`,`validLabel`,`infoLabel`,`showStatusBar`,`resizable`,`showOutputActions`,`outputPayload`,`downloadFilename`],[1,`code-output`]],template:function(a,r){a&1&&(ha(0,`app-tool-shell`,0)(1,`div`,1)(2,`button`,2),_a(`click`,function(){return r.resetSample()}),ha(3,`mat-icon`),ib(4,`auto_fix_high`),Dd(),ib(5,` Load Sample `),Dd()(),Cd(6,3),ha(7,`app-sql-dialect-selector`,4),_a(`dialectChange`,function(n){return r.setDialect(n)}),Dd(),Id(),ha(8,`div`,5),_S(9,Y,3,12,`app-editor-panel`,6,H),Dd()()),a&2&&(qm(`hasOptions`,!0),jC(7),qm(`dialect`,r.dialect()),jC(2),MS(r.cards()))},dependencies:[Qz,Wz,ee,Q,E],encapsulation:2})};export{M as SqlCheatsheetTool};