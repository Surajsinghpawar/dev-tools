import { routes } from './app.routes';
import {
  buildGitCommand,
  buildGitignore,
  DEFAULT_GITIGNORE_STACKS,
  GIT_RECIPES,
  lintCommitMessage,
  SAMPLE_COMMIT_MSG,
} from './git-studio/git-studio.util';
import {
  formatGraphql,
  generateGraphqlOutput,
  parseGraphqlSchema,
  SAMPLE_GRAPHQL_QUERY,
  SAMPLE_GRAPHQL_SDL,
  validateGraphqlQuery,
} from './graphql-studio/graphql-studio.util';
import { convertLinqSql, SAMPLE_LINQ, SAMPLE_SQL_FOR_LINQ } from './linq-sql/linq-sql.util';
import { lintMigrationSql, SAMPLE_MIGRATION_SQL } from './migration-lint/migration-lint.util';
import { detectPayloadToolSuggestions, ESSENTIAL_TOOL_PATHS, TOOL_CATALOG, TOOL_CATEGORY_GROUPS } from './shared/tool-catalog';
import { TOOL_GUIDES } from './tool-guide/tool-guides.data';

describe('Part 7 — 4 New Tools (GraphQL, Migration Lint, LINQ↔SQL, Git Studio)', () => {
  it('registers all 80 catalog tools with unique icons, lazy routes, and guides', () => {
    expect(TOOL_CATALOG.length).toBeGreaterThanOrEqual(80);
    const icons = [...TOOL_CATEGORY_GROUPS.map(g => g.icon), ...TOOL_CATALOG.map(t => t.icon)];
    expect(new Set(icons).size).toBe(icons.length);

    const routePaths = new Set(routes.map(r => r.path));
    for (const path of ['graphql-studio', 'migration-lint', 'linq-sql', 'git-studio']) {
      expect(TOOL_CATALOG.some(t => t.path === path)).toBe(true);
      expect(routePaths.has(path)).toBe(true);
      expect(TOOL_GUIDES[path]).toBeTruthy();
    }
    expect(ESSENTIAL_TOOL_PATHS.has('git-studio')).toBe(true);
    expect(detectPayloadToolSuggestions('type Order { id: ID! }')?.tools.some(t => t.path === 'graphql-studio')).toBe(true);
    expect(detectPayloadToolSuggestions('db.Orders.Where(o => o.Id > 1).ToListAsync()')?.tools.some(t => t.path === 'linq-sql')).toBe(true);
    expect(detectPayloadToolSuggestions('ALTER TABLE orders DROP COLUMN note;')?.tools.some(t => t.path === 'migration-lint')).toBe(true);
  });

  describe('GraphQL Studio', () => {
    it('parses sample SDL cleanly and reports stats', () => {
      const parsed = parseGraphqlSchema(SAMPLE_GRAPHQL_SDL);
      expect(parsed.errors).toEqual([]);
      expect(parsed.stats.enums).toBe(1);
      expect(parsed.stats.inputs).toBe(1);
      expect(parsed.stats.types).toBeGreaterThanOrEqual(4);
      expect(parsed.stats.operations).toBe(3);
    });

    it('detects unbalanced braces in SDL and invalid root query fields', () => {
      const badSdl = parseGraphqlSchema('type Broken { id: ID!');
      expect(badSdl.errors.length).toBeGreaterThan(0);

      const parsed = parseGraphqlSchema(SAMPLE_GRAPHQL_SDL);
      expect(validateGraphqlQuery(SAMPLE_GRAPHQL_QUERY, parsed)).toEqual([]);
      const badQueryIssues = validateGraphqlQuery('query { doesNotExist { id } }', parsed);
      expect(badQueryIssues.some(i => i.includes('doesNotExist'))).toBe(true);
    });

    it('generates TypeScript, C#, Zod, mock JSON, and formatted SDL', () => {
      expect(generateGraphqlOutput(SAMPLE_GRAPHQL_SDL, 'typescript')).toContain('export interface Order');
      expect(generateGraphqlOutput(SAMPLE_GRAPHQL_SDL, 'csharp')).toContain('public record Order(');
      expect(generateGraphqlOutput(SAMPLE_GRAPHQL_SDL, 'zod')).toContain('export const OrderSchema = z.object(');

      const mockJson = JSON.parse(generateGraphqlOutput(SAMPLE_GRAPHQL_SDL, 'mock-json'));
      expect(mockJson.data.order.status).toBe('PENDING');

      const formatted = formatGraphql('type User{id:ID! name:String!}');
      expect(formatted).toContain('type User {\n');
    });
  });

  describe('Database Migration Risk Checker', () => {
    it('flags destructive and locking statements with rewrites', () => {
      const report = lintMigrationSql(SAMPLE_MIGRATION_SQL, 'postgres');
      expect(report.counts.critical).toBeGreaterThanOrEqual(1);
      expect(report.findings.some(f => f.title.includes('DROP COLUMN'))).toBe(true);
      expect(report.findings.some(f => f.safeRewrite.length > 0)).toBe(true);
      expect(report.score).toBeLessThan(100);
      expect(report.grade).toBe('HIGH RISK');
    });

    it('ignores DROP TABLE inside SQL comments and string literals', () => {
      const safe = `-- DROP TABLE orders;\nSELECT 'TRUNCATE TABLE users';`;
      const report = lintMigrationSql(safe, 'postgres');
      expect(report.findings).toEqual([]);
      expect(report.score).toBe(100);
      expect(report.grade).toBe('SAFE');
    });
  });

  describe('EF Core / LINQ ↔ SQL Helper', () => {
    it('converts LINQ to SQL and warns on missing AsNoTracking()', () => {
      const res = convertLinqSql(SAMPLE_LINQ, 'linq-to-sql', 'tsql');
      expect(res.output).toContain('SELECT');
      expect(res.output).toContain('FROM');
      expect(res.output).toContain('Orders');
      expect(res.warnings.some(w => w.includes('AsNoTracking'))).toBe(true);
    });

    it('warns on client-side ToList().Where(), Contains(), ToLower(), and multiple Includes', () => {
      const risky = `db.Orders.Include(o => o.Customer).Include(o => o.Items).Where(o => ids.Contains(o.Id) && o.Code.ToLower() == "abc").ToList().Where(o => o.Total > 5);`;
      const res = convertLinqSql(risky, 'linq-to-sql', 'postgres');
      expect(res.warnings.some(w => w.includes('Client-side filtering'))).toBe(true);
      expect(res.warnings.some(w => w.includes('Contains'))).toBe(true);
      expect(res.warnings.some(w => w.includes('ToLower'))).toBe(true);
      expect(res.warnings.some(w => w.includes('AsSplitQuery'))).toBe(true);
    });

    it('converts SQL SELECT back to C# EF Core LINQ', () => {
      const res = convertLinqSql(SAMPLE_SQL_FOR_LINQ, 'sql-to-linq', 'postgres');
      expect(res.output).toContain('db.Orders');
      expect(res.output).toContain('.Where(');
      expect(res.output).toContain('.OrderByDescending(');
      expect(res.output).toContain('.Skip(20)');
      expect(res.output).toContain('.Take(10)');
    });
  });

  describe('Git Command & .gitignore Builder', () => {
    it('builds all 12 recipes cleanly with safety guidance', () => {
      for (const r of GIT_RECIPES) {
        const out = buildGitCommand(r.id, { commitCount: 4, sha: 'deadbeef', tag: 'v2.0.0' });
        expect(out.command.length).toBeGreaterThan(0);
        expect(out.safetyNote.length).toBeGreaterThan(0);
      }
      expect(buildGitCommand('squash-n', { commitCount: 4, message: 'feat: squash' }).command).toContain('HEAD~4');
      expect(buildGitCommand('undo-hard').command).toContain('backup-before-reset');
      expect(buildGitCommand('clean-untracked').command).toContain('git clean -nd');
    });

    it('lints Conventional Commits accurately', () => {
      const ok = lintCommitMessage(SAMPLE_COMMIT_MSG);
      expect(ok.valid).toBe(true);
      expect(ok.type).toBe('feat');
      expect(ok.scope).toBe('api');
      expect(ok.breaking).toBe(true);

      const bad = lintCommitMessage('Added stuff.\nno blank line here');
      expect(bad.valid).toBe(false);
      expect(bad.issues.some(i => i.rule === 'header-format')).toBe(true);
      expect(bad.issues.some(i => i.rule === 'body-leading-blank')).toBe(true);

      const longHeader = lintCommitMessage('feat: ' + 'a'.repeat(80));
      expect(longHeader.valid).toBe(false);
      expect(longHeader.issues.some(i => i.rule === 'header-max-length')).toBe(true);
    });

    it('generates deduplicated stack-based .gitignore output', () => {
      const out = buildGitignore(DEFAULT_GITIGNORE_STACKS);
      expect(out).toContain('node_modules/');
      expect(out).toContain('.angular/cache/');
      expect(out).toContain('.env');
      expect(out).toContain('.DS_Store');
      expect(out).toContain('Thumbs.db');

      const empty = buildGitignore([]);
      expect(empty).toContain('Select one or more stacks');
    });
  });
});
