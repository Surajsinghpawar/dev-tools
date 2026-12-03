import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'converter', pathMatch: 'full' },
  { path: 'converter', loadComponent: () => import('./json-converter/json-converter').then(m => m.JsonConverter) },
  { path: 'diff',      loadComponent: () => import('./json-diff/json-diff').then(m => m.JsonDiff) },
  { path: 'schema',    loadComponent: () => import('./json-schema/json-schema').then(m => m.JsonSchema) },
  { path: 'ts',         loadComponent: () => import('./json-ts/json-ts').then(m => m.JsonTs) },
  { path: 'csharp',    loadComponent: () => import('./json-csharp/json-csharp').then(m => m.JsonCsharp) },
  { path: 'clean',     loadComponent: () => import('./json-clean/json-clean').then(m => m.JsonClean) },
  { path: 'flatten',   loadComponent: () => import('./json-flatten/json-flatten').then(m => m.JsonFlatten) },
  { path: 'csv-xml',   loadComponent: () => import('./json-csv-xml/json-csv-xml').then(m => m.JsonCsvXml) },
  { path: 'text-diff', loadComponent: () => import('./text-diff/text-diff').then(m => m.TextDiff) },
  { path: 'text-case', loadComponent: () => import('./text-case/text-case').then(m => m.TextCase) },
  { path: 'text-format', loadComponent: () => import('./text-format/text-format').then(m => m.TextFormat) },
  { path: 'base64',    loadComponent: () => import('./base64/base64').then(m => m.Base64Tool) },
  { path: 'url-encode', loadComponent: () => import('./url-encode/url-encode').then(m => m.UrlEncode) },
  { path: 'jwt',       loadComponent: () => import('./jwt/jwt').then(m => m.JwtDecoder) },
  { path: 'regex',     loadComponent: () => import('./regex/regex').then(m => m.RegexTester) },
  { path: 'hash',      loadComponent: () => import('./hash/hash').then(m => m.HashGenerator) },
  { path: 'lorem',     loadComponent: () => import('./lorem/lorem').then(m => m.LoremIpsum) },
  { path: 'line-transformer',     loadComponent: () => import('./line-transformer/line-transformer').then(m => m.LineTransformerComponent) },
  { path: 'optical-share', loadComponent: () => import('./optical-share/optical-share').then(m => m.OpticalShare) },
];
