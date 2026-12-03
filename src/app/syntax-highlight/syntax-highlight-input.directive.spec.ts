import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SyntaxHighlightInputDirective } from './syntax-highlight-input.directive';

@Component({
  imports: [SyntaxHighlightInputDirective],
  template: '<div><pre contenteditable="true" appSyntaxHighlightInput="json"></pre></div>'
})
class TestHostComponent {}

describe('SyntaxHighlightInputDirective', () => {
  it('highlights editable JSON without changing its text content', async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent]
    }).compileComponents();

    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();

    const editor = fixture.nativeElement.querySelector('[contenteditable="true"]') as HTMLElement;
    editor.textContent = '{"name": "Ada"}';
    editor.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const overlay = fixture.nativeElement.querySelector('.syntax-input-overlay') as HTMLElement;
    expect(overlay.querySelector('.json-key')?.textContent).toBe('"name"');
    expect(overlay.querySelector('.json-string')?.textContent).toBe('"Ada"');
    expect(editor.textContent).toBe('{"name": "Ada"}');
    expect(overlay.style.background).not.toContain('rgba(0, 0, 0, 0)');
    expect(overlay.style.background).not.toBe('transparent');

    fixture.destroy();
  });
});
