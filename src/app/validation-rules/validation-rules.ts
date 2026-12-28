import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  AfterRenderRef,
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  Injector,
  OnInit,
  signal,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import {
  CanvasWheelController,
  clampCanvasZoom,
  createCanvasViewportState,
  cycleCanvasWheelMode,
  wheelModeLabel,
  wheelModeTooltip,
  zoomCanvasAtPoint,
} from '../schema-designer/canvas-viewport.util';
import { DesignerHistory } from '../schema-designer/history.util';
import { SchemaFieldPanelComponent } from './schema-field-panel';
import { copyToClipboard } from '../shared/clipboard';
import { CodeEditorComponent } from '../shared/code-editor';
import { ContextMenuItem, ContextMenuService } from '../shared/context-menu.service';
import { buildDagWireGeometry, computeDagStageBounds } from '../shared/dag-canvas.util';
import { downloadTextFile } from '../shared/download';
import { ToolActionsService } from '../shared/tool-actions.service';
import { readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  appendRulePack,
  buildVisualRuleDiff,
  computeFieldImpact,
  ExtraExportTarget,
  generateBoundaryScenarios,
  generateSchemaExportCode,
  getDocTags,
  loadQuickRecentPhrases,
  loadSavedLibrary,
  parseLibraryBundle,
  parseTagInput,
  persistSavedLibrary,
  RULE_PACK_TEMPLATES,
  RulePackTemplate,
  SavedRuleLibraryEntry,
  saveQuickRecentPhrase,
  serializeLibraryBundle,
} from './validation-rules-extras.util';
import type { SqlRuleDialect, SqlScriptMode } from './validation-rules-export.util';
import { slugifyRuleSetKey } from './validation-rules-names.util';
import {
  autoLayoutValidationGraph,
  buildDefaultTestValues,
  buildPlainEnglishExpression,
  buildPlainEnglishRuleList,
  buildRulePatternSpec,
  buildRuleTableRows,
  BUILTIN_VALIDATION_PRESETS,
  canConnectRuleNodes,
  createQuickRuleTriplet,
  detectRuleDiagnostics,
  diffValidationRuleDocs,
  duplicateRuleChain,
  evaluateValidationRules,
  indexValidationRuleGraph,
  isSafeRegexPattern,
  getOperatorsForField,
  operatorNeedsValue,
  parseArrayFieldPath,
  parseQuickRuleSentence,
  parseValidationDoc,
  QuickConditionSpec,
  RULE_NODE_PORT_Y,
  RULE_NODE_WIDTH,
  RULE_OPERATORS,
  RULE_PATTERN_TEMPLATES,
  RuleDiagnostic,
  RuleEffectKind,
  RuleFieldDef,
  RuleFieldType,
  RuleGroupCombinator,
  RuleOperator,
  RulePatternId,
  SavedTestScenario,
  SavedValidationRuleVersion,
  serializeValidationDoc,
  ValidationBlockKind,
  ValidationBlockNode,
  ValidationRuleDocument,
} from './validation-rules.util';
import { FieldSelectComponent } from './field-select';
import { VrCodegenPaneComponent } from './vr-codegen-pane';
import { VrDiagnosticsPanelComponent } from './vr-diagnostics-panel';

interface RenderedRuleWire {
  id: string;
  path: string;
  midX: number;
  midY: number;
  active: boolean;
  error: boolean;
  muted?: boolean;
  chainHit?: boolean;
  dimmed?: boolean;
  fromLabel: string;
  toLabel: string;
}

interface ValidationRuleHistoryEntry {
  id: string;
  label: string;
  snapshot: ValidationRuleDocument;
  time: number;
}

const MIN_RULE_PRIORITY = 0;
const MAX_RULE_PRIORITY = 9999;

@Component({
  selector: 'app-validation-rules',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, SchemaFieldPanelComponent, CodeEditorComponent, FieldSelectComponent, VrCodegenPaneComponent, VrDiagnosticsPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './validation-rules.html',
  styleUrl: './validation-rules.scss',
  encapsulation: ViewEncapsulation.None,
})
export class ValidationRulesTool implements OnInit, AfterViewInit {
  private readonly toolActions = inject(ToolActionsService);
  private readonly handoff = inject(ToolHandoffService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private pendingDeleteTriggerEl: HTMLElement | null = null;
  private pendingDeleteTrapRef: AfterRenderRef | null = null;
  private quickRuleFocusRef: AfterRenderRef | null = null;
  private deleteDialogKeydownHandler: ((ev: KeyboardEvent) => void) | null = null;
  private readonly centerViews = ['canvas', 'table', 'sql', 'angular', 'server'] as const;
  private readonly rightTabs = ['inspector', 'test', 'diagnostics'] as const;
  private readonly tableFilters = ['all', 'active', 'muted', 'warnings'] as const;

  @ViewChild('fieldPanel') fieldPanel?: SchemaFieldPanelComponent;
  @ViewChild('quickRuleBuilder') private quickRuleBuilder?: ElementRef<HTMLElement>;
  @ViewChild('quickEnglishInput') private quickEnglishInput?: ElementRef<HTMLInputElement>;
  @ViewChild('liveTestPanel') private liveTestPanel?: ElementRef<HTMLElement>;

  private _canvasViewport?: ElementRef<HTMLElement>;
  @ViewChild('canvasViewport')
  set canvasViewport(ref: ElementRef<HTMLElement> | undefined) {
    this.wheelCleanup?.();
    this.wheelCleanup = null;
    this._canvasViewport = ref;
    const el = ref?.nativeElement;
    if (el) {
      const onWheel = (ev: WheelEvent) => this.wheelCtrl.handleWheel(ev, el, this.vpState);
      el.addEventListener('wheel', onWheel, { passive: false });
      this.wheelCleanup = () => el.removeEventListener('wheel', onWheel);
    }
  }

  readonly presets = BUILTIN_VALIDATION_PRESETS;
  readonly filteredPresets = computed(() => {
    const query = this.exampleSearch().trim().toLowerCase();
    return this.presets.filter(preset => !query || `${preset.name} ${preset.description}`.toLowerCase().includes(query));
  });
  readonly workflowProgress = computed(() => ({
    fields: this.doc().fields.length > 0,
    rules: this.ruleSummaries().length > 0,
    tested: this.hasRunTest(),
  }));
  readonly patternTemplates = RULE_PATTERN_TEMPLATES;
  readonly nodeWidth = RULE_NODE_WIDTH;

  readonly doc = signal<ValidationRuleDocument>(this.cloneDoc(BUILTIN_VALIDATION_PRESETS[0].doc));
  readonly selectedPresetId = signal<string>(BUILTIN_VALIDATION_PRESETS[0].id);
  readonly selectedNodeId = signal<string>('g_and');
  readonly selectedNodeIds = signal<Set<string>>(new Set(['g_and']));
  readonly selectedRuleIds = signal<Set<string>>(new Set());
  readonly newVersionName = signal('');
  readonly selectedVersionId = signal('');
  readonly exampleSearch = signal('');
  readonly examplesOpen = signal(false);
  readonly hasRunTest = signal(false);
  readonly saveStatus = signal('Draft autosaves locally');
  readonly pendingDelete = signal<{ nodeIds: string[]; targetLabels: string[]; title: string } | null>(null);
  readonly selectedFieldId = signal<string | null>('accountType');
  readonly wiringFromNodeId = signal<string | null>(null);
  readonly pointerPos = signal<{ x: number; y: number } | null>(null);
  readonly focusChainOnly = signal(false);
  readonly canvasSearch = signal('');
  readonly draggedFieldId = signal<string | null>(null);
  readonly remapTargetByDiag = signal<Record<string, string>>({});

  readonly centerView = signal<'canvas' | 'table' | 'sql' | 'angular' | 'server'>('canvas');
  readonly serverTarget = signal<'typescript' | 'csharp' | 'spec' | ExtraExportTarget>('typescript');
  readonly paletteMoreOpen = signal(false);
  readonly activeTagFilter = signal<string>('');
  readonly rulePacks = RULE_PACK_TEMPLATES;
  readonly savedLibrary = signal<SavedRuleLibraryEntry[]>(loadSavedLibrary());
  readonly newLibraryName = signal('');
  readonly quickRecentPhrases = signal<string[]>(loadQuickRecentPhrases());
  readonly docTags = computed(() => getDocTags(this.doc()));
  readonly selectedFieldImpact = computed(() => {
    const fid = this.selectedFieldId();
    if (!fid) return null;
    return computeFieldImpact(this.doc(), fid, this.graphIndex());
  });
  readonly liveSummaryStrip = computed(() => {
    const rows = this.tableRows();
    const active = rows.filter(r => r.enabled && r.active).length;
    const muted = rows.filter(r => !r.enabled).length;
    const conflicts = this.diagnostics().filter(d => d.kind === 'contradiction' || d.kind === 'graph-cycle' || d.kind === 'field-cycle').length;
    const cov = this.scenarioCoverage();
    const pct = cov.totalCount > 0 ? Math.round((cov.coveredCount / cov.totalCount) * 100) : 0;
    return { active, muted, conflicts, coveragePct: pct };
  });
  readonly visualRuleDiff = computed(() => {
    const base = this.baselineDoc();
    const baseEval = evaluateValidationRules(base, indexValidationRuleGraph(base));
    return buildVisualRuleDiff(base, this.doc(), baseEval, this.evalResult());
  });
  readonly csharpStyle = signal<'validatable' | 'fluent'>('validatable');
  readonly rightTab = signal<'inspector' | 'test' | 'diagnostics'>('inspector');
  readonly historyOpen = signal(false);
  readonly recentChanges = signal<ValidationRuleHistoryEntry[]>([]);
  readonly fieldsCollapsed = signal(false);
  readonly inspectorCollapsed = signal(false);
  readonly isFullscreen = signal(false);
  readonly allowCycleEdges = signal(false);

  // SQL & Angular service codegen state
  readonly sqlDialect = signal<SqlRuleDialect>('sqlserver');
  readonly sqlMode = signal<SqlScriptMode>('full');
  readonly serviceClassName = signal('DynamicValidationRuleService');
  readonly includePresetInService = signal(true);
  readonly copyNote = signal('');
  readonly quickTargetFieldId = signal('');

  // Easy-to-use Quick Rule Builder & Live Form Simulation signals
  readonly quickRuleOpen = signal(false);
  readonly quickEnglishText = signal('');
  readonly quickSourceFieldId = signal('');
  readonly quickOperator = signal<RuleOperator>('equals');
  readonly quickValue = signal('');
  readonly quickCompareMode = signal<'constant' | 'field'>('constant');
  readonly quickCompareFieldId = signal('');
  readonly quickEffectType = signal<RuleEffectKind>('required');
  readonly quickSetValue = signal('');
  readonly quickCombinator = signal<RuleGroupCombinator>('AND');
  readonly quickExtraConditions = signal<QuickConditionSpec[]>([]);
  readonly quickElseEffectType = signal<RuleEffectKind | ''>('');
  readonly quickElseSetValue = signal('');
  readonly quickRuleError = signal('');
  readonly priorityError = signal<{ effectNodeId: string; message: string } | null>(null);

  readonly realFormMode = signal(true);
  readonly savedScenarios = computed<SavedTestScenario[]>(() => this.doc().scenarios ?? []);
  readonly newScenarioName = signal('');
  readonly baselineDoc = signal<ValidationRuleDocument>(this.cloneDoc(BUILTIN_VALIDATION_PRESETS[0].doc));

  readonly tableSearch = signal('');
  readonly tableFilter = signal<'all' | 'active' | 'muted' | 'warnings'>('all');

  readonly ioDrawer = signal<'none' | 'import-rules' | 'import-fields' | 'import-baseline' | 'export-rules'>('none');
  readonly importText = signal('');
  readonly importError = signal('');
  readonly importPreview = signal<{
    kind: 'fields' | 'rules' | 'baseline'; sourceText: string; title: string; details: string[];
    fields?: RuleFieldDef[]; missingFieldIds?: string[];
  } | null>(null);
  readonly importFieldMappings = signal<Record<string, string>>({});
  readonly wireFeedback = signal('');

  readonly mobilePane = signal<'fields' | 'canvas' | 'inspector'>('canvas');
  readonly leftPanelWidth = signal<number | null>(null);
  readonly rightPanelWidth = signal<number | null>(null);
  readonly hoveredEdgeId = signal<string | null>(null);
  private resizeState: { side: 'left' | 'right'; startX: number; origWidth: number } | null = null;
  private readonly activePointers = new Map<number, { x: number; y: number }>();
  private pinchState: { startDist: number; startZoom: number } | null = null;

  private readonly history = new DesignerHistory<ValidationRuleDocument>(50);
  private saveStatusTimer?: ReturnType<typeof setTimeout>;
  private copyNoteTimer?: ReturnType<typeof setTimeout>;
  private suppressPortClickTimer?: ReturnType<typeof setTimeout>;
  private fitToViewTimer?: ReturnType<typeof setTimeout>;
  readonly canUndo = signal(false);
  readonly canRedo = signal(false);

  private readonly vpState = createCanvasViewportState();
  readonly zoom = this.vpState.zoom;
  readonly panX = this.vpState.panX;
  readonly panY = this.vpState.panY;
  readonly wheelMode = this.vpState.wheelMode;
  readonly wheelLabel = computed(() => wheelModeLabel(this.wheelMode()));
  readonly wheelTooltip = computed(() => wheelModeTooltip(this.wheelMode()));
  private readonly wheelCtrl = new CanvasWheelController();
  private wheelCleanup: (() => void) | null = null;

  private dragNodeState: {
    nodeId: string;
    startX: number;
    startY: number;
    origPositions: Map<string, { x: number; y: number }>;
    moved: boolean;
    origDoc: ValidationRuleDocument;
  } | null = null;
  private panCanvasState: { startX: number; startY: number; origPanX: number; origPanY: number } | null = null;
  private wireDragState: { fromNodeId: string; startX: number; startY: number; dragged: boolean } | null = null;
  private suppressNextPortClick = false;
  private seq = 200;

  readonly expandedTableRowIds = signal<Set<string>>(new Set());

  readonly searchMatchNodeIds = computed<Set<string> | null>(() => {
    const q = this.canvasSearch().trim().toLowerCase();
    if (!q) return null;
    const hits = new Set<string>();
    for (const n of this.doc().nodes) {
      const hay = [
        this.nodeSummaryTitle(n),
        this.nodeSubtitle(n),
        n.condition?.fieldId,
        n.condition?.compareFieldId,
        n.target?.fieldId,
        n.effect?.message,
        n.group?.label,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (hay.includes(q)) hits.add(n.id);
    }
    return hits;
  });

  readonly graphIndex = computed(() => indexValidationRuleGraph(this.doc()));
  readonly evalResult = computed(() => evaluateValidationRules(this.doc(), this.graphIndex()));
  readonly scenarioCoverage = computed(() => {
    const doc = this.doc();
    const graph = this.graphIndex();
    const rules = buildPlainEnglishRuleList(doc, this.evalResult());
    const scenarios = (doc.scenarios ?? []).map(scenario => {
      const result = evaluateValidationRules({ ...doc, testValues: scenario.values }, graph);
      const active = buildPlainEnglishRuleList({ ...doc, testValues: scenario.values }, result)
        .filter(rule => rule.active)
        .map(rule => rule.id);
      return { ...scenario, coveredRuleIds: active, coveredCount: new Set(active).size, totalCount: rules.length };
    });
    const coveredIds = new Set(scenarios.flatMap(scenario => scenario.coveredRuleIds));
    return {
      scenarios,
      rules,
      coveredCount: coveredIds.size,
      totalCount: rules.length,
      uncoveredRules: (doc.scenarios?.length ?? 0) > 0 ? rules.filter(rule => !coveredIds.has(rule.id)) : [],
    };
  });
  readonly diagnostics = computed(() => {
    const base = detectRuleDiagnostics(this.doc(), this.evalResult(), this.graphIndex());
    const coverage = this.scenarioCoverage();
    if ((this.doc().scenarios?.length ?? 0) === 0) return base;
    return [
      ...base,
      ...coverage.uncoveredRules.map(rule => ({
        id: `diag-uncovered-${rule.id}`,
        severity: 'warning' as const,
        kind: 'uncovered-rule' as const,
        title: 'No saved scenario reaches this rule',
        detail: `None of the ${coverage.scenarios.length} saved test cases make this rule active. Conditions: ${rule.conditionText || 'always active'}.`,
        suggestedFix: `Add a test case where ${rule.conditionText || 'this rule applies'}, or review the conditions for an unreachable branch.`,
        nodeIds: [rule.effectNodeId, rule.targetNodeId],
        fieldIds: [rule.targetFieldId],
      })),
    ];
  });
  readonly diagSeverityFilter = signal<'all' | 'error' | 'warning'>('all');
  readonly getRemapTargetFn = (diag: RuleDiagnostic): string => this.getRemapTargetForDiag(diag);
  readonly diagSeverityCounts = computed(() => {
    const list = this.diagnostics();
    return {
      all: list.length,
      error: list.filter(d => d.severity === 'error').length,
      warning: list.filter(d => d.severity === 'warning').length,
    };
  });
  readonly filteredDiagnostics = computed(() => {
    const flt = this.diagSeverityFilter();
    const list = this.diagnostics();
    const filtered = flt === 'all' ? list : list.filter(d => d.severity === flt);
    return [...filtered].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
  });
  readonly versionDiff = computed(() => diffValidationRuleDocs(this.baselineDoc(), this.doc()));
  readonly ruleSummaries = computed(() => buildPlainEnglishRuleList(this.doc(), this.evalResult()));
  readonly tableRows = computed(() => buildRuleTableRows(this.doc(), this.evalResult(), this.diagnostics()));
  readonly tableFilterCounts = computed(() => {
    const rows = this.tableRows();
    return {
      all: rows.length,
      active: rows.filter(r => r.enabled && r.active).length,
      muted: rows.filter(r => !r.enabled).length,
      warnings: rows.filter(r => r.warningCount > 0).length,
    };
  });
  readonly filteredTableRows = computed(() => {
    const q = this.tableSearch().trim().toLowerCase();
    const flt = this.tableFilter();
    return this.tableRows().filter(r => {
      if (flt === 'active' && (!r.enabled || !r.active)) return false;
      if (flt === 'muted' && r.enabled) return false;
      if (flt === 'warnings' && r.warningCount === 0) return false;
      if (!q) return true;
      return (
        r.conditionText.toLowerCase().includes(q) ||
        r.targetFieldLabel.toLowerCase().includes(q) ||
        r.targetFieldId.toLowerCase().includes(q) ||
        r.effectType.toLowerCase().includes(q) ||
        r.effectValue.toLowerCase().includes(q) ||
        r.message.toLowerCase().includes(q)
      );
    });
  });

  readonly liveValidationSummary = computed(() => {
    const res = this.evalResult();
    const failingFields: Array<{ fieldId: string; label: string; errors: string[] }> = [];
    const fieldById = new Map(this.doc().fields.map(f => [f.id, f]));
    let totalErrors = 0;

    for (const [fid, st] of Object.entries(res.fieldStates)) {
      if (st.validationErrors.length > 0 && !parseArrayFieldPath(fid)) {
        totalErrors += st.validationErrors.length;
        failingFields.push({ fieldId: fid, label: fieldById.get(fid)?.label ?? fid, errors: st.validationErrors });
      }
    }
    if (res.arrayRowStates) {
      for (const [arrayKey, rows] of Object.entries(res.arrayRowStates)) {
        rows.forEach((rowMap, idx) => {
          for (const [fid, st] of Object.entries(rowMap)) {
            if (st.validationErrors.length > 0) {
              totalErrors += st.validationErrors.length;
              failingFields.push({
                fieldId: `${arrayKey}[${idx}]`,
                label: `${fieldById.get(fid)?.label ?? fid} #${idx + 1}`,
                errors: st.validationErrors,
              });
            }
          }
        });
      }
    }
    return { valid: totalErrors === 0, totalErrors, failingFields };
  });

  fieldRuleExplanations(fieldId: string): Array<{ effectId: string; effect: string; active: boolean; reason: string }> {
    const doc = this.doc();
    const graph = this.graphIndex();
    const states = this.evalResult().nodeStates;
    const targets = new Set(doc.nodes.filter(n => n.kind === 'target' && n.target?.fieldId === fieldId).map(n => n.id));
    const explanations: Array<{ effectId: string; effect: string; active: boolean; reason: string }> = [];
    for (const node of doc.nodes) {
      if (node.kind !== 'effect' || !node.effect) continue;
      if (!(graph.outgoingBySource.get(node.id) ?? []).some(targetId => targets.has(targetId))) continue;
      const visited = new Set<string>();
      const causes: string[] = [];
      const queue = [...(graph.incomingByTarget.get(node.id) ?? [])];
      while (queue.length) {
        const id = queue.pop()!;
        if (visited.has(id)) continue;
        visited.add(id);
        const parent = graph.nodeById.get(id);
        const state = states[id];
        if (parent?.kind === 'condition' && state?.reason) causes.push(state.reason);
        else if (parent?.kind === 'group' && state?.reason) causes.push(state.reason);
        queue.push(...(graph.incomingByTarget.get(id) ?? []));
      }
      const active = Boolean(states[node.id]?.active);
      explanations.push({
        effectId: node.id,
        effect: node.effect.effectType,
        active,
        reason: active
          ? causes.length ? causes.reverse().join(' · ') : 'This rule has no connected conditions.'
          : causes.length ? causes.reverse().join(' · ') : states[node.id]?.reason ?? 'Condition not met',
      });
    }
    return explanations;
  }

  readonly arrayFieldGroups = computed(() => {
    const groups = new Map<string, Array<{ field: RuleFieldDef; itemPath: string }>>();
    for (const f of this.doc().fields) {
      const parsed = parseArrayFieldPath(f.id);
      if (!parsed) continue;
      const list = groups.get(parsed.arrayKey) ?? [];
      list.push({ field: f, itemPath: parsed.itemPath });
      groups.set(parsed.arrayKey, list);
    }
    return Array.from(groups.entries()).map(([arrayKey, cols]) => ({ arrayKey, cols }));
  });

  readonly selectedChainIds = computed(() => {
    const startId = this.selectedNodeId();
    const d = this.doc();
    const nodes = new Set<string>();
    const edges = new Set<string>();
    if (!startId || !d.nodes.some(n => n.id === startId)) {
      return { nodes, edges };
    }
    nodes.add(startId);
    const incoming = new Map<string, Array<{ id: string; fromNodeId: string }>>();
    const outgoing = new Map<string, Array<{ id: string; toNodeId: string }>>();
    for (const edge of d.edges) {
      const ins = incoming.get(edge.toNodeId) ?? [];
      ins.push({ id: edge.id, fromNodeId: edge.fromNodeId });
      incoming.set(edge.toNodeId, ins);
      const outs = outgoing.get(edge.fromNodeId) ?? [];
      outs.push({ id: edge.id, toNodeId: edge.toNodeId });
      outgoing.set(edge.fromNodeId, outs);
    }
    // Traverse upstream ancestors
    const upQ = [startId];
    while (upQ.length > 0) {
      const cur = upQ.shift()!;
      for (const e of incoming.get(cur) ?? []) {
          edges.add(e.id);
          if (!nodes.has(e.fromNodeId)) {
            nodes.add(e.fromNodeId);
            upQ.push(e.fromNodeId);
          }
      }
    }
    // Traverse downstream descendants
    const dnQ = [startId];
    while (dnQ.length > 0) {
      const cur = dnQ.shift()!;
      for (const e of outgoing.get(cur) ?? []) {
          edges.add(e.id);
          if (!nodes.has(e.toNodeId)) {
            nodes.add(e.toNodeId);
            dnQ.push(e.toNodeId);
          }
      }
    }
    return { nodes, edges };
  });

  readonly activeConditionCount = computed(() => {
    const res = this.evalResult().nodeStates;
    return this.doc().nodes.filter(n => n.kind === 'condition' && res[n.id]?.active).length;
  });

  readonly totalConditionCount = computed(
    () => this.doc().nodes.filter(n => n.kind === 'condition').length
  );

  readonly errorOrWarningCount = computed(
    () => this.diagnostics().filter(d => d.severity === 'error' || d.severity === 'warning').length
  );

  readonly diagnosticNodeIds = computed(() => {
    const set = new Set<string>();
    for (const d of this.diagnostics()) {
      if (d.severity === 'error' || d.severity === 'warning') {
        for (const id of d.nodeIds) set.add(id);
      }
    }
    return set;
  });

  readonly selectedNode = computed(() => {
    const id = this.selectedNodeId();
    return this.doc().nodes.find(n => n.id === id) ?? this.doc().nodes[0] ?? null;
  });

  readonly selectedNodePlainEnglish = computed(() => {
    const n = this.selectedNode();
    if (!n) return '';
    return buildPlainEnglishExpression(n.id, this.doc());
  });

  readonly selectedConditionField = computed(() => {
    const n = this.selectedNode();
    if (!n || n.kind !== 'condition' || !n.condition) return undefined;
    return this.doc().fields.find(f => f.id === n.condition!.fieldId);
  });

  readonly selectedConditionOperators = computed(() => {
    const n = this.selectedNode();
    if (!n || n.kind !== 'condition' || !n.condition) return RULE_OPERATORS;
    return this.getOperatorsForFieldId(n.condition.fieldId, n.condition.operator);
  });

  readonly selectedConditionNeedsValue = computed(() => {
    const n = this.selectedNode();
    if (!n || n.kind !== 'condition' || !n.condition) return true;
    return operatorNeedsValue(n.condition.operator);
  });

  readonly quickSourceField = computed(() => {
    const id = this.quickSourceFieldId() || this.doc().fields[0]?.id;
    return this.doc().fields.find(f => f.id === id);
  });

  readonly quickSourceOperators = computed(() => getOperatorsForField(this.quickSourceField()));
  readonly quickNeedsValue = computed(() => operatorNeedsValue(this.quickOperator()));

  readonly quickRuleExamples = computed(() => {
    const fields = this.doc().fields;
    if (fields.length === 0) return [];
    const src = fields.find(f => f.enumValues?.length)
      ?? fields.find(f => f.type === 'boolean')
      ?? fields[0];
    const tgt = fields.find(f => f.id !== src.id) ?? src;
    const cond = src.enumValues?.length
      ? `${src.id} is ${src.enumValues[0]}`
      : src.type === 'boolean'
        ? `${src.id} is true`
        : `${src.id} is not empty`;
    const numField = fields.find(f => f.type === 'number' || f.type === 'integer' || f.type === 'decimal');
    const numTgt = numField ? (fields.find(f => f.id !== numField.id) ?? tgt) : tgt;
    return [
      { label: `Require ${tgt.label}`, text: `${tgt.id} is required when ${cond}` },
      { label: `Hide ${tgt.label}`, text: `hide ${tgt.id} when ${cond}` },
      { label: `Disable ${tgt.label}`, text: `disable ${tgt.id} when ${cond}` },
      numField
        ? { label: `When ${numField.label} > 100`, text: `${numTgt.id} is required when ${numField.id} > 100` }
        : { label: `When ${src.label} filled`, text: `${tgt.id} is required when ${src.id} is not empty` },
    ];
  });

  readonly quickEnglishPreview = computed(() => {
    const text = this.quickEnglishText().trim();
    if (!text) return null;
    const fields = this.doc().fields;
    const res = parseQuickRuleSentence(text, fields);
    if (!res.ok || !res.spec) {
      return { ok: false as const, message: res.error ?? 'Could not parse rule sentence.' };
    }
    const spec = res.spec;
    const condParts = [this.formatQuickCondition(spec, fields)];
    if (spec.additionalConditions?.length) {
      const joiner = spec.combinator === 'OR' ? ' OR ' : ' AND ';
      for (const extra of spec.additionalConditions) {
        condParts.push(`${joiner}${this.formatQuickCondition(extra, fields)}`);
      }
    }
    const tgtLabel = fields.find(f => f.id === spec.targetFieldId)?.label ?? spec.targetFieldId;
    const effectVerb = this.formatEffectVerb(spec.effectType, spec.setValue);
    return {
      ok: true as const,
      summary: `If ${condParts.join('')} then ${effectVerb} ${tgtLabel}`,
    };
  });

  readonly selectedEffectTargetField = computed(() => {
    const n = this.selectedNode();
    if (!n || n.kind !== 'effect') return undefined;
    const d = this.doc();
    const firstTargetEdge = d.edges.find(e => e.fromNodeId === n.id);
    const targetNode = firstTargetEdge ? d.nodes.find(node => node.id === firstTargetEdge.toNodeId && node.kind === 'target') : undefined;
    const fid = targetNode?.target?.fieldId;
    return fid ? d.fields.find(f => f.id === fid) : undefined;
  });

  readonly exportedJson = computed(() => serializeValidationDoc(this.doc()));

  readonly generatedSqlScript = signal('');
  readonly generatedAngularService = signal('');
  readonly generatedServerOrSpecCode = signal('');
  readonly codegenPending = signal(false);
  readonly codegenError = signal('');
  private codegenVersion = 0;
  private readonly codegenEffect = effect(() => {
    const view = this.centerView();
    const doc = this.doc();
    const dialect = this.sqlDialect();
    const mode = this.sqlMode();
    const serviceName = this.serviceClassName();
    const includePresetRules = this.includePresetInService();
    const target = this.serverTarget();
    const csharpStyle = this.csharpStyle();
    const scenarios = this.savedScenarios();
    const version = ++this.codegenVersion;
    if (!['sql', 'angular', 'server'].includes(view)) {
      this.codegenPending.set(false);
      return;
    }
    if (target === 'zod' || target === 'yup' || target === 'json-schema') {
      this.generatedServerOrSpecCode.set(generateSchemaExportCode(doc, target, this.evalResult()));
      this.codegenPending.set(false);
      return;
    }
    this.codegenPending.set(true);
    this.codegenError.set('');
    void import('./validation-rules-export.util')
      .then(generator => {
        if (version !== this.codegenVersion) return;
        if (view === 'sql') this.generatedSqlScript.set(generator.generateValidationSqlScript(doc, {
          dialect, mode, ruleSetKey: slugifyRuleSetKey(doc.name),
        }));
        else if (view === 'angular') this.generatedAngularService.set(generator.generateAngularRuleServiceCode(doc, {
          serviceName, includePresetRules,
        }));
        else this.generatedServerOrSpecCode.set(target === 'spec'
          ? generator.generateRuleSpecCode(doc, scenarios)
          : generator.generateServerValidatorCode(doc, { target: target as 'typescript' | 'csharp', csharpStyle }));
      })
      .catch(() => { if (version === this.codegenVersion) this.codegenError.set('Code generation could not be loaded. Please try again.'); })
      .finally(() => { if (version === this.codegenVersion) this.codegenPending.set(false); });
  });

  readonly stageBounds = computed(() =>
    computeDagStageBounds(this.doc().nodes, RULE_NODE_WIDTH, { minWidth: 1180, minHeight: 540, padX: 80, padY: 180 })
  );

  readonly renderedWires = computed<RenderedRuleWire[]>(() => {
    const d = this.doc();
    const res = this.evalResult().nodeStates;
    const diagNodes = this.diagnosticNodeIds();
    const byId = new Map(d.nodes.map(n => [n.id, n]));
    const wires: RenderedRuleWire[] = [];

    for (const e of d.edges) {
      const from = byId.get(e.fromNodeId);
      const to = byId.get(e.toNodeId);
      if (!from || !to) continue;
      const x1 = from.x + RULE_NODE_WIDTH;
      const y1 = from.y + RULE_NODE_PORT_Y;
      const x2 = to.x;
      const y2 = to.y + RULE_NODE_PORT_Y;
      const geom = buildDagWireGeometry(x1, y1, x2, y2);
      const fromActive = Boolean(res[from.id]?.active);
      const toCycle = Boolean(res[from.id]?.inCycle || res[to.id]?.inCycle);
      const hasDiagError = toCycle || (diagNodes.has(from.id) && diagNodes.has(to.id));
      const isMuted =
        (from.kind === 'effect' && from.effect?.enabled === false) ||
        (to.kind === 'effect' && to.effect?.enabled === false);
      const chainEdges = this.selectedChainIds().edges;
      const focusDim = this.focusChainOnly() && chainEdges.size > 0 && !chainEdges.has(e.id);
      const searchHits = this.searchMatchNodeIds();
      const searchDim = searchHits !== null && !searchHits.has(from.id) && !searchHits.has(to.id);
      wires.push({
        id: e.id,
        path: geom.path,
        midX: geom.midX,
        midY: geom.midY,
        active: fromActive && !hasDiagError && !isMuted,
        error: hasDiagError,
        muted: isMuted,
        chainHit: chainEdges.has(e.id),
        dimmed: focusDim || searchDim,
        fromLabel: this.nodeSummaryTitle(from),
        toLabel: this.nodeSummaryTitle(to),
      });
    }
    return wires;
  });

  readonly renderedNodes = computed(() => {
    const d = this.doc();
    const nodeStates = this.evalResult().nodeStates;
    const diagNodes = this.diagnosticNodeIds();
    const chainNodes = this.selectedChainIds().nodes;
    const focusChain = this.focusChainOnly() && chainNodes.size > 0;
    const searchHits = this.searchMatchNodeIds();
    const selId = this.selectedNodeId();
    const selIds = this.selectedNodeIds();
    const activeTag = this.activeTagFilter();
    const q = this.canvasSearch().trim().toLowerCase();
    const isDimmedByTag = (node: ValidationBlockNode) =>
      Boolean(activeTag) && node.kind === 'effect' && !(node.effect?.tags ?? []).includes(activeTag);
    return d.nodes.map(node => {
      const nState = nodeStates[node.id];
      const isInChain = chainNodes.has(node.id);
      const isMuted = node.kind === 'effect' && node.effect?.enabled === false;
      const isSearchHit = searchHits !== null && searchHits.has(node.id);
      const badgeText = nState?.inCycle
        ? '⚠ CYCLE'
        : isMuted
          ? '⏸ MUTED'
          : node.kind === 'target'
            ? (nState?.active ? '✓ APPLIED' : '○ IDLE')
            : nState?.evaluated
              ? (nState?.active ? '✓ TRUE' : '✕ FALSE')
              : '○ UNWIRED';
      return {
        node,
        title: this.nodeSummaryTitle(node),
        subtitle: this.nodeSubtitle(node),
        icon: this.nodeIcon(node),
        badgeText,
        isSelected: selId === node.id || selIds.has(node.id),
        isChainHit: isInChain && selId !== node.id,
        isSearchHit,
        isDimmed: (focusChain && !isInChain) || (searchHits !== null && !isSearchHit) || (q === '' && isDimmedByTag(node)),
        isStateTrue: Boolean(nState?.evaluated && nState?.active),
        isStateFalse: Boolean(nState?.evaluated && !nState?.active),
        isStateError: Boolean(diagNodes.has(node.id) || nState?.inCycle),
        isMuted,
        isActiveBadge: Boolean(nState?.active),
        wireReady: this.canAcceptWire(node),
      };
    });
  });

  readonly previewWirePath = computed(() => {
    const fromId = this.wiringFromNodeId();
    const ptr = this.pointerPos();
    if (!fromId || !ptr) return '';
    const from = this.doc().nodes.find(n => n.id === fromId);
    if (!from) return '';
    return buildDagWireGeometry(from.x + RULE_NODE_WIDTH, from.y + RULE_NODE_PORT_Y, ptr.x, ptr.y).path;
  });

  ngOnInit(): void {
    this.toolActions.register(this.destroyRef, () => [
      {
        id: 'vr-auto-layout',
        label: 'Auto-Layout Validation Graph',
        icon: 'auto_awesome_mosaic',
        category: 'Validation Rule Designer',
        run: () => this.autoLayout(),
      },
      {
        id: 'vr-fit-view',
        label: 'Fit Graph to Viewport',
        icon: 'fit_screen',
        category: 'Validation Rule Designer',
        run: () => this.fitToView(),
      },
      {
        id: 'vr-sql-view',
        label: 'Open DB Schema & Dynamic SQL',
        icon: 'storage',
        category: 'Validation Rule Designer',
        run: () => this.centerView.set('sql'),
      },
      {
        id: 'vr-angular-service',
        label: 'Open Generic Angular Service (.ts)',
        icon: 'code',
        category: 'Validation Rule Designer',
        run: () => this.centerView.set('angular'),
      },
    ]);

    const handed = this.handoff.consume('validation-rules');
    if (handed !== null && handed.trim()) {
      let applied = false;
      try {
        const parsed = parseValidationDoc(handed);
        this.doc.set(parsed);
        this.baselineDoc.set(this.cloneDoc(parsed));
        this.selectedNodeId.set(parsed.nodes[0]?.id ?? '');
        applied = true;
      } catch {
        void import('./validation-rules-import.util').then(({ importFieldsFromDdlOrJson }) => {
          const imported = importFieldsFromDdlOrJson(handed);
          if (imported.fields.length > 0) {
            this.doc.update(cur => ({ ...cur, fields: imported.fields }));
            this.selectedFieldId.set(imported.fields[0].id);
          }
        }).catch(() => undefined);
      }
      if (!applied) {
        const draft = readToolDraft('validation-rules');
        if (draft) {
          try {
            const restored = parseValidationDoc(draft);
            this.doc.set(restored);
            this.baselineDoc.set(this.cloneDoc(restored));
            this.selectedNodeId.set(restored.nodes[0]?.id ?? '');
          } catch {
            // Ignore invalid draft
          }
        }
      }
    } else {
      const draft = readToolDraft('validation-rules');
      if (draft) {
        try {
          const restored = parseValidationDoc(draft);
          this.doc.set(restored);
          this.baselineDoc.set(this.cloneDoc(restored));
          this.selectedNodeId.set(restored.nodes[0]?.id ?? '');
        } catch {
          // Ignore invalid draft
        }
      }
    }

    this.restorePanelWidths();
    this.syncSeqFromDoc(this.doc());

    if (!this.quickTargetFieldId()) {
      this.quickTargetFieldId.set(this.doc().fields[0]?.id ?? '');
    }

    this.destroyRef.onDestroy(() => {
      this.detachPendingDeleteTrap();
      this.clearQuickRuleFocusRef();
      if (this.saveStatusTimer !== undefined) {
        clearTimeout(this.saveStatusTimer);
        this.saveStatusTimer = undefined;
      }
      if (this.copyNoteTimer !== undefined) {
        clearTimeout(this.copyNoteTimer);
        this.copyNoteTimer = undefined;
      }
      if (this.suppressPortClickTimer !== undefined) {
        clearTimeout(this.suppressPortClickTimer);
        this.suppressPortClickTimer = undefined;
      }
      if (this.fitToViewTimer !== undefined) {
        clearTimeout(this.fitToViewTimer);
        this.fitToViewTimer = undefined;
      }
    });

    if (typeof window !== 'undefined') {
      const onMove = (ev: PointerEvent) => this.handleWindowPointerMove(ev);
      const onUp = (ev: PointerEvent) => this.handleWindowPointerUp(ev);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        this.wheelCleanup?.();
        this.ctxMenu.close();
      });
    }
  }

  ngAfterViewInit(): void {
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => this.fitToView());
    }
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(ev: KeyboardEvent): void {
    const target = ev.target as HTMLElement | null;
    const isFormControl = Boolean(
      target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
    );
    if (isFormControl) {
      if (ev.key === 'Escape') {
        this.handleEscapeKey(ev);
      }
      return;
    }
    const isInCanvas = target instanceof Element && Boolean(target.closest('.vr-canvas-viewport'));
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && !ev.shiftKey) {
      ev.preventDefault();
      this.undo();
    } else if ((ev.ctrlKey || ev.metaKey) && (ev.key.toLowerCase() === 'y' || (ev.key.toLowerCase() === 'z' && ev.shiftKey))) {
      ev.preventDefault();
      this.redo();
    } else if (ev.key.toLowerCase() === 'f' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.repeat) {
      ev.preventDefault();
      this.toggleFullscreen();
    } else if (ev.key === 'Escape') {
      if (this.handleEscapeKey(ev)) {
        return;
      }
      this.selectedNodeIds.set(new Set(this.selectedNodeId() ? [this.selectedNodeId()] : []));
    } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && this.centerView() === 'canvas' && !this.pendingDelete() && isInCanvas) {
      const selected = this.selectedNodeIds();
      if (selected.size) {
        ev.preventDefault();
        this.removeNodes([...selected]);
      }
    } else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'a' && isInCanvas && this.centerView() === 'canvas') {
      ev.preventDefault();
      this.selectedNodeIds.set(new Set(this.doc().nodes.map(node => node.id)));
    } else if (isInCanvas && this.centerView() === 'canvas' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.key)) {
      if (this.selectedNodeIds().size) {
        ev.preventDefault();
        const distance = ev.shiftKey ? 40 : 10;
        const delta = { x: ev.key === 'ArrowLeft' ? -distance : ev.key === 'ArrowRight' ? distance : 0, y: ev.key === 'ArrowUp' ? -distance : ev.key === 'ArrowDown' ? distance : 0 };
        const ids = this.selectedNodeIds();
        const cur = this.doc();
        this.commitDoc({ ...cur, nodes: cur.nodes.map(node => ids.has(node.id) ? { ...node, x: Math.max(0, node.x + delta.x), y: Math.max(0, node.y + delta.y) } : node) });
      }
    } else if (ev.shiftKey && ev.key === 'F10') {
      const sel = this.selectedNode();
      if (sel) {
        ev.preventDefault();
        const nodeEl = Array.from(this.document.querySelectorAll<HTMLElement>('.vr-node[data-node-id]'))
          .find(el => el.dataset['nodeId'] === sel.id);
        const rect = nodeEl?.getBoundingClientRect();
        let clientX: number;
        let clientY: number;
        if (rect && (rect.width > 0 || rect.height > 0 || rect.left !== 0 || rect.top !== 0)) {
          clientX = Math.round(rect.left + 16);
          clientY = Math.round(rect.top + 16);
        } else {
          const vpRect = this._canvasViewport?.nativeElement.getBoundingClientRect();
          clientX = vpRect ? Math.round(vpRect.left + vpRect.width / 2) : 0;
          clientY = vpRect ? Math.round(vpRect.top + vpRect.height / 2) : 0;
        }
        const synth = new MouseEvent('contextmenu', { clientX, clientY, bubbles: true });
        this.openNodeContextMenu(synth, sel);
      }
    }
  }

  private handleEscapeKey(ev: KeyboardEvent): boolean {
    if (this.ctxMenu.isOpen) {
      ev.preventDefault();
      this.ctxMenu.close();
      return true;
    }
    if (this.pendingDelete()) {
      ev.preventDefault();
      this.closePendingDelete();
      return true;
    }
    if (this.wiringFromNodeId()) {
      ev.preventDefault();
      this.wiringFromNodeId.set(null);
      return true;
    }
    if (this.historyOpen()) {
      ev.preventDefault();
      this.historyOpen.set(false);
      return true;
    }
    if (this.examplesOpen()) {
      ev.preventDefault();
      this.examplesOpen.set(false);
      return true;
    }
    if (this.ioDrawer() !== 'none') {
      ev.preventDefault();
      this.ioDrawer.set('none');
      return true;
    }
    if (this.quickRuleOpen()) {
      ev.preventDefault();
      this.clearQuickRuleFocusRef();
      this.quickRuleOpen.set(false);
      return true;
    }
    if (this.isFullscreen()) {
      ev.preventDefault();
      this.isFullscreen.set(false);
      return true;
    }
    return false;
  }

  onNodeKeyDown(node: ValidationBlockNode, ev: KeyboardEvent): void {
    if (ev.target !== ev.currentTarget) return;
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      ev.stopPropagation();
      this.selectNode(node.id);
    } else if (ev.key === '[') {
      ev.preventDefault();
      ev.stopPropagation();
      this.cycleNodeFocus(-1, node.id);
    } else if (ev.key === ']') {
      ev.preventDefault();
      ev.stopPropagation();
      this.cycleNodeFocus(1, node.id);
    } else if (ev.altKey && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.key)) {
      ev.preventDefault();
      ev.stopPropagation();
      this.cycleNodeFocusWithAlt(ev.key, node.id);
    }
  }

  private cycleNodeFocus(direction: -1 | 1, fromNodeId: string): void {
    const nodes = this.doc().nodes;
    if (nodes.length === 0) return;
    const fromIndex = nodes.findIndex(n => n.id === fromNodeId);
    if (fromIndex === -1) return;
    const targetNode = nodes[(fromIndex + direction + nodes.length) % nodes.length];
    this.selectNode(targetNode.id);
    const viewport = this._canvasViewport?.nativeElement;
    const targetEl = viewport
      ? Array.from(viewport.querySelectorAll<HTMLElement>('[data-node-id]')).find(
          el => el.dataset['nodeId'] === targetNode.id
        )
      : undefined;
    targetEl?.focus();
  }

  private cycleNodeFocusWithAlt(key: string, fromNodeId: string): void {
    const direction: -1 | 1 = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1;
    this.cycleNodeFocus(direction, fromNodeId);
  }

  onCenterTabKeydown(ev: KeyboardEvent): void {
    this.moveTabFocus(ev, this.centerViews.indexOf(this.centerView()), this.centerViews.length, idx => {
      this.centerView.set(this.centerViews[idx]);
    });
  }

  onRightTabKeydown(ev: KeyboardEvent): void {
    this.moveTabFocus(ev, this.rightTabs.indexOf(this.rightTab()), this.rightTabs.length, idx => {
      this.rightTab.set(this.rightTabs[idx]);
    });
  }

  onTableFilterKeydown(ev: KeyboardEvent): void {
    this.moveTabFocus(ev, this.tableFilters.indexOf(this.tableFilter()), this.tableFilters.length, idx => {
      this.tableFilter.set(this.tableFilters[idx]);
    });
  }

  private moveTabFocus(ev: KeyboardEvent, current: number, count: number, activate: (idx: number) => void): void {
    let next = current;
    if (ev.key === 'ArrowRight') next = (current + 1) % count;
    else if (ev.key === 'ArrowLeft') next = (current - 1 + count) % count;
    else if (ev.key === 'Home') next = 0;
    else if (ev.key === 'End') next = count - 1;
    else return;
    ev.preventDefault();
    activate(next);
    const container = ev.currentTarget as HTMLElement | null;
    const tabs = container ? Array.from(container.querySelectorAll<HTMLButtonElement>('[role="tab"]')) : [];
    tabs[next]?.focus();
  }

  loadPreset(presetId: string): void {
    const preset = this.presets.find(p => p.id === presetId) ?? this.presets[0];
    this.selectedPresetId.set(preset.id);
    this.selectedRuleIds.set(new Set());
    this.priorityError.set(null);
    this.hasRunTest.set(false);
    const snap = this.cloneDoc(preset.doc);
    this.syncSeqFromDoc(snap);
    this.baselineDoc.set(this.cloneDoc(preset.doc));
    this.commitDoc(snap);
    this.selectedNodeId.set(preset.doc.nodes[0]?.id ?? '');
    this.selectedFieldId.set(snap.fields[0]?.id ?? null);
    this.syncQuickFieldIds(snap.fields);
    this.wiringFromNodeId.set(null);
    this.centerView.set('canvas');
    this.examplesOpen.set(false);
    this.scheduleFitToView();
  }

  updateRuleSetName(name: string): void {
    const cur = this.doc();
    this.doc.set({ ...cur, name });
    this.persistDoc({ ...cur, name });
  }

  private scheduleFitToView(delay = 0): void {
    if (this.fitToViewTimer !== undefined) {
      clearTimeout(this.fitToViewTimer);
    }
    this.fitToViewTimer = setTimeout(() => {
      this.fitToViewTimer = undefined;
      this.fitToView();
    }, delay);
  }

  toggleFullscreen(): void {
    this.isFullscreen.set(!this.isFullscreen());
    this.scheduleFitToView(30);
  }

  fitToView(): void {
    this.fitNodesToView(this.doc().nodes);
  }

  fitToSelection(): void {
    const selIds = this.selectedNodeIds();
    const singleId = this.selectedNodeId();
    const chosen = this.doc().nodes.filter(n => selIds.has(n.id) || (selIds.size === 0 && n.id === singleId));
    this.fitNodesToView(chosen.length > 0 ? chosen : this.doc().nodes);
  }

  private fitNodesToView(nodes: ValidationBlockNode[]): void {
    const viewport = this._canvasViewport?.nativeElement;
    if (!viewport || nodes.length === 0) {
      this.resetView();
      return;
    }
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    if (vw <= 40 || vh <= 40) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of nodes) {
      if (n.x < minX) minX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.x + RULE_NODE_WIDTH > maxX) maxX = n.x + RULE_NODE_WIDTH;
      if (n.y + 118 > maxY) maxY = n.y + 118;
    }

    const contentW = Math.max(200, maxX - minX + 40);
    const contentH = Math.max(180, maxY - minY + 40);
    const scale = clampCanvasZoom(Math.min(1, Math.min(vw / contentW, vh / contentH)), 0.25, 1.25);

    this.zoom.set(scale);
    this.panX.set(Math.round((vw - contentW * scale) / 2 - (minX - 20) * scale));
    this.panY.set(Math.round(Math.max(12, (vh - contentH * scale) / 2 - (minY - 20) * scale)));
  }

  undo(): void {
    const prev = this.history.undo(this.doc());
    if (!prev) return;
    const change = this.describeChange(this.doc(), prev);
    this.doc.set(prev);
    if (!prev.nodes.some(n => n.id === this.selectedNodeId())) {
      this.selectedNodeId.set(prev.nodes[0]?.id ?? '');
    }
    this.syncHistoryFlags();
    this.persistDoc(prev);
    this.flashCopyNote(`Undid: ${change}`);
  }

  redo(): void {
    const next = this.history.redo(this.doc());
    if (!next) return;
    const change = this.describeChange(this.doc(), next);
    this.doc.set(next);
    if (!next.nodes.some(n => n.id === this.selectedNodeId())) {
      this.selectedNodeId.set(next.nodes[0]?.id ?? '');
    }
    this.syncHistoryFlags();
    this.persistDoc(next);
    this.flashCopyNote(`Redid: ${change}`);
  }

  autoLayout(): void {
    const next = autoLayoutValidationGraph(this.doc());
    this.commitDoc(next);
    this.scheduleFitToView();
  }

  addField(field: RuleFieldDef): void {
    const cur = this.doc();
    if (cur.fields.some(f => f.id === field.id)) return;
    const next: ValidationRuleDocument = {
      ...cur,
      fields: [...cur.fields, field],
      testValues: { ...cur.testValues, [field.id]: field.defaultValue ?? '' },
    };
    this.commitDoc(next);
    this.selectedFieldId.set(field.id);
    this.quickTargetFieldId.set(field.id);
  }

  updateField(updated: RuleFieldDef): void {
    const cur = this.doc();
    const nextFields = cur.fields.map(f => (f.id === updated.id ? updated : f));
    const curVal = cur.testValues[updated.id];
    let nextVal = curVal;
    if (updated.type === 'enum' && updated.enumValues?.length && !updated.enumValues.includes(String(curVal ?? ''))) {
      nextVal = updated.enumValues[0];
    } else if (updated.type === 'boolean' && typeof curVal !== 'boolean') {
      nextVal = Boolean(updated.defaultValue);
    }
    this.commitDoc({
      ...cur,
      fields: nextFields,
      testValues: { ...cur.testValues, [updated.id]: nextVal },
    });
  }

  removeField(fieldId: string): void {
    const cur = this.doc();
    if (cur.fields.length <= 1) return;
    const remainingFields = cur.fields.filter(f => f.id !== fieldId);
    const removedNodeIds = new Set(
      cur.nodes
        .filter(n => (n.kind === 'condition' && n.condition?.fieldId === fieldId) || (n.kind === 'target' && n.target?.fieldId === fieldId))
        .map(n => n.id)
    );
    const nextTest = { ...cur.testValues };
    delete nextTest[fieldId];
    const next: ValidationRuleDocument = {
      ...cur,
      fields: remainingFields,
      nodes: cur.nodes.filter(n => !removedNodeIds.has(n.id)),
      edges: cur.edges.filter(e => !removedNodeIds.has(e.fromNodeId) && !removedNodeIds.has(e.toNodeId)),
      testValues: nextTest,
    };
    this.commitDoc(next);
    if (this.selectedFieldId() === fieldId) {
      this.selectedFieldId.set(remainingFields[0]?.id ?? null);
    }
    this.syncQuickFieldIds(remainingFields);
  }

  addBlock(
    kind: ValidationBlockKind,
    options?: {
      fieldId?: string;
      combinator?: RuleGroupCombinator;
      negate?: boolean;
      effectType?: RuleEffectKind;
      connectFromId?: string;
      connectToId?: string;
      x?: number;
      y?: number;
    }
  ): void {
    const cur = this.doc();
    const sel = this.selectedNode();
    const id = this.nextUniqueId('vr');
    const fieldId = options?.fieldId ?? this.selectedFieldId() ?? cur.fields[0]?.id ?? 'field';
    const field = cur.fields.find(f => f.id === fieldId);

    const anchorNode = options?.connectFromId
      ? cur.nodes.find(n => n.id === options.connectFromId)
      : options?.connectToId
        ? cur.nodes.find(n => n.id === options.connectToId)
        : sel;

    const colX = kind === 'condition' ? 20 : kind === 'group' ? 268 : kind === 'effect' ? 516 : 764;
    const x =
      typeof options?.x === 'number'
        ? Math.max(10, Math.round(options.x / 10) * 10)
        : options?.connectFromId && anchorNode
          ? anchorNode.x + 248
          : options?.connectToId && anchorNode
            ? Math.max(20, anchorNode.x - 248)
            : colX + (cur.nodes.filter(n => n.kind === kind).length % 2) * 24;
    const sameKindCount = cur.nodes.filter(n => n.kind === kind).length;
    const y =
      typeof options?.y === 'number'
        ? Math.max(10, Math.round(options.y / 10) * 10)
        : (options?.connectFromId || options?.connectToId) && anchorNode
          ? Math.max(20, anchorNode.y + (sameKindCount % 3) * 56)
          : 20 + sameKindCount * 138;

    const newNode: ValidationBlockNode = {
      id,
      kind,
      x,
      y,
      ...(kind === 'condition'
        ? {
          condition: {
            fieldId,
            operator: field?.type === 'boolean' ? 'isTrue' : field?.type === 'number' || field?.type === 'integer' || field?.type === 'decimal' ? 'gte' : 'equals',
            value: field?.enumValues?.[0] ?? (field?.type === 'number' || field?.type === 'integer' || field?.type === 'decimal' ? '100' : ''),
          },
          }
        : {}),
      ...(kind === 'group'
        ? {
            group: {
              combinator: options?.combinator ?? 'AND',
              negate: Boolean(options?.negate),
              label: `${options?.negate ? 'NOT ' : ''}${options?.combinator ?? 'AND'} Group`,
            },
          }
        : {}),
      ...(kind === 'effect'
        ? {
            effect: {
              effectType: options?.effectType ?? 'required',
              ...(options?.effectType === 'setValue' ? { setValue: 'true' } : {}),
              message: '',
            },
          }
        : {}),
      ...(kind === 'target'
        ? {
            target: {
              fieldId,
            },
          }
        : {}),
    };

    const nextEdges = [...cur.edges];
    const nextNodes = [...cur.nodes, newNode];

    const wireFrom = options?.connectFromId ?? sel?.id;
    if (wireFrom && canConnectRuleNodes(nextNodes, nextEdges, wireFrom, id, this.allowCycleEdges()).ok) {
      nextEdges.push({ id: this.nextUniqueId('ve'), fromNodeId: wireFrom, toNodeId: id });
    } else if (options?.connectToId && canConnectRuleNodes(nextNodes, nextEdges, id, options.connectToId, this.allowCycleEdges()).ok) {
      nextEdges.push({ id: this.nextUniqueId('ve'), fromNodeId: id, toNodeId: options.connectToId });
    }

    this.commitDoc({ ...cur, nodes: nextNodes, edges: nextEdges });
    this.selectedNodeId.set(id);
    this.rightTab.set('inspector');
    this.centerView.set('canvas');
  }

  removeNode(nodeId: string, event?: Event): void {
    event?.stopPropagation();
    const cur = this.doc();
    const next: ValidationRuleDocument = {
      ...cur,
      nodes: cur.nodes.filter(n => n.id !== nodeId),
      edges: cur.edges.filter(e => e.fromNodeId !== nodeId && e.toNodeId !== nodeId),
    };
    this.commitDoc(next);
    if (this.selectedNodeId() === nodeId) {
      this.selectedNodeId.set(next.nodes[0]?.id ?? '');
    }
    if (this.wiringFromNodeId() === nodeId) {
      this.wiringFromNodeId.set(null);
    }
  }

  removeNodes(nodeIds: string[]): void {
    const ids = new Set(nodeIds);
    if (!ids.size) return;
    const cur = this.doc();
    const next = { ...cur, nodes: cur.nodes.filter(node => !ids.has(node.id)), edges: cur.edges.filter(edge => !ids.has(edge.fromNodeId) && !ids.has(edge.toNodeId)) };
    this.commitDoc(next);
    const prioErr = this.priorityError();
    if (prioErr && ids.has(prioErr.effectNodeId)) {
      this.priorityError.set(null);
    }
    const nextId = next.nodes[0]?.id ?? '';
    if (ids.has(this.selectedNodeId())) this.selectedNodeId.set(nextId);
    this.selectedNodeIds.set(nextId ? new Set([nextId]) : new Set());
    if (this.wiringFromNodeId() && ids.has(this.wiringFromNodeId()!)) this.wiringFromNodeId.set(null);
  }

  requestDeleteRule(effectNodeId: string): void {
    const doc = this.doc();
    const effect = doc.nodes.find(node => node.id === effectNodeId && node.kind === 'effect');
    if (!effect) return;
    const targets = doc.edges
      .filter(edge => edge.fromNodeId === effectNodeId)
      .map(edge => doc.nodes.find(node => node.id === edge.toNodeId && node.kind === 'target'))
      .filter((node): node is ValidationBlockNode => Boolean(node))
      .filter(target => doc.edges.filter(edge => edge.toNodeId === target.id).every(edge => edge.fromNodeId === effectNodeId));
    this.openPendingDelete({
      nodeIds: [effectNodeId, ...targets.map(target => target.id)],
      targetLabels: targets.map(target => this.getFieldById(target.target?.fieldId)?.label ?? target.target?.fieldId ?? 'field'),
      title: effect.effect?.effectType ? `${effect.effect.effectType} rule` : 'rule',
    });
  }

  requestDeleteSelectedRules(): void {
    const effects = new Set(this.selectedRuleIds());
    if (!effects.size) return;
    const doc = this.doc();
    const targets = doc.edges
      .filter(edge => effects.has(edge.fromNodeId))
      .map(edge => doc.nodes.find(node => node.id === edge.toNodeId && node.kind === 'target'))
      .filter((node): node is ValidationBlockNode => Boolean(node))
      .filter(target => doc.edges.filter(edge => edge.toNodeId === target.id).every(edge => effects.has(edge.fromNodeId)));
    this.openPendingDelete({
      nodeIds: [...effects, ...targets.map(target => target.id)],
      targetLabels: targets.map(target => this.getFieldById(target.target?.fieldId)?.label ?? target.target?.fieldId ?? 'field'),
      title: `${effects.size} selected rule${effects.size === 1 ? '' : 's'}`,
    });
  }

  private openPendingDelete(payload: { nodeIds: string[]; targetLabels: string[]; title: string }): void {
    this.pendingDeleteTriggerEl = this.document.activeElement instanceof HTMLElement ? this.document.activeElement : null;
    this.pendingDelete.set(payload);
    this.detachPendingDeleteTrap();
    this.pendingDeleteTrapRef = afterNextRender(() => {
      this.pendingDeleteTrapRef = null;
      if (!this.pendingDelete()) return;
      this.attachPendingDeleteTrap();
    }, { injector: this.injector });
  }

  closePendingDelete(restoreFocus = true): void {
    this.detachPendingDeleteTrap();
    this.pendingDelete.set(null);
    if (restoreFocus) {
      const trigger = this.pendingDeleteTriggerEl;
      this.pendingDeleteTriggerEl = null;
      if (trigger?.isConnected) {
        trigger.focus();
      } else {
        this.document.querySelector<HTMLElement>('.vr-table-wrap')?.focus();
      }
    } else {
      this.pendingDeleteTriggerEl = null;
    }
  }

  private attachPendingDeleteTrap(): void {
    this.detachPendingDeleteTrap();
    const dialog = this.document.querySelector<HTMLElement>('.vr-confirm-dialog');
    if (!dialog) return;

    const getComputedStyle = this.document.defaultView?.getComputedStyle?.bind(this.document.defaultView);
    const focusables = (): HTMLElement[] =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter(el => {
        if (el.hasAttribute('disabled') || el.hidden || el.getAttribute('aria-hidden') === 'true') {
          return false;
        }
        if (getComputedStyle) {
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') return false;
        }
        return true;
      });

    focusables()[0]?.focus();

    this.deleteDialogKeydownHandler = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = this.document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    this.document.addEventListener('keydown', this.deleteDialogKeydownHandler, true);
  }

  private detachPendingDeleteTrap(): void {
    if (this.pendingDeleteTrapRef) {
      this.pendingDeleteTrapRef.destroy();
      this.pendingDeleteTrapRef = null;
    }
    if (this.deleteDialogKeydownHandler) {
      this.document.removeEventListener('keydown', this.deleteDialogKeydownHandler, true);
      this.deleteDialogKeydownHandler = null;
    }
  }

  confirmPendingDelete(): void {
    const pending = this.pendingDelete();
    if (!pending) return;
    this.removeNodes(pending.nodeIds);
    this.selectedRuleIds.set(new Set());
    this.closePendingDelete(true);
    this.flashCopyNote(`Deleted ${pending.title}.`);
  }

  isWorkflowStepComplete(step: 'fields' | 'rules' | 'tested'): boolean {
    return this.workflowProgress()[step];
  }

  loadExample(presetId: string): void {
    this.loadPreset(presetId);
    this.flashCopyNote('Example loaded. Use History to restore your previous work.');
  }

  toggleRuleSelection(ruleId: string, checked: boolean): void {
    this.selectedRuleIds.update(current => {
      const next = new Set(current);
      checked ? next.add(ruleId) : next.delete(ruleId);
      return next;
    });
  }

  selectVisibleRules(checked: boolean): void {
    const visible = this.filteredTableRows().map(row => row.effectNodeId);
    this.selectedRuleIds.update(current => {
      const next = new Set(current);
      visible.forEach(id => checked ? next.add(id) : next.delete(id));
      return next;
    });
  }

  setSelectedEffectsEnabled(enabled: boolean): void {
    const selected = this.selectedRuleIds();
    if (!selected.size) return;
    const cur = this.doc();
    const next = { ...cur, nodes: cur.nodes.map(node => selected.has(node.id) && node.kind === 'effect' && node.effect ? { ...node, effect: { ...node.effect, enabled } } : node) };
    this.commitDoc(next);
    this.flashCopyNote(`${selected.size} selected rule${selected.size === 1 ? '' : 's'} ${enabled ? 'enabled' : 'muted'}.`);
  }

  deleteSelectedRules(): void {
    this.requestDeleteSelectedRules();
  }

  removeEdge(edgeId: string, event?: Event): void {
    event?.stopPropagation();
    const cur = this.doc();
    if (!cur.edges.some(e => e.id === edgeId)) return;
    this.commitDoc({
      ...cur,
      edges: cur.edges.filter(e => e.id !== edgeId),
    });
    this.flashCopyNote('Disconnected wire — Ctrl+Z to undo');
  }

  startWiring(nodeId: string, event: Event): void {
    event.stopPropagation();
    this.wireFeedback.set('');
    if (this.wiringFromNodeId() === nodeId) {
      this.wiringFromNodeId.set(null);
      return;
    }
    this.wiringFromNodeId.set(nodeId);
  }

  completeWiring(targetNodeId: string, event: Event): void {
    event.stopPropagation();
    const fromId = this.wiringFromNodeId();
    this.wiringFromNodeId.set(null);
    if (!fromId) return;

    const cur = this.doc();
    const fromNode = cur.nodes.find(n => n.id === fromId);
    const toNode = cur.nodes.find(n => n.id === targetNodeId);

    // Quality-of-life auto-wiring: wiring Condition/Group straight into Target auto-inserts a Required Effect block.
    if (
      fromNode &&
      toNode &&
      (fromNode.kind === 'condition' || fromNode.kind === 'group') &&
      toNode.kind === 'target'
    ) {
      const effId = this.nextUniqueId('vr');
      const midX = Math.round((fromNode.x + toNode.x) / 2);
      const midY = Math.round((fromNode.y + toNode.y) / 2);
      const newEff: ValidationBlockNode = {
        id: effId,
        kind: 'effect',
        x: Math.max(20, midX),
        y: Math.max(20, midY),
        effect: { effectType: 'required', message: '' },
      };
      const next: ValidationRuleDocument = {
        ...cur,
        nodes: [...cur.nodes, newEff],
        edges: [
          ...cur.edges,
          { id: this.nextUniqueId('ve'), fromNodeId: fromId, toNodeId: effId },
          { id: this.nextUniqueId('ve'), fromNodeId: effId, toNodeId: targetNodeId },
        ],
      };
      this.commitDoc(next);
      this.selectedNodeId.set(effId);
      this.rightTab.set('inspector');
      this.wireFeedback.set('Auto-inserted a Required effect block between Condition and Target.');
      return;
    }

    const check = canConnectRuleNodes(cur.nodes, cur.edges, fromId, targetNodeId, this.allowCycleEdges());
    if (!check.ok) {
      this.wireFeedback.set(check.reason ?? 'Incompatible block ports.');
      return;
    }

    this.wireFeedback.set('');
    const next: ValidationRuleDocument = {
      ...cur,
      edges: [...cur.edges, { id: this.nextUniqueId('ve'), fromNodeId: fromId, toNodeId: targetNodeId }],
    };
    this.commitDoc(next);
    this.selectedNodeId.set(targetNodeId);
  }

  canAcceptWire(node: ValidationBlockNode): boolean {
    const fromId = this.wiringFromNodeId();
    if (!fromId) return false;
    return canConnectRuleNodes(this.doc().nodes, this.doc().edges, fromId, node.id, this.allowCycleEdges()).ok;
  }

  onOutputPortPointerDown(nodeId: string, ev: PointerEvent): void {
    ev.stopPropagation();
    this.wireDragState = { fromNodeId: nodeId, startX: ev.clientX, startY: ev.clientY, dragged: false };
  }

  onOutputPortClick(nodeId: string, ev: Event): void {
    if (this.suppressNextPortClick) {
      this.suppressNextPortClick = false;
      ev.stopPropagation();
      return;
    }
    this.startWiring(nodeId, ev);
  }

  onInputPortPointerUp(targetNodeId: string, ev: PointerEvent): void {
    if (!this.wireDragState || !this.wireDragState.dragged) return;
    ev.stopPropagation();
    const fromId = this.wireDragState.fromNodeId;
    this.wireDragState = null;
    this.scheduleResetSuppressPortClick();
    this.wiringFromNodeId.set(fromId);
    this.completeWiring(targetNodeId, ev);
  }

  onCanvasDragOver(ev: DragEvent): void {
    ev.preventDefault();
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
  }

  onCanvasDrop(ev: DragEvent): void {
    ev.preventDefault();
    const fieldId = ev.dataTransfer?.getData('application/x-vr-field') || this.draggedFieldId();
    this.draggedFieldId.set(null);
    if (!fieldId) return;
    const field = this.doc().fields.find(f => f.id === fieldId);
    if (!field) return;
    const pt = this.clientToStagePoint(ev);
    this.ctxMenu.open(ev, {
      title: `Drop Field: ${field.label}`,
      items: [
        {
          label: `+ Add Condition (${field.label})`,
          icon: 'filter_alt',
          action: () => this.addBlock('condition', { fieldId: field.id, x: pt.x, y: pt.y }),
        },
        {
          label: `+ Add Target (${field.label})`,
          icon: 'gps_fixed',
          action: () => this.addBlock('target', { fieldId: field.id, x: pt.x, y: pt.y }),
        },
        { kind: 'separator' },
        {
          label: `Open Quick Rule for ${field.label}`,
          icon: 'bolt',
          action: () => this.openQuickRuleForField(field.id),
        },
      ],
    });
  }

  private openDropWireMenu(fromId: string, ev: PointerEvent, pt: { x: number; y: number }): void {
    const fromNode = this.doc().nodes.find(n => n.id === fromId);
    if (!fromNode) return;
    const items: ContextMenuItem[] = [];
    if (fromNode.kind === 'condition' || fromNode.kind === 'group') {
      items.push(
        { label: '→ + AND Group', icon: 'join_inner', action: () => this.addBlock('group', { combinator: 'AND', connectFromId: fromId, x: pt.x, y: pt.y }) },
        { label: '→ + OR Group', icon: 'alt_route', action: () => this.addBlock('group', { combinator: 'OR', connectFromId: fromId, x: pt.x, y: pt.y }) },
        { kind: 'separator' },
        { label: '→ + Required Effect', icon: 'star', action: () => this.addBlock('effect', { effectType: 'required', connectFromId: fromId, x: pt.x, y: pt.y }) },
        { label: '→ + Disabled Effect', icon: 'block', action: () => this.addBlock('effect', { effectType: 'disabled', connectFromId: fromId, x: pt.x, y: pt.y }) },
        { label: '→ + Read-Only Effect', icon: 'lock', action: () => this.addBlock('effect', { effectType: 'readonly', connectFromId: fromId, x: pt.x, y: pt.y }) },
        { label: '→ + Hidden Effect', icon: 'visibility_off', action: () => this.addBlock('effect', { effectType: 'hidden', connectFromId: fromId, x: pt.x, y: pt.y }) },
        { label: '→ + Set Value Effect', icon: 'edit_note', action: () => this.addBlock('effect', { effectType: 'setValue', connectFromId: fromId, x: pt.x, y: pt.y }) }
      );
    } else if (fromNode.kind === 'effect') {
      for (const f of this.doc().fields) {
        items.push({
          label: `→ Target: ${f.label}`,
          icon: 'gps_fixed',
          action: () => this.addBlock('target', { fieldId: f.id, connectFromId: fromId, x: pt.x, y: pt.y }),
        });
      }
    }
    if (items.length > 0) {
      this.ctxMenu.open(ev, { title: `Wire from ${this.nodeSummaryTitle(fromNode)}`, items });
    }
  }

  selectNode(nodeId: string, ev?: MouseEvent): void {
    ev?.stopPropagation();
    if (ev?.shiftKey) {
      this.selectedNodeIds.update(set => {
        const next = new Set(set);
        if (next.has(nodeId)) next.delete(nodeId);
        else next.add(nodeId);
        return next;
      });
    } else {
      this.selectedNodeIds.set(new Set([nodeId]));
    }
    this.selectedNodeId.set(nodeId);
  }

  onNodePointerDown(node: ValidationBlockNode, ev: PointerEvent): void {
    const target = ev.target as HTMLElement | null;
    if (target?.closest('button, input, select')) return;
    ev.stopPropagation();
    if (ev.shiftKey) {
      this.selectedNodeIds.update(set => {
        const next = new Set(set);
        next.add(node.id);
        return next;
      });
    } else if (!this.selectedNodeIds().has(node.id)) {
      this.selectedNodeIds.set(new Set([node.id]));
    }
    this.selectedNodeId.set(node.id);
    const activeIds = this.selectedNodeIds().has(node.id) ? this.selectedNodeIds() : new Set([node.id]);
    const origPositions = new Map<string, { x: number; y: number }>();
    for (const n of this.doc().nodes) {
      if (activeIds.has(n.id)) origPositions.set(n.id, { x: n.x, y: n.y });
    }
    this.dragNodeState = {
      nodeId: node.id,
      startX: ev.clientX,
      startY: ev.clientY,
      origPositions,
      moved: false,
      origDoc: this.cloneDoc(this.doc()),
    };
  }

  toggleGroupCombinatorInline(nodeId: string, ev: Event): void {
    ev.stopPropagation();
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n =>
      n.id === nodeId && n.group
        ? { ...n, group: { ...n.group, combinator: (n.group.combinator === 'AND' ? 'OR' : 'AND') as RuleGroupCombinator } }
        : n
    );
    this.commitDoc({ ...cur, nodes: nextNodes });
  }

  toggleGroupNegateInline(nodeId: string, ev: Event): void {
    ev.stopPropagation();
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n =>
      n.id === nodeId && n.group ? { ...n, group: { ...n.group, negate: !n.group.negate } } : n
    );
    this.commitDoc({ ...cur, nodes: nextNodes });
  }

  startCanvasPan(ev: PointerEvent): void {
    const target = ev.target as HTMLElement | null;
    if (target?.closest('.vr-node') || target?.closest('button')) return;
    this.activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.pinchState = {
        startDist: Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        startZoom: this.zoom(),
      };
      this.panCanvasState = null;
      return;
    }
    this.panCanvasState = {
      startX: ev.clientX,
      startY: ev.clientY,
      origPanX: this.panX(),
      origPanY: this.panY(),
    };
  }

  startPanelResize(side: 'left' | 'right', ev: PointerEvent): void {
    ev.preventDefault();
    ev.stopPropagation();
    const origWidth = side === 'left' ? (this.leftPanelWidth() ?? 236) : (this.rightPanelWidth() ?? 316);
    this.resizeState = { side, startX: ev.clientX, origWidth };
  }

  onPanelResizeKeydown(side: 'left' | 'right', ev: KeyboardEvent): void {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight' && ev.key !== 'Home') return;
    ev.preventDefault();
    if (ev.key === 'Home') {
      this.resetPanelWidth(side);
      return;
    }
    const delta = ev.key === 'ArrowRight' ? 16 : -16;
    const signed = side === 'left' ? delta : -delta;
    const cur = side === 'left' ? (this.leftPanelWidth() ?? 236) : (this.rightPanelWidth() ?? 316);
    this.setPanelWidth(side, cur + signed);
  }

  resetPanelWidth(side: 'left' | 'right'): void {
    if (side === 'left') this.leftPanelWidth.set(null);
    else this.rightPanelWidth.set(null);
    this.savePanelWidths();
  }

  private setPanelWidth(side: 'left' | 'right', width: number): void {
    const clamped = side === 'left'
      ? Math.max(180, Math.min(420, Math.round(width)))
      : Math.max(260, Math.min(520, Math.round(width)));
    if (side === 'left') this.leftPanelWidth.set(clamped);
    else this.rightPanelWidth.set(clamped);
    this.savePanelWidths();
  }

  private restorePanelWidths(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem('vr-panel-widths');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { left?: unknown; right?: unknown };
      if (typeof parsed.left === 'number' && Number.isFinite(parsed.left)) {
        this.leftPanelWidth.set(Math.max(180, Math.min(420, Math.round(parsed.left))));
      }
      if (typeof parsed.right === 'number' && Number.isFinite(parsed.right)) {
        this.rightPanelWidth.set(Math.max(260, Math.min(520, Math.round(parsed.right))));
      }
    } catch {
      // localStorage unavailable or invalid payload
    }
  }

  private savePanelWidths(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      const left = this.leftPanelWidth();
      const right = this.rightPanelWidth();
      if (left === null && right === null) {
        localStorage.removeItem('vr-panel-widths');
        return;
      }
      localStorage.setItem('vr-panel-widths', JSON.stringify({ left, right }));
    } catch {
      // localStorage unavailable
    }
  }

  onCanvasClick(): void {
    if (this.wiringFromNodeId()) {
      this.wiringFromNodeId.set(null);
    }
    this.wireFeedback.set('');
  }

  updateSelectedCondition(
    patch: Partial<{ fieldId: string; operator: RuleOperator; value: string; compareMode: 'constant' | 'field'; compareFieldId: string }>
  ): void {
    const sel = this.selectedNode();
    if (!sel || sel.kind !== 'condition' || !sel.condition) return;
    this.updateConditionNodeById(sel.id, patch);
  }

  setConditionCompareMode(conditionNodeId: string, compareMode: 'constant' | 'field'): void {
    const cur = this.doc().nodes.find(n => n.id === conditionNodeId && n.kind === 'condition');
    const existingCompareField = cur?.condition?.compareFieldId;
    const compareFieldId =
      compareMode === 'field'
        ? existingCompareField && this.doc().fields.some(f => f.id === existingCompareField)
          ? existingCompareField
          : this.pickOtherFieldId(cur?.condition?.fieldId)
        : existingCompareField;
    this.updateConditionNodeById(conditionNodeId, {
      compareMode,
      ...(compareFieldId ? { compareFieldId } : {}),
    });
  }

  pickOtherFieldId(excludeFieldId?: string): string {
    const fields = this.doc().fields;
    return fields.find(f => f.id !== excludeFieldId)?.id ?? fields[0]?.id ?? '';
  }

  setQuickCompareMode(mode: 'constant' | 'field'): void {
    this.quickCompareMode.set(mode);
    if (mode === 'field') {
      const curCmp = this.quickCompareFieldId();
      const src = this.quickSourceFieldId();
      if (!curCmp || curCmp === src || !this.doc().fields.some(f => f.id === curCmp)) {
        this.quickCompareFieldId.set(this.pickOtherFieldId(src));
      }
    }
  }

  updateConditionNodeById(
    conditionNodeId: string,
    patch: Partial<{ fieldId: string; operator: RuleOperator; value: string; compareMode: 'constant' | 'field'; compareFieldId: string }>
  ): void {
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n => {
      if (n.id !== conditionNodeId || n.kind !== 'condition' || !n.condition) return n;
      const merged = { ...n.condition, ...patch };
      if (patch.fieldId && !patch.operator) {
        const f = cur.fields.find(fld => fld.id === patch.fieldId);
        const allowed = getOperatorsForField(f).map(o => o.value);
        if (!allowed.includes(merged.operator)) {
          merged.operator = allowed[0] ?? 'equals';
        }
        if (f?.enumValues?.length && !patch.value) {
          merged.value = f.enumValues[0];
        }
      }
      return { ...n, condition: merged };
    });
    this.commitDoc({ ...cur, nodes: nextNodes });
  }

  updateTargetNodeById(targetNodeId: string, fieldId: string): void {
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n => (n.id === targetNodeId && n.kind === 'target' ? { ...n, target: { fieldId } } : n));
    this.commitDoc({ ...cur, nodes: nextNodes });
  }

  toggleQuickRuleBar(): void {
    const opening = !this.quickRuleOpen();
    this.quickRuleOpen.set(opening);
    this.quickRuleError.set('');
    if (opening) {
      const fields = this.doc().fields;
      const src = fields[0];
      const tgt = fields[1] ?? fields[0];
      if (!this.quickSourceFieldId() && src) {
        this.quickSourceFieldId.set(src.id);
        this.onQuickSourceFieldChange(src.id);
      }
      if (!this.quickTargetFieldId() && tgt) {
        this.quickTargetFieldId.set(tgt.id);
      }
      this.scrollToAfterRender(() => this.quickRuleBuilder?.nativeElement);
      this.scheduleQuickRuleFocus();
    } else {
      this.clearQuickRuleFocusRef();
    }
  }

  openQuickRuleBuilder(): void {
    this.centerView.set('canvas');
    if (!this.quickRuleOpen()) {
      this.toggleQuickRuleBar();
    } else {
      this.scrollToAfterRender(() => this.quickRuleBuilder?.nativeElement);
      this.scheduleQuickRuleFocus();
    }
  }

  applyQuickRuleExample(text: string): void {
    this.quickEnglishText.set(text);
    this.quickRuleError.set('');
    this.quickEnglishInput?.nativeElement.focus();
  }

  private scheduleQuickRuleFocus(): void {
    this.clearQuickRuleFocusRef();
    this.quickRuleFocusRef = afterNextRender(() => {
      this.quickRuleFocusRef = null;
      if (this.quickRuleOpen()) {
        this.quickEnglishInput?.nativeElement.focus();
      }
    }, { injector: this.injector });
  }

  private clearQuickRuleFocusRef(): void {
    if (this.quickRuleFocusRef) {
      this.quickRuleFocusRef.destroy();
      this.quickRuleFocusRef = null;
    }
  }

  private formatQuickCondition(cond: QuickConditionSpec, fields: readonly RuleFieldDef[]): string {
    const srcLabel = fields.find(f => f.id === cond.sourceFieldId)?.label ?? cond.sourceFieldId;
    const opLabel = RULE_OPERATORS.find(o => o.value === cond.operator)?.label ?? cond.operator;
    if (!operatorNeedsValue(cond.operator)) {
      return `${srcLabel} ${opLabel}`;
    }
    if (cond.compareMode === 'field' && cond.compareFieldId) {
      const rhsLabel = fields.find(f => f.id === cond.compareFieldId)?.label ?? cond.compareFieldId;
      return `${srcLabel} ${opLabel} ${rhsLabel}`;
    }
    return `${srcLabel} ${opLabel} ${cond.value}`;
  }

  private formatEffectVerb(effectType: RuleEffectKind, setValue?: string): string {
    switch (effectType) {
      case 'required': return 'require';
      case 'optional': return 'make optional';
      case 'disabled': return 'disable';
      case 'readonly': return 'make read-only';
      case 'hidden': return 'hide';
      case 'clearValue': return 'clear';
      case 'setValue': return setValue ? `set "${setValue}" on` : 'set value on';
      case 'min': return setValue ? `set min ${setValue} on` : 'set min on';
      case 'max': return setValue ? `set max ${setValue} on` : 'set max on';
      case 'minLength': return setValue ? `set min length ${setValue} on` : 'set min length on';
      case 'maxLength': return setValue ? `set max length ${setValue} on` : 'set max length on';
      case 'pattern': return setValue ? `match /${setValue}/ on` : 'apply pattern on';
      case 'warning': return setValue ? `warn "${setValue}" on` : 'warn on';
      case 'customError': return setValue ? `error "${setValue}" on` : 'show error on';
    }
  }

  openLiveTestPanel(): void {
    this.inspectorCollapsed.set(false);
    this.rightTab.set('test');
    this.scrollToAfterRender(() => this.liveTestPanel?.nativeElement);
  }

  private scrollToAfterRender(target: () => HTMLElement | undefined): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      target()?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
  }

  onQuickSourceFieldChange(fieldId: string): void {
    this.quickSourceFieldId.set(fieldId);
    const f = this.doc().fields.find(x => x.id === fieldId);
    const ops = getOperatorsForField(f);
    if (!ops.some(o => o.value === this.quickOperator())) {
      this.quickOperator.set(ops[0]?.value ?? 'equals');
    }
    if (f?.enumValues?.length) {
      this.quickValue.set(f.enumValues[0]);
    } else if (f?.type === 'boolean') {
      this.quickValue.set('');
    }
  }

  addQuickExtraCondition(): void {
    const fields = this.doc().fields;
    if (fields.length === 0) return;
    const f = fields[1] ?? fields[0];
    const ops = getOperatorsForField(f);
    this.quickExtraConditions.update(list => [
      ...list,
      {
        sourceFieldId: f.id,
        operator: ops[0]?.value ?? 'equals',
        value: f.enumValues?.[0] ?? (f.type === 'boolean' ? 'true' : ''),
        compareMode: 'constant',
      },
    ]);
  }

  updateQuickExtraCondition(idx: number, patch: Partial<QuickConditionSpec>): void {
    const fields = this.doc().fields;
    this.quickExtraConditions.update(list =>
      list.map((c, i) => {
        if (i !== idx) return c;
        const merged = { ...c, ...patch };
        if (patch.sourceFieldId) {
          const fld = fields.find(f => f.id === patch.sourceFieldId);
          if (!patch.operator) {
            const ops = getOperatorsForField(fld);
            if (!ops.some(o => o.value === merged.operator)) {
              merged.operator = ops[0]?.value ?? 'equals';
            }
          }
          if (patch.value === undefined) {
            if (fld?.enumValues?.length) {
              merged.value = fld.enumValues[0];
            } else if (fld?.type === 'boolean' && merged.value !== 'true' && merged.value !== 'false') {
              merged.value = 'true';
            }
          }
        }
        if (patch.compareMode === 'field' && !merged.compareFieldId) {
          merged.compareFieldId = this.pickOtherFieldId(merged.sourceFieldId);
        }
        return merged;
      })
    );
  }

  removeQuickExtraCondition(idx: number): void {
    this.quickExtraConditions.update(list => list.filter((_, i) => i !== idx));
  }

  addQuickRule(): void {
    const fields = this.doc().fields;
    const sourceFieldId = this.quickSourceFieldId() || fields[0]?.id;
    const targetFieldId = this.quickTargetFieldId() || fields[1]?.id || fields[0]?.id;
    if (!sourceFieldId || !targetFieldId) {
      this.quickRuleError.set('Add at least one Schema Field first.');
      return;
    }
    this.quickRuleError.set('');
    const extra = this.quickExtraConditions();
    const elseEff = this.quickElseEffectType();
    const created = createQuickRuleTriplet(
      this.doc(),
      {
        sourceFieldId,
        operator: this.quickOperator(),
        value: this.quickValue(),
        compareMode: this.quickCompareMode(),
        compareFieldId: this.quickCompareFieldId() || fields[1]?.id || fields[0]?.id,
        ...(extra.length > 0 ? { additionalConditions: extra, combinator: this.quickCombinator() } : {}),
        effectType: this.quickEffectType(),
        setValue: this.quickSetValue(),
        targetFieldId,
        ...(elseEff ? { elseEffectType: elseEff, elseSetValue: this.quickElseSetValue() } : {}),
      },
      () => this.nextUniqueId('vr')
    );
    this.commitDoc(created.doc);
    this.selectedNodeId.set(created.ids.effectId);
    this.selectedNodeIds.set(new Set([created.ids.effectId]));
    this.quickExtraConditions.set([]);
    this.quickElseEffectType.set('');
    this.quickElseSetValue.set('');
    this.flashCopyNote('Added & wired rule!');
    this.scheduleFitToView();
  }

  insertRulePattern(patternId: RulePatternId): void {
    if (!patternId) return;
    const spec = buildRulePatternSpec(patternId, this.doc().fields, this.selectedFieldId());
    if (!spec) {
      this.flashCopyNote('Add at least one field first.');
      return;
    }
    const created = createQuickRuleTriplet(this.doc(), spec, () => this.nextUniqueId('vr'));
    this.commitDoc(created.doc);
    this.selectedNodeId.set(created.ids.effectId);
    this.selectedNodeIds.set(new Set([created.ids.effectId]));
    this.centerView.set('canvas');
    this.flashCopyNote('Inserted rule pattern!');
    this.scheduleFitToView();
  }

  addConditionToRule(effectNodeId: string): void {
    const cur = this.doc();
    const effNode = cur.nodes.find(n => n.id === effectNodeId && n.kind === 'effect');
    if (!effNode) return;
    const incomingEdges = cur.edges.filter(e => e.toNodeId === effectNodeId);
    const incomingNodes = incomingEdges
      .map(e => cur.nodes.find(n => n.id === e.fromNodeId))
      .filter((n): n is ValidationBlockNode => Boolean(n));

    const f = cur.fields[0];
    if (!f) return;
    const condId = this.nextUniqueId('vr');
    const newCond: ValidationBlockNode = {
      id: condId,
      kind: 'condition',
      x: Math.max(20, effNode.x - 496),
      y: effNode.y + 138,
      condition: {
        fieldId: f.id,
        operator: f.type === 'boolean' ? 'isTrue' : 'equals',
        value: f.enumValues?.[0] ?? '',
      },
    };

    const existingGroup = incomingNodes.find(n => n.kind === 'group');
    let nextNodes = [...cur.nodes, newCond];
    let nextEdges = [...cur.edges];

    if (existingGroup) {
      nextEdges.push({ id: this.nextUniqueId('ve'), fromNodeId: condId, toNodeId: existingGroup.id });
    } else if (incomingNodes.length === 1 && incomingNodes[0].kind === 'condition') {
      const firstCond = incomingNodes[0];
      const grpId = this.nextUniqueId('vr');
      const grpNode: ValidationBlockNode = {
        id: grpId,
        kind: 'group',
        x: Math.max(20, Math.round((firstCond.x + effNode.x) / 2)),
        y: effNode.y,
        group: { combinator: 'AND', label: 'AND Group' },
      };
      nextNodes.push(grpNode);
      nextEdges = nextEdges.filter(e => !(e.fromNodeId === firstCond.id && e.toNodeId === effectNodeId));
      nextEdges.push(
        { id: this.nextUniqueId('ve'), fromNodeId: firstCond.id, toNodeId: grpId },
        { id: this.nextUniqueId('ve'), fromNodeId: condId, toNodeId: grpId },
        { id: this.nextUniqueId('ve'), fromNodeId: grpId, toNodeId: effectNodeId }
      );
    } else {
      nextEdges.push({ id: this.nextUniqueId('ve'), fromNodeId: condId, toNodeId: effectNodeId });
    }

    this.commitDoc({ ...cur, nodes: nextNodes, edges: nextEdges });
    const matchingRow = this.tableRows().find(r => r.effectNodeId === effectNodeId);
    if (matchingRow) {
      this.expandedTableRowIds.update(set => new Set(set).add(matchingRow.id));
    }
    this.flashCopyNote('Added condition to rule.');
  }

  addDefaultTableRule(): void {
    const fields = this.doc().fields;
    if (fields.length === 0) return;
    const src = fields[0];
    const tgt = fields[1] ?? fields[0];
    const created = createQuickRuleTriplet(
      this.doc(),
      {
        sourceFieldId: src.id,
        operator: src.type === 'boolean' ? 'isTrue' : 'equals',
        value: src.enumValues?.[0] ?? '',
        effectType: 'required',
        targetFieldId: tgt.id,
      },
      () => this.nextUniqueId('vr')
    );
    this.commitDoc(created.doc);
    this.selectedNodeId.set(created.ids.effectId);
    this.flashCopyNote('Added new rule row.');
  }

  focusRuleForTargetField(fieldId: string, effectType?: RuleEffectKind): void {
    const d = this.doc();
    const nodeById = new Map(d.nodes.map(n => [n.id, n]));
    const evalStates = this.evalResult().nodeStates;
    const candidates: ValidationBlockNode[] = [];
    for (const e of d.edges) {
      const eff = nodeById.get(e.fromNodeId);
      const tgt = nodeById.get(e.toNodeId);
      if (eff?.kind === 'effect' && tgt?.kind === 'target' && tgt.target?.fieldId === fieldId) {
        if (!effectType || eff.effect?.effectType === effectType || eff.effect?.elseEffectType === effectType) {
          candidates.push(eff);
        }
      }
    }
    const preferred = candidates.find(c => evalStates[c.id]?.active) ?? candidates[0];
    if (preferred) {
      this.selectedNodeIds.set(new Set([preferred.id]));
      this.focusNodeFromOutside(preferred.id);
      this.jumpToBlock(preferred.id);
    }
  }

  openQuickRuleForField(fieldId: string): void {
    this.quickRuleOpen.set(true);
    this.quickTargetFieldId.set(fieldId);
    if (!this.quickSourceFieldId()) {
      const other = this.doc().fields.find(f => f.id !== fieldId) ?? this.doc().fields[0];
      if (other) this.onQuickSourceFieldChange(other.id);
    }
    if (this.centerView() !== 'canvas' && this.centerView() !== 'table') {
      this.centerView.set('canvas');
    }
    this.scheduleQuickRuleFocus();
  }

  getRemapTargetForDiag(diag: RuleDiagnostic): string {
    return this.remapTargetByDiag()[diag.id] || this.doc().fields[0]?.id || '';
  }

  setRemapTargetForDiag(diagId: string, fieldId: string): void {
    this.remapTargetByDiag.update(m => ({ ...m, [diagId]: fieldId }));
  }

  remapMissingField(oldFieldId: string, newFieldId: string): void {
    if (!oldFieldId || !newFieldId || oldFieldId === newFieldId) return;
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n => {
      if (n.kind === 'condition' && n.condition) {
        const nextCond = { ...n.condition };
        if (nextCond.fieldId === oldFieldId) nextCond.fieldId = newFieldId;
        if (nextCond.compareFieldId === oldFieldId) nextCond.compareFieldId = newFieldId;
        return { ...n, condition: nextCond };
      }
      if (n.kind === 'target' && n.target?.fieldId === oldFieldId) {
        return { ...n, target: { fieldId: newFieldId } };
      }
      return n;
    });
    this.commitDoc({ ...cur, nodes: nextNodes });
    this.flashCopyNote(`Remapped "${oldFieldId}" → "${newFieldId}"`);
  }

  muteConflictingEffect(diag: RuleDiagnostic): void {
    const cur = this.doc();
    const effIds = diag.nodeIds.filter(id => cur.nodes.some(n => n.id === id && n.kind === 'effect' && n.effect?.enabled !== false));
    const targetEffId = effIds[effIds.length - 1];
    if (!targetEffId) return;
    this.updateEffectNode(targetEffId, { enabled: false });
    this.flashCopyNote('Muted conflicting rule.');
  }

  buildFromEnglishSentence(): void {
    const phrase = this.quickEnglishText();
    const res = parseQuickRuleSentence(phrase, this.doc().fields);
    if (!res.ok || !res.spec) {
      this.quickRuleError.set(res.error ?? 'Could not parse rule sentence.');
      return;
    }
    this.quickRecentPhrases.set(saveQuickRecentPhrase(phrase, this.quickRecentPhrases()));
    this.quickRuleError.set('');
    this.quickSourceFieldId.set(res.spec.sourceFieldId);
    this.quickOperator.set(res.spec.operator);
    this.quickValue.set(res.spec.value);
    this.quickCompareMode.set(res.spec.compareMode ?? 'constant');
    this.quickCompareFieldId.set(res.spec.compareFieldId ?? this.pickOtherFieldId(res.spec.sourceFieldId));
    this.quickEffectType.set(res.spec.effectType);
    this.quickSetValue.set(res.spec.setValue ?? '');
    this.quickTargetFieldId.set(res.spec.targetFieldId);
    const created = createQuickRuleTriplet(this.doc(), res.spec, () => this.nextUniqueId('vr'));
    this.commitDoc(created.doc);
    this.selectedNodeId.set(created.ids.effectId);
    this.quickEnglishText.set('');
    this.flashCopyNote('Rule created from plain English!');
    this.scheduleFitToView();
  }

  cloneRule(effectNodeId: string): void {
    const cloned = duplicateRuleChain(this.doc(), effectNodeId, () => this.nextUniqueId('vr'));
    this.commitDoc(cloned.doc);
    if (cloned.clonedEffectId) this.selectedNodeId.set(cloned.clonedEffectId);
    this.flashCopyNote('Duplicated rule chain.');
  }

  getOperatorsForFieldId(fieldId?: string, currentOp?: RuleOperator): ReturnType<typeof getOperatorsForField> {
    const fld = fieldId ? this.doc().fields.find(f => f.id === fieldId) : undefined;
    const ops = getOperatorsForField(fld);
    if (currentOp && !ops.some(o => o.value === currentOp)) {
      const def = RULE_OPERATORS.find(o => o.value === currentOp);
      if (def) {
        return [...ops, { ...def, label: `${def.label} (custom)` }];
      }
    }
    return ops;
  }

  getGroupNodeForEffect(effectNodeId: string): ValidationBlockNode | undefined {
    const cur = this.doc();
    const edge = cur.edges.find(e => e.toNodeId === effectNodeId);
    if (!edge) return undefined;
    return cur.nodes.find(n => n.id === edge.fromNodeId && n.kind === 'group');
  }

  toggleGroupCombinatorForEffect(effectNodeId: string): void {
    const grp = this.getGroupNodeForEffect(effectNodeId);
    if (!grp) return;
    this.toggleGroupCombinatorInline(grp.id, new Event('click'));
  }

  regexPatternError(raw: string | undefined): string | null {
    if (!raw || !raw.trim()) return null;
    if (isSafeRegexPattern(raw)) return null;
    try {
      // Only reached when isSafeRegexPattern returned false; never runs .test()/.match() (ReDoS-safe).
      new RegExp(raw);
    } catch {
      return 'Invalid regular expression syntax.';
    }
    return 'Unsafe or overly complex regex pattern (risk of catastrophic backtracking / ReDoS).';
  }

  priorityErrorFor(effectNodeId: string): string | null {
    const err = this.priorityError();
    return err?.effectNodeId === effectNodeId ? err.message : null;
  }

  syncPriorityInput(effectNodeId: string, inputEl: HTMLInputElement): void {
    if (this.priorityError()?.effectNodeId !== effectNodeId) return;
    const curNode = this.doc().nodes.find(n => n.id === effectNodeId);
    inputEl.value = String(curNode?.effect?.priority ?? 100);
  }

  updateEffectPriority(effectNodeId: string, rawVal: string, inputEl?: HTMLInputElement): void {
    const trimmed = String(rawVal ?? '').trim();
    const curNode = this.doc().nodes.find(n => n.id === effectNodeId);
    const fallback = curNode?.effect?.priority ?? 100;
    if (!trimmed) {
      this.priorityError.set({ effectNodeId, message: 'Priority is required (enter 0–9999).' });
      if (inputEl) inputEl.value = String(fallback);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < MIN_RULE_PRIORITY || parsed > MAX_RULE_PRIORITY) {
      this.priorityError.set({ effectNodeId, message: 'Priority must be a whole number between 0 and 9999.' });
      if (inputEl) inputEl.value = String(fallback);
      return;
    }
    if (this.priorityError()?.effectNodeId === effectNodeId) {
      this.priorityError.set(null);
    }
    this.updateEffectNode(effectNodeId, { priority: parsed });
  }

  fieldInputType(type?: RuleFieldType): string {
    if (type === 'number' || type === 'integer' || type === 'decimal') return 'number';
    if (type === 'date') return 'date';
    if (type === 'datetime') return 'datetime-local';
    if (type === 'time') return 'time';
    return 'text';
  }

  getFieldById(fieldId?: string): RuleFieldDef | undefined {
    return fieldId ? this.doc().fields.find(f => f.id === fieldId) : undefined;
  }

  operatorNeedsValueFor(op?: RuleOperator): boolean {
    return op ? operatorNeedsValue(op) : true;
  }

  saveCurrentScenario(): void {
    const cur = this.doc();
    const existing = cur.scenarios ?? [];
    const name = this.newScenarioName().trim() || `Scenario ${existing.length + 1}`;
    const snap: SavedTestScenario = {
      id: this.nextUniqueId('sc'),
      name,
      values: JSON.parse(JSON.stringify(cur.testValues)) as Record<string, unknown>,
    };
    this.commitDoc({ ...cur, scenarios: [...existing, snap] });
    this.newScenarioName.set('');
  }

  getScenarioCoverage(scenarioId: string): { coveredCount: number; totalCount: number } | undefined {
    return this.scenarioCoverage().scenarios.find(scenario => scenario.id === scenarioId);
  }

  toggleHistory(): void {
    this.historyOpen.update(open => !open);
  }

  openRuleScenario(effectNodeId: string): void {
    this.selectedNodeId.set(effectNodeId);
    this.centerView.set('canvas');
    this.rightTab.set('test');
  }

  applyScenario(values: Record<string, unknown>): void {
    const cur = this.doc();
    const next: ValidationRuleDocument = {
      ...cur,
      testValues: JSON.parse(JSON.stringify(values)) as Record<string, unknown>,
    };
    this.doc.set(next);
    this.persistDoc(next);
    this.hasRunTest.set(true);
  }

  removeScenario(id: string): void {
    const cur = this.doc();
    const remaining = (cur.scenarios ?? []).filter(s => s.id !== id);
    this.commitDoc({ ...cur, scenarios: remaining });
  }

  toggleEffectMuted(effectNodeId: string, event?: Event): void {
    event?.stopPropagation();
    const node = this.doc().nodes.find(n => n.id === effectNodeId && n.kind === 'effect');
    if (!node?.effect) return;
    this.updateEffectNode(effectNodeId, { enabled: node.effect.enabled === false });
  }

  setAllEffectsEnabled(enabled: boolean): void {
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n =>
      n.kind === 'effect' && n.effect ? { ...n, effect: { ...n.effect, enabled } } : n
    );
    this.commitDoc({ ...cur, nodes: nextNodes });
    this.flashCopyNote(enabled ? 'Enabled all rules.' : 'Muted all rules.');
  }

  jumpToBlock(nodeId: string): void {
    if (!nodeId) return;
    this.selectedNodeId.set(nodeId);
    this.centerView.set('canvas');
    const viewport = this._canvasViewport?.nativeElement;
    const node = this.doc().nodes.find(n => n.id === nodeId);
    if (viewport && node) {
      const z = this.zoom();
      this.panX.set(Math.round(viewport.clientWidth / 2 - (node.x + RULE_NODE_WIDTH / 2) * z));
      this.panY.set(Math.round(viewport.clientHeight / 2 - (node.y + 52) * z));
    }
  }

  isArrayWildcardField(fieldId: string): boolean {
    return Boolean(parseArrayFieldPath(fieldId));
  }

  getArrayTestRows(arrayKey: string): Array<Record<string, unknown>> {
    const raw = this.doc().testValues[arrayKey];
    return Array.isArray(raw) ? (raw as Array<Record<string, unknown>>) : [];
  }

  addArrayTestRow(arrayKey: string): void {
    const group = this.arrayFieldGroups().find(g => g.arrayKey === arrayKey);
    const row: Record<string, unknown> = {};
    for (const c of group?.cols ?? []) {
      row[c.itemPath] = c.field.defaultValue ?? '';
    }
    const cur = this.doc();
    const existing = this.getArrayTestRows(arrayKey);
    const next: ValidationRuleDocument = {
      ...cur,
      testValues: { ...cur.testValues, [arrayKey]: [...existing, row] },
    };
    this.doc.set(next);
    this.persistDoc(next);
  }

  updateArrayTestCell(arrayKey: string, rowIdx: number, col: { field: RuleFieldDef; itemPath: string }, rawVal: unknown): void {
    const f = col.field;
    let val = rawVal;
    if (f.type === 'number' || f.type === 'integer' || f.type === 'decimal') {
      val = rawVal === '' ? '' : Number.isFinite(Number(rawVal)) ? Number(rawVal) : rawVal;
    } else if (f.type === 'boolean') {
      val = Boolean(rawVal);
    }
    const cur = this.doc();
    const existing = this.getArrayTestRows(arrayKey);
    const updatedRows = existing.map((r, i) => (i === rowIdx ? { ...r, [col.itemPath]: val } : r));
    const next: ValidationRuleDocument = {
      ...cur,
      testValues: { ...cur.testValues, [arrayKey]: updatedRows },
    };
    this.doc.set(next);
    this.persistDoc(next);
  }

  removeArrayTestRow(arrayKey: string, rowIdx: number): void {
    const cur = this.doc();
    const updatedRows = this.getArrayTestRows(arrayKey).filter((_, i) => i !== rowIdx);
    const next: ValidationRuleDocument = {
      ...cur,
      testValues: { ...cur.testValues, [arrayKey]: updatedRows },
    };
    this.doc.set(next);
    this.persistDoc(next);
  }

  captureBaseline(): void {
    this.baselineDoc.set(this.cloneDoc(this.doc()));
    this.selectedVersionId.set('');
    this.flashCopyNote('Baseline snapshot updated.');
  }

  saveNamedVersion(): void {
    const cur = this.doc();
    const versions = cur.savedVersions ?? [];
    const name = this.newVersionName().trim() || `Version ${versions.length + 1}`;
    const { savedVersions: _previous, ...snapshot } = this.cloneDoc(cur);
    const version: SavedValidationRuleVersion = {
      id: this.nextUniqueId('rv'), name, createdAt: new Date().toISOString(), snapshot,
    };
    const next = { ...cur, savedVersions: [...versions, version] };
    this.commitDoc(next);
    this.selectedVersionId.set(version.id);
    this.baselineDoc.set(this.cloneDoc(snapshot as ValidationRuleDocument));
    this.newVersionName.set('');
    this.flashCopyNote(`Saved version “${name}”.`);
  }

  compareSavedVersion(versionId: string): void {
    this.selectedVersionId.set(versionId);
    const version = this.doc().savedVersions?.find(item => item.id === versionId);
    if (version) this.baselineDoc.set(this.cloneDoc(version.snapshot as ValidationRuleDocument));
  }

  deleteSavedVersion(versionId: string): void {
    const cur = this.doc();
    const versions = (cur.savedVersions ?? []).filter(item => item.id !== versionId);
    this.commitDoc({ ...cur, savedVersions: versions });
    if (this.selectedVersionId() === versionId) {
      this.selectedVersionId.set('');
      this.baselineDoc.set(this.cloneDoc(cur));
    }
  }

  buildValidationReport(): string {
    const doc = this.doc();
    const diagnostics = this.diagnostics();
    const scenarios = doc.scenarios ?? [];
    const coverage = this.scenarioCoverage();
    const lines = [
      `# Validation report: ${doc.name}`, '',
      `- Fields: ${doc.fields.length}`,
      `- Rules: ${this.tableRows().length}`,
      `- Blocks: ${doc.nodes.length}`,
      `- Saved scenarios: ${scenarios.length}`,
      `- Audit findings: ${diagnostics.length}`,
      `- Version changes vs ${this.versionDiff().baseName}: ${this.versionDiff().items.length} (${this.versionDiff().breakingCount} breaking)`, '',
      '## Rules',
      ...(this.ruleSummaries().length ? this.ruleSummaries().map(item => `- ${item.sentence}`) : ['- No complete rules are configured.']), '',
      '## Scenario coverage',
      ...(scenarios.length ? scenarios.map(scenario => {
        const result = coverage.scenarios.find(item => item.id === scenario.id);
        return `- ${scenario.name}: ${result ? `${result.coveredCount}/${result.totalCount} rules covered` : 'not evaluated'}`;
      }) : ['- No scenarios saved.']), '',
      '## Audit findings',
      ...(diagnostics.length ? diagnostics.map(item => `- **${item.severity.toUpperCase()} — ${item.title}:** ${item.detail}${item.suggestedFix ? ` Suggested fix: ${item.suggestedFix}` : ''}`) : ['- No findings.']), '',
      '## Version changes',
      ...(this.versionDiff().items.length ? this.versionDiff().items.map(item => `- **${item.severity.toUpperCase()} — ${item.title}:** ${item.detail}`) : ['- No changes detected.']), '',
    ];
    return lines.join('\n');
  }

  downloadValidationReport(): void {
    downloadTextFile(`${slugifyRuleSetKey(this.doc().name)}.validation-report.md`, this.buildValidationReport(), 'text/markdown;charset=utf-8');
  }

  areVisibleRulesSelected(): boolean {
    const visible = this.filteredTableRows();
    return visible.length > 0 && visible.every(row => this.selectedRuleIds().has(row.effectNodeId));
  }

  openVersionDiffInContractDiff(): void {
    this.handoff.send('contract-diff', serializeValidationDoc(this.baselineDoc()), {
      v2: serializeValidationDoc(this.doc()),
    });
  }

  toggleEnumChoiceInCondition(choice: string): void {
    const sel = this.selectedNode();
    if (!sel || sel.kind !== 'condition' || !sel.condition) return;
    const currentList = sel.condition.value
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const exists = currentList.some(c => c.toLowerCase() === choice.toLowerCase());
    const nextList = exists
      ? currentList.filter(c => c.toLowerCase() !== choice.toLowerCase())
      : [...currentList, choice];
    this.updateSelectedCondition({ value: nextList.join(', ') });
  }

  isEnumChoiceSelected(choice: string): boolean {
    const sel = this.selectedNode();
    if (!sel || sel.kind !== 'condition' || !sel.condition) return false;
    return sel.condition.value
      .split(',')
      .map(s => s.trim().toLowerCase())
      .includes(choice.toLowerCase());
  }

  updateSelectedGroup(patch: Partial<{ combinator: RuleGroupCombinator; negate: boolean; label: string }>): void {
    const sel = this.selectedNode();
    if (!sel || sel.kind !== 'group' || !sel.group) return;
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n => (n.id === sel.id && n.group ? { ...n, group: { ...n.group, ...patch } } : n));
    this.commitDoc({ ...cur, nodes: nextNodes });
  }

  updateEffectNode(
    effectNodeId: string,
    patch: Partial<{
      effectType: RuleEffectKind;
      setValue: string;
      message: string;
      enabled: boolean;
      priority: number;
      onlyIfEmpty: boolean;
      resetOnFalse: boolean;
      elseEffectType: RuleEffectKind | '';
      elseSetValue: string;
      elseMessage: string;
      tags: string[];
    }>
  ): void {
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n => {
      if (n.id !== effectNodeId || !n.effect) return n;
      const merged = { ...n.effect, ...patch } as ValidationBlockNode['effect'] & { elseEffectType?: RuleEffectKind | '' };
      if (patch.effectType === 'setValue' && merged.setValue === undefined) {
        const tgtEdge = cur.edges.find(e => e.fromNodeId === effectNodeId);
        const tgtNode = tgtEdge ? cur.nodes.find(x => x.id === tgtEdge.toNodeId && x.kind === 'target') : undefined;
        const tgtField = tgtNode?.target?.fieldId ? cur.fields.find(f => f.id === tgtNode.target!.fieldId) : undefined;
        merged.setValue = tgtField?.enumValues?.[0] ?? (tgtField?.type === 'boolean' ? 'true' : tgtField?.defaultValue !== undefined ? String(tgtField.defaultValue) : 'true');
      }
      if (patch.elseEffectType === '') {
        delete merged.elseEffectType;
        delete merged.elseSetValue;
        delete merged.elseMessage;
      } else if (patch.elseEffectType === 'setValue' && merged.elseSetValue === undefined) {
        merged.elseSetValue = 'true';
      }
      return { ...n, effect: merged as ValidationBlockNode['effect'] };
    });
    this.commitDoc({ ...cur, nodes: nextNodes });
  }

  toggleTableRowExpand(rowId: string): void {
    this.expandedTableRowIds.update(set => {
      const next = new Set(set);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  }

  isTableRowExpanded(rowId: string): boolean {
    return this.expandedTableRowIds().has(rowId);
  }

  getUpstreamConditionNodesForEffect(effectNodeId: string): ValidationBlockNode[] {
    const d = this.doc();
    const nodeById = new Map(d.nodes.map(n => [n.id, n]));
    const visited = new Set<string>();
    const out: ValidationBlockNode[] = [];
    const walk = (nid: string) => {
      if (visited.has(nid)) return;
      visited.add(nid);
      const node = nodeById.get(nid);
      if (!node) return;
      if (node.kind === 'condition') {
        out.push(node);
        return;
      }
      for (const e of d.edges) {
        if (e.toNodeId === nid) walk(e.fromNodeId);
      }
    };
    walk(effectNodeId);
    return out;
  }

  updateSelectedTargetField(fieldId: string): void {
    const sel = this.selectedNode();
    if (!sel || sel.kind !== 'target') return;
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n => (n.id === sel.id ? { ...n, target: { fieldId } } : n));
    this.commitDoc({ ...cur, nodes: nextNodes });
  }

  setTestValue(field: RuleFieldDef, rawValue: unknown): void {
    let normalized = rawValue;
    if (field.type === 'number' || field.type === 'integer' || field.type === 'decimal') {
      if (rawValue === '' || rawValue === null) {
        normalized = '';
      } else {
        const parsed = Number(rawValue);
        normalized = Number.isFinite(parsed) ? parsed : rawValue;
      }
    } else if (field.type === 'boolean') {
      normalized = Boolean(rawValue);
    }

    const cur = this.doc();
    const next: ValidationRuleDocument = {
      ...cur,
      testValues: { ...cur.testValues, [field.id]: normalized },
    };
    this.doc.set(next);
    this.persistDoc(next);
    this.hasRunTest.set(true);
  }

  resetTestValues(): void {
    const cur = this.doc();
    const next: ValidationRuleDocument = {
      ...cur,
      testValues: buildDefaultTestValues(cur.fields),
    };
    this.doc.set(next);
    this.persistDoc(next);
    this.hasRunTest.set(true);
  }

  adjustZoom(delta: number): void {
    const rect = this._canvasViewport?.nativeElement.getBoundingClientRect();
    const cx = rect ? rect.width / 2 : 360;
    const cy = rect ? rect.height / 2 : 240;
    zoomCanvasAtPoint(this.vpState, cx, cy, this.zoom() + delta);
  }

  resetView(): void {
    this.zoom.set(1);
    this.panX.set(0);
    this.panY.set(0);
  }

  cycleWheelMode(): void {
    this.wheelMode.set(cycleCanvasWheelMode(this.wheelMode()));
  }

  openIoDrawer(kind: 'import-rules' | 'import-fields' | 'import-baseline' | 'export-rules'): void {
    this.importError.set('');
    this.importPreview.set(null);
    if (this.ioDrawer() === kind) {
      this.ioDrawer.set('none');
      return;
    }
    if (kind === 'import-rules') {
      this.importText.set(this.exportedJson());
    } else if (kind === 'import-baseline') {
      this.importText.set(serializeValidationDoc(this.baselineDoc()));
    } else if (kind === 'import-fields') {
      this.importText.set(
        JSON.stringify(
          {
            planTier: 'enterprise',
            country: 'DE',
            seats: 25,
            annualBilling: true,
            vatNumber: '',
          },
          null,
          2
        )
      );
    }
    this.ioDrawer.set(kind);
  }

  async previewImport(): Promise<void> {
    const kind = this.ioDrawer();
    const sourceText = this.importText();
    this.importError.set('');
    this.importPreview.set(null);
    try {
      if (kind === 'import-fields') {
        const { importFieldsFromDdlOrJson } = await import('./validation-rules-import.util');
        const result = importFieldsFromDdlOrJson(sourceText);
        const current = this.doc();
        const detectedIds = new Set(result.fields.map(field => field.id));
        const referencedIds = new Set<string>();
        for (const node of current.nodes) {
          if (node.kind === 'condition' && node.condition?.fieldId) referencedIds.add(node.condition.fieldId);
          if (node.kind === 'condition' && node.condition?.compareMode === 'field' && node.condition.compareFieldId) referencedIds.add(node.condition.compareFieldId);
          if (node.kind === 'target' && node.target?.fieldId) referencedIds.add(node.target.fieldId);
        }
        const matching = [...referencedIds].filter(id => detectedIds.has(id)).length;
        const missingFieldIds = [...referencedIds].filter(id => !detectedIds.has(id));
        this.importFieldMappings.set({});
        this.importPreview.set({
          kind: 'fields', sourceText, title: `${result.fields.length} fields detected (${result.sourceKind})`,
          details: [
            `${matching} of ${referencedIds.size} rule field references match by name.`,
            missingFieldIds.length ? 'Map unmatched references below to preserve and update those rules.' : 'All referenced fields match; existing rules will be preserved.',
            `Sample fields: ${result.fields.slice(0, 6).map(field => field.label).join(', ')}${result.fields.length > 6 ? ', …' : ''}`,
          ], fields: result.fields, missingFieldIds,
        });
      } else {
        const { importRulesFromDbOrJson } = await import('./validation-rules-export.util');
        const result = importRulesFromDbOrJson(sourceText);
        if (!result.ok || !result.doc) throw new Error(result.error ?? 'Invalid Validation Rules JSON');
        const doc = result.doc;
        this.importPreview.set({
          kind: kind === 'import-baseline' ? 'baseline' : 'rules', sourceText,
          title: `“${doc.name}” is ready to load`,
          details: [
            `${doc.fields.length} fields, ${doc.nodes.length} blocks, and ${doc.edges.length} connections.`,
            kind === 'import-baseline' ? 'This becomes the comparison baseline; your current rules stay in place.' : 'This replaces the current rule set.',
          ],
        });
      }
    } catch (err) {
      this.importError.set(err instanceof Error ? err.message : 'Could not preview this import. Check the input and try again.');
    }
  }

  mappedImportFieldCount(): number {
    const available = new Set(this.importPreview()?.fields?.map(field => field.id) ?? []);
    return Object.values(this.importFieldMappings()).filter(id => available.has(id)).length;
  }

  setImportFieldMapping(sourceFieldId: string, targetFieldId: string): void {
    this.importFieldMappings.update(current => ({ ...current, [sourceFieldId]: targetFieldId }));
  }

  importFieldPlanSummary(): { exact: number; mapped: number; total: number; remaining: number; keepsRules: boolean } {
    const preview = this.importPreview();
    const available = new Set(preview?.fields?.map(field => field.id) ?? []);
    const references = new Set<string>();
    for (const node of this.doc().nodes) {
      if (node.kind === 'condition' && node.condition?.fieldId) references.add(node.condition.fieldId);
      if (node.kind === 'condition' && node.condition?.compareMode === 'field' && node.condition.compareFieldId) references.add(node.condition.compareFieldId);
      if (node.kind === 'target' && node.target?.fieldId) references.add(node.target.fieldId);
    }
    let exact = 0;
    let mapped = 0;
    for (const id of references) {
      if (available.has(id)) exact++;
      else if (available.has(this.importFieldMappings()[id])) mapped++;
    }
    return { exact, mapped, total: references.size, remaining: references.size - exact - mapped, keepsRules: exact + mapped > 0 };
  }

  priorityPosition(effectId: string): { index: number; total: number } {
    const effects = this.doc().nodes.filter(node => node.kind === 'effect').sort((a, b) =>
      (a.effect?.priority ?? 100) - (b.effect?.priority ?? 100)
    );
    return { index: effects.findIndex(node => node.id === effectId) + 1, total: effects.length };
  }

  moveEffectPriority(effectId: string, direction: 'earlier' | 'later'): void {
    const cur = this.doc();
    const ordered = cur.nodes.filter(node => node.kind === 'effect').sort((a, b) =>
      (a.effect?.priority ?? 100) - (b.effect?.priority ?? 100)
    );
    const index = ordered.findIndex(node => node.id === effectId);
    const nextIndex = index + (direction === 'earlier' ? -1 : 1);
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;
    const [moved] = ordered.splice(index, 1);
    ordered.splice(nextIndex, 0, moved);
    const priorityById = new Map(ordered.map((node, idx) => [node.id, (idx + 1) * 10]));
    this.commitDoc({ ...cur, nodes: cur.nodes.map(node => node.kind === 'effect' && node.effect
      ? { ...node, effect: { ...node.effect, priority: priorityById.get(node.id) ?? node.effect.priority ?? 100 } }
      : node) });
    this.flashCopyNote(`Moved rule ${direction}. Priorities reordered in steps of 10.`);
  }

  restoreHistory(index: number): void {
    const entries = this.recentChanges();
    const selected = entries[index];
    if (!selected) return;
    const current = this.cloneDoc(this.doc());
    this.history.push(current);
    this.recentChanges.set([
      { id: `restore-${Date.now()}`, label: `Before restoring ${selected.label}`, snapshot: current, time: Date.now() },
      ...entries.slice(index + 1),
    ].slice(0, 20));
    const restored = this.cloneDoc(selected.snapshot);
    this.doc.set(restored);
    if (!restored.nodes.some(node => node.id === this.selectedNodeId())) this.selectedNodeId.set(restored.nodes[0]?.id ?? '');
    this.syncHistoryFlags();
    this.persistDoc(restored);
    this.historyOpen.set(false);
    this.flashCopyNote(`Restored: ${selected.label}`);
  }

  async applyRulesJsonImport(): Promise<void> {
    if (this.importPreview()?.kind !== 'rules' || this.importPreview()?.sourceText !== this.importText()) return;
    const { importRulesFromDbOrJson } = await import('./validation-rules-export.util');
    const res = importRulesFromDbOrJson(this.importText());
    if (!res.ok || !res.doc) {
      this.importError.set(res.error ?? 'Invalid Validation Rules JSON');
      return;
    }
    this.syncSeqFromDoc(res.doc);
    this.commitDoc(res.doc);
    this.selectedNodeId.set(res.doc.nodes[0]?.id ?? '');
    this.ioDrawer.set('none');
    this.importError.set('');
    this.flashCopyNote('Imported rule set cleanly');
    this.scheduleFitToView();
  }

  async applyBaselineImport(): Promise<void> {
    if (this.importPreview()?.kind !== 'baseline' || this.importPreview()?.sourceText !== this.importText()) return;
    const { importRulesFromDbOrJson } = await import('./validation-rules-export.util');
    const res = importRulesFromDbOrJson(this.importText());
    if (!res.ok || !res.doc) {
      this.importError.set(res.error ?? 'Invalid baseline Validation Rules JSON');
      return;
    }
    this.baselineDoc.set(res.doc);
    this.ioDrawer.set('none');
    this.importError.set('');
    this.inspectorCollapsed.set(false);
    this.rightTab.set('diagnostics');
    this.flashCopyNote('Baseline v1 loaded for comparison');
  }

  async applyFieldsJsonImport(): Promise<void> {
    if (this.importPreview()?.kind !== 'fields' || this.importPreview()?.sourceText !== this.importText()) return;
    try {
      const { importFieldsFromDdlOrJson } = await import('./validation-rules-import.util');
      const { fields, testValues, sourceKind } = importFieldsFromDdlOrJson(this.importText());
      const cur = this.doc();
      const newFieldIds = new Set(fields.map(f => f.id));
      const mappings = Object.fromEntries(
        Object.entries(this.importFieldMappings()).filter(([, targetId]) => newFieldIds.has(targetId))
      );
      const remappedNodes = cur.nodes.map(node => {
        if (node.kind === 'condition' && node.condition) {
          return { ...node, condition: {
            ...node.condition,
            fieldId: mappings[node.condition.fieldId] ?? node.condition.fieldId,
            ...(node.condition.compareFieldId ? { compareFieldId: mappings[node.condition.compareFieldId] ?? node.condition.compareFieldId } : {}),
          } };
        }
        if (node.kind === 'target' && node.target) {
          return { ...node, target: { fieldId: mappings[node.target.fieldId] ?? node.target.fieldId } };
        }
        return node;
      });

      const referencedFieldIds = new Set<string>();
      for (const n of remappedNodes) {
        if (n.kind === 'condition' && n.condition?.fieldId) referencedFieldIds.add(n.condition.fieldId);
        if (n.kind === 'condition' && n.condition?.compareMode === 'field' && n.condition.compareFieldId) {
          referencedFieldIds.add(n.condition.compareFieldId);
        }
        if (n.kind === 'target' && n.target?.fieldId) referencedFieldIds.add(n.target.fieldId);
      }
      const allRulesStillCompatible =
        referencedFieldIds.size > 0 && Array.from(referencedFieldIds).every(fid => newFieldIds.has(fid));
      const someRulesMatch =
        referencedFieldIds.size > 0 && Array.from(referencedFieldIds).some(fid => newFieldIds.has(fid));
      const keepExistingRules = someRulesMatch;

      const nextNodes = keepExistingRules ? remappedNodes : [];
      const nextEdges = keepExistingRules ? cur.edges : [];
      const nextScenarios = keepExistingRules ? cur.scenarios : [];
      const nextTestValues: Record<string, unknown> = { ...testValues };
      if (keepExistingRules) {
        for (const f of fields) {
          if (f.id in cur.testValues && !(f.id in nextTestValues)) {
            nextTestValues[f.id] = cur.testValues[f.id];
          }
        }
      }

      this.commitDoc({
        ...cur,
        fields,
        nodes: nextNodes,
        edges: nextEdges,
        scenarios: nextScenarios,
        testValues: nextTestValues,
      });
      if (!keepExistingRules) {
        this.selectedNodeId.set('');
        this.wiringFromNodeId.set(null);
        this.resetView();
      } else if (!allRulesStillCompatible) {
        this.inspectorCollapsed.set(false);
        this.rightTab.set('diagnostics');
      }
      this.selectedFieldId.set(fields[0]?.id ?? null);
      this.syncQuickFieldIds(fields);
      this.ioDrawer.set('none');
      this.importError.set('');
      const kindLabels: Record<string, string> = {
        'sql-ddl': 'SQL column(s)',
        'json-schema': 'JSON Schema field(s)',
        json: 'JSON field(s)',
        typescript: 'TypeScript field(s)',
        csharp: 'C# property field(s)',
        java: 'Java field(s)',
        go: 'Go struct field(s)',
        python: 'Python model field(s)',
        graphql: 'GraphQL field(s)',
        prisma: 'Prisma field(s)',
        zod: 'Zod schema field(s)',
        openapi: 'OpenAPI field(s)',
        yaml: 'YAML field(s)',
        csv: 'CSV column(s)',
        'field-list': 'field(s)',
      };
      this.flashCopyNote(
        allRulesStillCompatible
          ? `Loaded ${fields.length} ${kindLabels[sourceKind] ?? 'schema field(s)'}`
          : keepExistingRules
            ? `Loaded ${fields.length} ${kindLabels[sourceKind] ?? 'schema field(s)'} (kept rules — check Audit for unmapped fields)`
            : `Loaded ${fields.length} ${kindLabels[sourceKind] ?? 'schema field(s)'} (canvas cleared for new schema)`
      );
    } catch (err) {
      this.importError.set(
        err instanceof Error
          ? err.message
          : 'Could not parse TypeScript, C#, Java, SQL DDL, JSON/JSON Schema, YAML, GraphQL, Zod, or CSV fields.'
      );
    }
  }

  async copyRulesJson(): Promise<void> {
    await copyToClipboard(this.exportedJson());
    this.flashCopyNote('Rules JSON copied');
  }

  downloadRulesJson(): void {
    downloadTextFile(`${slugifyRuleSetKey(this.doc().name)}.rules.json`, this.exportedJson(), 'application/json;charset=utf-8');
  }

  async copySqlScript(): Promise<void> {
    await copyToClipboard(this.generatedSqlScript());
    this.flashCopyNote('SQL script copied');
  }

  downloadSqlScript(): void {
    const suffix = this.sqlMode() === 'sp' ? '.sp' : '';
    downloadTextFile(`${slugifyRuleSetKey(this.doc().name)}.${this.sqlDialect()}${suffix}.sql`, this.generatedSqlScript(), 'text/plain;charset=utf-8');
  }

  async copyAngularService(): Promise<void> {
    await copyToClipboard(this.generatedAngularService());
    this.flashCopyNote('Angular service copied');
  }

  downloadAngularService(): void {
    downloadTextFile('dynamic-validation-rule.service.ts', this.generatedAngularService(), 'text/typescript;charset=utf-8');
  }

  async copyServerOrSpecCode(): Promise<void> {
    await copyToClipboard(this.generatedServerOrSpecCode());
    this.flashCopyNote('Generated validator / spec copied');
  }

  downloadServerOrSpecCode(): void {
    const tgt = this.serverTarget();
    const slug = slugifyRuleSetKey(this.doc().name);
    const filename =
      tgt === 'csharp'
        ? `${slug}.validator.cs`
        : tgt === 'spec'
          ? `${slug}.rules.spec.ts`
          : tgt === 'zod'
            ? `${slug}.zod.ts`
            : tgt === 'yup'
              ? `${slug}.yup.ts`
              : tgt === 'json-schema'
                ? `${slug}.schema.json`
                : `${slug}.server-validator.ts`;
    downloadTextFile(filename, this.generatedServerOrSpecCode(), 'text/plain;charset=utf-8');
  }

  focusNodeFromOutside(nodeId: string): void {
    this.selectedNodeId.set(nodeId);
    this.centerView.set('canvas');
    this.rightTab.set('inspector');
  }

  duplicateNode(nodeId: string): void {
    const cur = this.doc();
    const src = cur.nodes.find(n => n.id === nodeId);
    if (!src) return;
    const cloned = JSON.parse(JSON.stringify(src)) as ValidationBlockNode;
    cloned.id = this.nextUniqueId('vr');
    cloned.x = src.x + 30;
    cloned.y = src.y + 42;
    this.commitDoc({ ...cur, nodes: [...cur.nodes, cloned] });
    this.selectedNodeId.set(cloned.id);
    this.rightTab.set('inspector');
  }

  disconnectNodeEdges(nodeId: string): void {
    const cur = this.doc();
    const nextEdges = cur.edges.filter(e => e.fromNodeId !== nodeId && e.toNodeId !== nodeId);
    if (nextEdges.length === cur.edges.length) return;
    this.commitDoc({ ...cur, edges: nextEdges });
  }

  openCanvasContextMenu(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('.vr-node') || target?.closest('.vr-edge-del')) return;

    const pt = this.clientToStagePoint(event);
    const fields = this.doc().fields;
    const condChildren: ContextMenuItem[] = fields.map(f => ({
      label: `${f.label} (${f.type})`,
      icon: 'filter_alt',
      action: () => this.addBlock('condition', { fieldId: f.id, x: pt.x, y: pt.y }),
    }));
    const targetChildren: ContextMenuItem[] = fields.map(f => ({
      label: f.label,
      icon: 'gps_fixed',
      action: () => this.addBlock('target', { fieldId: f.id, x: pt.x, y: pt.y }),
    }));

    this.ctxMenu.open(event, {
      title: 'Validation Rule Canvas',
      items: [
        {
          label: 'Add Condition Block Here',
          icon: 'filter_alt',
          children: condChildren,
        },
        {
          label: 'Add Logic Group Here',
          icon: 'join_inner',
          children: [
            { label: 'AND Group (All must match)', icon: 'join_inner', action: () => this.addBlock('group', { combinator: 'AND', x: pt.x, y: pt.y }) },
            { label: 'OR Group (Any matches)', icon: 'alt_route', action: () => this.addBlock('group', { combinator: 'OR', x: pt.x, y: pt.y }) },
            { label: 'NOT Group (Negated AND)', icon: 'block', action: () => this.addBlock('group', { combinator: 'AND', negate: true, x: pt.x, y: pt.y }) },
          ],
        },
        {
          label: 'Add Effect Block Here',
          icon: 'bolt',
          children: [
            { label: 'Set Required', icon: 'star', action: () => this.addBlock('effect', { effectType: 'required', x: pt.x, y: pt.y }) },
            { label: 'Set Optional', icon: 'star_border', action: () => this.addBlock('effect', { effectType: 'optional', x: pt.x, y: pt.y }) },
            { label: 'Set Disabled', icon: 'block', action: () => this.addBlock('effect', { effectType: 'disabled', x: pt.x, y: pt.y }) },
            { label: 'Set Read-Only', icon: 'lock', action: () => this.addBlock('effect', { effectType: 'readonly', x: pt.x, y: pt.y }) },
            { label: 'Set Hidden', icon: 'visibility_off', action: () => this.addBlock('effect', { effectType: 'hidden', x: pt.x, y: pt.y }) },
            { label: 'Set Field Value', icon: 'edit_note', action: () => this.addBlock('effect', { effectType: 'setValue', x: pt.x, y: pt.y }) },
            { label: 'Clear Field Value', icon: 'backspace', action: () => this.addBlock('effect', { effectType: 'clearValue', x: pt.x, y: pt.y }) },
            { label: 'Set Warning', icon: 'warning_amber', action: () => this.addBlock('effect', { effectType: 'warning', x: pt.x, y: pt.y }) },
          ],
        },
        {
          label: 'Add Target Field Here',
          icon: 'gps_fixed',
          children: targetChildren,
        },
        { kind: 'separator' },
        { label: 'Auto Layout Graph', icon: 'auto_awesome_mosaic', action: () => this.autoLayout() },
        { label: 'Fit Graph to View', icon: 'fit_screen', action: () => this.fitToView() },
        { label: 'Undo', icon: 'undo', shortcut: 'Ctrl+Z', disabled: !this.canUndo(), action: () => this.undo() },
        { label: 'Redo', icon: 'redo', shortcut: 'Ctrl+Y', disabled: !this.canRedo(), action: () => this.redo() },
        { kind: 'separator' },
        { label: 'Open Rules Table View', icon: 'table_rows', action: () => this.centerView.set('table') },
        { label: 'Open SQL Schema & Upsert Query', icon: 'storage', action: () => this.centerView.set('sql') },
        { label: 'Open Angular Service (.ts)', icon: 'code', action: () => this.centerView.set('angular') },
        {
          label: 'Open Live Test Simulator',
          icon: 'play_circle',
          action: () => {
            this.inspectorCollapsed.set(false);
            this.rightTab.set('test');
          },
        },
        { kind: 'separator' },
        { label: 'Copy SQL Upsert Script', icon: 'content_copy', action: () => void this.copySqlScript() },
        {
          label: 'Copy Get Rule Stored Proc (API)',
          icon: 'storage',
          action: () => {
            this.sqlMode.set('sp');
            void this.copySqlScript();
          },
        },
        { label: 'Copy Angular Service (.ts)', icon: 'content_copy', action: () => void this.copyAngularService() },
      ],
    });
  }

  applyRulePack(packId: RulePackTemplate['id']): void {
    const res = appendRulePack(this.doc(), packId, () => this.nextUniqueId('vr'));
    if (!res.addedEffectIds.length) {
      this.flashCopyNote(res.label);
      return;
    }
    this.commitDoc(res.doc);
    this.selectedNodeId.set(res.addedEffectIds[0]);
    this.centerView.set('canvas');
    this.examplesOpen.set(false);
    this.flashCopyNote(res.label);
    this.scheduleFitToView();
  }

  autoGenerateScenarios(): void {
    const added = generateBoundaryScenarios(this.doc());
    if (added.length === 0) {
      this.flashCopyNote('All boundary cases already exist.');
      return;
    }
    const cur = this.doc();
    this.commitDoc({ ...cur, scenarios: [...(cur.scenarios ?? []), ...added] });
    this.hasRunTest.set(true);
    this.flashCopyNote(`Generated ${added.length} boundary test scenario(s)!`);
  }

  updateEffectTags(effectNodeId: string, raw: string): void {
    this.updateEffectNode(effectNodeId, { tags: parseTagInput(raw) });
  }

  muteTagGroup(tag: string): void {
    if (!tag) return;
    const cur = this.doc();
    const nextNodes = cur.nodes.map(n =>
      n.kind === 'effect' && n.effect && (n.effect.tags ?? []).includes(tag)
        ? { ...n, effect: { ...n.effect, enabled: false } }
        : n
    );
    this.commitDoc({ ...cur, nodes: nextNodes });
    this.flashCopyNote(`Muted rules tagged #${tag}`);
  }

  highlightFieldImpact(fieldId: string): void {
    const impact = computeFieldImpact(this.doc(), fieldId, this.graphIndex());
    const ids = new Set([...impact.conditionNodeIds, ...impact.effectNodeIds, ...impact.targetNodeIds]);
    if (ids.size === 0) {
      this.flashCopyNote('Field is not used in any rule yet.');
      return;
    }
    this.selectedNodeIds.set(ids);
    const first = Array.from(ids)[0];
    this.selectedNodeId.set(first);
    this.focusChainOnly.set(true);
    this.centerView.set('canvas');
  }

  saveCurrentToLibrary(): void {
    const name = this.newLibraryName().trim() || this.doc().name.trim() || 'Untitled Rule Set';
    const entry: SavedRuleLibraryEntry = {
      id: `lib-${Date.now()}`,
      name,
      savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      doc: this.cloneDoc({ ...this.doc(), name }),
    };
    const next = [entry, ...this.savedLibrary().filter(e => e.name !== name)].slice(0, 25);
    this.savedLibrary.set(next);
    persistSavedLibrary(next);
    this.newLibraryName.set('');
    this.flashCopyNote(`Saved "${name}" to local library.`);
  }

  loadFromLibrary(id: string): void {
    const entry = this.savedLibrary().find(e => e.id === id);
    if (!entry) return;
    const snap = this.cloneDoc(entry.doc);
    this.syncSeqFromDoc(snap);
    this.commitDoc(snap);
    this.selectedNodeId.set(snap.nodes[0]?.id ?? '');
    this.historyOpen.set(false);
    this.flashCopyNote(`Loaded "${entry.name}".`);
    this.scheduleFitToView();
  }

  deleteFromLibrary(id: string): void {
    const next = this.savedLibrary().filter(e => e.id !== id);
    this.savedLibrary.set(next);
    persistSavedLibrary(next);
  }

  exportLibraryBundle(): void {
    const payload = serializeLibraryBundle(this.savedLibrary());
    downloadTextFile('validation-rules-library.rules-bundle.json', payload, 'application/json;charset=utf-8');
    this.flashCopyNote('Exported .rules-bundle.json');
  }

  importLibraryBundleFile(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = parseLibraryBundle(String(reader.result ?? ''));
        if (!imported.length) {
          this.flashCopyNote('No rule sets found in bundle.');
          return;
        }
        const merged = [...imported, ...this.savedLibrary()].slice(0, 25);
        this.savedLibrary.set(merged);
        persistSavedLibrary(merged);
        this.flashCopyNote(`Imported ${imported.length} rule set(s) into library.`);
      } catch {
        this.flashCopyNote('Invalid .rules-bundle.json file.');
      }
      input.value = '';
    };
    reader.readAsText(file);
  }

  disconnectNodeWires(nodeId: string, direction: 'in' | 'out'): void {
    const cur = this.doc();
    const removed = cur.edges.filter(e => (direction === 'in' ? e.toNodeId === nodeId : e.fromNodeId === nodeId));
    if (removed.length === 0) return;
    this.commitDoc({
      ...cur,
      edges: cur.edges.filter(e => (direction === 'in' ? e.toNodeId !== nodeId : e.fromNodeId !== nodeId)),
    });
    this.flashCopyNote(`Disconnected ${removed.length} ${direction === 'in' ? 'incoming' : 'outgoing'} wire(s) — Undo to restore.`);
  }

  onWireKeyDown(wireId: string, ev: KeyboardEvent): void {
    if (ev.key === 'Delete' || ev.key === 'Backspace') {
      ev.preventDefault();
      ev.stopPropagation();
      this.removeEdge(wireId);
    }
  }

  openNodeContextMenu(event: MouseEvent, node: ValidationBlockNode): void {
    event.stopPropagation();
    this.selectedNodeId.set(node.id);
    const fields = this.doc().fields;
    const edgeCount = this.doc().edges.filter(e => e.fromNodeId === node.id || e.toNodeId === node.id).length;
    const items: ContextMenuItem[] = [];

    if (node.kind === 'condition' && node.condition) {
      items.push(
        {
          label: 'Switch Driving Field',
          icon: 'swap_horiz',
          children: fields.map(f => ({
            label: `${f.label} (${f.type})`,
            checked: f.id === node.condition?.fieldId,
            action: () => this.updateSelectedCondition({ fieldId: f.id }),
          })),
        },
        {
          label: 'Wire into Next Step',
          icon: 'arrow_forward',
          children: [
            { label: '→ + AND Group', icon: 'join_inner', action: () => this.addBlock('group', { combinator: 'AND', connectFromId: node.id }) },
            { label: '→ + OR Group', icon: 'alt_route', action: () => this.addBlock('group', { combinator: 'OR', connectFromId: node.id }) },
            { label: '→ + Required Effect', icon: 'star', action: () => this.addBlock('effect', { effectType: 'required', connectFromId: node.id }) },
            { label: '→ + Disabled Effect', icon: 'block', action: () => this.addBlock('effect', { effectType: 'disabled', connectFromId: node.id }) },
            { label: '→ + Hidden Effect', icon: 'visibility_off', action: () => this.addBlock('effect', { effectType: 'hidden', connectFromId: node.id }) },
          ],
        }
      );
    } else if (node.kind === 'group' && node.group) {
      items.push(
        {
          label: 'Combine with AND (All)',
          icon: 'join_inner',
          checked: node.group.combinator === 'AND',
          action: () => this.updateSelectedGroup({ combinator: 'AND' }),
        },
        {
          label: 'Combine with OR (Any)',
          icon: 'alt_route',
          checked: node.group.combinator === 'OR',
          action: () => this.updateSelectedGroup({ combinator: 'OR' }),
        },
        {
          label: 'Negate Result (NOT)',
          icon: 'block',
          checked: Boolean(node.group.negate),
          action: () => this.updateSelectedGroup({ negate: !node.group!.negate }),
        },
        { kind: 'separator' },
        { label: '+ Nest Condition into Group', icon: 'filter_alt', action: () => this.addBlock('condition', { connectToId: node.id }) },
        { label: '+ Nest Sub-Group into Group', icon: 'alt_route', action: () => this.addBlock('group', { combinator: 'OR', connectToId: node.id }) },
        { label: '→ + Connect Effect Block', icon: 'star', action: () => this.addBlock('effect', { effectType: 'required', connectFromId: node.id }) }
      );
    } else if (node.kind === 'effect' && node.effect) {
      items.push(
        { label: node.effect.enabled === false ? 'Unmute Rule' : 'Mute Rule (Keep Wired)', icon: node.effect.enabled === false ? 'volume_up' : 'volume_off', action: () => this.toggleEffectMuted(node.id) },
        { kind: 'separator' },
        { label: 'Effect: Required', icon: 'star', checked: node.effect.effectType === 'required', action: () => this.updateEffectNode(node.id, { effectType: 'required' }) },
        { label: 'Effect: Optional', icon: 'star_border', checked: node.effect.effectType === 'optional', action: () => this.updateEffectNode(node.id, { effectType: 'optional' }) },
        { label: 'Effect: Disabled', icon: 'block', checked: node.effect.effectType === 'disabled', action: () => this.updateEffectNode(node.id, { effectType: 'disabled' }) },
        { label: 'Effect: Read-Only', icon: 'lock', checked: node.effect.effectType === 'readonly', action: () => this.updateEffectNode(node.id, { effectType: 'readonly' }) },
        { label: 'Effect: Hidden', icon: 'visibility_off', checked: node.effect.effectType === 'hidden', action: () => this.updateEffectNode(node.id, { effectType: 'hidden' }) },
        { label: 'Effect: Set Value', icon: 'edit_note', checked: node.effect.effectType === 'setValue', action: () => this.updateEffectNode(node.id, { effectType: 'setValue' }) },
        { label: 'Effect: Clear Value', icon: 'backspace', checked: node.effect.effectType === 'clearValue', action: () => this.updateEffectNode(node.id, { effectType: 'clearValue' }) },
        { label: 'Effect: Min Value', icon: 'vertical_align_bottom', checked: node.effect.effectType === 'min', action: () => this.updateEffectNode(node.id, { effectType: 'min' }) },
        { label: 'Effect: Max Value', icon: 'vertical_align_top', checked: node.effect.effectType === 'max', action: () => this.updateEffectNode(node.id, { effectType: 'max' }) },
        { label: 'Effect: Min Length', icon: 'short_text', checked: node.effect.effectType === 'minLength', action: () => this.updateEffectNode(node.id, { effectType: 'minLength' }) },
        { label: 'Effect: Max Length', icon: 'notes', checked: node.effect.effectType === 'maxLength', action: () => this.updateEffectNode(node.id, { effectType: 'maxLength' }) },
        { label: 'Effect: Regex Pattern', icon: 'regular_expression', checked: node.effect.effectType === 'pattern', action: () => this.updateEffectNode(node.id, { effectType: 'pattern' }) },
        { label: 'Effect: Warning', icon: 'warning_amber', checked: node.effect.effectType === 'warning', action: () => this.updateEffectNode(node.id, { effectType: 'warning' }) },
        { label: 'Effect: Custom Error', icon: 'error_outline', checked: node.effect.effectType === 'customError', action: () => this.updateEffectNode(node.id, { effectType: 'customError' }) },
        {
          label: '→ Connect Target Field',
          icon: 'gps_fixed',
          children: fields.map(f => ({
            label: f.label,
            icon: 'gps_fixed',
            action: () => this.addBlock('target', { fieldId: f.id, connectFromId: node.id }),
          })),
        }
      );
    } else if (node.kind === 'target' && node.target) {
      items.push(
        {
          label: 'Change Target Field',
          icon: 'swap_horiz',
          children: fields.map(f => ({
            label: f.label,
            checked: f.id === node.target?.fieldId,
            action: () => this.updateSelectedTargetField(f.id),
          })),
        },
        {
          label: '+ Add Incoming Effect',
          icon: 'star',
          action: () => this.addBlock('effect', { effectType: 'required', connectToId: node.id }),
        }
      );
    }

    items.push({ kind: 'separator' });

    if (node.kind !== 'target') {
      items.push({
        label: 'Start Wire from Output Port',
        icon: 'cable',
        action: () => this.wiringFromNodeId.set(node.id),
      });
    }
    const hasIn = this.doc().edges.some(e => e.toNodeId === node.id);
    const hasOut = this.doc().edges.some(e => e.fromNodeId === node.id);
    if (hasIn) {
      items.push({ label: 'Disconnect Incoming Wires', icon: 'link_off', action: () => this.disconnectNodeWires(node.id, 'in') });
    }
    if (hasOut) {
      items.push({ label: 'Disconnect Outgoing Wires', icon: 'link_off', action: () => this.disconnectNodeWires(node.id, 'out') });
    }
    if (this.wiringFromNodeId() && node.kind !== 'condition' && this.wiringFromNodeId() !== node.id) {
      items.push({
        label: 'Complete Active Wire into Input',
        icon: 'link',
        action: () => this.completeWiring(node.id, event),
      });
    }

    items.push(
      { label: 'Duplicate Block', icon: 'content_copy', action: () => this.duplicateNode(node.id) },
      {
        label: 'Inspect in Sidebar',
        icon: 'tune',
        action: () => {
          this.inspectorCollapsed.set(false);
          this.rightTab.set('inspector');
        },
      },
      {
        label: 'Disconnect All Wires',
        icon: 'link_off',
        disabled: edgeCount === 0,
        disabledReason: 'Block has no connected wires',
        action: () => this.disconnectNodeEdges(node.id),
      },
      { kind: 'separator' },
      { label: 'Delete Block', icon: 'delete_outline', shortcut: 'Del', danger: true, action: () => this.removeNode(node.id) }
    );

    this.ctxMenu.open(event, {
      title: this.nodeSummaryTitle(node),
      items,
    });
  }

  openEdgeContextMenu(event: MouseEvent, edgeId: string): void {
    event.stopPropagation();
    const edge = this.doc().edges.find(e => e.id === edgeId);
    if (!edge) return;
    this.ctxMenu.open(event, {
      title: 'Rule Connection Wire',
      items: [
        { label: 'Inspect Source Block', icon: 'west', action: () => this.focusNodeFromOutside(edge.fromNodeId) },
        { label: 'Inspect Target Block', icon: 'east', action: () => this.focusNodeFromOutside(edge.toNodeId) },
        { kind: 'separator' },
        { label: 'Disconnect Wire', icon: 'link_off', danger: true, action: () => this.removeEdge(edgeId) },
      ],
    });
  }

  openFieldContextMenu(payload: { event: MouseEvent; field: RuleFieldDef }): void {
    const { event, field } = payload;
    this.selectedFieldId.set(field.id);
    this.ctxMenu.open(event, {
      title: `${field.label} (${field.type})`,
      items: [
        {
          label: field.required ? 'Mark Optional (Not Always Required)' : 'Mark Always Required (*)',
          icon: field.required ? 'star_border' : 'star',
          action: () => this.updateField({ ...field, required: !field.required }),
        },
        {
          label: `Edit Field Properties (${field.label})`,
          icon: 'edit',
          action: () => {
            this.fieldsCollapsed.set(false);
            this.fieldPanel?.startEditField(field);
          },
        },
        {
          label: `+ Add Condition on ${field.label}`,
          icon: 'filter_alt',
          action: () => this.addBlock('condition', { fieldId: field.id }),
        },
        {
          label: `+ Add Target for ${field.label}`,
          icon: 'gps_fixed',
          action: () => this.addBlock('target', { fieldId: field.id }),
        },
        {
          label: 'Edit Value in Live Test',
          icon: 'play_circle',
          action: () => {
            this.inspectorCollapsed.set(false);
            this.rightTab.set('test');
          },
        },
        { kind: 'separator' },
        {
          label: 'Remove Field from Schema',
          icon: 'delete_outline',
          danger: true,
          disabled: this.doc().fields.length <= 1,
          disabledReason: 'Keep at least 1 field in schema',
          action: () => this.removeField(field.id),
        },
      ],
    });
  }

  private clientToStagePoint(ev: MouseEvent): { x: number; y: number } {
    const vp = this._canvasViewport?.nativeElement;
    if (!vp) return { x: 180, y: 120 };
    const rect = vp.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left - this.panX()) / this.zoom(),
      y: (ev.clientY - rect.top - this.panY()) / this.zoom(),
    };
  }

  fieldLabel(fieldId: string): string {
    return this.doc().fields.find(f => f.id === fieldId)?.label ?? fieldId;
  }

  nodeSummaryTitle(node: ValidationBlockNode): string {
    if (node.kind === 'condition') {
      return this.fieldLabel(node.condition?.fieldId ?? '');
    }
    if (node.kind === 'group') {
      const neg = node.group?.negate ? 'NOT ' : '';
      return `${neg}${node.group?.combinator ?? 'AND'} Group`;
    }
    if (node.kind === 'effect') {
      const type = node.effect?.effectType ?? 'required';
      if (type === 'setValue') return `Set Value (${node.effect?.setValue ?? ''})`;
      if (type === 'clearValue') return 'Clear Value';
      if (type === 'min' || type === 'max' || type === 'minLength' || type === 'maxLength' || type === 'pattern') {
        return `${type.toUpperCase()} (${node.effect?.setValue ?? ''})`;
      }
      if (type === 'warning') return 'Warning';
      if (type === 'customError') return 'Custom Error';
      return `Set ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    }
    return `Target: ${this.fieldLabel(node.target?.fieldId ?? '')}`;
  }

  nodeSubtitle(node: ValidationBlockNode): string {
    if (node.kind === 'condition' && node.condition) {
      const sym: Partial<Record<RuleOperator, string>> = {
        equals: '=',
        notEquals: '≠',
        gt: '>',
        gte: '≥',
        lt: '<',
        lte: '≤',
        contains: 'contains',
        notContains: '!contains',
        startsWith: 'starts',
        endsWith: 'ends',
        in: 'in',
        notIn: 'not in',
        between: 'between',
        lengthGt: 'len >',
        lengthLt: 'len <',
        matchesRegex: 'regex',
        isEmpty: 'is empty',
        isNotEmpty: 'is filled',
        isTrue: 'is true',
        isFalse: 'is false',
      };
      const opText = sym[node.condition.operator] ?? node.condition.operator;
      if (!operatorNeedsValue(node.condition.operator)) return opText;
      const rhs =
        node.condition.compareMode === 'field' && node.condition.compareFieldId
          ? `⇄ ${this.fieldLabel(node.condition.compareFieldId)}`
          : (node.condition.value || '""');
      return `${opText} ${rhs}`;
    }
    if (node.kind === 'group') {
      return node.group?.label?.trim() || 'Combine incoming conditions';
    }
    if (node.kind === 'effect') {
      const elseTag = node.effect?.elseEffectType ? ` · else ${node.effect.elseEffectType}` : '';
      return (node.effect?.message?.trim() || (node.effect?.enabled === false ? 'Rule is muted' : 'Apply UI & validation rule')) + elseTag;
    }
    return node.target?.fieldId ?? '';
  }

  nodeIcon(node: ValidationBlockNode): string {
    if (node.kind === 'condition') return 'filter_alt';
    if (node.kind === 'group') return node.group?.combinator === 'OR' ? 'alt_route' : 'join_inner';
    if (node.kind === 'effect') {
      if (node.effect?.enabled === false) return 'volume_off';
      if (node.effect?.effectType === 'disabled') return 'block';
      if (node.effect?.effectType === 'readonly') return 'lock';
      if (node.effect?.effectType === 'optional') return 'star_border';
      if (node.effect?.effectType === 'hidden') return 'visibility_off';
      if (node.effect?.effectType === 'setValue') return 'edit_note';
      if (node.effect?.effectType === 'clearValue') return 'backspace';
      if (node.effect?.effectType === 'min' || node.effect?.effectType === 'max' || node.effect?.effectType === 'minLength' || node.effect?.effectType === 'maxLength') return 'straighten';
      if (node.effect?.effectType === 'pattern') return 'code';
      if (node.effect?.effectType === 'warning') return 'warning_amber';
      if (node.effect?.effectType === 'customError') return 'error_outline';
      return 'star';
    }
    return 'gps_fixed';
  }

  private syncQuickFieldIds(fields: readonly RuleFieldDef[]): void {
    const ids = new Set(fields.map(f => f.id));
    if (!ids.has(this.quickSourceFieldId())) {
      const src = fields[0];
      if (src) this.onQuickSourceFieldChange(src.id);
      else this.quickSourceFieldId.set('');
    }
    if (!ids.has(this.quickTargetFieldId())) {
      this.quickTargetFieldId.set((fields[1] ?? fields[0])?.id ?? '');
    }
    if (!ids.has(this.quickCompareFieldId())) {
      this.quickCompareFieldId.set(this.pickOtherFieldId(this.quickSourceFieldId()));
    }
  }

  private flashCopyNote(msg: string): void {
    this.copyNote.set(msg);
    if (this.copyNoteTimer !== undefined) clearTimeout(this.copyNoteTimer);
    this.copyNoteTimer = setTimeout(() => {
      this.copyNoteTimer = undefined;
      this.copyNote.set('');
    }, 2200);
  }

  private scheduleResetSuppressPortClick(): void {
    this.suppressNextPortClick = true;
    if (this.suppressPortClickTimer !== undefined) clearTimeout(this.suppressPortClickTimer);
    this.suppressPortClickTimer = setTimeout(() => {
      this.suppressPortClickTimer = undefined;
      this.suppressNextPortClick = false;
    }, 0);
  }

  private handleWindowPointerMove(ev: PointerEvent): void {
    if (this.resizeState) {
      const dx = ev.clientX - this.resizeState.startX;
      const signed = this.resizeState.side === 'left' ? dx : -dx;
      this.setPanelWidth(this.resizeState.side, this.resizeState.origWidth + signed);
      return;
    }
    if (this.activePointers.has(ev.pointerId)) {
      this.activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (this.pinchState && this.activePointers.size >= 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const nextZoom = clampCanvasZoom((this.pinchState.startZoom * dist) / this.pinchState.startDist, 0.25, 2);
        this.zoom.set(nextZoom);
        return;
      }
    }
    const z = this.zoom();
    if (this.dragNodeState) {
      const dx = (ev.clientX - this.dragNodeState.startX) / z;
      const dy = (ev.clientY - this.dragNodeState.startY) / z;
      const snapDx = Math.round(dx / 10) * 10;
      const snapDy = Math.round(dy / 10) * 10;
      if (snapDx !== 0 || snapDy !== 0) {
        this.dragNodeState.moved = true;
      }
      const positions = this.dragNodeState.origPositions;
      this.doc.update(cur => ({
        ...cur,
        nodes: cur.nodes.map(n => {
          const orig = positions.get(n.id);
          if (!orig) return n;
          return {
            ...n,
            x: Math.max(10, orig.x + snapDx),
            y: Math.max(10, orig.y + snapDy),
          };
        }),
      }));
    } else if (this.panCanvasState) {
      const dx = ev.clientX - this.panCanvasState.startX;
      const dy = ev.clientY - this.panCanvasState.startY;
      this.panX.set(Math.round(this.panCanvasState.origPanX + dx));
      this.panY.set(Math.round(this.panCanvasState.origPanY + dy));
    } else if (this.wireDragState && this._canvasViewport?.nativeElement) {
      if (!this.wireDragState.dragged && Math.hypot(ev.clientX - this.wireDragState.startX, ev.clientY - this.wireDragState.startY) > 8) {
        this.wireDragState.dragged = true;
        this.wiringFromNodeId.set(this.wireDragState.fromNodeId);
      }
      if (this.wireDragState.dragged) {
        const rect = this._canvasViewport.nativeElement.getBoundingClientRect();
        this.pointerPos.set({
          x: (ev.clientX - rect.left - this.panX()) / z,
          y: (ev.clientY - rect.top - this.panY()) / z,
        });
      }
    } else if (this.wiringFromNodeId() && this._canvasViewport?.nativeElement) {
      const rect = this._canvasViewport.nativeElement.getBoundingClientRect();
      this.pointerPos.set({
        x: (ev.clientX - rect.left - this.panX()) / z,
        y: (ev.clientY - rect.top - this.panY()) / z,
      });
    }
  }

  private handleWindowPointerUp(ev?: PointerEvent): void {
    if (ev) {
      this.activePointers.delete(ev.pointerId);
      if (this.activePointers.size < 2) {
        this.pinchState = null;
      }
    } else {
      this.activePointers.clear();
      this.pinchState = null;
    }
    this.resizeState = null;
    if (this.dragNodeState) {
      if (this.dragNodeState.moved) {
        this.history.push(this.dragNodeState.origDoc);
        this.recordRecentChange(this.dragNodeState.origDoc, this.doc());
        this.syncHistoryFlags();
      }
      this.dragNodeState = null;
      this.persistDoc(this.doc());
    }
    if (this.wireDragState) {
      const drag = this.wireDragState;
      this.wireDragState = null;
      if (drag.dragged && ev && this._canvasViewport?.nativeElement) {
        const rect = this._canvasViewport.nativeElement.getBoundingClientRect();
        const inside =
          ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
        this.wiringFromNodeId.set(null);
        this.scheduleResetSuppressPortClick();
        if (inside) {
          this.openDropWireMenu(drag.fromNodeId, ev, this.clientToStagePoint(ev));
        }
      }
    }
    this.panCanvasState = null;
  }

  private commitDoc(next: ValidationRuleDocument): void {
    const current = this.cloneDoc(this.doc());
    this.history.push(current);
    this.recordRecentChange(current, next);
    this.doc.set(next);
    this.syncHistoryFlags();
    this.persistDoc(next);
  }

  private recordRecentChange(before: ValidationRuleDocument, after: ValidationRuleDocument): void {
    const entries = this.recentChanges();
    this.recentChanges.set([
      { id: `change-${Date.now()}-${entries.length}`, label: this.describeChange(before, after), snapshot: this.cloneDoc(before), time: Date.now() },
      ...entries,
    ].slice(0, 20));
  }

  private describeChange(before: ValidationRuleDocument, after: ValidationRuleDocument): string {
    if (before.name !== after.name) return `Renamed rule set to “${after.name}”`;
    if (before.fields.length !== after.fields.length) return `Changed schema fields (${before.fields.length} → ${after.fields.length})`;
    if (before.nodes.length !== after.nodes.length) return `Changed rule blocks (${before.nodes.length} → ${after.nodes.length})`;
    if (before.edges.length !== after.edges.length) return `Changed rule connections (${before.edges.length} → ${after.edges.length})`;
    if ((before.scenarios?.length ?? 0) !== (after.scenarios?.length ?? 0)) return `Changed saved test cases (${before.scenarios?.length ?? 0} → ${after.scenarios?.length ?? 0})`;
    const oldById = new Map(before.nodes.map(node => [node.id, node]));
    const changed = after.nodes.find(node => JSON.stringify(oldById.get(node.id)) !== JSON.stringify(node));
    if (changed) return `Edited ${changed.kind}${changed.effect?.effectType ? ` · ${changed.effect.effectType}` : changed.condition?.fieldId ? ` · ${changed.condition.fieldId}` : ''}`;
    return 'Updated test values or rule settings';
  }

  private syncHistoryFlags(): void {
    this.canUndo.set(this.history.canUndo);
    this.canRedo.set(this.history.canRedo);
  }

  private persistDoc(d: ValidationRuleDocument): void {
    saveToolDraft('validation-rules', serializeValidationDoc(d));
    this.saveStatus.set('Saved locally just now');
    if (this.saveStatusTimer !== undefined) clearTimeout(this.saveStatusTimer);
    this.saveStatusTimer = setTimeout(() => {
      this.saveStatusTimer = undefined;
      this.saveStatus.set('Draft autosaves locally');
    }, 2600);
  }

  private syncSeqFromDoc(d: ValidationRuleDocument): void {
    let maxNum = this.seq;
    const scan = (id: string) => {
      const m = /(\d+)$/.exec(id);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    };
    d.nodes.forEach(n => scan(n.id));
    d.edges.forEach(e => scan(e.id));
    d.scenarios?.forEach(s => scan(s.id));
    this.seq = maxNum;
  }

  private nextUniqueId(prefix: 'vr' | 've' | 'sc' | 'rv' = 'vr'): string {
    const cur = this.doc();
    const used = new Set<string>([
      ...cur.nodes.map(n => n.id),
      ...cur.edges.map(e => e.id),
      ...(cur.scenarios ?? []).map(s => s.id),
      ...(cur.savedVersions ?? []).map(version => version.id),
    ]);
    let candidate = `${prefix}_${++this.seq}`;
    while (used.has(candidate)) {
      candidate = `${prefix}_${++this.seq}`;
    }
    return candidate;
  }

  private cloneDoc(d: ValidationRuleDocument): ValidationRuleDocument {
    return JSON.parse(JSON.stringify(d)) as ValidationRuleDocument;
  }
}
