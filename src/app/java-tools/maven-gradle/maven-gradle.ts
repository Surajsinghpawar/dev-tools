import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { OutputActionsComponent } from '../../shared/output-actions';
import { ToolShellComponent } from '../../shared/tool-shell';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { convertBuildFile, MavenGradleDirection } from './maven-gradle.util';

const SAMPLE_POM = `<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.4.1</version>
</parent>

<properties>
    <java.version>21</java.version>
</properties>

<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>org.projectlombok</groupId>
        <artifactId>lombok</artifactId>
        <optional>true</optional>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-test</artifactId>
        <scope>test</scope>
    </dependency>
</dependencies>`;

const SAMPLE_GRADLE = `plugins {
    id 'java'
    id 'org.springframework.boot' version '3.4.1'
}

dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-web'
    implementation 'org.springframework.boot:spring-boot-starter-validation'
    runtimeOnly 'org.postgresql:postgresql'
    compileOnly 'org.projectlombok:lombok'
    annotationProcessor 'org.projectlombok:lombok'
    testImplementation 'org.springframework.boot:spring-boot-starter-test'
}`;

@Component({
  selector: 'app-maven-gradle',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent],
  templateUrl: './maven-gradle.html',
  styleUrl: './maven-gradle.scss',
})
export class MavenGradleTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  readonly directions: { value: MavenGradleDirection; label: string }[] = [
    { value: 'maven-to-groovy', label: 'Maven → Groovy DSL' },
    { value: 'maven-to-kotlin', label: 'Maven → Kotlin DSL' },
    { value: 'maven-to-toml',   label: 'Maven → Version Catalog' },
    { value: 'gradle-to-maven', label: 'Gradle → Maven POM' },
  ];

  onPanelPaste(text: string): void {
    this.rawInput.set(text);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.convert();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  readonly direction = signal<MavenGradleDirection>('maven-to-groovy');
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly inputLang = computed<SyntaxLanguage>(() =>
    this.direction() === 'gradle-to-maven' ? 'java' : 'xml'
  );
  readonly outputLang = computed<SyntaxLanguage>(() => {
    const d = this.direction();
    if (d === 'gradle-to-maven') return 'xml';
    if (d === 'maven-to-toml') return 'properties';
    return 'java';
  });
  readonly outputFilename = computed(() => {
    const d = this.direction();
    if (d === 'gradle-to-maven') return 'pom-dependencies.xml';
    if (d === 'maven-to-kotlin') return 'build.gradle.kts';
    if (d === 'maven-to-toml') return 'libs.versions.toml';
    return 'build.gradle';
  });

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('maven-gradle');
    const sharedState = readShareState<{ direction?: MavenGradleDirection; input?: string }>();
    if (sharedState?.direction) this.direction.set(sharedState.direction);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.rawInput()) {
      if (incoming && !initial.trimStart().startsWith('<')) {
        this.direction.set('gradle-to-maven');
      }
      this.rawInput.set(initial);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.convert();
    } else if (!this.rawInput() && shouldAutoLoadExample('maven-gradle')) {
      this.loadExample();
    }
  }

  setDirection(dir: MavenGradleDirection): void {
    const prevWasGradle = this.direction() === 'gradle-to-maven';
    const nextIsGradle = dir === 'gradle-to-maven';
    this.direction.set(dir);
    if (prevWasGradle !== nextIsGradle && (this.rawInput() === SAMPLE_POM || this.rawInput() === SAMPLE_GRADLE)) {
      this.loadExample();
    } else {
      this.convert();
    }
  }

  onInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.rawInput.set(el.innerText);
      this.convert();
    });
  }

  onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    const el = e.target as HTMLElement;
    insertPlainTextAtSelection(el, text);
    setTimeout(() => {
      this.rawInput.set(el.innerText);
      this.convert();
    });
  }

  loadExample(): void {
    const sample = this.direction() === 'gradle-to-maven' ? SAMPLE_GRADLE : SAMPLE_POM;
    this.rawInput.set(sample);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = sample;
    this.convert();
  }

  clear(): void {
    this.rawInput.set('');
    this.output.set('');
    this.error.set('');
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = '';
  }

  swap(): void {
    const out = this.output();
    if (!out || this.direction() === 'maven-to-toml') return;
    this.direction.set(this.direction() === 'gradle-to-maven' ? 'maven-to-groovy' : 'gradle-to-maven');
    this.rawInput.set(out);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = out;
    this.convert();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.rawInput.set(text);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.convert();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    const d = this.direction();
    const filename = d === 'gradle-to-maven' ? 'pom-dependencies.xml' : d === 'maven-to-kotlin' ? 'build.gradle.kts' : 'build.gradle';
    downloadTextFile(filename, this.output());
  }

  private convert(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      this.output.set(convertBuildFile(raw, this.direction()));
      this.error.set('');
    } catch (e: unknown) {
      this.output.set('');
      this.error.set(e instanceof Error ? e.message : 'Unable to convert build file');
    }
  }
}
