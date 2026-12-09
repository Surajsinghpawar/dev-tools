import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { DiffViewerTool } from '../diff-viewer/diff-viewer';
import { SchemaDesignerTool } from '../schema-designer/schema-designer';
import { CodeEditorComponent, normalizeMonacoLang } from './code-editor';
import { MonacoLoaderService } from './monaco-loader.service';

describe('Monaco Editor Wrapper, SQL Intelligence Providers & Tool Integration', () => {
  it('normalizes dialect/output languages cleanly and computes SQL lint markers', () => {
    expect(normalizeMonacoLang('tsql')).toBe('sql');
    expect(normalizeMonacoLang('sqlite')).toBe('sql');
    expect(normalizeMonacoLang('postgres')).toBe('pgsql');
    expect(normalizeMonacoLang('mysql')).toBe('mysql');
    expect(normalizeMonacoLang('efcore')).toBe('csharp');
    expect(normalizeMonacoLang('prisma')).toBe('typescript');
    expect(normalizeMonacoLang('mermaid')).toBe('markdown');

    const loader = TestBed.inject(MonacoLoaderService);
    const markers = loader.computeSqlLintMarkers('DELETE FROM orders;\nSELECT * FROM users;');
    expect(markers.length).toBeGreaterThan(0);
    expect(markers.every(m => m.line >= 1 && m.message.length > 0)).toBe(true);
  });

  it('gracefully falls back to accessible textarea / pre when Monaco AMD assets are unavailable (JSDOM / SSR)', async () => {
    const fixture = TestBed.createComponent(CodeEditorComponent);
    fixture.componentRef.setInput('value', 'SELECT 1;');
    fixture.componentRef.setInput('language', 'tsql');
    fixture.componentRef.setInput('readOnly', false);
    fixture.detectChanges();

    const ta = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    expect(ta).toBeTruthy();
    expect(ta.value).toBe('SELECT 1;');

    ta.value = 'CREATE TABLE [dbo].[Test]([Id] INT PRIMARY KEY);';
    ta.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toContain('[dbo].[Test]');

    fixture.componentRef.setInput('readOnly', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('pre.sd-code-out')?.textContent).toContain('[dbo].[Test]');
  });

  it('integrates CodeEditor markers inside SchemaDesignerTool and MonacoDiffEditor mode inside DiffViewerTool', async () => {
    await TestBed.configureTestingModule({
      imports: [SchemaDesignerTool, DiffViewerTool],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: {} } } }],
    }).compileComponents();

    const sdFixture = TestBed.createComponent(SchemaDesignerTool);
    sdFixture.detectChanges();
    expect(sdFixture.nativeElement.querySelector('app-code-editor')).toBeTruthy();

    const diffFixture = TestBed.createComponent(DiffViewerTool);
    const diffComp = diffFixture.componentInstance;
    diffFixture.detectChanges();

    diffComp.useMonacoInputs.set(true);
    diffComp.viewMode.set('monaco');
    diffFixture.detectChanges();

    expect(diffFixture.nativeElement.querySelectorAll('app-code-editor').length).toBe(2);
    expect(diffFixture.nativeElement.querySelector('app-monaco-diff-editor')).toBeTruthy();
  }, 15000);
});
