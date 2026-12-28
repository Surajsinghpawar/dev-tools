import {
  parseValidationDoc,
  RuleEffectKind,
  RuleFieldDef,
  RuleOperator,
  ValidationRuleDocument,
} from './validation-rules.util';


/** Imports either a full ValidationRuleDocument JSON, Postgres/SQL SP graph payload (`blocks` + `edges`), or compiled DB rows (`rules`). */
export function importRulesFromDbOrJson(raw: string): { ok: boolean; doc?: ValidationRuleDocument; error?: string } {
  try {
    const parsed = JSON.parse(raw.trim());

    const reconstructFromGraphEnvelope = (env: Record<string, unknown>): ValidationRuleDocument | null => {
      const blocks = Array.isArray(env['blocks']) ? (env['blocks'] as Array<Record<string, unknown>>) : null;
      const edgesRaw = Array.isArray(env['edges']) ? (env['edges'] as Array<Record<string, unknown>>) : null;
      if (!blocks || !edgesRaw) return null;

      let fields: RuleFieldDef[] = [];
      const rawFields = env['schema_fields_json'];
      if (typeof rawFields === 'string') {
        try { fields = JSON.parse(rawFields) as RuleFieldDef[]; } catch { /* ignore */ }
      } else if (Array.isArray(rawFields)) {
        fields = rawFields as RuleFieldDef[];
      }

      if (fields.length === 0) {
        const seenIds = new Set<string>();
        for (const b of blocks) {
          for (const key of ['fieldId', 'field_id', 'compareFieldId', 'compare_field_id']) {
            const v = b[key];
            if (typeof v === 'string' && v.trim()) seenIds.add(v.trim());
          }
        }
        fields = Array.from(seenIds).map(id => ({
          id,
          name: id,
          label: id.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, s => s.toUpperCase()),
          type: 'string',
          defaultValue: '',
        }));
      }

      let scenarios = undefined;
      const rawScenarios = env['scenarios_json'];
      if (typeof rawScenarios === 'string') {
        try { scenarios = JSON.parse(rawScenarios); } catch { /* ignore */ }
      } else if (Array.isArray(rawScenarios)) {
        scenarios = rawScenarios;
      }

      const nodes = blocks.map((b, idx) => {
        const kind = String(b['kind'] ?? b['block_kind'] ?? 'condition') as ValidationRuleDocument['nodes'][number]['kind'];
        const baseNode: ValidationRuleDocument['nodes'][number] = {
          id: String(b['id'] ?? b['block_id'] ?? `b_${idx + 1}`),
          kind,
          x: Number(b['x'] ?? b['pos_x'] ?? 20 + (idx % 4) * 248),
          y: Number(b['y'] ?? b['pos_y'] ?? 20 + Math.floor(idx / 4) * 138),
        };
        if (kind === 'condition') {
          const cmpField = b['compareFieldId'] ?? b['compare_field_id'];
          const cmpMode = b['compareMode'] ?? b['compare_mode'];
          baseNode.condition = {
            fieldId: String(b['fieldId'] ?? b['field_id'] ?? fields[0]?.id ?? ''),
            operator: String(b['operator'] ?? 'equals') as RuleOperator,
            value: String(b['value'] ?? b['compare_value'] ?? ''),
            ...(cmpMode === 'field' && cmpField
              ? { compareMode: 'field' as const, compareFieldId: String(cmpField) }
              : {}),
          };
        } else if (kind === 'group') {
          baseNode.group = {
            combinator: (b['combinator'] === 'OR' ? 'OR' : 'AND'),
            negate: Boolean(b['negate'] ?? b['negate_flag']),
            ...(b['label'] ? { label: String(b['label']) } : {}),
          };
        } else if (kind === 'effect') {
          const effVal = b['setValue'] ?? b['effect_value'];
          const elseType = b['elseEffectType'] ?? b['else_effect_type'];
          const elseVal = b['elseSetValue'] ?? b['else_effect_value'];
          const elseMsg = b['elseMessage'] ?? b['else_effect_message'];
          baseNode.effect = {
            effectType: String(b['effectType'] ?? b['effect_type'] ?? 'required') as RuleEffectKind,
            ...(effVal !== undefined && effVal !== null ? { setValue: String(effVal) } : {}),
            ...(b['message'] ?? b['effect_message'] ? { message: String(b['message'] ?? b['effect_message']) } : {}),
            enabled: b['enabled'] !== false && b['is_enabled'] !== false,
            priority: Number(b['priority'] ?? 100),
            ...(b['onlyIfEmpty'] ?? b['only_if_empty'] ? { onlyIfEmpty: Boolean(b['onlyIfEmpty'] ?? b['only_if_empty']) } : {}),
            ...(b['resetOnFalse'] ?? b['reset_on_false'] ? { resetOnFalse: Boolean(b['resetOnFalse'] ?? b['reset_on_false']) } : {}),
            ...(elseType ? { elseEffectType: String(elseType) as RuleEffectKind } : {}),
            ...(elseVal !== undefined && elseVal !== null ? { elseSetValue: String(elseVal) } : {}),
            ...(elseMsg ? { elseMessage: String(elseMsg) } : {}),
          };
        } else {
          baseNode.target = { fieldId: String(b['fieldId'] ?? b['field_id'] ?? fields[0]?.id ?? '') };
        }
        return baseNode;
      });

      const edges = edgesRaw.map((e, idx) => ({
        id: String(e['id'] ?? e['edge_id'] ?? `e_${idx + 1}`),
        fromNodeId: String(e['fromNodeId'] ?? e['from_block_id'] ?? ''),
        toNodeId: String(e['toNodeId'] ?? e['to_block_id'] ?? ''),
      }));

      return parseValidationDoc(
        JSON.stringify({
          version: 1,
          name: String(env['name'] ?? env['ruleSetName'] ?? 'Imported DB Rules'),
          fields,
          nodes,
          edges,
          testValues: {},
          ...(Array.isArray(scenarios) ? { scenarios } : {}),
        })
      );
    };

    // 1. Standard ValidationRuleDocument, DB Graph envelope, or envelope containing schema_json
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      if (typeof parsed.schema_json === 'string') {
        try {
          const inner = parseValidationDoc(parsed.schema_json);
          if (inner) return { ok: true, doc: inner };
        } catch {
          // continue checking other envelopes
        }
      }
      if (Array.isArray(parsed.blocks) && Array.isArray(parsed.edges)) {
        const graphDoc = reconstructFromGraphEnvelope(parsed as Record<string, unknown>);
        if (graphDoc) return { ok: true, doc: graphDoc };
      }
      if (Array.isArray(parsed.fields) && Array.isArray(parsed.nodes)) {
        const direct = parseValidationDoc(JSON.stringify(parsed));
        if (direct) return { ok: true, doc: direct };
      }

      // 2. Stored Procedure multi-row JSON ({ rules: [...] } or { ruleSetName, rules: [...] })
      const rows = Array.isArray(parsed.rules) ? parsed.rules : Array.isArray(parsed.data) ? parsed.data : null;
      if (rows && rows.length > 0) {
        return reconstructDocFromDbRows(rows, String(parsed.ruleSetName || parsed.name || 'Imported DB Rules'));
      }
    }
    if (Array.isArray(parsed) && parsed.length > 0) {
      const first = parsed[0] as Record<string, unknown>;
      if (first && typeof first === 'object' && Array.isArray(first['blocks']) && Array.isArray(first['edges'])) {
        const graphDoc = reconstructFromGraphEnvelope(first);
        if (graphDoc) return { ok: true, doc: graphDoc };
      }
      return reconstructDocFromDbRows(parsed, 'Imported DB Rules');
    }
    return { ok: false, error: 'JSON is neither a valid ValidationRuleDocument nor DB rule rows.' };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Invalid JSON.' };
  }
}

function reconstructDocFromDbRows(
  rows: Array<Record<string, unknown>>,
  ruleSetName: string
): { ok: boolean; doc?: ValidationRuleDocument; error?: string } {
  const fieldIds = new Set<string>();
  const nodes: ValidationRuleDocument['nodes'] = [];
  const edges: ValidationRuleDocument['edges'] = [];
  let idx = 1;

  for (const row of rows) {
    const condField = String(row['condition_field'] ?? row['sourceFieldId'] ?? row['driving_field'] ?? '');
    const tgtField = String(row['target_field'] ?? row['targetFieldId'] ?? '');
    if (!condField || !tgtField) continue;

    fieldIds.add(condField);
    fieldIds.add(tgtField);
    const compareField = row['compare_field_id'] ? String(row['compare_field_id']) : undefined;
    const compareMode = row['compare_mode'] === 'field' || compareField ? 'field' : undefined;
    if (compareField) fieldIds.add(compareField);

    const y = 20 + (idx - 1) * 138;
    const cid = `db_c_${idx}`;
    const eid = `db_e_${idx}`;
    const tid = `db_t_${idx}`;

    nodes.push({
      id: cid,
      kind: 'condition',
      x: 20,
      y,
      condition: {
        fieldId: condField,
        operator: (String(row['operator'] ?? 'equals') as RuleOperator),
        value: String(row['compare_value'] ?? row['value'] ?? ''),
        ...(compareMode && compareField ? { compareMode: 'field' as const, compareFieldId: compareField } : {}),
      },
    });
    nodes.push({
      id: eid,
      kind: 'effect',
      x: 516,
      y,
      effect: {
        effectType: (String(row['effect_type'] ?? row['effectType'] ?? 'required') as RuleEffectKind),
        ...(row['effect_value'] !== undefined && row['effect_value'] !== null ? { setValue: String(row['effect_value']) } : {}),
        message: String(row['message'] ?? row['effect_message'] ?? ''),
        enabled: row['enabled'] !== false && row['is_enabled'] !== false && row['is_active'] !== false,
        priority: Number(row['priority'] ?? 100),
        ...(row['only_if_empty'] !== undefined ? { onlyIfEmpty: Boolean(row['only_if_empty']) } : {}),
        ...(row['reset_on_false'] !== undefined ? { resetOnFalse: Boolean(row['reset_on_false']) } : {}),
        ...(row['else_effect_type'] ? { elseEffectType: String(row['else_effect_type']) as RuleEffectKind } : {}),
        ...(row['else_effect_value'] !== undefined && row['else_effect_value'] !== null ? { elseSetValue: String(row['else_effect_value']) } : {}),
        ...(row['else_effect_message'] ? { elseMessage: String(row['else_effect_message']) } : {}),
      },
    });
    nodes.push({
      id: tid,
      kind: 'target',
      x: 764,
      y,
      target: { fieldId: tgtField },
    });

    edges.push({ id: `db_ed1_${idx}`, fromNodeId: cid, toNodeId: eid });
    edges.push({ id: `db_ed2_${idx}`, fromNodeId: eid, toNodeId: tid });
    idx++;
  }

  if (nodes.length === 0) {
    return { ok: false, error: 'DB rows did not contain condition_field / target_field pairs.' };
  }

  const fields: RuleFieldDef[] = Array.from(fieldIds).map(fid => ({
    id: fid,
    name: fid,
    label: fid.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, s => s.toUpperCase()),
    type: 'string',
    defaultValue: '',
  }));

  const testValues: Record<string, unknown> = {};
  for (const f of fields) testValues[f.id] = '';

  return {
    ok: true,
    doc: { version: 1, name: ruleSetName, fields, nodes, edges, testValues },
  };
}

