import{t as Y}from"./chunk-DBgv_Ntu.js";import{t as I}from"./chunk-DFSKYKUV.js";import"./chunk-ByRO_J10.js";import"./chunk-DY8hp3lI.js";import{t as B}from"./chunk-Dgag1Wh2.js";import{$n as xI,B as sp,Cn as jc,Gn as uv,Gt as Tp,H as ts,It as Qp,Kt as UD,L as np,Lt as RD,Rt as Rc,St as Mp,Tt as NI,V as tp,Vt as SI,Z as CI,bn as hi,cn as bD,f as Xt,fn as dD,ft as Gp,ir as l,kt as PD,ln as bI,n as se$1,nn as _I,nt as D$1,on as ar,p as Zt,pn as eD,un as bp,ut as Fc,wn as jp,xt as ME}from"./main-7ZSGGC7A.js";import"./chunk-CO0Rd6Kx.js";var te=`enum OrderStatus {
  PENDING
  PAID
  SHIPPED
  CANCELLED
}

type Customer {
  id: ID!
  name: String!
  email: String
  vip: Boolean!
}

type Order {
  id: ID!
  total: Float!
  status: OrderStatus!
  customer: Customer!
  items: [String!]!
  createdAt: String!
}

input CreateOrderInput {
  customerId: ID!
  total: Float!
  items: [String!]!
}

type Query {
  order(id: ID!): Order
  orders(status: OrderStatus): [Order!]!
}

type Mutation {
  createOrder(input: CreateOrderInput!): Order!
}`;var ne=`query GetOrder($id: ID!) {
  order(id: $id) {
    id
    total
    status
    customer {
      name
      email
    }
  }
}`;function se(n){let a=n.trim(),t=a.endsWith(`!`),e=a.includes(`[`);return{baseType:a.replace(/[!\[\]\s]/g,``),isList:e,isNonNull:t}}function x(n){let a=[],t=[],e=n.replace(/#[^\r\n]*/g,``).replace(/"""[\s\S]*?"""/g,``),r=0;for(let o of e)if(o===`{`?r++:o===`}`&&r--,r<0){t.push(`Unexpected closing brace "}" in GraphQL SDL.`);break}r>0&&t.push(`Unclosed brace(s) in GraphQL SDL (${r} missing "}").`);let p=/\b(type|input|interface|enum)\s+([A-Za-z_]\w*)[^{]*\{([\s\S]*?)\}/g,i;for(;(i=p.exec(e))!==null;){let o=i[1],h=i[2],I=i[3];if(o===`enum`){let T=I.split(/[\s,]+/).map(_=>_.trim()).filter(_=>/^[A-Za-z_]\w*$/.test(_));a.push({kind:o,name:h,fields:[],enumValues:T})}else{let T=[];for(let _ of I.split(/\r?\n/)){let k=_.trim().replace(/,$/,``);if(!k)continue;let q=/^([A-Za-z_]\w*)(?:\(([^)]*)\))?\s*:\s*([[\]A-Za-z0-9_!]+)$/.exec(k);if(!q){t.push(`Unrecognized field line in ${o} ${h}: "${k}"`);continue}let oe=se(q[3]);T.push(l({name:q[1],args:q[2]?.trim()??``,type:q[3]},oe))}a.push({kind:o,name:h,fields:T,enumValues:[]})}}let g=a.find(o=>o.name===`Query`),s=a.find(o=>o.name===`Mutation`);return{types:a,errors:t,stats:{types:a.filter(o=>o.kind===`type`||o.kind===`interface`).length,inputs:a.filter(o=>o.kind===`input`).length,enums:a.filter(o=>o.kind===`enum`).length,operations:(g?.fields.length??0)+(s?.fields.length??0)}}}function ae(n,a){let t=[],e=n.replace(/#[^\r\n]*/g,``).trim();if(!e)return t;let r=0;for(let o of e)if(o===`{`?r++:o===`}`&&r--,r<0)return t.push(`Unexpected "}" in query.`),t;r!==0&&t.push(`Unbalanced braces in query (depth ${r}).`);let p=/^\s*(query|mutation|subscription)?\s*(?:[A-Za-z_]\w*)?(?:\([^)]*\))?\s*\{([\s\S]*)\}\s*$/i.exec(e);if(!p)return t.push(`Query must be wrapped in "{ ... }" selection set.`),t;let i=(p[1]??`query`).toLowerCase(),g=i===`mutation`?`Mutation`:i===`subscription`?`Subscription`:`Query`,s=a.types.find(o=>o.name===g);if(s){let o=/^\s*(?:[A-Za-z_]\w*\s*:\s*)?([A-Za-z_]\w*)/.exec(p[2]);o&&!s.fields.some(h=>h.name===o[1])&&t.push(`Field "${o[1]}" does not exist on root type ${g}.`)}return t}function le(n){let a=n.replace(/\{/g,` {
`).replace(/\}/g,`
}
`).split(/\r?\n/).map(r=>r.trim()).filter(Boolean),t=0,e=[];for(let r of a)r.startsWith(`}`)&&(t=Math.max(0,t-1)),e.push(`${`  `.repeat(t)}${r}`),r.endsWith(`{`)&&t++,r===`}`&&e.push(``);return e.join(`
`).replace(/\n{3,}/g,`

`).trim()}function pe(n){let t={ID:`string`,String:`string`,Int:`number`,Float:`number`,Boolean:`boolean`}[n.baseType]??n.baseType;return n.isList?`${t}[]`:t}function ue(n){let t={ID:`string`,String:`string`,Int:`int`,Float:`double`,Boolean:`bool`}[n.baseType]??n.baseType,e=n.isList?`List<${t}>`:t;return n.isNonNull?e:`${e}?`}function de(n,a){let t;return n.baseType===`ID`||n.baseType===`String`?t=`z.string()`:n.baseType===`Int`?t=`z.number().int()`:n.baseType===`Float`?t=`z.number()`:n.baseType===`Boolean`?t=`z.boolean()`:a.has(n.baseType)?t=`${n.baseType}Schema`:t=`${n.baseType}Schema`,n.isList&&(t=`z.array(${t})`),n.isNonNull||(t+=`.nullable().optional()`),t}function re(n,a,t=0){if(t>3)return null;let e=()=>{if(n.baseType===`ID`)return`${n.name}_101`;if(n.baseType===`String`)return/email/i.test(n.name)?`ada@example.com`:/date|at$/i.test(n.name)?`2026-12-21T00:00:00Z`:`Sample ${n.name}`;if(n.baseType===`Int`)return 42;if(n.baseType===`Float`)return 149.95;if(n.baseType===`Boolean`)return!0;let r=a.types.find(i=>i.name===n.baseType);if(!r)return null;if(r.kind===`enum`)return r.enumValues[0]??`VALUE`;let p={};for(let i of r.fields)p[i.name]=re(i,a,t+1);return p};return n.isList?[e()]:e()}function D(n,a){if(a===`formatted`)return le(n);let t=x(n),e=t.types.filter(i=>i.name!==`Query`&&i.name!==`Mutation`&&i.name!==`Subscription`);if(a===`typescript`)return e.map(i=>{if(i.kind===`enum`)return`export type ${i.name} = ${i.enumValues.map(s=>`'${s}'`).join(` | `)};`;let g=i.fields.map(s=>`  ${s.name}${s.isNonNull?``:`?`}: ${pe(s)};`);return`export interface ${i.name} {
${g.join(`
`)}
}`}).join(`

`);if(a===`csharp`)return e.map(i=>{if(i.kind===`enum`)return`public enum ${i.name}
{
${i.enumValues.map(s=>`    ${s},`).join(`
`)}
}`;let g=i.fields.map(s=>{let o=s.name[0].toUpperCase()+s.name.slice(1);return`    ${ue(s)} ${o}`});return`public record ${i.name}(
${g.join(`,
`)}
);`}).join(`

`);if(a===`zod`){let i=new Set(e.filter(s=>s.kind===`enum`).map(s=>s.name));return`import { z } from 'zod';

${e.map(s=>{if(s.kind===`enum`)return`export const ${s.name}Schema = z.enum([${s.enumValues.map(h=>JSON.stringify(h)).join(`, `)}]);`;let o=s.fields.map(h=>`  ${h.name}: ${de(h,i)},`);return`export const ${s.name}Schema = z.object({
${o.join(`
`)}
});`}).join(`

`)}
`}let r=t.types.find(i=>i.name===`Query`)??e[0],p={};if(r&&r.kind!==`enum`)for(let i of r.fields)p[i.name]=re(i,t,0);return JSON.stringify({data:p},null,2)}var ce=(n,a,t)=>({sdl:n,query:a,target:t});function me(n,a){n&1&&(hi(0,`span`,13),dD(1,`Query valid`),Rc())}function he(n,a){if(n&1&&(hi(0,`div`,15),dD(1),Rc()),n&2){let t=a.$implicit;uv(),Gp(t)}}function ge(n,a){if(n&1&&(hi(0,`span`),dD(1),Rc()),n&2){let t=a.$implicit;eD(`syntax-`+t.type),uv(),Gp(t.text)}}var ie=class n{handoff=D$1(ts);sdl=ar(``);query=ar(``);target=ar(`typescript`);parsed=UD(()=>x(this.sdl()));queryIssues=UD(()=>ae(this.query(),this.parsed()));allIssues=UD(()=>[...this.parsed().errors,...this.queryIssues()]);output=UD(()=>this.sdl().trim()?D(this.sdl(),this.target()):``);outputLang=UD(()=>{let a=this.target();return a===`csharp`?`csharp`:a===`mock-json`?`json`:`typescript`});downloadName=UD(()=>{let a=this.target();return a===`csharp`?`GraphqlModels.cs`:a===`zod`?`graphql.zod.ts`:a===`mock-json`?`graphql-mock.json`:a===`formatted`?`schema.graphql`:`graphql-models.ts`});ngOnInit(){let a=this.handoff.consume(`graphql-studio`);if(a){this.updateSdl(a);return}let t=sp();if(t?.target&&this.target.set(t.target),typeof t?.query==`string`&&this.query.set(t.query),typeof t?.sdl==`string`){this.updateSdl(t.sdl);return}let e=np(`graphql-studio`);if(e){this.sdl.set(e);return}se$1(`graphql-studio`)&&this.loadSample()}updateSdl(a){this.sdl.set(a),tp(`graphql-studio`,a)}formatSdl(){this.sdl().trim()&&this.updateSdl(D(this.sdl(),`formatted`))}loadSample(){this.updateSdl(te),this.query.set(ne)}static ɵfac=function(t){return new(t||n)};static ɵcmp=ME({type:n,selectors:[[`app-graphql-studio`]],decls:40,vars:46,consts:[[`toolPath`,`graphql-studio`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[`toolOptions`,``],[`role`,`radiogroup`,`aria-label`,`GraphQL output target`,1,`seg-group`],[`type`,`button`,`role`,`radio`,1,`seg-btn`,3,`click`],[2,`font-size`,`var(--dt-font-xs)`,`color`,`var(--dt-text-muted)`,`margin-left`,`auto`],[1,`io-row`],[`title`,`GraphQL Schema (SDL) & Query`,`mode`,`input`,`uploadAccept`,`.graphql,.gql,.txt`,3,`pasteText`,`fileLoad`,`clearClick`,`exampleClick`,`text`,`hasContent`,`valid`,`validLabel`,`showPaste`,`showUpload`,`showClear`,`showExample`],[`spellcheck`,`false`,`placeholder`,`Paste GraphQL SDL (type, input, enum, Query, Mutation)...`,`aria-label`,`GraphQL SDL input`,1,`text-area`,2,`min-height`,`220px`,`flex`,`1 1 auto`,`resize`,`vertical`,3,`input`,`value`],[2,`border-top`,`1px solid var(--dt-border)`,`padding`,`10px 12px`,`background`,`var(--dt-surface-2)`,`display`,`flex`,`flex-direction`,`column`,`gap`,`6px`,`flex-shrink`,`0`],[2,`display`,`flex`,`align-items`,`center`,`justify-content`,`space-between`,`gap`,`8px`],[`for`,`gql-query-input`,2,`font-size`,`var(--dt-font-xs)`,`font-weight`,`700`,`color`,`var(--dt-text-muted)`,`text-transform`,`uppercase`,`letter-spacing`,`0.04em`],[2,`font-size`,`var(--dt-font-xs)`,`font-weight`,`600`,`color`,`var(--dt-success)`],[`id`,`gql-query-input`,`spellcheck`,`false`,`placeholder`,`query GetOrder { order(id: 1) { id } }`,`aria-label`,`GraphQL query input`,2,`width`,`100%`,`min-height`,`110px`,`margin`,`0`,`padding`,`10px 12px`,`box-sizing`,`border-box`,`background`,`var(--dt-code-bg)`,`color`,`var(--dt-code-fg)`,`font-family`,`var(--dt-code-font)`,`font-size`,`var(--dt-font-sm)`,`line-height`,`1.55`,`border`,`1px solid var(--dt-border)`,`border-radius`,`var(--dt-radius-sm)`,`outline`,`none`,`resize`,`vertical`,`display`,`block`,3,`input`,`value`],[2,`font-size`,`var(--dt-font-xs)`,`color`,`var(--dt-error)`,`font-weight`,`600`],[`title`,`Generated Output`,`mode`,`output`,`shareTool`,`graphql-studio`,3,`text`,`hasContent`,`valid`,`validLabel`,`showOutputActions`,`outputPayload`,`downloadFilename`,`shareState`],[1,`code-output`],[3,`class`]],template:function(t,e){t&1&&(hi(0,`app-tool-shell`,0)(1,`div`,1)(2,`button`,2),Mp(`click`,function(){return e.formatSdl()}),hi(3,`mat-icon`),dD(4,`format_align_left`),Rc(),dD(5,` Format SDL `),Rc(),hi(6,`button`,2),Mp(`click`,function(){return e.loadSample()}),hi(7,`mat-icon`),dD(8,`auto_fix_high`),Rc(),dD(9,` Load Sample `),Rc()(),Fc(10,3),hi(11,`div`,4)(12,`button`,5),Mp(`click`,function(){return e.target.set(`typescript`)}),dD(13,`TypeScript`),Rc(),hi(14,`button`,5),Mp(`click`,function(){return e.target.set(`csharp`)}),dD(15,`C# Records`),Rc(),hi(16,`button`,5),Mp(`click`,function(){return e.target.set(`zod`)}),dD(17,`Zod`),Rc(),hi(18,`button`,5),Mp(`click`,function(){return e.target.set(`mock-json`)}),dD(19,`Mock JSON`),Rc(),hi(20,`button`,5),Mp(`click`,function(){return e.target.set(`formatted`)}),dD(21,`Format SDL`),Rc()(),hi(22,`span`,6),dD(23),Rc(),jc(),hi(24,`div`,7)(25,`app-editor-panel`,8),Mp(`pasteText`,function(p){return e.updateSdl(p)})(`fileLoad`,function(p){return e.updateSdl(p.content)})(`clearClick`,function(){return e.updateSdl(``),e.query.set(``)})(`exampleClick`,function(){return e.loadSample()}),hi(26,`textarea`,9),Mp(`input`,function(p){return e.updateSdl(p.target.value)}),Rc(),hi(27,`div`,10)(28,`div`,11)(29,`label`,12),dD(30,`Query Validation (optional)`),Rc(),bI(31,me,2,0,`span`,13),Rc(),hi(32,`textarea`,14),Mp(`input`,function(p){return e.query.set(p.target.value)}),Rc(),NI(33,he,2,1,`div`,15,xI),Rc()(),hi(35,`app-editor-panel`,16)(36,`pre`,17),NI(37,ge,2,3,`span`,18,SI),RD(39,`syntaxHighlight`),Rc()()()()),t&2&&(Tp(`hasOptions`,!0),uv(12),jp(`active`,e.target()===`typescript`),bp(`aria-checked`,e.target()===`typescript`),uv(2),jp(`active`,e.target()===`csharp`),bp(`aria-checked`,e.target()===`csharp`),uv(2),jp(`active`,e.target()===`zod`),bp(`aria-checked`,e.target()===`zod`),uv(2),jp(`active`,e.target()===`mock-json`),bp(`aria-checked`,e.target()===`mock-json`),uv(2),jp(`active`,e.target()===`formatted`),bp(`aria-checked`,e.target()===`formatted`),uv(3),Qp(` `,e.parsed().stats.types,` types · `,e.parsed().stats.inputs,` inputs · `,e.parsed().stats.enums,` enums · `,e.parsed().stats.operations,` ops `),uv(2),Tp(`text`,e.sdl())(`hasContent`,!!e.sdl())(`valid`,e.allIssues().length===0)(`validLabel`,e.allIssues().length===0?`Valid SDL`:e.allIssues().length+` issue(s)`)(`showPaste`,!0)(`showUpload`,!0)(`showClear`,!0)(`showExample`,!0),uv(),Tp(`value`,e.sdl()),uv(5),CI(e.queryIssues().length===0&&e.query().trim()?31:-1),uv(),Tp(`value`,e.query()),uv(),_I(e.allIssues()),uv(2),Tp(`text`,e.output())(`hasContent`,!!e.output())(`valid`,!!e.output())(`validLabel`,e.target().toUpperCase())(`showOutputActions`,!!e.output())(`outputPayload`,e.output())(`downloadFilename`,e.downloadName())(`shareState`,bD(42,ce,e.sdl(),e.query(),e.target())),uv(2),_I(PD(39,39,e.output(),e.outputLang())))},dependencies:[Zt,Xt,B,Y,I],encapsulation:2})};export{ie as GraphqlStudioTool};