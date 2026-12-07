export type MavenGradleDirection = 'maven-to-groovy' | 'maven-to-kotlin' | 'maven-to-toml' | 'gradle-to-maven';

export interface ParsedDependency {
  groupId: string;
  artifactId: string;
  version?: string;
  scope?: string;
  optional?: boolean;
  exclusions: Array<{ groupId: string; artifactId: string }>;
}

function readTag(xml: string, tag: string): string | undefined {
  const m = new RegExp(`<${tag}>\\s*([^<]*?)\\s*</${tag}>`, 'i').exec(xml);
  return m?.[1]?.trim() || undefined;
}

export function parseMavenDependencies(pomXml: string): {
  deps: ParsedDependency[];
  props: Record<string, string>;
  javaVersion?: string;
  bootVersion?: string;
} {
  const props: Record<string, string> = {};
  const propsBlock = /<properties>([\s\S]*?)<\/properties>/i.exec(pomXml)?.[1] ?? '';
  const propTagRe = /<([A-Za-z0-9_.-]+)>\s*([^<]*?)\s*<\/\1>/g;
  let pm: RegExpExecArray | null;
  while ((pm = propTagRe.exec(propsBlock)) !== null) {
    props[pm[1]] = pm[2].trim();
  }

  const parentBlock = /<parent>([\s\S]*?)<\/parent>/i.exec(pomXml)?.[1] ?? '';
  const parentArtifact = readTag(parentBlock, 'artifactId');
  const bootVersion = parentArtifact === 'spring-boot-starter-parent' ? readTag(parentBlock, 'version') : undefined;
  const javaVersion = props['java.version'] ?? props['maven.compiler.source'];

  const deps: ParsedDependency[] = [];
  const depBlockRe = /<dependency>([\s\S]*?)<\/dependency>/gi;
  let dm: RegExpExecArray | null;
  while ((dm = depBlockRe.exec(pomXml)) !== null) {
    const inner = dm[1];
    const withoutExcl = inner.replace(/<exclusions>[\s\S]*?<\/exclusions>/gi, '');
    const groupId = readTag(withoutExcl, 'groupId');
    const artifactId = readTag(withoutExcl, 'artifactId');
    if (!groupId || !artifactId) continue;

    let version = readTag(withoutExcl, 'version');
    if (version && /^\$\{([^}]+)\}$/.test(version)) {
      const refKey = version.slice(2, -1);
      if (props[refKey]) version = props[refKey];
    }

    const scope = readTag(withoutExcl, 'scope');
    const optional = readTag(withoutExcl, 'optional')?.toLowerCase() === 'true';

    const exclusions: Array<{ groupId: string; artifactId: string }> = [];
    const exclRe = /<exclusion>([\s\S]*?)<\/exclusion>/gi;
    let em: RegExpExecArray | null;
    while ((em = exclRe.exec(inner)) !== null) {
      const eg = readTag(em[1], 'groupId');
      const ea = readTag(em[1], 'artifactId');
      if (eg && ea) exclusions.push({ groupId: eg, artifactId: ea });
    }

    deps.push({ groupId, artifactId, version, scope, optional, exclusions });
  }

  return { deps, props, javaVersion, bootVersion };
}

function scopeToGradleConfig(scope?: string): string {
  switch (scope?.toLowerCase()) {
    case 'test': return 'testImplementation';
    case 'runtime': return 'runtimeOnly';
    case 'provided': return 'compileOnly';
    case 'system': return 'compileOnly';
    default: return 'implementation';
  }
}

function gradleConfigToScope(config: string): string | undefined {
  switch (config) {
    case 'testImplementation':
    case 'testRuntimeOnly':
    case 'testCompileOnly':
      return 'test';
    case 'runtimeOnly':
      return 'runtime';
    case 'compileOnly':
    case 'annotationProcessor':
    case 'kapt':
      return 'provided';
    default:
      return undefined;
  }
}

export function convertMavenToGradle(pomXml: string, kotlinDsl: boolean): string {
  const { deps, javaVersion, bootVersion } = parseMavenDependencies(pomXml);
  if (!deps.length && !bootVersion && !javaVersion) {
    throw new Error('No <dependency> elements found in pom.xml snippet.');
  }

  const lines: string[] = [];
  if (bootVersion || javaVersion) {
    lines.push('plugins {');
    lines.push(kotlinDsl ? '    java' : "    id 'java'");
    if (bootVersion) {
      lines.push(
        kotlinDsl
          ? `    id("org.springframework.boot") version "${bootVersion}"`
          : `    id 'org.springframework.boot' version '${bootVersion}'`
      );
      lines.push(
        kotlinDsl
          ? `    id("io.spring.dependency-management") version "1.1.7"`
          : `    id 'io.spring.dependency-management' version '1.1.7'`
      );
    }
    lines.push('}', '');
  }

  if (javaVersion) {
    const cleanVer = javaVersion.replace(/^1\./, '');
    lines.push('java {');
    lines.push('    toolchain {');
    lines.push(`        languageVersion = JavaLanguageVersion.of(${cleanVer})`);
    lines.push('    }');
    lines.push('}', '');
  }

  lines.push('dependencies {');
  for (const d of deps) {
    const coord = d.version ? `${d.groupId}:${d.artifactId}:${d.version}` : `${d.groupId}:${d.artifactId}`;
    const q = kotlinDsl ? `"${coord}"` : `'${coord}'`;
    const isLombok = d.groupId === 'org.projectlombok' && d.artifactId === 'lombok';

    if (isLombok) {
      lines.push(kotlinDsl ? `    compileOnly(${q})` : `    compileOnly ${q}`);
      lines.push(kotlinDsl ? `    annotationProcessor(${q})` : `    annotationProcessor ${q}`);
      continue;
    }

    const cfg = scopeToGradleConfig(d.scope);
    if (d.exclusions.length) {
      lines.push(kotlinDsl ? `    ${cfg}(${q}) {` : `    ${cfg}(${q}) {`);
      for (const ex of d.exclusions) {
        lines.push(
          kotlinDsl
            ? `        exclude(group = "${ex.groupId}", module = "${ex.artifactId}")`
            : `        exclude group: '${ex.groupId}', module: '${ex.artifactId}'`
        );
      }
      lines.push('    }');
    } else {
      lines.push(kotlinDsl ? `    ${cfg}(${q})` : `    ${cfg} ${q}`);
    }
  }
  lines.push('}');
  return lines.join('\n');
}

export function convertMavenToVersionCatalog(pomXml: string): string {
  const { deps, javaVersion, bootVersion } = parseMavenDependencies(pomXml);
  if (!deps.length && !bootVersion && !javaVersion) {
    throw new Error('No <dependency> elements found in pom.xml snippet.');
  }

  const versions: string[] = [];
  const libraries: string[] = [];
  const bundles: string[] = [];
  const usedAliases = new Set<string>();

  if (javaVersion) versions.push(`java = "${javaVersion.replace(/^1\./, '')}"`);
  if (bootVersion) versions.push(`springBoot = "${bootVersion}"`);

  const implAliases: string[] = [];
  const toTomlAlias = (artifact: string): string => {
    let base = artifact.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'dep';
    if (usedAliases.has(base)) {
      let idx = 2;
      while (usedAliases.has(`${base}-${idx}`)) idx++;
      base = `${base}-${idx}`;
    }
    usedAliases.add(base);
    return base;
  };

  for (const d of deps) {
    const alias = toTomlAlias(d.artifactId);
    const verRef = d.version ? `, version = "${d.version}"` : '';
    libraries.push(`${alias} = { module = "${d.groupId}:${d.artifactId}"${verRef} }`);
    if (!d.scope || d.scope === 'compile') implAliases.push(`"${alias}"`);
  }

  if (implAliases.length) {
    bundles.push(`implementation = [${implAliases.join(', ')}]`);
  }

  const out: string[] = [];
  if (versions.length) out.push('[versions]', ...versions, '');
  if (libraries.length) out.push('[libraries]', ...libraries, '');
  if (bundles.length) out.push('[bundles]', ...bundles, '');
  if (bootVersion) {
    out.push(
      '[plugins]',
      'spring-boot = { id = "org.springframework.boot", version.ref = "springBoot" }',
      'spring-dependency-management = { id = "io.spring.dependency-management", version = "1.1.7" }'
    );
  }
  return out.join('\n').trimEnd();
}

export function parseGradleDependencies(gradleText: string): ParsedDependency[] {
  const deps: ParsedDependency[] = [];
  const seen = new Set<string>();
  const lineRe = /\b(implementation|api|compileOnly|runtimeOnly|testImplementation|testRuntimeOnly|testCompileOnly|annotationProcessor|kapt)\s*\(?\s*['"]([^:'"\s]+):([^:'"\s]+)(?::([^'"\s)]+))?['"]\s*\)?/g;
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(gradleText)) !== null) {
    const cfg = m[1];
    const groupId = m[2];
    const artifactId = m[3];
    const version = m[4];
    const dedupeKey = `${groupId}:${artifactId}`;
    if (cfg === 'annotationProcessor' && seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    const scope = gradleConfigToScope(cfg);
    deps.push({ groupId, artifactId, version, scope, exclusions: [] });
  }
  return deps;
}

export function convertGradleToMaven(gradleText: string): string {
  const deps = parseGradleDependencies(gradleText);
  if (!deps.length) {
    throw new Error("No Gradle dependencies found (expected e.g. implementation 'group:artifact:version').");
  }

  const blocks = deps.map(d => {
    const parts = [
      `    <dependency>`,
      `        <groupId>${d.groupId}</groupId>`,
      `        <artifactId>${d.artifactId}</artifactId>`,
    ];
    if (d.version) parts.push(`        <version>${d.version}</version>`);
    if (d.scope) parts.push(`        <scope>${d.scope}</scope>`);
    if (d.groupId === 'org.projectlombok' && d.artifactId === 'lombok') {
      parts.push(`        <optional>true</optional>`);
    }
    parts.push(`    </dependency>`);
    return parts.join('\n');
  });

  return `<dependencies>\n${blocks.join('\n')}\n</dependencies>`;
}

export function convertBuildFile(raw: string, direction: MavenGradleDirection): string {
  if (!raw.trim()) return '';
  if (direction === 'maven-to-groovy') return convertMavenToGradle(raw, false);
  if (direction === 'maven-to-kotlin') return convertMavenToGradle(raw, true);
  if (direction === 'maven-to-toml') return convertMavenToVersionCatalog(raw);
  return convertGradleToMaven(raw);
}
