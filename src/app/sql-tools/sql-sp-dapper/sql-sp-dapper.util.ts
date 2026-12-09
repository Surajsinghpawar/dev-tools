import { repairWrappedSql } from '../sql-formatter.util';

export interface SpParamInfo {
  name: string;
  sqlType: string;
  csType: string;
  dbType: string;
  isOutput: boolean;
  defaultValue?: string;
}

export type DapperCallKind = 'auto' | 'query' | 'queryFirst' | 'execute' | 'queryMultiple';

export interface SpConversionOutput {
  procName: string;
  repositoryClassName: string;
  params: SpParamInfo[];
  csharpCode: string;
  execScript: string;
}

function mapSqlTypeToCSharp(sqlType: string): { csType: string; dbType: string } {
  const base = sqlType.toUpperCase().replace(/\([^)]*\)/g, '').trim();
  switch (base) {
    case 'INT':
    case 'INTEGER':
    case 'INT4':
      return { csType: 'int', dbType: 'DbType.Int32' };
    case 'BIGINT':
    case 'INT8':
    case 'INT64':
      return { csType: 'long', dbType: 'DbType.Int64' };
    case 'SMALLINT':
    case 'INT2':
      return { csType: 'short', dbType: 'DbType.Int16' };
    case 'TINYINT':
      return { csType: 'byte', dbType: 'DbType.Byte' };
    case 'BIT':
    case 'BOOLEAN':
    case 'BOOL':
      return { csType: 'bool', dbType: 'DbType.Boolean' };
    case 'NUMBER': {
      const m = /\((\d+)(?:\s*,\s*(\d+))?\)/.exec(sqlType);
      const p = m ? Number(m[1]) : 18;
      const s = m && m[2] ? Number(m[2]) : 0;
      if (s === 0 && p === 1) return { csType: 'bool', dbType: 'DbType.Boolean' };
      if (s === 0 && p <= 10) return { csType: 'int', dbType: 'DbType.Int32' };
      if (s === 0 && p <= 19) return { csType: 'long', dbType: 'DbType.Int64' };
      return { csType: 'decimal', dbType: 'DbType.Decimal' };
    }
    case 'DECIMAL':
    case 'NUMERIC':
    case 'MONEY':
    case 'SMALLMONEY':
      return { csType: 'decimal', dbType: 'DbType.Decimal' };
    case 'FLOAT':
    case 'DOUBLE':
    case 'DOUBLE PRECISION':
    case 'FLOAT64':
      return { csType: 'double', dbType: 'DbType.Double' };
    case 'REAL':
      return { csType: 'float', dbType: 'DbType.Single' };
    case 'UNIQUEIDENTIFIER':
    case 'UUID':
    case 'RAW':
      return { csType: 'Guid', dbType: 'DbType.Guid' };
    case 'DATE':
    case 'DATETIME':
    case 'DATETIME2':
    case 'SMALLDATETIME':
    case 'TIMESTAMP':
      return { csType: 'DateTime', dbType: 'DbType.DateTime2' };
    case 'DATETIMEOFFSET':
    case 'TIMESTAMPTZ':
      return { csType: 'DateTimeOffset', dbType: 'DbType.DateTimeOffset' };
    case 'VARBINARY':
    case 'BINARY':
    case 'BYTEA':
    case 'BLOB':
      return { csType: 'byte[]', dbType: 'DbType.Binary' };
    case 'SYS_REFCURSOR':
    case 'REFCURSOR':
      return { csType: 'object', dbType: 'DbType.Object' };
    default:
      return { csType: 'string', dbType: 'DbType.String' };
  }
}

function splitTopLevelCommas(block: string): string[] {
  const items: string[] = [];
  let cur = '';
  let depth = 0;
  let inQuote = false;
  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (ch === "'") inQuote = !inQuote;
    else if (!inQuote) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        items.push(cur.trim());
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

function toCamel(name: string): string {
  const clean = name.replace(/^[@:pP]+(?=[A-Z_])|^[@:]+/, '');
  return clean ? clean.charAt(0).toLowerCase() + clean.slice(1) : 'param';
}

function toPascal(name: string): string {
  return name
    .replace(/[\[\]"`]/g, '')
    .split(/[._\s]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
}

function inferSelectResultColumns(body: string): string[] {
  const m = /\bSELECT\b([\s\S]*?)\bFROM\b/i.exec(body);
  if (!m) return [];
  const list = m[1].replace(/\bDISTINCT\b|\bTOP\s+\d+/gi, '').trim();
  if (!list || list === '*') return [];
  return splitTopLevelCommas(list).map(expr => {
    const asMatch = /\bAS\s+[\[`"]?([A-Za-z_]\w*)[\]`"]?\s*$/i.exec(expr);
    if (asMatch) return asMatch[1];
    const dotMatch = /([A-Za-z_]\w*)[\]`"]?\s*$/.exec(expr);
    return dotMatch ? dotMatch[1] : 'Value';
  });
}

function defaultSqlTestVal(p: SpParamInfo): string {
  if (p.defaultValue) return p.defaultValue;
  const upper = p.sqlType.toUpperCase();
  if (upper.includes('UNIQUEIDENTIFIER')) return "'550e8400-e29b-41d4-a716-446655440000'";
  if (upper.includes('BIT')) return '1';
  if (upper.includes('DATE')) return "'2026-01-15T10:00:00Z'";
  if (/INT|DECIMAL|NUMERIC|FLOAT|MONEY/.test(upper)) return '1';
  return "'sample'";
}

/** Parses a stored procedure or function across T-SQL, PostgreSQL, MySQL/MariaDB, and Oracle into C# Dapper repository code. */
export function convertStoredProcToDapper(
  sql: string,
  resultDtoName = 'ResultRow',
  callKind: DapperCallKind = 'auto',
  dialect: 'tsql' | 'postgres' | 'mysql' | 'mariadb' | 'oracle' | 'sqlite' | 'snowflake' | 'bigquery' = 'tsql'
): SpConversionOutput {
  if (!sql.trim()) {
    return { procName: '', repositoryClassName: 'StoredProcRepository', params: [], csharpCode: '', execScript: '' };
  }
  const cleanSql = repairWrappedSql(sql).sql;

  const isFunc = /\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\b/i.test(cleanSql);
  const headerRe = /CREATE\s+(?:OR\s+(?:ALTER|REPLACE)\s+)?(?:PROC(?:EDURE)?|FUNCTION)\s+([\[\]\w."`]+)([\s\S]*?)(?:\bRETURNS\b[\s\S]*?)?\b(?:AS|IS|BEGIN)\b([\s\S]*)$/i;
  const match = headerRe.exec(cleanSql);
  if (!match) {
    throw new Error('Expected a CREATE PROCEDURE / CREATE FUNCTION statement.');
  }

  const rawProcName = match[1].trim();
  const procShort = toPascal(rawProcName.split('.').pop() ?? 'StoredProc');
  const cleanRepoStem = procShort.replace(/^(?:Usp|Sp|Fn)(?=[A-Z0-9])/, '') || procShort;
  const repositoryClassName = `${cleanRepoStem}Repository`;
  const paramSection = match[2].trim().replace(/^\(/, '').replace(/\)$/, '').trim();
  const body = match[3] ?? '';

  const params: SpParamInfo[] = [];
  if (paramSection) {
    for (const part of splitTopLevelCommas(paramSection)) {
      const cleaned = part.replace(/--[^\r\n]*/g, '').trim();
      if (!cleaned) continue;
      // Match T-SQL (@name TYPE [= def] [OUTPUT]) OR PG/MySQL/Oracle ([IN|OUT|INOUT] name [IN|OUT|INOUT] TYPE [:=|= def])
      const tsqlMatch = /^(@[A-Za-z_]\w*)\s+([A-Za-z_]\w*(?:\s*\([^)]+\))?)(?:\s*=\s*([^,\r\n]+?))?(?:\s+(OUT|OUTPUT))?(?:\s+READONLY)?$/i.exec(cleaned);
      if (tsqlMatch) {
        const [, name, sqlType, defVal, outFlag] = tsqlMatch;
        const mapped = mapSqlTypeToCSharp(sqlType);
        params.push({
          name,
          sqlType: sqlType.replace(/\s+/g, ' ').trim(),
          csType: mapped.csType,
          dbType: mapped.dbType,
          isOutput: Boolean(outFlag),
          defaultValue: defVal?.trim(),
        });
        continue;
      }
      const genMatch = /^(?:(IN|OUT|INOUT)\s+)?([":`A-Za-z_][\w"`]*)\s+(?:(IN|OUT|INOUT)\s+)?(?:NOCOPY\s+)?([A-Za-z_]\w*(?:\s*\([^)]+\))?)(?:\s*(?:DEFAULT|:=|=)\s*([^,\r\n]+?))?$/i.exec(cleaned);
      if (!genMatch) continue;
      const dirRaw = (genMatch[1] || genMatch[3] || '').toUpperCase();
      const rawName = genMatch[2].replace(/^["`:]|["`]$/g, '');
      const paramName = dialect === 'oracle' ? `:${rawName}` : `@${rawName}`;
      const sqlType = genMatch[4].replace(/\s+/g, ' ').trim();
      const mapped = mapSqlTypeToCSharp(sqlType);
      params.push({
        name: paramName,
        sqlType,
        csType: mapped.csType,
        dbType: mapped.dbType,
        isOutput: dirRaw === 'OUT' || dirRaw === 'INOUT',
        defaultValue: genMatch[5]?.trim(),
      });
    }
  }

  const inputParams = params.filter(p => !p.isOutput);
  const outputParams = params.filter(p => p.isOutput);
  const refCursors = outputParams.filter(p => /REFCURSOR/i.test(p.sqlType));
  const scalarOutputParams = outputParams.filter(p => !/REFCURSOR/i.test(p.sqlType));
  const selectCols = inferSelectResultColumns(body);
  const hasSelect = selectCols.length > 0 || /\b(?:SELECT|RETURN\s+QUERY|REF_CURSOR|REFCURSOR)\b/i.test(body) || (isFunc && !/\bRETURNS\s+VOID\b/i.test(cleanSql));
  const dtoName = resultDtoName.trim() || `${procShort}Row`;

  const sigArgs = inputParams.map(p => `${p.csType}${p.defaultValue?.toUpperCase() === 'NULL' ? '?' : ''} ${toCamel(p.name)}`);
  sigArgs.push('CancellationToken ct = default');

  const paramAdds = params.map(p => {
    const cleanParamKey = p.name.replace(/^[:@]/, '');
    if (dialect === 'oracle' && /REFCURSOR/i.test(p.sqlType)) {
      return `    parameters.Add("${cleanParamKey}", dbType: OracleMappingType.RefCursor, direction: ParameterDirection.Output);`;
    }
    const dir = p.isOutput ? 'ParameterDirection.Output' : 'ParameterDirection.Input';
    const val = p.isOutput ? 'null' : toCamel(p.name);
    const keyOut = dialect === 'tsql' ? p.name : cleanParamKey;
    return `    parameters.Add("${keyOut}", ${val}, ${p.dbType}, ${dir});`;
  });

  const csLines: string[] = [
    dialect === 'postgres' ? '// Provider: Npgsql (PostgreSQL)'
      : dialect === 'mysql' || dialect === 'mariadb' ? '// Provider: MySqlConnector (MySQL / MariaDB)'
      : dialect === 'oracle' ? '// Provider: Oracle.ManagedDataAccess.Core + Dapper.Oracle'
      : '// Provider: Microsoft.Data.SqlClient (SQL Server)',
    'using System.Data;',
    'using Dapper;',
    ...(dialect === 'oracle' && refCursors.length ? ['using Dapper.Oracle;'] : []),
    '',
  ];

  const effectiveKind: Exclude<DapperCallKind, 'auto'> =
    callKind === 'auto' ? (hasSelect ? 'query' : 'execute') : callKind;
  const rowT = selectCols.length ? dtoName : 'dynamic';
  const selectCount = Math.max(2, (body.match(/\bSELECT\b/gi) ?? []).length);

  if (selectCols.length && effectiveKind !== 'execute') {
    csLines.push(`public sealed record ${dtoName}(${selectCols.map(c => `object? ${toPascal(c)}`).join(', ')});`, '');
  }

  let returnType = 'Task<int>';
  if (effectiveKind === 'query') returnType = `Task<List<${rowT}>>`;
  else if (effectiveKind === 'queryFirst') returnType = `Task<${rowT}?>`;
  else if (effectiveKind === 'queryMultiple') returnType = `Task<(List<${rowT}> First, List<dynamic> Second)>`;

  csLines.push(`public async ${returnType} Execute${procShort}Async(${sigArgs.join(', ')})`);
  csLines.push('{');
  if (params.length) {
    const bagType = dialect === 'oracle' && refCursors.length ? 'OracleDynamicParameters' : 'DynamicParameters';
    csLines.push(`    var parameters = new ${bagType}();`);
    csLines.push(...paramAdds);
    csLines.push('');
  }
  const argPass = params.length ? ', parameters' : '';
  if (dialect === 'postgres' && isFunc) {
    const pgArgs = inputParams.map((p, idx) => `${p.name} /* $${idx + 1} */`).join(', ');
    csLines.push(`    var cmd = new CommandDefinition("SELECT * FROM ${rawProcName}(${pgArgs})"${argPass}, commandType: CommandType.Text, cancellationToken: ct);`);
  } else {
    csLines.push(`    var cmd = new CommandDefinition("${rawProcName}"${argPass}, commandType: CommandType.StoredProcedure, cancellationToken: ct);`);
  }

  if (effectiveKind === 'query') {
    csLines.push(`    var rows = (await _connection.QueryAsync<${rowT}>(cmd)).ToList();`);
    for (const outP of scalarOutputParams) {
      csLines.push(`    var ${toCamel(outP.name)} = parameters.Get<${outP.csType}>("${dialect === 'tsql' ? outP.name : outP.name.replace(/^[:@]/, '')}");`);
    }
    csLines.push('    return rows;');
  } else if (effectiveKind === 'queryFirst') {
    csLines.push(`    var row = await _connection.QueryFirstOrDefaultAsync<${rowT}>(cmd);`);
    for (const outP of scalarOutputParams) {
      csLines.push(`    var ${toCamel(outP.name)} = parameters.Get<${outP.csType}>("${dialect === 'tsql' ? outP.name : outP.name.replace(/^[:@]/, '')}");`);
    }
    csLines.push('    return row;');
  } else if (effectiveKind === 'queryMultiple') {
    csLines.push('    using var grid = await _connection.QueryMultipleAsync(cmd);');
    csLines.push(`    var first = (await grid.ReadAsync<${rowT}>()).ToList();`);
    for (let idx = 2; idx <= selectCount; idx++) {
      const varName = idx === 2 ? 'second' : `set${idx}`;
      csLines.push(`    var ${varName} = (await grid.ReadAsync<dynamic>()).ToList();`);
    }
    for (const outP of scalarOutputParams) {
      csLines.push(`    var ${toCamel(outP.name)} = parameters.Get<${outP.csType}>("${dialect === 'tsql' ? outP.name : outP.name.replace(/^[:@]/, '')}");`);
    }
    csLines.push('    return (first, second);');
  } else {
    csLines.push('    var affected = await _connection.ExecuteAsync(cmd);');
    for (const outP of scalarOutputParams) {
      csLines.push(`    var ${toCamel(outP.name)} = parameters.Get<${outP.csType}>("${dialect === 'tsql' ? outP.name : outP.name.replace(/^[:@]/, '')}");`);
    }
    csLines.push('    return affected;');
  }
  csLines.push('}');

  // Build dialect-appropriate test invocation script
  const execLines: string[] = [];
  if (dialect === 'postgres') {
    const args = inputParams.map(p => defaultSqlTestVal(p)).join(', ');
    execLines.push(`SELECT * FROM ${rawProcName}(${args});`);
  } else if (dialect === 'mysql' || dialect === 'mariadb') {
    const args = params.map(p => (p.isOutput ? `@${p.name.replace(/^[@:]/, '')}` : defaultSqlTestVal(p))).join(', ');
    execLines.push(`CALL ${rawProcName}(${args});`);
    if (scalarOutputParams.length) {
      execLines.push(`SELECT ${scalarOutputParams.map(p => `@${p.name.replace(/^[@:]/, '')}`).join(', ')};`);
    }
  } else if (dialect === 'oracle') {
    const args = params.map(p => `${p.name.replace(/^[@:]/, '')} => ${p.isOutput ? `v_${p.name.replace(/^[@:]/, '')}` : defaultSqlTestVal(p)}`).join(',\n  ');
    execLines.push('DECLARE');
    for (const outP of outputParams) {
      execLines.push(`  v_${outP.name.replace(/^[@:]/, '')} ${outP.sqlType};`);
    }
    execLines.push('BEGIN');
    execLines.push(`  ${rawProcName}(${args ? `\n  ${args}\n  ` : ''});`);
    execLines.push('END;\n/');
  } else {
    for (const outP of outputParams) {
      execLines.push(`DECLARE ${outP.name} ${outP.sqlType};`);
    }
    const execArgs = params.map(p =>
      p.isOutput ? `  ${p.name} = ${p.name} OUTPUT` : `  ${p.name} = ${defaultSqlTestVal(p)}`
    );
    execLines.push(`EXEC ${rawProcName}${execArgs.length ? '\n' + execArgs.join(',\n') : ''};`);
    if (outputParams.length) {
      execLines.push(`SELECT ${outputParams.map(p => `${p.name} AS [${p.name.slice(1)}]`).join(', ')};`);
    }
  }

  return {
    procName: rawProcName,
    repositoryClassName,
    params,
    csharpCode: csLines.join('\n'),
    execScript: execLines.join('\n'),
  };
}
