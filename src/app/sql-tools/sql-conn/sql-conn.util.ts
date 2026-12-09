export type ConnProvider = 'sqlserver' | 'postgres' | 'mysql' | 'mariadb' | 'sqlite' | 'oracle' | 'mongodb' | 'redis';
export type SqlAuthMode = 'sql' | 'windows' | 'azuread';
export type SslOption = 'default' | 'disable' | 'prefer' | 'require' | 'verify-full';

export interface ConnConfig {
  provider: ConnProvider;
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
  authMode: SqlAuthMode;
  ssl: SslOption;
  trustCert: boolean;
  pooling: boolean;
  minPool: string;
  maxPool: string;
  timeout: string;
  mars: boolean;
  srv: boolean;
  appName: string;
  extraParams: string;
}

export interface GeneratedConnFormat {
  id: string;
  label: string;
  syntax: 'connstr' | 'json' | 'yaml';
  value: string;
}

export const DEFAULT_PORTS: Record<ConnProvider, string> = {
  sqlserver: '1433',
  postgres: '5432',
  mysql: '3306',
  mariadb: '3306',
  sqlite: '',
  oracle: '1521',
  mongodb: '27017',
  redis: '6379',
};

export const CONN_DOTNET_PROVIDERS: Record<ConnProvider, string> = {
  sqlserver: 'Microsoft.Data.SqlClient',
  postgres: 'Npgsql',
  mysql: 'MySqlConnector',
  mariadb: 'MySqlConnector',
  oracle: 'Oracle.ManagedDataAccess.Core',
  sqlite: 'Microsoft.Data.Sqlite',
  mongodb: 'MongoDB.Driver',
  redis: 'StackExchange.Redis',
};

export function defaultConnConfig(provider: ConnProvider = 'sqlserver'): ConnConfig {
  return {
    provider,
    host: provider === 'sqlite' ? './app.db' : 'localhost',
    port: DEFAULT_PORTS[provider],
    database: provider === 'oracle' ? 'FREEPDB1' : provider === 'redis' ? '0' : 'AppDb',
    username: provider === 'sqlserver' ? 'sa' : provider === 'postgres' ? 'postgres' : (provider === 'mysql' || provider === 'mariadb') ? 'root' : provider === 'oracle' ? 'system' : '',
    password: 'YourStrong@Password',
    authMode: 'sql',
    ssl: provider === 'sqlserver' ? 'require' : 'prefer',
    trustCert: provider === 'sqlserver',
    pooling: true,
    minPool: '',
    maxPool: '',
    timeout: '30',
    mars: false,
    srv: false,
    appName: '',
    extraParams: '',
  };
}

function parseExtraKv(extra: string): Array<[string, string]> {
  if (!extra.trim()) return [];
  return extra
    .split(/[;&\r\n]+/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => {
      const idx = p.indexOf('=');
      return idx === -1 ? ([p, 'true'] as [string, string]) : ([p.slice(0, idx).trim(), p.slice(idx + 1).trim()] as [string, string]);
    });
}

function encUriPart(v: string): string {
  return encodeURIComponent(v);
}

function toJsonAppSettings(name: string, connStr: string): string {
  return JSON.stringify({ ConnectionStrings: { [name]: connStr } }, null, 2);
}

function yamlScalar(v: string): string {
  return `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function toSpringDatasource(
  jdbcUrl: string,
  driverClass: string,
  user: string,
  pass: string
): GeneratedConnFormat[] {
  const propsLines = [`spring.datasource.url=${jdbcUrl}`, `spring.datasource.driver-class-name=${driverClass}`];
  if (user) propsLines.push(`spring.datasource.username=${user}`);
  if (pass) propsLines.push(`spring.datasource.password=${pass}`);

  const ymlLines = [
    'spring:',
    '  datasource:',
    `    url: ${yamlScalar(jdbcUrl)}`,
    `    driver-class-name: ${driverClass}`,
  ];
  if (user) ymlLines.push(`    username: ${yamlScalar(user)}`);
  if (pass) ymlLines.push(`    password: ${yamlScalar(pass)}`);

  return [
    { id: 'spring-props', label: 'Spring Boot (application.properties)', syntax: 'connstr', value: propsLines.join('\n') },
    { id: 'spring-yml', label: 'Spring Boot (application.yml)', syntax: 'yaml', value: ymlLines.join('\n') },
  ];
}

export function generateConnectionStrings(rawCfg: ConnConfig, maskPassword = false): GeneratedConnFormat[] {
  const cfg = maskPassword && rawCfg.password ? { ...rawCfg, password: '********' } : rawCfg;
  const host = cfg.host.trim() || 'localhost';
  const port = cfg.port.trim();
  const db = cfg.database.trim();
  const user = cfg.username.trim();
  const pass = cfg.password;
  const extras = parseExtraKv(cfg.extraParams);
  const formats: GeneratedConnFormat[] = [];

  if (cfg.provider === 'sqlserver') {
    const serverAddr = port && port !== '1433' ? `${host},${port}` : `${host}${port ? `,${port}` : ''}`;
    const adoParts: string[] = [`Server=${serverAddr}`];
    if (db) adoParts.push(`Database=${db}`);
    if (cfg.authMode === 'windows') {
      adoParts.push('Integrated Security=True');
    } else if (cfg.authMode === 'azuread') {
      if (user) adoParts.push(`User Id=${user}`);
      adoParts.push('Authentication=Active Directory Default');
    } else {
      if (user) adoParts.push(`User Id=${user}`);
      if (pass) adoParts.push(`Password=${pass}`);
    }
    if (cfg.ssl !== 'default') {
      adoParts.push(`Encrypt=${cfg.ssl === 'disable' ? 'False' : 'True'}`);
    }
    if (cfg.trustCert) adoParts.push('TrustServerCertificate=True');
    if (cfg.mars) adoParts.push('MultipleActiveResultSets=True');
    if (!cfg.pooling) adoParts.push('Pooling=False');
    if (cfg.minPool) adoParts.push(`Min Pool Size=${cfg.minPool}`);
    if (cfg.maxPool) adoParts.push(`Max Pool Size=${cfg.maxPool}`);
    if (cfg.timeout) adoParts.push(`Connection Timeout=${cfg.timeout}`);
    if (cfg.appName.trim()) adoParts.push(`Application Name=${cfg.appName.trim()}`);
    for (const [k, v] of extras) adoParts.push(`${k}=${v}`);
    const ado = `${adoParts.join(';')};`;

    // EF Core TrustServerCertificate uses camelCase or same ADO.NET syntax; include TCP Data Source variant
    const odbcParts: string[] = [
      'Driver={ODBC Driver 18 for SQL Server}',
      `Server=tcp:${host},${port || '1433'}`,
    ];
    if (db) odbcParts.push(`Database=${db}`);
    if (cfg.authMode === 'windows') odbcParts.push('Trusted_Connection=yes');
    else {
      if (user) odbcParts.push(`Uid=${user}`);
      if (pass) odbcParts.push(`Pwd=${pass}`);
    }
    odbcParts.push(`Encrypt=${cfg.ssl === 'disable' ? 'no' : 'yes'}`);
    if (cfg.trustCert) odbcParts.push('TrustServerCertificate=yes');
    if (cfg.timeout) odbcParts.push(`Connection Timeout=${cfg.timeout}`);

    const jdbcParts: string[] = [`jdbc:sqlserver://${host}:${port || '1433'}`];
    if (db) jdbcParts.push(`databaseName=${db}`);
    if (cfg.authMode === 'windows') jdbcParts.push('integratedSecurity=true');
    else {
      if (user) jdbcParts.push(`user=${user}`);
      if (pass) jdbcParts.push(`password=${pass}`);
    }
    jdbcParts.push(`encrypt=${cfg.ssl === 'disable' ? 'false' : 'true'}`);
    if (cfg.trustCert) jdbcParts.push('trustServerCertificate=true');
    if (cfg.appName.trim()) jdbcParts.push(`applicationName=${cfg.appName.trim()}`);
    for (const [k, v] of extras) jdbcParts.push(`${k}=${v}`);

    const urlAuth = cfg.authMode === 'sql' && user
      ? `${encUriPart(user)}${pass ? `:${encUriPart(pass)}` : ''}@`
      : '';
    const urlQuery: string[] = [];
    if (db) urlQuery.push(`database=${encUriPart(db)}`);
    urlQuery.push(`encrypt=${cfg.ssl === 'disable' ? 'false' : 'true'}`);
    if (cfg.trustCert) urlQuery.push('trustServerCertificate=true');
    const url = `sqlserver://${urlAuth}${host}:${port || '1433'}${urlQuery.length ? `?${urlQuery.join('&')}` : ''}`;

    const jdbcStr = `${jdbcParts.join(';')};`;
    formats.push(
      { id: 'ado', label: 'ADO.NET / .NET SqlClient / EF Core', syntax: 'connstr', value: ado },
      { id: 'odbc', label: 'ODBC Driver 18', syntax: 'connstr', value: `${odbcParts.join(';')};` },
      { id: 'jdbc', label: 'JDBC', syntax: 'connstr', value: jdbcStr },
      { id: 'uri', label: 'URI (Prisma / Node)', syntax: 'connstr', value: url },
      { id: 'appsettings', label: 'appsettings.json', syntax: 'json', value: toJsonAppSettings('DefaultConnection', ado) },
      ...toSpringDatasource(jdbcStr, 'com.microsoft.sqlserver.jdbc.SQLServerDriver', user, pass),
      { id: 'env', label: '.env', syntax: 'connstr', value: `MSSQL_CONNECTION_STRING="${ado}"\nDATABASE_URL="${url}"` },
    );
    return formats;
  }

  if (cfg.provider === 'postgres') {
    const auth = user ? `${encUriPart(user)}${pass ? `:${encUriPart(pass)}` : ''}@` : '';
    const uriParams: string[] = [];
    if (cfg.ssl !== 'default') uriParams.push(`sslmode=${cfg.ssl}`);
    if (cfg.timeout) uriParams.push(`connect_timeout=${cfg.timeout}`);
    if (cfg.appName.trim()) uriParams.push(`application_name=${encUriPart(cfg.appName.trim())}`);
    for (const [k, v] of extras) uriParams.push(`${encUriPart(k)}=${encUriPart(v)}`);
    const uri = `postgresql://${auth}${host}:${port || '5432'}/${encUriPart(db)}${uriParams.length ? `?${uriParams.join('&')}` : ''}`;

    const npgsqlParts: string[] = [`Host=${host}`, `Port=${port || '5432'}`];
    if (db) npgsqlParts.push(`Database=${db}`);
    if (user) npgsqlParts.push(`Username=${user}`);
    if (pass) npgsqlParts.push(`Password=${pass}`);
    if (cfg.ssl !== 'default') {
      const sslMap: Record<SslOption, string> = {
        default: 'Prefer', disable: 'Disable', prefer: 'Prefer', require: 'Require', 'verify-full': 'VerifyFull',
      };
      npgsqlParts.push(`SSL Mode=${sslMap[cfg.ssl]}`);
    }
    if (!cfg.pooling) npgsqlParts.push('Pooling=False');
    if (cfg.minPool) npgsqlParts.push(`Minimum Pool Size=${cfg.minPool}`);
    if (cfg.maxPool) npgsqlParts.push(`Maximum Pool Size=${cfg.maxPool}`);
    if (cfg.timeout) npgsqlParts.push(`Timeout=${cfg.timeout}`);
    if (cfg.appName.trim()) npgsqlParts.push(`Application Name=${cfg.appName.trim()}`);
    for (const [k, v] of extras) npgsqlParts.push(`${k}=${v}`);
    const npgsql = `${npgsqlParts.join(';')};`;

    const jdbcParams: string[] = [];
    if (user) jdbcParams.push(`user=${encUriPart(user)}`);
    if (pass) jdbcParams.push(`password=${encUriPart(pass)}`);
    if (cfg.ssl !== 'default') jdbcParams.push(`sslmode=${cfg.ssl}`);
    for (const [k, v] of extras) jdbcParams.push(`${encUriPart(k)}=${encUriPart(v)}`);
    const jdbc = `jdbc:postgresql://${host}:${port || '5432'}/${db}${jdbcParams.length ? `?${jdbcParams.join('&')}` : ''}`;

    const libpq = [
      `host=${host}`,
      `port=${port || '5432'}`,
      db ? `dbname=${db}` : '',
      user ? `user=${user}` : '',
      pass ? `password=${pass}` : '',
      cfg.ssl !== 'default' ? `sslmode=${cfg.ssl}` : '',
    ].filter(Boolean).join(' ');

    formats.push(
      { id: 'uri', label: 'PostgreSQL URI (Prisma / Node / SQLAlchemy)', syntax: 'connstr', value: uri },
      { id: 'npgsql', label: 'Npgsql (.NET / EF Core)', syntax: 'connstr', value: npgsql },
      { id: 'jdbc', label: 'JDBC', syntax: 'connstr', value: jdbc },
      { id: 'libpq', label: 'libpq / psql DSN', syntax: 'connstr', value: libpq },
      { id: 'appsettings', label: 'appsettings.json', syntax: 'json', value: toJsonAppSettings('PostgresConnection', npgsql) },
      ...toSpringDatasource(jdbc, 'org.postgresql.Driver', user, pass),
      { id: 'env', label: '.env', syntax: 'connstr', value: `DATABASE_URL="${uri}"` },
    );
    return formats;
  }

  if (cfg.provider === 'mysql' || cfg.provider === 'mariadb') {
    const isMaria = cfg.provider === 'mariadb';
    const scheme = isMaria ? 'mariadb' : 'mysql';
    const auth = user ? `${encUriPart(user)}${pass ? `:${encUriPart(pass)}` : ''}@` : '';
    const uriParams: string[] = [];
    if (cfg.ssl === 'require' || cfg.ssl === 'verify-full') uriParams.push(`ssl-mode=${cfg.ssl === 'verify-full' ? 'VERIFY_IDENTITY' : 'REQUIRED'}`);
    for (const [k, v] of extras) uriParams.push(`${encUriPart(k)}=${encUriPart(v)}`);
    const uri = `${scheme}://${auth}${host}:${port || '3306'}/${encUriPart(db)}${uriParams.length ? `?${uriParams.join('&')}` : ''}`;

    const adoParts: string[] = [`Server=${host}`, `Port=${port || '3306'}`];
    if (db) adoParts.push(`Database=${db}`);
    if (user) adoParts.push(`Uid=${user}`);
    if (pass) adoParts.push(`Pwd=${pass}`);
    if (cfg.ssl !== 'default') {
      const map: Record<SslOption, string> = {
        default: 'Preferred', disable: 'None', prefer: 'Preferred', require: 'Required', 'verify-full': 'VerifyFull',
      };
      adoParts.push(`SslMode=${map[cfg.ssl]}`);
    }
    if (!cfg.pooling) adoParts.push('Pooling=False');
    if (cfg.minPool) adoParts.push(`MinimumPoolSize=${cfg.minPool}`);
    if (cfg.maxPool) adoParts.push(`MaximumPoolSize=${cfg.maxPool}`);
    if (cfg.timeout) adoParts.push(`Connection Timeout=${cfg.timeout}`);
    for (const [k, v] of extras) adoParts.push(`${k}=${v}`);
    const ado = `${adoParts.join(';')};`;

    const jdbcParams = ['characterEncoding=utf8'];
    if (user) jdbcParams.push(`user=${encUriPart(user)}`);
    if (pass) jdbcParams.push(`password=${encUriPart(pass)}`);
    jdbcParams.push(`useSSL=${cfg.ssl === 'disable' ? 'false' : 'true'}`);
    if (cfg.trustCert) jdbcParams.push('allowPublicKeyRetrieval=true');
    const jdbcPrefix = isMaria ? 'jdbc:mariadb' : 'jdbc:mysql';
    const jdbcDriver = isMaria ? 'org.mariadb.jdbc.Driver' : 'com.mysql.cj.jdbc.Driver';
    const jdbc = `${jdbcPrefix}://${host}:${port || '3306'}/${db}?${jdbcParams.join('&')}`;
    const pdo = `mysql:host=${host};port=${port || '3306'};dbname=${db};charset=utf8mb4`;

    formats.push(
      { id: 'uri', label: `${isMaria ? 'MariaDB' : 'MySQL'} URI (Prisma / Drizzle / Node)`, syntax: 'connstr', value: uri },
      { id: 'ado', label: 'MySqlConnector / .NET ADO.NET', syntax: 'connstr', value: ado },
      { id: 'jdbc', label: 'JDBC', syntax: 'connstr', value: jdbc },
      { id: 'pdo', label: 'PHP PDO DSN', syntax: 'connstr', value: pdo },
      { id: 'appsettings', label: 'appsettings.json', syntax: 'json', value: toJsonAppSettings(isMaria ? 'MariaDbConnection' : 'MySqlConnection', ado) },
      ...toSpringDatasource(jdbc, jdbcDriver, user, pass),
      { id: 'env', label: '.env', syntax: 'connstr', value: `DATABASE_URL="${uri}"` },
    );
    return formats;
  }

  if (cfg.provider === 'sqlite') {
    const file = cfg.host.trim() || './app.db';
    const adoParts = [`Data Source=${file}`];
    if (!cfg.pooling) adoParts.push('Pooling=False');
    if (cfg.timeout) adoParts.push(`Default Timeout=${cfg.timeout}`);
    for (const [k, v] of extras) adoParts.push(`${k}=${v}`);
    const ado = `${adoParts.join(';')};`;
    const uri = file === ':memory:' ? 'sqlite:///:memory:' : `file:${file}`;
    const jdbc = `jdbc:sqlite:${file}`;

    formats.push(
      { id: 'ado', label: 'ADO.NET / Microsoft.Data.Sqlite', syntax: 'connstr', value: ado },
      { id: 'uri', label: 'Prisma / URI', syntax: 'connstr', value: uri },
      { id: 'jdbc', label: 'JDBC', syntax: 'connstr', value: jdbc },
      { id: 'appsettings', label: 'appsettings.json', syntax: 'json', value: toJsonAppSettings('SqliteConnection', ado) },
      ...toSpringDatasource(jdbc, 'org.sqlite.JDBC', '', ''),
      { id: 'env', label: '.env', syntax: 'connstr', value: `DATABASE_URL="${uri}"` },
    );
    return formats;
  }

  if (cfg.provider === 'oracle') {
    const svc = db || 'FREEPDB1';
    const p = port || '1521';
    const odpParts: string[] = [];
    if (user) odpParts.push(`User Id=${user}`);
    if (pass) odpParts.push(`Password=${pass}`);
    odpParts.push(`Data Source=${host}:${p}/${svc}`);
    if (!cfg.pooling) odpParts.push('Pooling=False');
    if (cfg.minPool) odpParts.push(`Min Pool Size=${cfg.minPool}`);
    if (cfg.maxPool) odpParts.push(`Max Pool Size=${cfg.maxPool}`);
    if (cfg.timeout) odpParts.push(`Connection Timeout=${cfg.timeout}`);
    const odp = `${odpParts.join(';')};`;

    const proto = cfg.ssl === 'require' || cfg.ssl === 'verify-full' ? 'TCPS' : 'TCP';
    const tns = `${user ? `User Id=${user};` : ''}${pass ? `Password=${pass};` : ''}Data Source=(DESCRIPTION=(ADDRESS=(PROTOCOL=${proto})(HOST=${host})(PORT=${p}))(CONNECT_DATA=(SERVICE_NAME=${svc})));`;
    const jdbc = `jdbc:oracle:thin:${user && pass ? `${user}/${pass}` : ''}@//${host}:${p}/${svc}`;

    formats.push(
      { id: 'odp', label: 'ODP.NET Easy Connect', syntax: 'connstr', value: odp },
      { id: 'tns', label: 'Oracle TNS Descriptor', syntax: 'connstr', value: tns },
      { id: 'jdbc', label: 'JDBC Thin', syntax: 'connstr', value: jdbc },
      { id: 'appsettings', label: 'appsettings.json', syntax: 'json', value: toJsonAppSettings('OracleConnection', odp) },
      ...toSpringDatasource(jdbc, 'oracle.jdbc.OracleDriver', user, pass),
    );
    return formats;
  }

  if (cfg.provider === 'mongodb') {
    const scheme = cfg.srv ? 'mongodb+srv' : 'mongodb';
    const auth = user ? `${encUriPart(user)}${pass ? `:${encUriPart(pass)}` : ''}@` : '';
    const hostPart = cfg.srv || !port ? host : `${host}:${port}`;
    const q: string[] = [];
    if (cfg.ssl === 'require' || cfg.ssl === 'verify-full') q.push('tls=true');
    if (cfg.maxPool) q.push(`maxPoolSize=${cfg.maxPool}`);
    if (cfg.timeout) q.push(`connectTimeoutMS=${Number(cfg.timeout) * 1000}`);
    if (cfg.appName.trim()) q.push(`appName=${encUriPart(cfg.appName.trim())}`);
    for (const [k, v] of extras) q.push(`${encUriPart(k)}=${encUriPart(v)}`);
    const uri = `${scheme}://${auth}${hostPart}/${encUriPart(db)}${q.length ? `?${q.join('&')}` : ''}`;

    formats.push(
      { id: 'uri', label: 'MongoDB Connection URI', syntax: 'connstr', value: uri },
      { id: 'appsettings', label: 'appsettings.json', syntax: 'json', value: toJsonAppSettings('MongoDb', uri) },
      { id: 'spring-props', label: 'Spring Boot (application.properties)', syntax: 'connstr', value: `spring.data.mongodb.uri=${uri}` },
      { id: 'spring-yml', label: 'Spring Boot (application.yml)', syntax: 'yaml', value: `spring:\n  data:\n    mongodb:\n      uri: ${yamlScalar(uri)}` },
      { id: 'env', label: '.env', syntax: 'connstr', value: `MONGODB_URI="${uri}"` },
    );
    return formats;
  }

  // Redis
  const tlsEnabled = cfg.ssl === 'require' || cfg.ssl === 'verify-full';
  const rScheme = tlsEnabled ? 'rediss' : 'redis';
  const rAuth = pass ? `${user ? encUriPart(user) : ''}:${encUriPart(pass)}@` : (user ? `${encUriPart(user)}@` : '');
  const dbNum = /^\d+$/.test(db) ? db : '0';
  const uri = `${rScheme}://${rAuth}${host}:${port || '6379'}/${dbNum}`;

  const seParts = [`${host}:${port || '6379'}`];
  if (user) seParts.push(`user=${user}`);
  if (pass) seParts.push(`password=${pass}`);
  seParts.push(`ssl=${tlsEnabled ? 'True' : 'False'}`);
  if (dbNum !== '0') seParts.push(`defaultDatabase=${dbNum}`);
  if (cfg.timeout) seParts.push(`connectTimeout=${Number(cfg.timeout) * 1000}`);
  seParts.push('abortConnect=False');
  const stackExchange = seParts.join(',');

  formats.push(
    { id: 'uri', label: 'Redis URI', syntax: 'connstr', value: uri },
    { id: 'stackexchange', label: 'StackExchange.Redis (.NET)', syntax: 'connstr', value: stackExchange },
    { id: 'appsettings', label: 'appsettings.json', syntax: 'json', value: toJsonAppSettings('Redis', stackExchange) },
    { id: 'spring-props', label: 'Spring Boot (application.properties)', syntax: 'connstr', value: `spring.data.redis.url=${uri}` },
    { id: 'spring-yml', label: 'Spring Boot (application.yml)', syntax: 'yaml', value: `spring:\n  data:\n    redis:\n      url: ${yamlScalar(uri)}` },
    { id: 'env', label: '.env', syntax: 'connstr', value: `REDIS_URL="${uri}"` },
  );
  return formats;
}

/** Parses an existing connection string or URI back into editable fields. */
export function parseConnectionString(raw: string): Partial<ConnConfig> {
  const input = raw.trim().replace(/^["']|["']$/g, '');
  if (!input) return {};

  // Handle URI schemes including jdbc:* prefixes
  const normalized = input.replace(/^jdbc:/i, '');
  const uriMatch = /^(sqlserver|mssql|postgresql|postgres|mysql|mariadb|mongodb\+srv|mongodb|rediss?|sqlite):\/\/(.*)$/i.exec(normalized);
  if (uriMatch) {
    const rawScheme = uriMatch[1].toLowerCase();
    let provider: ConnProvider = 'sqlserver';
    if (rawScheme.startsWith('postgres')) provider = 'postgres';
    else if (rawScheme === 'mariadb') provider = 'mariadb';
    else if (rawScheme === 'mysql') provider = 'mysql';
    else if (rawScheme.startsWith('mongodb')) provider = 'mongodb';
    else if (rawScheme.startsWith('redis')) provider = 'redis';
    else if (rawScheme === 'sqlite') provider = 'sqlite';

    if (provider === 'sqlite') {
      return { provider, host: uriMatch[2].replace(/^\//, '') || './app.db', port: '' };
    }

    const rest = uriMatch[2];
    const qIdx = rest.indexOf('?');
    const main = qIdx === -1 ? rest : rest.slice(0, qIdx);
    const queryStr = qIdx === -1 ? '' : rest.slice(qIdx + 1);
    const atIdx = main.lastIndexOf('@');
    let username = '';
    let password = '';
    let hostPath = main;
    if (atIdx !== -1) {
      const auth = main.slice(0, atIdx);
      const col = auth.indexOf(':');
      if (col !== -1) {
        username = decodeURIComponent(auth.slice(0, col));
        password = decodeURIComponent(auth.slice(col + 1));
      } else {
        username = decodeURIComponent(auth);
      }
      hostPath = main.slice(atIdx + 1);
    }

    const slashIdx = hostPath.indexOf('/');
    const hostPort = slashIdx === -1 ? hostPath : hostPath.slice(0, slashIdx);
    const db = slashIdx === -1 ? '' : decodeURIComponent(hostPath.slice(slashIdx + 1));
    const portIdx = hostPort.lastIndexOf(':');
    const host = portIdx !== -1 ? hostPort.slice(0, portIdx) : hostPort;
    const port = portIdx !== -1 ? hostPort.slice(portIdx + 1) : DEFAULT_PORTS[provider];

    const params = new URLSearchParams(queryStr);
    const database = db || params.get('database') || params.get('databaseName') || '';
    const sslMode = (params.get('sslmode') || params.get('ssl-mode') || '').toLowerCase();
    let ssl: SslOption = 'prefer';
    if (rawScheme === 'rediss' || params.get('tls') === 'true' || params.get('encrypt') === 'true' || sslMode === 'require') {
      ssl = 'require';
    } else if (sslMode === 'disable' || params.get('encrypt') === 'false' || params.get('useSSL') === 'false') {
      ssl = 'disable';
    } else if (sslMode === 'verify-full' || sslMode === 'verify_identity') {
      ssl = 'verify-full';
    }

    return {
      provider,
      host,
      port,
      database,
      username,
      password,
      srv: rawScheme === 'mongodb+srv',
      ssl,
      trustCert: params.get('trustServerCertificate') === 'true',
      authMode: params.get('integratedSecurity') === 'true' ? 'windows' : 'sql',
    };
  }

  // Semicolon-separated Key=Value ADO.NET / Npgsql / ODBC / MySqlConnector
  const kv = new Map<string, string>();
  for (const part of input.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq !== -1) {
      kv.set(trimmed.slice(0, eq).trim().toLowerCase(), trimmed.slice(eq + 1).trim());
    }
  }

  let provider: ConnProvider = 'sqlserver';
  const serverRaw = kv.get('server') || kv.get('host') || kv.get('data source') || '';
  if (kv.has('username') || kv.has('host') || kv.has('ssl mode')) provider = 'postgres';
  else if (kv.has('allowpublickeyretrieval') || kv.has('charset')) provider = 'mysql';
  else if (serverRaw.toLowerCase().includes('.db') || serverRaw.toLowerCase().includes('.sqlite') || serverRaw === ':memory:') provider = 'sqlite';
  else if (serverRaw.toLowerCase().includes('description=') || (kv.has('data source') && serverRaw.includes('/'))) provider = 'oracle';

  const cleanServer = serverRaw.replace(/^tcp:/i, '');
  let host = cleanServer;
  let port = kv.get('port') || DEFAULT_PORTS[provider];
  if (cleanServer.includes(',')) {
    const [h, p] = cleanServer.split(',', 2);
    host = h.trim();
    port = p.trim();
  } else if (cleanServer.includes(':') && provider !== 'sqlite' && !cleanServer.includes('\\')) {
    const [h, p] = cleanServer.split(':', 2);
    if (/^\d+$/.test(p.trim())) {
      host = h.trim();
      port = p.trim();
    }
  }

  const database = kv.get('database') || kv.get('initial catalog') || '';
  const username = kv.get('user id') || kv.get('uid') || kv.get('username') || kv.get('user') || '';
  const password = kv.get('password') || kv.get('pwd') || '';
  const integrated = kv.get('integrated security')?.toLowerCase() === 'true' || kv.get('trusted_connection')?.toLowerCase() === 'yes';
  const encrypt = (kv.get('encrypt') || '').toLowerCase();
  const sslVal = (kv.get('ssl mode') || kv.get('sslmode') || '').toLowerCase();
  const ssl: SslOption = encrypt === 'false' || sslVal === 'disable' || sslVal === 'none'
    ? 'disable'
    : (encrypt === 'true' || encrypt === 'yes' || sslVal === 'require' || sslVal === 'required' ? 'require' : 'prefer');

  return {
    provider,
    host: host || 'localhost',
    port,
    database,
    username,
    password,
    authMode: integrated ? 'windows' : 'sql',
    ssl,
    trustCert: ['true', 'yes'].includes((kv.get('trustservercertificate') || '').toLowerCase()),
    mars: (kv.get('multipleactiveresultsets') || '').toLowerCase() === 'true',
    pooling: (kv.get('pooling') || 'true').toLowerCase() !== 'false',
    timeout: kv.get('connection timeout') || kv.get('timeout') || '30',
    appName: kv.get('application name') || '',
  };
}
