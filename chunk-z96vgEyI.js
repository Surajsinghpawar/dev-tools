import{n as G$1}from"./chunk-C8p76Xfa.js";import{n as l}from"./chunk-DL8-VpUs.js";import{t as c}from"./chunk-smOKHKpl.js";import{n as m$1,r as x}from"./chunk-CjNYiFUj.js";import{t as D}from"./chunk-DWAURrKX.js";import{n as P,t as B}from"./chunk-C9XEMS8n.js";import{l as v}from"./chunk-CmkDl6K1.js";import{t as b$1}from"./chunk-DIqV4aJE.js";function b(a,e=`Item`){return a.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/[^A-Za-z0-9_\s-]+/g,` `).split(/[\s_-]+/).filter(Boolean).map(l=>l.charAt(0).toUpperCase()+l.slice(1)).join(``)||e}function w(a){return b(a,`item`).replace(/([a-z0-9])([A-Z])/g,`$1-$2`).toLowerCase()}function m(a){return b(a,`item`).replace(/([a-z0-9])([A-Z])/g,`$1_$2`).toLowerCase()}function Y(a,e){let t=a.replace(`?`,``).trim().toLowerCase();return t===`int`||t===`int32`?`INT`:t===`long`||t===`int64`?`BIGINT`:t===`bool`||t===`boolean`?e===`tsql`?`BIT`:`BOOLEAN`:t===`decimal`||t===`double`||t===`float`?`DECIMAL(18, 2)`:t===`guid`?e===`tsql`?`UNIQUEIDENTIFIER`:e===`postgres`?`UUID`:`CHAR(36)`:t===`datetime`||t===`datetimeoffset`?e===`tsql`?`DATETIME2`:e===`postgres`?`TIMESTAMPTZ`:`DATETIME`:e===`tsql`?`NVARCHAR(150)`:`VARCHAR(150)`}function G(a,e,t){let{props:l}=m$1(a);return`CREATE TABLE ${e} (
${l.map((i,A)=>{let E=Y(i.type,t),f=i.nullable?`NULL`:`NOT NULL`,s=A===0&&/^(?:id|[a-z]+id)$/i.test(i.name)?` PRIMARY KEY`:``;return`  ${i.name} ${E} ${f}${s}`}).join(`,
`)}
);`}function Q(a){let e=a.trim();return/CREATE\s+TABLE\b/i.test(e)?`ddl`:e.startsWith(`{`)||e.startsWith(`[`)?`json`:/\b(?:class|record)\s+[A-Za-z_]\w*/.test(e)?`csharp`:`json`}function pe(a,e={}){let t=a.trim();if(!t)throw new Error(`Paste a SQL CREATE TABLE script, JSON payload, or C# DTO class first.`);let l$1=e.dialect??`postgres`,g=e.apiStyle??`minimal`,i=e.namespace?.trim()||`MyApp.Features`,A=e.useMaterialForm??!0,E=e.includeEfContext??!0,f=e.inputKind&&e.inputKind!==`auto`?e.inputKind:Q(t),s=t,N=m(e.entityName||`orders`);if(f===`json`){let r;try{r=JSON.parse(t)}catch{let y=b$1(t);if(!y)throw new Error(`Could not parse input as valid JSON.`);r=JSON.parse(y)}let c=Array.isArray(r)?r.filter(y=>!!(y&&typeof y==`object`&&!Array.isArray(y))):r&&typeof r==`object`?[r]:[];if(!c.length)throw new Error(`JSON input must be an object or array of objects.`);s=v(c,{tableName:N,dialect:l$1,mode:`ddl`,batchInsert:!1,snakeCaseColumns:!0})}else if(f===`csharp`){let r=m$1(t);N=m(e.entityName?.trim()||r.className.replace(/(?:Dto|Request|Model)$/i,``)||`Item`),s=G(t,N,l$1)}else{let r=B(t);N=e.entityName?.trim()?m(e.entityName):r.tableName}let p=B(s),q=e.entityName?.trim()||p.tableName,o=b(q,`Entity`).replace(/([^s])s$/i,`$1`)||b(q,`Entity`),d=o.endsWith(`s`)?o:`${o}s`,n=w(o),K=w(d),u=e.routePrefix?.trim()||`/api/${K}`,P$1=l(s,l$1),_=P(s,E?`efcore-dbcontext`:`csharp`,`${i}.${d}`,{efAnnotations:!0}),S=P(s,`csharp`,``,{efAnnotations:!0}),B$1=x(S,`fluent-validation`),j=c(S,g,u),v$1=g===`controller`?j:c(S,`controller`,u),V=G$1(v$1),J=P(s,`typescript`),C=D(S,{formName:`${o.charAt(0).toLowerCase()+o.slice(1)}Form`,useMaterial:A}),T=P(s,`json`),Z=[`@baseUrl = https://localhost:5001`,``,`### List ${d}`,`GET {{baseUrl}}${u}`,`Accept: application/json`,``,`### Get ${o} by id`,`GET {{baseUrl}}${u}/1`,`Accept: application/json`,``,`### Create ${o}`,`POST {{baseUrl}}${u}`,`Content-Type: application/json`,``,T,``,`### Update ${o}`,`PUT {{baseUrl}}${u}/1`,`Content-Type: application/json`,``,T,``,`### Delete ${o}`,`DELETE {{baseUrl}}${u}/1`].join(`
`),$=b(p.tableName,o),L=[{path:`${n}-slice/sql/01_${m(p.tableName)}.sql`,name:`01_${m(p.tableName)}.sql`,layer:`sql`,language:`sql`,content:s},{path:`${n}-slice/sql/02_${m(p.tableName)}_crud.sql`,name:`02_${m(p.tableName)}_crud.sql`,layer:`sql`,language:`sql`,content:P$1},{path:`${n}-slice/dotnet/Models/${$}.cs`,name:`${$}.cs`,layer:`dotnet`,language:`csharp`,content:_},{path:`${n}-slice/dotnet/Validators/${$}Validator.cs`,name:`${$}Validator.cs`,layer:`dotnet`,language:`csharp`,content:`namespace ${i}.${d};

${B$1}`},{path:`${n}-slice/dotnet/${g===`controller`?`Controllers/${d}Controller.cs`:`Endpoints/${$}Endpoints.cs`}`,name:g===`controller`?`${d}Controller.cs`:`${$}Endpoints.cs`,layer:`dotnet`,language:`csharp`,content:`namespace ${i}.${d};

${j}`},{path:`${n}-slice/angular/models/${n}.model.ts`,name:`${n}.model.ts`,layer:`angular`,language:`typescript`,content:J},{path:`${n}-slice/angular/services/${n}.service.ts`,name:`${n}.service.ts`,layer:`angular`,language:`typescript`,content:V},{path:`${n}-slice/angular/forms/${n}-form.ts`,name:`${n}-form.ts`,layer:`angular`,language:`typescript`,content:`${C.ts}

${C.matTable}`},{path:`${n}-slice/angular/forms/${n}-form.html`,name:`${n}-form.html`,layer:`angular`,language:`html`,content:C.html},{path:`${n}-slice/tests/${n}.http`,name:`${n}.http`,layer:`tests`,language:`http`,content:Z},{path:`${n}-slice/tests/${n}.fixture.json`,name:`${n}.fixture.json`,layer:`tests`,language:`json`,content:T}],z=L.reduce((r,c)=>r+c.content.split(/\r?\n/).length,0),H=L.reduce((r,c)=>r+new TextEncoder().encode(c.content).length,0);return{detectedKind:f,entityName:o,tableName:p.tableName,files:L,totalLines:z,totalBytes:H}}var de=[{id:`orders-ddl`,label:`SQL DDL (Orders)`,kind:`ddl`,payload:`CREATE TABLE dbo.Orders (
  OrderId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  CustomerEmail NVARCHAR(120) NOT NULL,
  TotalAmount DECIMAL(18, 2) NOT NULL,
  Status NVARCHAR(32) NOT NULL,
  Notes NVARCHAR(500) NULL,
  IsExpedited BIT NOT NULL
);`},{id:`product-json`,label:`JSON Payload (Product)`,kind:`json`,payload:`{
  "product_id": 1042,
  "sku": "SKU-9001",
  "title": "Mechanical Keyboard",
  "price": 149.99,
  "in_stock": true,
  "support_url": "https://shop.example.com/kb"
}`},{id:`customer-dto`,label:`C# DTO (Customer)`,kind:`csharp`,payload:`public class CustomerDto
{
    public int Id { get; set; }
    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public bool IsActive { get; set; }
}`}];export{de as n,pe as r,Q as t};