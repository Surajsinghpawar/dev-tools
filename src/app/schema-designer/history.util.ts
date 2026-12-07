/** Bounded undo/redo stack for immutable designer snapshots. */
export class DesignerHistory<T> {
  private undoStack: string[] = [];
  private redoStack: string[] = [];

  constructor(private readonly maxEntries = 50) {}

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  push(snapshot: T): void {
    const serialized = JSON.stringify(snapshot);
    if (this.undoStack[this.undoStack.length - 1] === serialized) return;
    this.undoStack.push(serialized);
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  undo(current: T): T | null {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(JSON.stringify(current));
    return JSON.parse(prev) as T;
  }

  redo(current: T): T | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(JSON.stringify(current));
    return JSON.parse(next) as T;
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }
}
