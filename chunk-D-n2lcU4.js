import{t as te}from"./chunk-D6rZlfAx.js";import{t as g}from"./chunk-CribHUmT.js";import{t as Y}from"./chunk-B8k_Xm4e.js";import{t as I}from"./chunk-BgX1ZWcm.js";import"./chunk-ypbgYZva.js";import"./chunk-Dw57sqiC.js";import{t as B}from"./chunk-CpaOrWQu.js";import{$n as yc,At as RE,B as ip,Bt as Wf,C as fe$1,Dn as np$1,En as ni,Ft as TE,G as sp$1,H as np,Ht as XE,Jn as xE,Jt as ae,K as tp,Kn as wE,Lt as UE,Nn as pp,Q as CE,Qt as eE,Rn as sp,St as NE,Vn as uu,W as rp,X as Ay,_t as LE,an as gc,ar as k,bn as mc,cr as d,dt as HI,en as fc,ft as Hl,g as Ke$1,ht as Kf,i as h,it as E,kt as Qm,lt as Gf,m as Ce$1,o as m,or as l,q as ts,r as g$1,rr as zn,s as p,tr as zf,un as hp,ut as HE,x as Ye,y as Ut,zn as uI,zt as Vl}from"./main-OWZ4KOCR.js";import{n as _}from"./chunk-DjJNS5zn.js";import{n as J,t as D}from"./chunk-BP6QzNkX.js";var W=4e4;var fe=`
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
`;function ge(r,t,n){return r.length<W||typeof Worker>`u`||typeof Blob>`u`||typeof URL>`u`||typeof URL.createObjectURL!=`function`?Promise.resolve(l(k({},D(t,n)),{usedWorker:!1})):new Promise(e=>{let o=``,c=null;try{let p=new Blob([fe],{type:`application/javascript`});o=URL.createObjectURL(p),c=new Worker(o),c.onmessage=L=>{c?.terminate(),URL.revokeObjectURL(o),L.data?.ok&&L.data.result?e(l(k({},L.data.result),{usedWorker:!0})):e(l(k({},D(t,n)),{usedWorker:!1}))},c.onerror=()=>{c?.terminate(),URL.revokeObjectURL(o),e(l(k({},D(t,n)),{usedWorker:!1}))},c.postMessage({rawJson:r,options:n})}catch{c?.terminate(),o&&URL.revokeObjectURL(o),e(l(k({},D(t,n)),{usedWorker:!1}))}})}var be=[`editablePre`];var Ce=(r,t)=>t.value;var _e=(r,t)=>t.path+t.targetKey;function Me(r,t){if(r&1){let n=RE();ni(0,`button`,11),Kf(`click`,function(){let o=Vl(n).$implicit,c=LE();return Hl(c.caseMode.set(o.value))}),uI(1),fc()}if(r&2){let n=t.$implicit,e=LE();sp(`active`,e.caseMode()===n.value),Gf(`aria-checked`,e.caseMode()===n.value),Ay(),yc(` `,n.label,` `)}}function ke(r,t){if(r&1&&(ni(0,`span`)(1,`code`),uI(2),fc(),uI(3,` → `),ni(4,`code`),uI(5),fc(),uI(6,` at `),ni(7,`code`),uI(8),fc(),uI(9),fc()),r&2){let n=t.$implicit,e=t.$index,o=t.$count;Ay(2),pp(n.sourceKeys.join(` + `)),Ay(3),yc(`"`,n.targetKey,`"`),Ay(3),pp(n.path),Ay(),yc(``,e===o-1?``:`; `,` `)}}function we(r,t){if(r&1&&(ni(0,`span`),uI(1),fc()),r&2){let n=LE(2);Ay(),yc(` (+`,n.collisions().length-3,` more)`)}}function Se(r,t){if(r&1&&(ni(0,`div`,18)(1,`mat-icon`),uI(2,`warning_amber`),fc(),ni(3,`div`,25)(4,`strong`),uI(5),fc(),uI(6,`\xA0 `),NE(7,ke,10,4,`span`,null,_e),wE(9,we,2,1,`span`),fc()()),r&2){let n=LE();Ay(5),hp(``,n.collisions().length,` key `,n.collisions().length===1?`collision`:`collisions`,` detected:`),Ay(2),xE(n.collisions().slice(0,3)),Ay(2),TE(n.collisions().length>3?9:-1)}}function xe(r,t){if(r&1){let n=RE();ni(0,`button`,26),Kf(`click`,function(){Vl(n);let o=LE();return Hl(o.viewMode.set(o.viewMode()===`code`?`tree`:`code`))}),ni(1,`mat-icon`),uI(2),fc(),ni(3,`span`),uI(4),fc()()}if(r&2){let n=LE();Ay(2),pp(n.viewMode()===`tree`?`code`:`account_tree`),Ay(2),pp(n.viewMode()===`tree`?`Code`:`Tree`)}}function Je(r,t){if(r&1&&zf(0,`app-json-tree`,27),r&2){let n=LE(2);Wf(`json`,n.convertedJson())}}function Ee(r,t){if(r&1&&(ni(0,`span`),uI(1),fc()),r&2){let n=t.$implicit;XE(`json-`+n.type),sp(`json-key-renamed`,n.renamed),Ay(),pp(n.text)}}function Oe(r,t){if(r&1&&(ni(0,`pre`),NE(1,Ee,2,5,`span`,28,CE),fc()),r&2){let n=LE(2);Ay(),xE(n.outputTokens())}}function Te(r,t){if(r&1&&wE(0,Je,1,1,`app-json-tree`,27)(1,Oe,3,0,`pre`),r&2){let n=LE();TE(n.viewMode()===`tree`?0:1)}}function Ke(r,t){if(r&1&&(ni(0,`span`),uI(1),fc()),r&2){let n=t.$implicit;XE(`json-`+n.type),Ay(),pp(n.text)}}function Pe(r,t){if(r&1){let n=RE();ni(0,`div`,24)(1,`pre`,29),NE(2,Ke,2,3,`span`,30,CE),fc(),ni(4,`div`,31)(5,`span`),uI(6,`Tip: Supports root objects, arrays, acronyms & collision checks.`),fc(),ni(7,`button`,32),Kf(`click`,function(){Vl(n);let o=LE();return Hl(o.loadExample())}),ni(8,`mat-icon`),uI(9,`auto_fix_high`),fc(),uI(10,` Load Sample `),fc()()()}if(r&2){let n=LE();Ay(2),xE(n.faintExampleTokens())}}var ve=`[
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
]`;var he=class r{handoff=E(ts);toolActions=E(Ut);destroyRef=E(ae);syntaxPipe=new I;conversionSeq=0;viewMode=zn(`code`);shared=zn(!1);showOptions=zn(!1);sendTargets=[{path:`clean`,label:`Clean JSON`,icon:`cleaning_services`},{path:`json-models`,label:`JSON → Models`,icon:`code`},{path:`jsonpath`,label:`JSONPath Tester`,icon:`filter_alt`},{path:`mock-data`,label:`Mock Data Seeder`,icon:`dataset`},{path:`sql-insert`,label:`JSON → SQL / DDL`,icon:`table_chart`},{path:`flatten`,label:`Flatten JSON`,icon:`unfold_more`},{path:`yaml`,label:`YAML ↔ JSON`,icon:`swap_vert`},{path:`diff`,label:`Diff Viewer`,icon:`difference`}];isDragging=zn(!1);parseError=zn(null);pasteError=HI(()=>{let t=this.parseError();return t?`Ln ${t.line}, Col ${t.column}: ${t.message}`:``});originalJson=zn(``);jsonContent=zn(null);hasParsed=zn(!1);caseMode=zn(`pascal`);deep=zn(!0);acronymMode=zn(`preserve`);ignoreKeysInput=zn(``);indent=zn(2);copyMenuOriginalOpen=zn(!1);copyMenuConvertedOpen=zn(!1);renamedSummaryLabel=HI(()=>{let t=this.renamedCount(),n=this.ignoredCount(),e=`${t} ${t===1?`key`:`keys`} renamed`;return n?`${e} \xB7 ${n} ignored`:e});collisionWarningLabel=HI(()=>{let t=this.collisions().length;return t?`${this.renamedCount()} renamed \xB7 ${t} ${t===1?`collision`:`collisions`}`:``});shareStateObj=HI(()=>({caseMode:this.caseMode(),deep:this.deep(),acronymMode:this.acronymMode(),ignoreKeys:this.ignoreKeysInput(),json:this.originalJson()}));convertedCopyVariants=[{id:`minified`,label:`Copy Minified JSON`,icon:`compress`,action:()=>{this.copyMinified(`converted`)}},{id:`original`,label:`Copy Original JSON`,icon:`content_copy`,action:()=>{this.copy(`original`)}}];caseModes=[{value:`pascal`,label:`PascalCase`},{value:`camel`,label:`camelCase`},{value:`snake`,label:`snake_case`},{value:`upper_snake`,label:`UPPER_SNAKE`},{value:`kebab`,label:`kebab-case`},{value:`train`,label:`Train-Case`},{value:`dot`,label:`dot.case`},{value:`title`,label:`Title Case`}];ignoreKeys=HI(()=>J(this.ignoreKeysInput()));converterOptions=HI(()=>({caseMode:this.caseMode(),deep:this.deep(),acronymMode:this.acronymMode(),ignoreKeys:this.ignoreKeys()}));convertedJson=zn(``);convertedValue=zn(null);renamedCount=zn(0);totalKeys=zn(0);ignoredCount=zn(0);collisions=zn([]);renamedKeyFlags=zn([]);usedWorker=zn(!1);workerBusy=zn(!1);outputTokens=HI(()=>{let t=this.convertedJson();if(!t)return[];let n=this.syntaxPipe.transform(t,`json`),e=this.renamedKeyFlags(),o=0;return n.map(c=>l(k({},c),{renamed:c.type===`key`?!!e[o++]:!1}))});faintExampleTokens=HI(()=>{let t=h(ve);if(!t.ok)return[];let n=D(t.value,this.converterOptions()).outputJson;return this.syntaxPipe.transform(n,`json`)});inputStatsLabel=HI(()=>{let t=g$1(this.originalJson());return`${t.lines} ${t.lines===1?`line`:`lines`} \xB7 ${t.chars.toLocaleString()} chars \xB7 ${p(t.bytes)}`});outputStatsLabel=HI(()=>{let t=this.convertedJson(),n=g$1(t),e=[`${n.lines} ${n.lines===1?`line`:`lines`}`,`${n.chars.toLocaleString()} chars`,p(n.bytes)];return this.usedWorker()&&e.push(`Worker`),e.join(` · `)});copiedOriginal=zn(!1);copiedConverted=zn(!1);copiedOriginalMinified=zn(!1);copiedMinified=zn(!1);editablePre;constructor(){uu(()=>{let t=this.jsonContent(),n=this.hasParsed(),e=this.originalJson(),o=this.converterOptions();if(!n&&t===null){this.conversionSeq++,this.convertedJson.set(``),this.convertedValue.set(null),this.renamedCount.set(0),this.totalKeys.set(0),this.ignoredCount.set(0),this.collisions.set([]),this.renamedKeyFlags.set([]),this.usedWorker.set(!1),this.workerBusy.set(!1);return}if(e.length<W||typeof Worker>`u`){let p=D(t,o);this.convertedJson.set(this.indent()===4?JSON.stringify(p.converted,null,4):p.outputJson),this.convertedValue.set(p.converted),this.renamedCount.set(p.renamedCount),this.totalKeys.set(p.totalKeys),this.ignoredCount.set(p.ignoredCount),this.collisions.set(p.collisions),this.renamedKeyFlags.set(p.renamedKeyFlags),this.usedWorker.set(!1),this.workerBusy.set(!1);return}let c=++this.conversionSeq;this.workerBusy.set(!0),ge(e,t,o).then(p=>{c===this.conversionSeq&&(this.convertedJson.set(this.indent()===4?JSON.stringify(p.converted,null,4):p.outputJson),this.convertedValue.set(p.converted),this.renamedCount.set(p.renamedCount),this.totalKeys.set(p.totalKeys),this.ignoredCount.set(p.ignoredCount),this.collisions.set(p.collisions),this.renamedKeyFlags.set(p.renamedKeyFlags),this.usedWorker.set(p.usedWorker),this.workerBusy.set(!1))})}),this.toolActions.register(this.destroyRef,()=>[{id:`jc-camel`,label:`Key Converter: Convert to camelCase`,icon:`transform`,category:`Key Converter`,run:()=>this.caseMode.set(`camel`)},{id:`jc-snake`,label:`Key Converter: Convert to snake_case`,icon:`transform`,category:`Key Converter`,run:()=>this.caseMode.set(`snake`)},{id:`jc-pascal`,label:`Key Converter: Convert to PascalCase`,icon:`transform`,category:`Key Converter`,run:()=>this.caseMode.set(`pascal`)},{id:`jc-tree`,label:`Key Converter: Toggle Tree / Code View`,icon:`account_tree`,category:`Key Converter`,run:()=>this.viewMode.update(t=>t===`tree`?`code`:`tree`)},{id:`jc-swap`,label:`Key Converter: Move Output → Input`,icon:`swap_horiz`,category:`Key Converter`,disabled:!this.convertedJson(),run:()=>this.swapToInput()},{id:`jc-example`,label:`Key Converter: Load Example`,icon:`auto_fix_high`,category:`Key Converter`,run:()=>this.loadExample()}])}onDocumentClick(t){t.target?.closest(`.split-copy`)||(this.copyMenuOriginalOpen.set(!1),this.copyMenuConvertedOpen.set(!1))}ngAfterViewInit(){let t=this.handoff.consume(`converter`),n=sp$1();n?.caseMode&&this.caseModes.some(o=>o.value===n.caseMode)&&this.caseMode.set(n.caseMode),typeof n?.deep==`boolean`&&this.deep.set(n.deep),n?.acronymMode&&this.acronymMode.set(n.acronymMode),typeof n?.ignoreKeys==`string`&&this.ignoreKeysInput.set(n.ignoreKeys);let e=t??n?.json??np(`converter`);e&&!this.originalJson()?this.applyJsonString(e):!this.originalJson()&&fe$1(`converter`)&&this.loadExample()}onPanelPaste(t){this.applyJsonString(t)}onPanelFileLoad(t){this.applyJsonString(t.content)}async share(){if(!this.originalJson())return;let t=ip(`converter`,this.shareStateObj());await d(t)&&(this.shared.set(!0),setTimeout(()=>this.shared.set(!1),2e3))}loadExample(){this.applyJsonString(ve),this.editablePre?.nativeElement&&(this.editablePre.nativeElement.scrollTop=0,this.editablePre.nativeElement.scrollLeft=0)}fixJson(){let t=this.originalJson();t.trim()&&this.applyJsonString(m(t))}swapToInput(){let t=this.convertedJson();t&&this.applyJsonString(t)}clear(){this.originalJson.set(``),this.jsonContent.set(null),this.hasParsed.set(!1),this.parseError.set(null),rp(`converter`),this.editablePre?.nativeElement&&(this.editablePre.nativeElement.innerText=``)}onIgnoreInput(t){this.ignoreKeysInput.set(t.target.value)}applyJsonString(t){let n=h(t);this.originalJson.set(t),this.editablePre?.nativeElement&&(this.editablePre.nativeElement.innerText=t),n.ok?(this.jsonContent.set(n.value),this.hasParsed.set(!0),this.parseError.set(null),tp(`converter`,t)):(this.jsonContent.set(null),this.hasParsed.set(!1),this.parseError.set(n))}toggleCopyMenu(t,n){n.stopPropagation(),t===`original`?(this.copyMenuConvertedOpen.set(!1),this.copyMenuOriginalOpen.update(e=>!e)):(this.copyMenuOriginalOpen.set(!1),this.copyMenuConvertedOpen.update(e=>!e))}async copy(t){let n=t===`original`?this.originalJson():this.convertedJson();if(n&&await d(n)){let e=t===`original`?this.copiedOriginal:this.copiedConverted;e.set(!0),setTimeout(()=>e.set(!1),2e3)}}async copyMinified(t){this.copyMenuOriginalOpen.set(!1),this.copyMenuConvertedOpen.set(!1);let n;if(t===`original`){if(!this.originalJson().trim())return;let e=h(this.originalJson());if(!e.ok){this.parseError.set(e);return}n=e.value}else{if(!this.hasParsed()&&this.jsonContent()===null)return;n=this.convertedValue()}if(await d(JSON.stringify(n))){let e=t===`original`?this.copiedOriginalMinified:this.copiedMinified;e.set(!0),setTimeout(()=>e.set(!1),2e3)}}formatJson(){if(!this.hasParsed()&&this.jsonContent()===null||!this.editablePre?.nativeElement)return;let t=JSON.stringify(this.jsonContent(),null,this.indent());this.originalJson.set(t),this.editablePre.nativeElement.innerText=t,tp(`converter`,t)}onEditInput(t){let e=t.target.innerText;if(!e.trim()){this.originalJson.set(``),this.jsonContent.set(null),this.hasParsed.set(!1),this.parseError.set(null),rp(`converter`);return}this.originalJson.set(e),tp(`converter`,e);let o=h(e);o.ok?(this.jsonContent.set(o.value),this.hasParsed.set(!0),this.parseError.set(null)):(this.parseError.set(o),this.jsonContent.set(null),this.hasParsed.set(!1))}onDragOver(t){t.preventDefault(),this.isDragging.set(!0)}onDragLeave(){this.isDragging.set(!1)}onDrop(t){t.preventDefault(),this.isDragging.set(!1);let n=t.dataTransfer?.files[0];n&&this.readFile(n)}onFileSelected(t){let n=t.target;n.files?.length&&(this.readFile(n.files[0]),n.value=``)}readFile(t){let n=new FileReader;n.onload=()=>{let e=typeof n.result==`string`?n.result:``;this.applyJsonString(e)},n.readAsText(t)}download(){let t=this.convertedJson();if(!t)return;this.copyMenuConvertedOpen.set(!1);let n=new Blob([t],{type:`application/json`}),e=document.createElement(`a`);e.href=URL.createObjectURL(n),e.download=`converted.json`,e.click(),URL.revokeObjectURL(e.href)}static ɵfac=function(n){return new(n||r)};static ɵcmp=eE({type:r,selectors:[[`app-json-converter`]],viewQuery:function(n,e){if(n&1&&np$1(be,5),n&2){let o;HE(o=UE())&&(e.editablePre=o.first)}},hostBindings:function(n,e){n&1&&Kf(`click`,function(c){return e.onDocumentClick(c)},Qm)},decls:50,vars:52,consts:[[`editablePre`,``],[`toolPath`,`converter`,`extraOptionsLabel`,`Options`,`extraOptionsTitle`,`Configure depth, acronym preservation, indent, and ignored keys`,3,`hasOptions`,`hasExtraOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,`title`,`Move converted output back into the input editor`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`toolOptions`,``],[`role`,`radiogroup`,`aria-label`,`Target key casing`,1,`seg-group`],[`type`,`button`,`role`,`radio`,1,`seg-btn`,3,`active`],[`toolExtraOptions`,``],[`role`,`radiogroup`,`aria-label`,`Conversion depth`,1,`opt-group`],[1,`opt-label`],[1,`seg-group`],[`type`,`button`,`role`,`radio`,1,`seg-btn`,3,`click`],[`role`,`radiogroup`,`aria-label`,`Acronym handling`,1,`opt-group`],[`type`,`button`,`role`,`radio`,`title`,`Keep acronyms uppercase (e.g. UserID, apiURL)`,1,`seg-btn`,3,`click`],[`type`,`button`,`role`,`radio`,`title`,`Title-case acronyms like normal words (e.g. UserId, ApiUrl)`,1,`seg-btn`,3,`click`],[`role`,`radiogroup`,`aria-label`,`JSON indentation`,1,`opt-group`],[1,`opt-group`,`opt-ignore`],[`type`,`text`,`placeholder`,`e.g. _id, __v, $schema`,`aria-label`,`Comma-separated keys to skip renaming`,1,`ignore-input`,3,`input`,`value`],[`role`,`alert`,1,`collision-banner`],[1,`json-container`],[`title`,`Original JSON`,`mode`,`input`,`validLabel`,`Valid JSON`,`emptyHint`,`Paste or drop a .json file to edit`,`accept`,`.json,.txt`,`exampleTitle`,`Load sample JSON with snake, kebab, and acronym keys`,3,`pasteText`,`fileLoad`,`clearClick`,`exampleClick`,`formatClick`,`fixClick`,`text`,`hasContent`,`error`,`valid`,`showPaste`,`showUpload`,`showClear`,`showExample`,`showFormat`,`canFormat`,`showFix`],[`contenteditable`,`true`,`spellcheck`,`false`,`autocomplete`,`off`,`autocorrect`,`off`,`autocapitalize`,`off`,`data-gramm`,`false`,`data-gramm_editor`,`false`,`data-enable-grammarly`,`false`,`appSyntaxHighlightInput`,`json`,1,`editable`,3,`input`],[`title`,`Converted JSON`,`mode`,`output`,`busyLabel`,`Converting in Web Worker…`,`emptyHint`,`Preview updates live as you type`,`downloadFilename`,`converted.json`,`shareTool`,`converter`,3,`exampleClick`,`text`,`hasContent`,`busy`,`valid`,`validLabel`,`warningLabel`,`infoLabel`,`showOutputActions`,`outputPayload`,`copyVariants`,`shareState`,`targets`],[`panelActions`,``,`type`,`button`,`title`,`Toggle between syntax-highlighted code and collapsible tree view`,1,`dt-btn-ghost`],[1,`empty-preview-wrap`],[1,`collision-text`],[`panelActions`,``,`type`,`button`,`title`,`Toggle between syntax-highlighted code and collapsible tree view`,1,`dt-btn-ghost`,3,`click`],[3,`json`],[3,`class`,`json-key-renamed`],[`aria-hidden`,`true`,1,`faint-preview`],[3,`class`],[1,`empty-preview-tip`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`]],template:function(n,e){n&1&&(ni(0,`app-tool-shell`,1)(1,`div`,2)(2,`button`,3),Kf(`click`,function(){return e.swapToInput()}),ni(3,`mat-icon`),uI(4,`swap_horiz`),fc(),ni(5,`span`),uI(6,`Output → Input`),fc()()(),gc(7,4),ni(8,`div`,5),NE(9,Me,2,4,`button`,6,Ce),fc(),mc(),gc(11,7),ni(12,`div`,8)(13,`span`,9),uI(14,`Depth`),fc(),ni(15,`div`,10)(16,`button`,11),Kf(`click`,function(){return e.deep.set(!0)}),uI(17,`Deep (all nested)`),fc(),ni(18,`button`,11),Kf(`click`,function(){return e.deep.set(!1)}),uI(19,`Top-level only`),fc()()(),ni(20,`div`,12)(21,`span`,9),uI(22,`Acronyms`),fc(),ni(23,`div`,10)(24,`button`,13),Kf(`click`,function(){return e.acronymMode.set(`preserve`)}),uI(25,`Preserve (UserID)`),fc(),ni(26,`button`,14),Kf(`click`,function(){return e.acronymMode.set(`normalize`)}),uI(27,`Normalize (UserId)`),fc()()(),ni(28,`div`,15)(29,`span`,9),uI(30,`Indent`),fc(),ni(31,`div`,10)(32,`button`,11),Kf(`click`,function(){return e.indent.set(2)}),uI(33,`2 spaces`),fc(),ni(34,`button`,11),Kf(`click`,function(){return e.indent.set(4)}),uI(35,`4 spaces`),fc()()(),ni(36,`label`,16)(37,`span`,9),uI(38,`Ignore keys`),fc(),ni(39,`input`,17),Kf(`input`,function(c){return e.onIgnoreInput(c)}),fc()(),mc(),wE(40,Se,10,3,`div`,18),ni(41,`div`,19)(42,`app-editor-panel`,20),Kf(`pasteText`,function(c){return e.onPanelPaste(c)})(`fileLoad`,function(c){return e.onPanelFileLoad(c)})(`clearClick`,function(){return e.clear()})(`exampleClick`,function(){return e.loadExample()})(`formatClick`,function(){return e.formatJson()})(`fixClick`,function(){return e.fixJson()}),ni(43,`pre`,21,0),Kf(`input`,function(c){return e.onEditInput(c)}),uI(45),fc()(),ni(46,`app-editor-panel`,22),Kf(`exampleClick`,function(){return e.loadExample()}),wE(47,xe,5,2,`button`,23),wE(48,Te,2,1)(49,Pe,11,0,`div`,24),fc()()()),n&2&&(Wf(`hasOptions`,!0)(`hasExtraOptions`,!0),Ay(2),Wf(`disabled`,!e.convertedJson()),Ay(7),xE(e.caseModes),Ay(7),sp(`active`,e.deep()),Gf(`aria-checked`,e.deep()),Ay(2),sp(`active`,!e.deep()),Gf(`aria-checked`,!e.deep()),Ay(6),sp(`active`,e.acronymMode()===`preserve`),Gf(`aria-checked`,e.acronymMode()===`preserve`),Ay(2),sp(`active`,e.acronymMode()===`normalize`),Gf(`aria-checked`,e.acronymMode()===`normalize`),Ay(6),sp(`active`,e.indent()===2),Gf(`aria-checked`,e.indent()===2),Ay(2),sp(`active`,e.indent()===4),Gf(`aria-checked`,e.indent()===4),Ay(5),Wf(`value`,e.ignoreKeysInput()),Ay(),TE(e.collisions().length>0?40:-1),Ay(2),Wf(`text`,e.originalJson())(`hasContent`,!!e.originalJson())(`error`,e.parseError()?e.pasteError():``)(`valid`,e.hasParsed())(`showPaste`,!0)(`showUpload`,!0)(`showClear`,!0)(`showExample`,!0)(`showFormat`,!e.parseError())(`canFormat`,e.hasParsed())(`showFix`,!!e.parseError()),Ay(),sp(`has-error`,e.parseError()),Gf(`data-placeholder`,`Paste JSON, drop a .json file here, or click Load Sample...`),Ay(2),pp(e.originalJson()),Ay(),Wf(`text`,e.convertedJson())(`hasContent`,!!e.convertedJson())(`busy`,e.workerBusy())(`valid`,!!e.convertedJson()&&e.collisions().length===0)(`validLabel`,e.renamedSummaryLabel())(`warningLabel`,e.collisionWarningLabel())(`infoLabel`,e.usedWorker()?`Web Worker`:``)(`showOutputActions`,!0)(`outputPayload`,e.convertedJson())(`copyVariants`,e.convertedCopyVariants)(`shareState`,e.shareStateObj())(`targets`,e.sendTargets),Ay(),TE(e.convertedJson()?47:-1),Ay(),TE(e.convertedJson()?48:49))},dependencies:[_,Ce$1,Ke$1,Ye,g,te,B,Y],styles:[`[_nghost-%COMP%]{display:block;font-family:var(--%NS%dt-font)}.ignore-input[_ngcontent-%COMP%]{padding:5px 10px;font-size:var(--%NS%dt-font-sm);font-family:var(--%NS%dt-code-font);min-width:190px;color:var(--%NS%dt-text)}.json-container[_ngcontent-%COMP%]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}@media(max-width:860px){.json-container[_ngcontent-%COMP%]{grid-template-columns:minmax(0,1fr);gap:var(--%NS%dt-space-3)}}pre[_ngcontent-%COMP%]{margin:0;padding:var(--%NS%dt-space-4) var(--%NS%dt-space-5);box-sizing:border-box;background:var(--%NS%dt-code-bg);color:var(--%NS%dt-code-fg);font-size:var(--%NS%dt-font-sm);line-height:1.65;height:clamp(240px,48dvh,460px);overflow:auto;font-family:var(--%NS%dt-code-font);white-space:pre-wrap;overflow-wrap:break-word;word-break:normal;height:100%;min-height:100%}pre.editable[_ngcontent-%COMP%]{outline:none;cursor:text;white-space:pre-wrap;overflow-wrap:break-word;word-break:normal}pre.editable[_ngcontent-%COMP%]:empty:before{content:attr(data-placeholder);color:var(--%NS%dt-placeholder-code);pointer-events:none}pre.editable[_ngcontent-%COMP%]:focus{box-shadow:inset 0 0 0 1px var(--%NS%dt-accent-border)}pre.editable.has-error[_ngcontent-%COMP%]{box-shadow:inset 0 0 0 1.5px var(--%NS%dt-error)}`]})};export{he as JsonConverter};