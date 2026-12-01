import { Routes } from '@angular/router';
import { JsonConverter } from './json-converter/json-converter';
import { JsonDiff } from './json-diff/json-diff';
import { JsonSchema } from './json-schema/json-schema';
import { JsonTs } from './json-ts/json-ts';
import { JsonCsharp } from './json-csharp/json-csharp';
import { JsonClean } from './json-clean/json-clean';
import { JsonFlatten } from './json-flatten/json-flatten';
import { JsonCsvXml } from './json-csv-xml/json-csv-xml';

export const routes: Routes = [
  { path: '', redirectTo: 'converter', pathMatch: 'full' },
  { path: 'converter', component: JsonConverter },
  { path: 'diff', component: JsonDiff },
  { path: 'schema', component: JsonSchema },
  { path: 'ts', component: JsonTs },
  { path: 'csharp', component: JsonCsharp },
  { path: 'clean', component: JsonClean },
  { path: 'flatten', component: JsonFlatten },
  { path: 'csv-xml', component: JsonCsvXml },
];
