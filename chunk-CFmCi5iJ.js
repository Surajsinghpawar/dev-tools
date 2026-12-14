import{t as te}from"./chunk-BxSnacU7.js";import{t as g}from"./chunk-BFL9BDMA.js";import{t as Y}from"./chunk-D4y4mLee.js";import{t as I}from"./chunk-HvZ8h2Kj.js";import"./chunk-C3IEjXCS.js";import"./chunk-DIUpoe3K.js";import{t as B}from"./chunk-Bx9Sml-s.js";import{$t as nc,A as np,Cn as k,Ct as Yl,Dt as ac,En as d,F as ts,Gt as km,H as DE,Ht as jf,I as $n,It as iE,Kt as lE,M as rp,N as sp,Nt as ep,O as ip,P as tp,Pt as gE,R as Af,U as DI,V as Bf,Wt as kf,Xt as mE,Y as GE,Yt as le,an as py,b as le$1,bn as wE,dt as RE,fn as sc,g as Gt,h as Ge,i as h,it as Nl,kt as cE,m as Ye,mt as Sl,nt as Lv,o as m,on as rE,r as g$1,s as p,st as Of,un as sE,ut as Qo,v as Ue,wn as l,xt as Xf,yn as w,yt as Wf,zt as ic}from"./main-F5GVV4YQ.js";import{n as _}from"./chunk-CSKLgQX_.js";import{n as J,t as D}from"./chunk-BP6QzNkX.js";var W=4e4;var fe=`
const KNOWN_ACRONYMS = new Set([
  'ID','IDS','URL','URLS','URI','URIS','API','APIS',
  'SQL','TSQL','HTML','CSS','SCSS','JSON','XML','YAML','CSV',
  'JWT','UUID','GUID','HTTP','HTTPS','IP','CIDR','SSL','TLS',
  'PEM','JWK','UI','UX','DTO','DB','CPU','RAM','UTC','ISO',
  'OK','OS','IO','PK','FK','SP','VAT','SSN','PIN','PDF','SVG','PNG'
]);

function splitKeyWords(key) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[\\s_\\-./]+/)
    .filter(Boolean);
}

function cap(word) {
  return word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : '';
}

function isAcronymToken(word, hasMixedCase) {
  const upper = word.toUpperCase();
  if (KNOWN_ACRONYMS.has(upper)) return true;
  if (!hasMixedCase) return false;
  return word.length >= 2 && word === upper && /[A-Z]{2,}/.test(word);
}

function transformKey(key, mode, acronymMode) {
  const words = splitKeyWords(key);
  if (words.length === 0) return key;
  const hasMixedCase = /[a-z]/.test(key) && /[A-Z]/.test(key);
  const preserve = (w) => acronymMode === 'preserve' && isAcronymToken(w, hasMixedCase);

  switch (mode) {
    case 'pascal':
      return words.map(w => preserve(w) ? w.toUpperCase() : cap(w)).join('');
    case 'camel':
      return words.map((w, i) => i === 0 ? w.toLowerCase() : (preserve(w) ? w.toUpperCase() : cap(w))).join('');
    case 'snake':
      return words.map(w => w.toLowerCase()).join('_');
    case 'upper_snake':
      return words.map(w => w.toUpperCase()).join('_');
    case 'kebab':
      return words.map(w => w.toLowerCase()).join('-');
    case 'train':
      return words.map(w => preserve(w) ? w.toUpperCase() : cap(w)).join('-');
    case 'dot':
      return words.map(w => w.toLowerCase()).join('.');
    case 'title':
      return words.map(w => preserve(w) ? w.toUpperCase() : cap(w)).join(' ');
    default:
      return key;
  }
}

self.onmessage = function(e) {
  const { rawJson, options } = e.data;
  try {
    const input = JSON.parse(rawJson);
    const ignoreSet = new Set(options.ignoreKeys || []);
    const collisions = [];
    const renamedMaps = new WeakMap();
    let totalKeys = 0;
    let ignoredCount = 0;

    const walk = (node, path, depth) => {
      if (Array.isArray(node)) {
        return node.map((item, idx) => walk(item, path + '[' + idx + ']', depth));
      }
      if (node && typeof node === 'object') {
        const shouldConvertHere = options.deep || depth === 0;
        const result = {};
        const keyRenameMap = new Map();
        const sourcesByTarget = new Map();
        for (const [origKey, val] of Object.entries(node)) {
          const isIgnored = shouldConvertHere && ignoreSet.has(origKey);
          const targetKey = (!shouldConvertHere || isIgnored)
            ? origKey
            : transformKey(origKey, options.caseMode, options.acronymMode);
          if (shouldConvertHere) {
            totalKeys++;
            if (isIgnored) ignoredCount++;
            const list = sourcesByTarget.get(targetKey) || [];
            list.push(origKey);
            sourcesByTarget.set(targetKey, list);
          }
          const childPath = path === '$' ? '$.' + origKey : path + '.' + origKey;
          const childVal = walk(val, childPath, depth + 1);
          Object.defineProperty(result, targetKey, {
            value: childVal,
            enumerable: true,
            configurable: true,
            writable: true,
          });
          keyRenameMap.set(targetKey, targetKey !== origKey);
        }
        if (shouldConvertHere) {
          for (const [targetKey, sourceKeys] of sourcesByTarget.entries()) {
            if (sourceKeys.length > 1) collisions.push({ path, targetKey, sourceKeys });
          }
        }
        renamedMaps.set(result, keyRenameMap);
        return result;
      }
      return node;
    };

    const converted = walk(input, '$', 0);
    const renamedKeyFlags = [];
    let renamedCount = 0;

    const collectFlags = (node) => {
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) collectFlags(node[i]);
        return;
      }
      if (node && typeof node === 'object') {
        const map = renamedMaps.get(node);
        for (const [key, val] of Object.entries(node)) {
          const renamed = map ? Boolean(map.get(key)) : false;
          renamedKeyFlags.push(renamed);
          if (renamed) renamedCount++;
          collectFlags(val);
        }
      }
    };
    collectFlags(converted);

    self.postMessage({
      ok: true,
      result: {
        converted,
        outputJson: JSON.stringify(converted, null, 2),
        totalKeys,
        renamedCount,
        ignoredCount,
        collisions,
        renamedKeyFlags,
      }
    });
  } catch (err) {
    self.postMessage({ ok: false, error: err && err.message ? err.message : 'Worker error' });
  }
};
`;function ge(r,t,n){return r.length<W||typeof Worker>`u`||typeof Blob>`u`||typeof URL>`u`||typeof URL.createObjectURL!=`function`?Promise.resolve(l(k({},D(t,n)),{usedWorker:!1})):new Promise(e=>{let o=``,c=null;try{let p=new Blob([fe],{type:`application/javascript`});o=URL.createObjectURL(p),c=new Worker(o),c.onmessage=L=>{c?.terminate(),URL.revokeObjectURL(o),L.data?.ok&&L.data.result?e(l(k({},L.data.result),{usedWorker:!0})):e(l(k({},D(t,n)),{usedWorker:!1}))},c.onerror=()=>{c?.terminate(),URL.revokeObjectURL(o),e(l(k({},D(t,n)),{usedWorker:!1}))},c.postMessage({rawJson:r,options:n})}catch{c?.terminate(),o&&URL.revokeObjectURL(o),e(l(k({},D(t,n)),{usedWorker:!1}))}})}var be=[`editablePre`];var Ce=(r,t)=>t.value;var _e=(r,t)=>t.path+t.targetKey;function Me(r,t){if(r&1){let n=gE();Qo(0,`button`,11),jf(`click`,function(){let o=Sl(n).$implicit,c=mE();return Nl(c.caseMode.set(o.value))}),GE(1),nc()}if(r&2){let n=t.$implicit,e=mE();Wf(`active`,e.caseMode()===n.value),Af(`aria-checked`,e.caseMode()===n.value),py(),ac(` `,n.label,` `)}}function ke(r,t){if(r&1&&(Qo(0,`span`)(1,`code`),GE(2),nc(),GE(3,` → `),Qo(4,`code`),GE(5),nc(),GE(6,` at `),Qo(7,`code`),GE(8),nc(),GE(9),nc()),r&2){let n=t.$implicit,e=t.$index,o=t.$count;py(2),Xf(n.sourceKeys.join(` + `)),py(3),ac(`"`,n.targetKey,`"`),py(3),Xf(n.path),py(),ac(``,e===o-1?``:`; `,` `)}}function we(r,t){if(r&1&&(Qo(0,`span`),GE(1),nc()),r&2){let n=mE(2);py(),ac(` (+`,n.collisions().length-3,` more)`)}}function Se(r,t){if(r&1&&(Qo(0,`div`,18)(1,`mat-icon`),GE(2,`warning_amber`),nc(),Qo(3,`div`,25)(4,`strong`),GE(5),nc(),GE(6,`\xA0 `),cE(7,ke,10,4,`span`,null,_e),rE(9,we,2,1,`span`),nc()()),r&2){let n=mE();py(5),ep(``,n.collisions().length,` key `,n.collisions().length===1?`collision`:`collisions`,` detected:`),py(2),lE(n.collisions().slice(0,3)),py(2),iE(n.collisions().length>3?9:-1)}}function xe(r,t){if(r&1){let n=gE();Qo(0,`button`,26),jf(`click`,function(){Sl(n);let o=mE();return Nl(o.viewMode.set(o.viewMode()===`code`?`tree`:`code`))}),Qo(1,`mat-icon`),GE(2),nc(),Qo(3,`span`),GE(4),nc()()}if(r&2){let n=mE();py(2),Xf(n.viewMode()===`tree`?`code`:`account_tree`),py(2),Xf(n.viewMode()===`tree`?`Code`:`Tree`)}}function Je(r,t){if(r&1&&Of(0,`app-json-tree`,27),r&2){let n=mE(2);kf(`json`,n.convertedJson())}}function Ee(r,t){if(r&1&&(Qo(0,`span`),GE(1),nc()),r&2){let n=t.$implicit;RE(`json-`+n.type),Wf(`json-key-renamed`,n.renamed),py(),Xf(n.text)}}function Oe(r,t){if(r&1&&(Qo(0,`pre`),cE(1,Ee,2,5,`span`,28,sE),nc()),r&2){let n=mE(2);py(),lE(n.outputTokens())}}function Te(r,t){if(r&1&&rE(0,Je,1,1,`app-json-tree`,27)(1,Oe,3,0,`pre`),r&2){let n=mE();iE(n.viewMode()===`tree`?0:1)}}function Ke(r,t){if(r&1&&(Qo(0,`span`),GE(1),nc()),r&2){let n=t.$implicit;RE(`json-`+n.type),py(),Xf(n.text)}}function Pe(r,t){if(r&1){let n=gE();Qo(0,`div`,24)(1,`pre`,29),cE(2,Ke,2,3,`span`,30,sE),nc(),Qo(4,`div`,31)(5,`span`),GE(6,`Tip: Supports root objects, arrays, acronyms & collision checks.`),nc(),Qo(7,`button`,32),jf(`click`,function(){Sl(n);let o=mE();return Nl(o.loadExample())}),Qo(8,`mat-icon`),GE(9,`auto_fix_high`),nc(),GE(10,` Load Sample `),nc()()()}if(r&2){let n=mE();py(2),lE(n.faintExampleTokens())}}var ve=`[
  {
    "user_id": 42,
    "first-name": "Ada",
    "LastName": "Lovelace",
    "api_url": "https://api.example.com/v1",
    "account_settings": {
      "email_verified": true,
      "MAX_RETRIES": 3,
      "user_uuid": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
    }
  }
]`;var he=class r{handoff=w(ts);toolActions=w(Gt);destroyRef=w(le);syntaxPipe=new I;conversionSeq=0;viewMode=$n(`code`);shared=$n(!1);showOptions=$n(!1);sendTargets=[{path:`clean`,label:`Clean JSON`,icon:`cleaning_services`},{path:`json-models`,label:`JSON → Models`,icon:`code`},{path:`jsonpath`,label:`JSONPath Tester`,icon:`filter_alt`},{path:`mock-data`,label:`Mock Data Seeder`,icon:`dataset`},{path:`sql-insert`,label:`JSON → SQL / DDL`,icon:`table_chart`},{path:`flatten`,label:`Flatten JSON`,icon:`unfold_more`},{path:`yaml`,label:`YAML ↔ JSON`,icon:`swap_vert`},{path:`diff`,label:`Diff Viewer`,icon:`difference`}];isDragging=$n(!1);parseError=$n(null);pasteError=DI(()=>{let t=this.parseError();return t?`Ln ${t.line}, Col ${t.column}: ${t.message}`:``});originalJson=$n(``);jsonContent=$n(null);hasParsed=$n(!1);caseMode=$n(`pascal`);deep=$n(!0);acronymMode=$n(`preserve`);ignoreKeysInput=$n(``);indent=$n(2);copyMenuOriginalOpen=$n(!1);copyMenuConvertedOpen=$n(!1);renamedSummaryLabel=DI(()=>{let t=this.renamedCount(),n=this.ignoredCount(),e=`${t} ${t===1?`key`:`keys`} renamed`;return n?`${e} \xB7 ${n} ignored`:e});collisionWarningLabel=DI(()=>{let t=this.collisions().length;return t?`${this.renamedCount()} renamed \xB7 ${t} ${t===1?`collision`:`collisions`}`:``});shareStateObj=DI(()=>({caseMode:this.caseMode(),deep:this.deep(),acronymMode:this.acronymMode(),ignoreKeys:this.ignoreKeysInput(),json:this.originalJson()}));convertedCopyVariants=[{id:`minified`,label:`Copy Minified JSON`,icon:`compress`,action:()=>{this.copyMinified(`converted`)}},{id:`original`,label:`Copy Original JSON`,icon:`content_copy`,action:()=>{this.copy(`original`)}}];caseModes=[{value:`pascal`,label:`PascalCase`},{value:`camel`,label:`camelCase`},{value:`snake`,label:`snake_case`},{value:`upper_snake`,label:`UPPER_SNAKE`},{value:`kebab`,label:`kebab-case`},{value:`train`,label:`Train-Case`},{value:`dot`,label:`dot.case`},{value:`title`,label:`Title Case`}];ignoreKeys=DI(()=>J(this.ignoreKeysInput()));converterOptions=DI(()=>({caseMode:this.caseMode(),deep:this.deep(),acronymMode:this.acronymMode(),ignoreKeys:this.ignoreKeys()}));convertedJson=$n(``);convertedValue=$n(null);renamedCount=$n(0);totalKeys=$n(0);ignoredCount=$n(0);collisions=$n([]);renamedKeyFlags=$n([]);usedWorker=$n(!1);workerBusy=$n(!1);outputTokens=DI(()=>{let t=this.convertedJson();if(!t)return[];let n=this.syntaxPipe.transform(t,`json`),e=this.renamedKeyFlags(),o=0;return n.map(c=>l(k({},c),{renamed:c.type===`key`?!!e[o++]:!1}))});faintExampleTokens=DI(()=>{let t=h(ve);if(!t.ok)return[];let n=D(t.value,this.converterOptions()).outputJson;return this.syntaxPipe.transform(n,`json`)});inputStatsLabel=DI(()=>{let t=g$1(this.originalJson());return`${t.lines} ${t.lines===1?`line`:`lines`} \xB7 ${t.chars.toLocaleString()} chars \xB7 ${p(t.bytes)}`});outputStatsLabel=DI(()=>{let t=this.convertedJson(),n=g$1(t),e=[`${n.lines} ${n.lines===1?`line`:`lines`}`,`${n.chars.toLocaleString()} chars`,p(n.bytes)];return this.usedWorker()&&e.push(`Worker`),e.join(` · `)});copiedOriginal=$n(!1);copiedConverted=$n(!1);copiedOriginalMinified=$n(!1);copiedMinified=$n(!1);editablePre;constructor(){Yl(()=>{let t=this.jsonContent(),n=this.hasParsed(),e=this.originalJson(),o=this.converterOptions();if(!n&&t===null){this.conversionSeq++,this.convertedJson.set(``),this.convertedValue.set(null),this.renamedCount.set(0),this.totalKeys.set(0),this.ignoredCount.set(0),this.collisions.set([]),this.renamedKeyFlags.set([]),this.usedWorker.set(!1),this.workerBusy.set(!1);return}if(e.length<W||typeof Worker>`u`){let p=D(t,o);this.convertedJson.set(this.indent()===4?JSON.stringify(p.converted,null,4):p.outputJson),this.convertedValue.set(p.converted),this.renamedCount.set(p.renamedCount),this.totalKeys.set(p.totalKeys),this.ignoredCount.set(p.ignoredCount),this.collisions.set(p.collisions),this.renamedKeyFlags.set(p.renamedKeyFlags),this.usedWorker.set(!1),this.workerBusy.set(!1);return}let c=++this.conversionSeq;this.workerBusy.set(!0),ge(e,t,o).then(p=>{c===this.conversionSeq&&(this.convertedJson.set(this.indent()===4?JSON.stringify(p.converted,null,4):p.outputJson),this.convertedValue.set(p.converted),this.renamedCount.set(p.renamedCount),this.totalKeys.set(p.totalKeys),this.ignoredCount.set(p.ignoredCount),this.collisions.set(p.collisions),this.renamedKeyFlags.set(p.renamedKeyFlags),this.usedWorker.set(p.usedWorker),this.workerBusy.set(!1))})}),this.toolActions.register(this.destroyRef,()=>[{id:`jc-camel`,label:`Key Converter: Convert to camelCase`,icon:`transform`,category:`Key Converter`,run:()=>this.caseMode.set(`camel`)},{id:`jc-snake`,label:`Key Converter: Convert to snake_case`,icon:`transform`,category:`Key Converter`,run:()=>this.caseMode.set(`snake`)},{id:`jc-pascal`,label:`Key Converter: Convert to PascalCase`,icon:`transform`,category:`Key Converter`,run:()=>this.caseMode.set(`pascal`)},{id:`jc-tree`,label:`Key Converter: Toggle Tree / Code View`,icon:`account_tree`,category:`Key Converter`,run:()=>this.viewMode.update(t=>t===`tree`?`code`:`tree`)},{id:`jc-swap`,label:`Key Converter: Move Output → Input`,icon:`swap_horiz`,category:`Key Converter`,disabled:!this.convertedJson(),run:()=>this.swapToInput()},{id:`jc-example`,label:`Key Converter: Load Example`,icon:`auto_fix_high`,category:`Key Converter`,run:()=>this.loadExample()}])}onDocumentClick(t){t.target?.closest(`.split-copy`)||(this.copyMenuOriginalOpen.set(!1),this.copyMenuConvertedOpen.set(!1))}ngAfterViewInit(){let t=this.handoff.consume(`converter`),n=sp();n?.caseMode&&this.caseModes.some(o=>o.value===n.caseMode)&&this.caseMode.set(n.caseMode),typeof n?.deep==`boolean`&&this.deep.set(n.deep),n?.acronymMode&&this.acronymMode.set(n.acronymMode),typeof n?.ignoreKeys==`string`&&this.ignoreKeysInput.set(n.ignoreKeys);let e=t??n?.json??np(`converter`);e&&!this.originalJson()?this.applyJsonString(e):!this.originalJson()&&le$1(`converter`)&&this.loadExample()}onPanelPaste(t){this.applyJsonString(t)}onPanelFileLoad(t){this.applyJsonString(t.content)}async share(){if(!this.originalJson())return;let t=ip(`converter`,this.shareStateObj());await d(t)&&(this.shared.set(!0),setTimeout(()=>this.shared.set(!1),2e3))}loadExample(){this.applyJsonString(ve),this.editablePre?.nativeElement&&(this.editablePre.nativeElement.scrollTop=0,this.editablePre.nativeElement.scrollLeft=0)}fixJson(){let t=this.originalJson();t.trim()&&this.applyJsonString(m(t))}swapToInput(){let t=this.convertedJson();t&&this.applyJsonString(t)}clear(){this.originalJson.set(``),this.jsonContent.set(null),this.hasParsed.set(!1),this.parseError.set(null),rp(`converter`),this.editablePre?.nativeElement&&(this.editablePre.nativeElement.innerText=``)}onIgnoreInput(t){this.ignoreKeysInput.set(t.target.value)}applyJsonString(t){let n=h(t);this.originalJson.set(t),this.editablePre?.nativeElement&&(this.editablePre.nativeElement.innerText=t),n.ok?(this.jsonContent.set(n.value),this.hasParsed.set(!0),this.parseError.set(null),tp(`converter`,t)):(this.jsonContent.set(null),this.hasParsed.set(!1),this.parseError.set(n))}toggleCopyMenu(t,n){n.stopPropagation(),t===`original`?(this.copyMenuConvertedOpen.set(!1),this.copyMenuOriginalOpen.update(e=>!e)):(this.copyMenuOriginalOpen.set(!1),this.copyMenuConvertedOpen.update(e=>!e))}async copy(t){let n=t===`original`?this.originalJson():this.convertedJson();if(n&&await d(n)){let e=t===`original`?this.copiedOriginal:this.copiedConverted;e.set(!0),setTimeout(()=>e.set(!1),2e3)}}async copyMinified(t){this.copyMenuOriginalOpen.set(!1),this.copyMenuConvertedOpen.set(!1);let n;if(t===`original`){if(!this.originalJson().trim())return;let e=h(this.originalJson());if(!e.ok){this.parseError.set(e);return}n=e.value}else{if(!this.hasParsed()&&this.jsonContent()===null)return;n=this.convertedValue()}if(await d(JSON.stringify(n))){let e=t===`original`?this.copiedOriginalMinified:this.copiedMinified;e.set(!0),setTimeout(()=>e.set(!1),2e3)}}formatJson(){if(!this.hasParsed()&&this.jsonContent()===null||!this.editablePre?.nativeElement)return;let t=JSON.stringify(this.jsonContent(),null,this.indent());this.originalJson.set(t),this.editablePre.nativeElement.innerText=t,tp(`converter`,t)}onEditInput(t){let e=t.target.innerText;if(!e.trim()){this.originalJson.set(``),this.jsonContent.set(null),this.hasParsed.set(!1),this.parseError.set(null),rp(`converter`);return}this.originalJson.set(e),tp(`converter`,e);let o=h(e);o.ok?(this.jsonContent.set(o.value),this.hasParsed.set(!0),this.parseError.set(null)):(this.parseError.set(o),this.jsonContent.set(null),this.hasParsed.set(!1))}onDragOver(t){t.preventDefault(),this.isDragging.set(!0)}onDragLeave(){this.isDragging.set(!1)}onDrop(t){t.preventDefault(),this.isDragging.set(!1);let n=t.dataTransfer?.files[0];n&&this.readFile(n)}onFileSelected(t){let n=t.target;n.files?.length&&(this.readFile(n.files[0]),n.value=``)}readFile(t){let n=new FileReader;n.onload=()=>{let e=typeof n.result==`string`?n.result:``;this.applyJsonString(e)},n.readAsText(t)}download(){let t=this.convertedJson();if(!t)return;this.copyMenuConvertedOpen.set(!1);let n=new Blob([t],{type:`application/json`}),e=document.createElement(`a`);e.href=URL.createObjectURL(n),e.download=`converted.json`,e.click(),URL.revokeObjectURL(e.href)}static ɵfac=function(n){return new(n||r)};static ɵcmp=Lv({type:r,selectors:[[`app-json-converter`]],viewQuery:function(n,e){if(n&1&&Bf(be,5),n&2){let o;DE(o=wE())&&(e.editablePre=o.first)}},hostBindings:function(n,e){n&1&&jf(`click`,function(c){return e.onDocumentClick(c)},km)},decls:50,vars:52,consts:[[`editablePre`,``],[`toolPath`,`converter`,`extraOptionsLabel`,`Options`,`extraOptionsTitle`,`Configure depth, acronym preservation, indent, and ignored keys`,3,`hasOptions`,`hasExtraOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,`title`,`Move converted output back into the input editor`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`toolOptions`,``],[`role`,`radiogroup`,`aria-label`,`Target key casing`,1,`seg-group`],[`type`,`button`,`role`,`radio`,1,`seg-btn`,3,`active`],[`toolExtraOptions`,``],[`role`,`radiogroup`,`aria-label`,`Conversion depth`,1,`opt-group`],[1,`opt-label`],[1,`seg-group`],[`type`,`button`,`role`,`radio`,1,`seg-btn`,3,`click`],[`role`,`radiogroup`,`aria-label`,`Acronym handling`,1,`opt-group`],[`type`,`button`,`role`,`radio`,`title`,`Keep acronyms uppercase (e.g. UserID, apiURL)`,1,`seg-btn`,3,`click`],[`type`,`button`,`role`,`radio`,`title`,`Title-case acronyms like normal words (e.g. UserId, ApiUrl)`,1,`seg-btn`,3,`click`],[`role`,`radiogroup`,`aria-label`,`JSON indentation`,1,`opt-group`],[1,`opt-group`,`opt-ignore`],[`type`,`text`,`placeholder`,`e.g. _id, __v, $schema`,`aria-label`,`Comma-separated keys to skip renaming`,1,`ignore-input`,3,`input`,`value`],[`role`,`alert`,1,`collision-banner`],[1,`json-container`],[`title`,`Original JSON`,`mode`,`input`,`validLabel`,`Valid JSON`,`emptyHint`,`Paste or drop a .json file to edit`,`accept`,`.json,.txt`,`exampleTitle`,`Load sample JSON with snake, kebab, and acronym keys`,3,`pasteText`,`fileLoad`,`clearClick`,`exampleClick`,`formatClick`,`fixClick`,`text`,`hasContent`,`error`,`valid`,`showPaste`,`showUpload`,`showClear`,`showExample`,`showFormat`,`canFormat`,`showFix`],[`contenteditable`,`true`,`spellcheck`,`false`,`autocomplete`,`off`,`autocorrect`,`off`,`autocapitalize`,`off`,`data-gramm`,`false`,`data-gramm_editor`,`false`,`data-enable-grammarly`,`false`,`appSyntaxHighlightInput`,`json`,1,`editable`,3,`input`],[`title`,`Converted JSON`,`mode`,`output`,`busyLabel`,`Converting in Web Worker…`,`emptyHint`,`Preview updates live as you type`,`downloadFilename`,`converted.json`,`shareTool`,`converter`,3,`exampleClick`,`text`,`hasContent`,`busy`,`valid`,`validLabel`,`warningLabel`,`infoLabel`,`showOutputActions`,`outputPayload`,`copyVariants`,`shareState`,`targets`],[`panelActions`,``,`type`,`button`,`title`,`Toggle between syntax-highlighted code and collapsible tree view`,1,`dt-btn-ghost`],[1,`empty-preview-wrap`],[1,`collision-text`],[`panelActions`,``,`type`,`button`,`title`,`Toggle between syntax-highlighted code and collapsible tree view`,1,`dt-btn-ghost`,3,`click`],[3,`json`],[3,`class`,`json-key-renamed`],[`aria-hidden`,`true`,1,`faint-preview`],[3,`class`],[1,`empty-preview-tip`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`]],template:function(n,e){n&1&&(Qo(0,`app-tool-shell`,1)(1,`div`,2)(2,`button`,3),jf(`click`,function(){return e.swapToInput()}),Qo(3,`mat-icon`),GE(4,`swap_horiz`),nc(),Qo(5,`span`),GE(6,`Output → Input`),nc()()(),ic(7,4),Qo(8,`div`,5),cE(9,Me,2,4,`button`,6,Ce),nc(),sc(),ic(11,7),Qo(12,`div`,8)(13,`span`,9),GE(14,`Depth`),nc(),Qo(15,`div`,10)(16,`button`,11),jf(`click`,function(){return e.deep.set(!0)}),GE(17,`Deep (all nested)`),nc(),Qo(18,`button`,11),jf(`click`,function(){return e.deep.set(!1)}),GE(19,`Top-level only`),nc()()(),Qo(20,`div`,12)(21,`span`,9),GE(22,`Acronyms`),nc(),Qo(23,`div`,10)(24,`button`,13),jf(`click`,function(){return e.acronymMode.set(`preserve`)}),GE(25,`Preserve (UserID)`),nc(),Qo(26,`button`,14),jf(`click`,function(){return e.acronymMode.set(`normalize`)}),GE(27,`Normalize (UserId)`),nc()()(),Qo(28,`div`,15)(29,`span`,9),GE(30,`Indent`),nc(),Qo(31,`div`,10)(32,`button`,11),jf(`click`,function(){return e.indent.set(2)}),GE(33,`2 spaces`),nc(),Qo(34,`button`,11),jf(`click`,function(){return e.indent.set(4)}),GE(35,`4 spaces`),nc()()(),Qo(36,`label`,16)(37,`span`,9),GE(38,`Ignore keys`),nc(),Qo(39,`input`,17),jf(`input`,function(c){return e.onIgnoreInput(c)}),nc()(),sc(),rE(40,Se,10,3,`div`,18),Qo(41,`div`,19)(42,`app-editor-panel`,20),jf(`pasteText`,function(c){return e.onPanelPaste(c)})(`fileLoad`,function(c){return e.onPanelFileLoad(c)})(`clearClick`,function(){return e.clear()})(`exampleClick`,function(){return e.loadExample()})(`formatClick`,function(){return e.formatJson()})(`fixClick`,function(){return e.fixJson()}),Qo(43,`pre`,21,0),jf(`input`,function(c){return e.onEditInput(c)}),GE(45),nc()(),Qo(46,`app-editor-panel`,22),jf(`exampleClick`,function(){return e.loadExample()}),rE(47,xe,5,2,`button`,23),rE(48,Te,2,1)(49,Pe,11,0,`div`,24),nc()()()),n&2&&(kf(`hasOptions`,!0)(`hasExtraOptions`,!0),py(2),kf(`disabled`,!e.convertedJson()),py(7),lE(e.caseModes),py(7),Wf(`active`,e.deep()),Af(`aria-checked`,e.deep()),py(2),Wf(`active`,!e.deep()),Af(`aria-checked`,!e.deep()),py(6),Wf(`active`,e.acronymMode()===`preserve`),Af(`aria-checked`,e.acronymMode()===`preserve`),py(2),Wf(`active`,e.acronymMode()===`normalize`),Af(`aria-checked`,e.acronymMode()===`normalize`),py(6),Wf(`active`,e.indent()===2),Af(`aria-checked`,e.indent()===2),py(2),Wf(`active`,e.indent()===4),Af(`aria-checked`,e.indent()===4),py(5),kf(`value`,e.ignoreKeysInput()),py(),iE(e.collisions().length>0?40:-1),py(2),kf(`text`,e.originalJson())(`hasContent`,!!e.originalJson())(`error`,e.parseError()?e.pasteError():``)(`valid`,e.hasParsed())(`showPaste`,!0)(`showUpload`,!0)(`showClear`,!0)(`showExample`,!0)(`showFormat`,!e.parseError())(`canFormat`,e.hasParsed())(`showFix`,!!e.parseError()),py(),Wf(`has-error`,e.parseError()),Af(`data-placeholder`,`Paste JSON, drop a .json file here, or click Load Sample...`),py(2),Xf(e.originalJson()),py(),kf(`text`,e.convertedJson())(`hasContent`,!!e.convertedJson())(`busy`,e.workerBusy())(`valid`,!!e.convertedJson()&&e.collisions().length===0)(`validLabel`,e.renamedSummaryLabel())(`warningLabel`,e.collisionWarningLabel())(`infoLabel`,e.usedWorker()?`Web Worker`:``)(`showOutputActions`,!0)(`outputPayload`,e.convertedJson())(`copyVariants`,e.convertedCopyVariants)(`shareState`,e.shareStateObj())(`targets`,e.sendTargets),py(),iE(e.convertedJson()?47:-1),py(),iE(e.convertedJson()?48:49))},dependencies:[_,Ye,Ue,Ge,g,te,B,Y],styles:[`[_nghost-%COMP%]{display:block;font-family:var(--%NS%dt-font)}.ignore-input[_ngcontent-%COMP%]{padding:5px 10px;font-size:var(--%NS%dt-font-sm);font-family:var(--%NS%dt-code-font);min-width:190px;color:var(--%NS%dt-text)}.json-container[_ngcontent-%COMP%]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}@media(max-width:860px){.json-container[_ngcontent-%COMP%]{grid-template-columns:minmax(0,1fr);gap:var(--%NS%dt-space-3)}}pre[_ngcontent-%COMP%]{margin:0;padding:var(--%NS%dt-space-4) var(--%NS%dt-space-5);box-sizing:border-box;background:var(--%NS%dt-code-bg);color:var(--%NS%dt-code-fg);font-size:var(--%NS%dt-font-sm);line-height:1.65;height:clamp(240px,48dvh,460px);overflow:auto;font-family:var(--%NS%dt-code-font);white-space:pre-wrap;overflow-wrap:break-word;word-break:normal;height:100%;min-height:100%}pre.editable[_ngcontent-%COMP%]{outline:none;cursor:text;white-space:pre-wrap;overflow-wrap:break-word;word-break:normal}pre.editable[_ngcontent-%COMP%]:empty:before{content:attr(data-placeholder);color:var(--%NS%dt-placeholder-code);pointer-events:none}pre.editable[_ngcontent-%COMP%]:focus{box-shadow:inset 0 0 0 1px var(--%NS%dt-accent-border)}pre.editable.has-error[_ngcontent-%COMP%]{box-shadow:inset 0 0 0 1.5px var(--%NS%dt-error)}`]})};export{he as JsonConverter};