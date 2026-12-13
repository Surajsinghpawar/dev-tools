import{t as E}from"./chunk-ji21JDkQ.js";import{t as d}from"./chunk-BdMKTwid.js";import{$r as r,Et as gE,F as EI,Ft as kf,Gt as oc,Jt as qE,Nt as jf,O as $n,Qr as p,Tt as fy,dt as Xf,gt as aE,jt as ic,nn as tc,on as w,rt as Rv,un as zo,w as lg,x as dg,yt as cE}from"./main-B2T73NT4.js";import{t as Q}from"./chunk-Dvr2aaix.js";import"./chunk-BYWyYv6x.js";import{t as R}from"./chunk-CTtvGIZG.js";import"./chunk-klUVZ6z7.js";function I(t){let e=r[t]??r.tsql,a=p(`id`,t),r$1=p(`customer_id`,t),s=p(`created_at`,t),n=p(`name`,t),i=p(`orders`,t),b=t===`tsql`?`SELECT TOP (10) ${a}, ${n}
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
`);return[{id:`meta`,title:`${e.label} Quick Syntax`,summary:`Identifiers, params, identity, concat & .NET provider`,snippet:x},{id:`topn`,title:`Top N Rows`,summary:`Preferred ${e.label} row limiting`,snippet:b},{id:`page`,title:`Keyset / Offset Pagination`,summary:`Page 3 (skip 20, take 10)`,snippet:F},{id:`upsert`,title:`UPSERT (Insert or Update)`,summary:`Single-statement atomic upsert pattern`,snippet:P},{id:`agg`,title:`String Aggregation`,summary:`Join grouped rows into comma-separated text`,snippet:v},{id:`date`,title:`Current UTC & Date Math`,summary:`Subtract days & compute date diff`,snippet:U}]}var H=(t,e)=>e.id;function Y(t,e){if(t&1&&(zo(0,`app-editor-panel`,6)(1,`pre`,7),qE(2),tc()()),t&2){let a=e.$implicit,r=gE();kf(`title`,a.title)(`text`,a.snippet)(`hasContent`,!0)(`valid`,!0)(`validLabel`,r.dialectLabel())(`infoLabel`,a.summary)(`showStatusBar`,!0)(`resizable`,!1)(`showOutputActions`,!0)(`outputPayload`,a.snippet)(`downloadFilename`,a.id+`-`+r.dialect()+`.sql`),fy(2),Xf(a.snippet)}}var M=class t{dialectService=w(d);dialect=$n(this.dialectService.dialect());dialectLabel=EI(()=>r[this.dialect()]?.label??this.dialect());cards=EI(()=>I(this.dialect()));setDialect(e){this.dialect.set(e),this.dialectService.setDialect(e)}resetSample(){this.setDialect(`tsql`)}static ɵfac=function(a){return new(a||t)};static ɵcmp=Rv({type:t,selectors:[[`app-sql-cheatsheet`]],decls:11,vars:2,consts:[[`toolPath`,`sql-cheatsheet`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[`toolOptions`,``],[3,`dialectChange`,`dialect`],[1,`dt-workspace-grid`],[`mode`,`output`,3,`title`,`text`,`hasContent`,`valid`,`validLabel`,`infoLabel`,`showStatusBar`,`resizable`,`showOutputActions`,`outputPayload`,`downloadFilename`],[1,`code-output`]],template:function(a,r){a&1&&(zo(0,`app-tool-shell`,0)(1,`div`,1)(2,`button`,2),jf(`click`,function(){return r.resetSample()}),zo(3,`mat-icon`),qE(4,`auto_fix_high`),tc(),qE(5,` Load Sample `),tc()(),oc(6,3),zo(7,`app-sql-dialect-selector`,4),jf(`dialectChange`,function(n){return r.setDialect(n)}),tc(),ic(),zo(8,`div`,5),aE(9,Y,3,12,`app-editor-panel`,6,H),tc()()),a&2&&(kf(`hasOptions`,!0),fy(7),kf(`dialect`,r.dialect()),fy(2),cE(r.cards()))},dependencies:[dg,lg,R,Q,E],encapsulation:2})};export{M as SqlCheatsheetTool};