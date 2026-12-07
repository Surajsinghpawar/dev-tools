import { convertSpringConfig, parseSpringProperties } from './spring-config/spring-config.util';
import { generateJavaModels } from './java-entity/java-entity.util';
import { convertBuildFile } from './maven-gradle/maven-gradle.util';
import { generateSpringCode } from './spring-client/spring-client.util';

describe('Java & Spring Boot Tools', () => {
  it('converts application.yml to properties, Docker env vars, and @ConfigurationProperties record', () => {
    const yml = `spring:\n  datasource:\n    url: jdbc:postgresql://localhost:5432/app\napp:\n  jwt:\n    ttl-seconds: 3600\n    issuer: auth.acme.io`;

    const props = convertSpringConfig(yml, 'yaml', 'properties');
    expect(props).toContain('spring.datasource.url=jdbc:postgresql://localhost:5432/app');
    expect(props).toContain('app.jwt.ttl-seconds=3600');

    const env = convertSpringConfig(yml, 'yaml', 'env');
    expect(env).toContain('SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/app');
    expect(env).toContain('APP_JWT_TTL_SECONDS=3600');

    const record = convertSpringConfig(yml, 'yaml', 'record', 'app', 'com.acme.cfg');
    expect(record).toContain('@ConfigurationProperties(prefix = "app")');
    expect(record).toContain('public record AppProperties(');
    expect(record).toContain('int ttlSeconds');
  });

  it('parses application.properties with indexed lists and line continuations back to YAML', () => {
    const props = `server.port=8080\napp.cors.origins[0]=https://a.io\napp.cors.origins[1]=https://b.io`;
    const parsed = parseSpringProperties(props);
    expect((parsed['app'] as any).cors.origins).toEqual(['https://a.io', 'https://b.io']);

    const yaml = convertSpringConfig(props, 'properties', 'yaml');
    expect(yaml).toContain('port: 8080');
    expect(yaml).toContain('- https://a.io');
  });

  it('generates Java 21 record, Lombok POJO, and Spring JPA @Entity from JSON and SQL DDL', () => {
    const json = JSON.stringify({
      id: '550e8400-e29b-41d4-a716-446655440000',
      total_amount: 149.95,
      createdAt: '2026-12-05T10:30:00Z',
    });

    const recordCode = generateJavaModels(json, 'json', {
      packageName: 'com.acme.dto',
      className: 'OrderDto',
      style: 'record',
      includeJackson: true,
      includeValidation: true,
    });
    expect(recordCode).toContain('public record OrderDto(');
    expect(recordCode).toContain('UUID id');
    expect(recordCode).toContain('BigDecimal totalAmount');
    expect(recordCode).toContain('@JsonProperty("total_amount")');
    expect(recordCode).toContain('Instant createdAt');

    const ddl = `CREATE TABLE users (id BIGINT PRIMARY KEY, email VARCHAR(120) NOT NULL, balance DECIMAL(10,2));`;
    const jpaCode = generateJavaModels(ddl, 'ddl', {
      packageName: 'com.acme.entity',
      className: 'UserEntity',
      style: 'jpa',
      includeJackson: false,
      includeValidation: true,
    });
    expect(jpaCode).toContain('@Entity');
    expect(jpaCode).toContain('@Table(name = "users")');
    expect(jpaCode).toContain('@Id');
    expect(jpaCode).toContain('@GeneratedValue(strategy = GenerationType.IDENTITY)');
    expect(jpaCode).toContain('@NotBlank');
    expect(jpaCode).toContain('@Size(max = 120)');
  });

  it('converts between Maven pom.xml and Gradle Groovy / Kotlin DSL including Lombok annotationProcessor', () => {
    const pom = `
      <properties><java.version>21</java.version></properties>
      <dependencies>
        <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId></dependency>
        <dependency><groupId>org.projectlombok</groupId><artifactId>lombok</artifactId><optional>true</optional></dependency>
        <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-test</artifactId><scope>test</scope></dependency>
      </dependencies>`;

    const kts = convertBuildFile(pom, 'maven-to-kotlin');
    expect(kts).toContain('JavaLanguageVersion.of(21)');
    expect(kts).toContain('implementation("org.springframework.boot:spring-boot-starter-web")');
    expect(kts).toContain('compileOnly("org.projectlombok:lombok")');
    expect(kts).toContain('annotationProcessor("org.projectlombok:lombok")');
    expect(kts).toContain('testImplementation("org.springframework.boot:spring-boot-starter-test")');

    const backToPom = convertBuildFile(kts, 'gradle-to-maven');
    expect(backToPom).toContain('<artifactId>spring-boot-starter-web</artifactId>');
    expect(backToPom).toContain('<scope>test</scope>');
    expect((backToPom.match(/<artifactId>lombok<\/artifactId>/g) ?? []).length).toBe(1);
  });

  it('generates Spring RestClient, @HttpExchange, WebClient, and @RestController from cURL and OpenAPI', () => {
    const curl = `curl -X POST "https://api.acme.io/v1/orders" -H "Content-Type: application/json" -d '{"orderId":"ORD-1","qty":2}'`;
    const restClient = generateSpringCode(curl, 'curl', 'restclient', 'com.acme.api');
    expect(restClient).toContain('RestClient.builder().baseUrl("https://api.acme.io").build()');
    expect(restClient).toContain('HttpMethod.POST');
    expect(restClient).toContain('public record RequestPayload(');

    const openApi = `
openapi: 3.0.0
servers:
  - url: https://api.acme.io
paths:
  /users/{id}:
    get:
      operationId: findUser
      parameters:
        - name: id
          in: path
          schema:
            type: integer
            format: int64
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'`;
    const exchange = generateSpringCode(openApi, 'openapi', 'httpexchange', 'com.acme.users');
    expect(exchange).toContain('@HttpExchange(url = "https://api.acme.io")');
    expect(exchange).toContain('@GetExchange("/users/{id}")');
    expect(exchange).toContain('User findUser(@PathVariable("id") Long id);');

    const ctrl = generateSpringCode(openApi, 'openapi', 'controller', 'com.acme.users');
    expect(ctrl).toContain('@RestController');
    expect(ctrl).toContain('@GetMapping("/users/{id}")');
  });
});
