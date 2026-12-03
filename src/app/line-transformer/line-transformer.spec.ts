import { LineTransformerComponent } from './line-transformer';

describe('LineTransformerComponent', () => {
    function processInput(component: LineTransformerComponent, value: string): void {
        const input = document.createElement('textarea');
        input.value = value;
        const event = new Event('input');
        Object.defineProperty(event, 'target', { value: input });
        component.onInput(event);
    }

    it('removes duplicates and sorts words within each original line', () => {
        const component = new LineTransformerComponent();
        component.options.removeDuplicates.set(true);
        component.options.sortLines.set(true);

        processInput(component, 'pear apple apple\nzebra banana');

        expect(component.output()).toBe('apple pear\nbanana zebra');
    });

    it('removes blank lines, duplicate lines, and sorts lines in each-line mode', () => {
        const component = new LineTransformerComponent();
        component.options.eachWord.set(false);
        component.options.eachLine.set(true);
        component.options.removeBlankLines.set(true);
        component.options.removeDuplicates.set(true);
        component.options.sortLines.set(true);

        processInput(component, 'zeta\n\nalpha\nzeta');

        expect(component.output()).toBe('alpha\nzeta');
    });
});
