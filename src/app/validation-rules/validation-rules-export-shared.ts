import { ValidationRuleDocument } from './validation-rules.util';

export interface CompiledAstNode {
  kind: 'condition' | 'group' | 'unwired';
  fieldId?: string;
  operator?: string;
  value?: string;
  compareMode?: 'constant' | 'field';
  compareFieldId?: string;
  combinator?: 'AND' | 'OR';
  negate?: boolean;
  children?: CompiledAstNode[];
}

export function buildConditionAst(
  nodeId: string,
  doc: ValidationRuleDocument,
  visited = new Set<string>()
): CompiledAstNode {
  if (visited.has(nodeId)) return { kind: 'unwired' };
  const nextVisited = new Set(visited);
  nextVisited.add(nodeId);

  const node = doc.nodes.find(n => n.id === nodeId);
  if (!node) return { kind: 'unwired' };
  if (node.kind === 'condition' && node.condition) {
    return {
      kind: 'condition',
      fieldId: node.condition.fieldId,
      operator: node.condition.operator,
      value: node.condition.value,
      ...(node.condition.compareMode === 'field' && node.condition.compareFieldId
        ? { compareMode: 'field' as const, compareFieldId: node.condition.compareFieldId }
        : {}),
    };
  }

  const parents = doc.edges.filter(e => e.toNodeId === nodeId).map(e => e.fromNodeId);
  const children = parents.map(pid => buildConditionAst(pid, doc, nextVisited));

  if (node.kind === 'group' && node.group) {
    return {
      kind: 'group',
      combinator: node.group.combinator,
      negate: Boolean(node.group.negate),
      children,
    };
  }

  if (children.length === 1) return children[0];
  return {
    kind: 'group',
    combinator: 'OR',
    negate: false,
    children,
  };
}
