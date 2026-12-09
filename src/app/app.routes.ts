import { Routes } from '@angular/router';
import { resolveStartRoute } from './shared/app-preferences';

export const routes: Routes = [
  { path: '', redirectTo: () => resolveStartRoute(), pathMatch: 'full' },
  { path: 'tools', loadComponent: () => import('./tools-hub/tools-hub').then(m => m.ToolsHubComponent) },

  // JSON & Data
  { path: 'converter', loadComponent: () => import('./json-converter/json-converter').then(m => m.JsonConverter) },
  { path: 'diff', data: { mode: 'json' }, loadComponent: () => import('./diff-viewer/diff-viewer').then(m => m.DiffViewerTool) },
  { path: 'text-diff', data: { mode: 'text' }, loadComponent: () => import('./diff-viewer/diff-viewer').then(m => m.DiffViewerTool) },
  { path: 'schema', loadComponent: () => import('./json-schema/json-schema').then(m => m.JsonSchema) },
  { path: 'json-schema', loadComponent: () => import('./json-schema/json-schema').then(m => m.JsonSchema) },
  { path: 'json-schema-designer', data: { mode: 'json' }, loadComponent: () => import('./schema-designer/schema-designer').then(m => m.SchemaDesignerTool) },
  { path: 'json-models', data: { lang: 'typescript' }, loadComponent: () => import('./json-models/json-models').then(m => m.JsonModelsTool) },
  { path: 'ts', data: { lang: 'typescript' }, loadComponent: () => import('./json-models/json-models').then(m => m.JsonModelsTool) },
  { path: 'csharp', data: { lang: 'csharp' }, loadComponent: () => import('./json-models/json-models').then(m => m.JsonModelsTool) },
  { path: 'java-entity', data: { lang: 'java' }, loadComponent: () => import('./json-models/json-models').then(m => m.JsonModelsTool) },
  { path: 'clean', loadComponent: () => import('./json-clean/json-clean').then(m => m.JsonClean) },
  { path: 'flatten', loadComponent: () => import('./json-flatten/json-flatten').then(m => m.JsonFlatten) },
  { path: 'csv-xml', loadComponent: () => import('./json-csv-xml/json-csv-xml').then(m => m.JsonCsvXml) },
  { path: 'yaml', loadComponent: () => import('./yaml-converter/yaml-converter').then(m => m.YamlConverter) },
  { path: 'jsonpath', loadComponent: () => import('./jsonpath/jsonpath').then(m => m.JsonPathTool) },
  { path: 'mock-data', loadComponent: () => import('./mock-data/mock-data').then(m => m.MockDataTool) },

  // SQL & Databases
  { path: 'sql-formatter', loadComponent: () => import('./sql-tools/sql-formatter/sql-formatter').then(m => m.SqlFormatterTool) },
  { path: 'sql-in', loadComponent: () => import('./sql-tools/sql-in/sql-in').then(m => m.SqlInBuilder) },
  { path: 'sql-insert', loadComponent: () => import('./sql-tools/sql-insert/sql-insert').then(m => m.SqlInsertTool) },
  { path: 'sql-ddl-model', loadComponent: () => import('./sql-tools/sql-ddl-model/sql-ddl-model').then(m => m.SqlDdlModelTool) },
  { path: 'schema-designer', data: { mode: 'sql' }, loadComponent: () => import('./schema-designer/schema-designer').then(m => m.SchemaDesignerTool) },
  { path: 'sql-params', loadComponent: () => import('./sql-tools/sql-params/sql-params').then(m => m.SqlParamsTool) },
  { path: 'sql-conn', loadComponent: () => import('./sql-tools/sql-conn/sql-conn').then(m => m.SqlConnectionBuilder) },
  { path: 'sql-dialect', loadComponent: () => import('./sql-tools/sql-dialect/sql-dialect').then(m => m.SqlDialectTool) },
  { path: 'sql-sp-dapper', loadComponent: () => import('./sql-tools/sql-sp-dapper/sql-sp-dapper').then(m => m.SqlSpDapperTool) },

  // Auth, Crypto & Time
  { path: 'jwt', loadComponent: () => import('./jwt/jwt').then(m => m.JwtDecoder) },
  { path: 'encode', data: { codec: 'base64' }, loadComponent: () => import('./encode-hub/encode-hub').then(m => m.EncodeHubTool) },
  { path: 'base64', data: { codec: 'base64' }, loadComponent: () => import('./encode-hub/encode-hub').then(m => m.EncodeHubTool) },
  { path: 'url-encode', data: { codec: 'url' }, loadComponent: () => import('./encode-hub/encode-hub').then(m => m.EncodeHubTool) },
  { path: 'html-entities', data: { codec: 'html' }, loadComponent: () => import('./encode-hub/encode-hub').then(m => m.EncodeHubTool) },
  { path: 'hash', loadComponent: () => import('./hash/hash').then(m => m.HashGenerator) },
  { path: 'uuid', loadComponent: () => import('./uuid-generator/uuid-generator').then(m => m.UuidGenerator) },
  { path: 'timestamp', loadComponent: () => import('./timestamp/timestamp').then(m => m.TimestampTool) },
  { path: 'cert-decoder', loadComponent: () => import('./cert-decoder/cert-decoder').then(m => m.CertDecoderTool) },

  // API, DevOps & Config
  { path: 'api-client', data: { inputMode: 'curl', target: 'angular' }, loadComponent: () => import('./api-client/api-client').then(m => m.ApiClientTool) },
  { path: 'curl-client', data: { inputMode: 'curl', target: 'angular' }, loadComponent: () => import('./api-client/api-client').then(m => m.ApiClientTool) },
  { path: 'openapi-client', data: { inputMode: 'openapi', target: 'angular' }, loadComponent: () => import('./api-client/api-client').then(m => m.ApiClientTool) },
  { path: 'spring-client', data: { inputMode: 'curl', target: 'spring-restclient' }, loadComponent: () => import('./api-client/api-client').then(m => m.ApiClientTool) },
  { path: 'config-env', data: { preset: 'dotnet' }, loadComponent: () => import('./config-env/config-env').then(m => m.ConfigEnvTool) },
  { path: 'appsettings-env', data: { preset: 'dotnet' }, loadComponent: () => import('./config-env/config-env').then(m => m.ConfigEnvTool) },
  { path: 'spring-config', data: { preset: 'spring' }, loadComponent: () => import('./config-env/config-env').then(m => m.ConfigEnvTool) },
  { path: 'query-string', loadComponent: () => import('./query-string/query-string').then(m => m.QueryStringTool) },
  { path: 'cron', loadComponent: () => import('./dotnet-tools/cron-tool/cron-tool').then(m => m.CronTool) },
  { path: 'log-unescape', loadComponent: () => import('./dotnet-tools/log-unescape/log-unescape').then(m => m.LogUnescapeTool) },
  { path: 'cidr', loadComponent: () => import('./dotnet-tools/cidr/cidr').then(m => m.CidrTool) },

  // Text, Regex & Color
  { path: 'text-format', data: { scope: 'line' }, loadComponent: () => import('./text-format/text-format').then(m => m.TextFormat) },
  { path: 'line-transformer', data: { scope: 'word' }, loadComponent: () => import('./text-format/text-format').then(m => m.TextFormat) },
  { path: 'text-case', loadComponent: () => import('./text-case/text-case').then(m => m.TextCase) },
  { path: 'regex', loadComponent: () => import('./regex/regex').then(m => m.RegexTester) },
  { path: 'lorem', loadComponent: () => import('./lorem/lorem').then(m => m.LoremIpsum) },
  { path: 'color-contrast', loadComponent: () => import('./color-contrast/color-contrast').then(m => m.ColorContrastTool) },

  // Frameworks & Build
  { path: 'csharp-ts', loadComponent: () => import('./dotnet-tools/csharp-ts/csharp-ts').then(m => m.CsharpTsTool) },
  { path: 'enum-converter', loadComponent: () => import('./dotnet-tools/enum-converter/enum-converter').then(m => m.EnumConverterTool) },
  { path: 'ng-form', loadComponent: () => import('./dotnet-tools/ng-form/ng-form').then(m => m.NgFormTool) },
  { path: 'maven-gradle', loadComponent: () => import('./java-tools/maven-gradle/maven-gradle').then(m => m.MavenGradleTool) },

  // New SQL, .NET, Angular, Markup, Text, Security & Utility Tools
  { path: 'sql-type-mapper', loadComponent: () => import('./sql-tools/sql-type-mapper/sql-type-mapper').then(m => m.SqlTypeMapperTool) },
  { path: 'sql-cheatsheet', loadComponent: () => import('./sql-tools/sql-cheatsheet/sql-cheatsheet').then(m => m.SqlCheatsheetTool) },
  { path: 'sql-plan', loadComponent: () => import('./sql-tools/sql-plan/sql-plan').then(m => m.SqlPlanTool) },
  { path: 'sql-sp-crud', loadComponent: () => import('./sql-tools/sql-sp-crud/sql-sp-crud').then(m => m.SqlSpCrudTool) },
  { path: 'dto-validator', loadComponent: () => import('./dotnet-tools/dto-validator/dto-validator').then(m => m.DtoValidatorTool) },
  { path: 'dotnet-endpoints', loadComponent: () => import('./dotnet-tools/dotnet-endpoints/dotnet-endpoints').then(m => m.DotnetEndpointsTool) },
  { path: 'date-format-tester', loadComponent: () => import('./dotnet-tools/date-format-tester/date-format-tester').then(m => m.DateFormatTesterTool) },
  { path: 'ng-service-gen', loadComponent: () => import('./dotnet-tools/ng-service-gen/ng-service-gen').then(m => m.NgServiceGenTool) },
  { path: 'markup-formatter', loadComponent: () => import('./markup-formatter/markup-formatter').then(m => m.MarkupFormatterTool) },
  { path: 'xpath-tester', loadComponent: () => import('./xpath-tester/xpath-tester').then(m => m.XPathTesterTool) },
  { path: 'text-counter', loadComponent: () => import('./text-counter/text-counter').then(m => m.TextCounterTool) },
  { path: 'markdown-preview', loadComponent: () => import('./markdown-preview/markdown-preview').then(m => m.MarkdownPreviewTool) },
  { path: 'number-byte-converter', loadComponent: () => import('./number-byte-converter/number-byte-converter').then(m => m.NumberByteConverterTool) },
  { path: 'http-reference', loadComponent: () => import('./http-reference/http-reference').then(m => m.HttpReferenceTool) },
  { path: 'totp', loadComponent: () => import('./totp/totp').then(m => m.TotpTool) },
  { path: 'password-tool', loadComponent: () => import('./password-tool/password-tool').then(m => m.PasswordTool) },
  { path: 'semver', loadComponent: () => import('./semver/semver').then(m => m.SemverTool) },
  { path: 'k8s-compose-validator', loadComponent: () => import('./k8s-compose-validator/k8s-compose-validator').then(m => m.K8sComposeValidatorTool) },
  { path: 'chmod', loadComponent: () => import('./chmod/chmod').then(m => m.ChmodTool) },
  { path: 'qr-generator', loadComponent: () => import('./qr-generator/qr-generator').then(m => m.QrGeneratorTool) },
  { path: 'css-studio', loadComponent: () => import('./css-studio/css-studio').then(m => m.CssStudioTool) },
  { path: 'svg-optimizer', loadComponent: () => import('./svg-optimizer/svg-optimizer').then(m => m.SvgOptimizerTool) },

  // Fallback for unknown or stale URLs
  { path: '**', redirectTo: () => resolveStartRoute() },
];
