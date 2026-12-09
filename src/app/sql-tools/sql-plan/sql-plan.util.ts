export interface SqlPlanOperator {
  nodeId: string;
  physicalOp: string;
  logicalOp: string;
  estimatedCost: number;
  subtreeCost: number;
  estimatedRows: number;
  costPercent: number;
  objectName: string;
  warning: string;
  depth: number;
}

export interface SqlPlanMissingIndex {
  table: string;
  impact: string;
  equalityCols: string[];
  inequalityCols: string[];
  includeCols: string[];
  createSql: string;
}

export interface SqlPlanSummary {
  statementText: string;
  statementCost: number;
  operators: SqlPlanOperator[];
  missingIndexes: SqlPlanMissingIndex[];
  warnings: string[];
}

export const SAMPLE_SQLPLAN_XML = `<?xml version="1.0" encoding="utf-16"?>
<ShowPlanXML xmlns="http://schemas.microsoft.com/sqlserver/2004/07/showplan" Version="1.539" Build="16.0.1000.6">
  <BatchSequence>
    <Batch>
      <Statements>
        <StmtSimple StatementText="SELECT o.OrderId, o.TotalAmount FROM dbo.Orders o WHERE o.CustomerEmail = @email" StatementSubTreeCost="1.425">
          <QueryPlan>
            <MissingIndexes>
              <MissingIndexGroup Impact="94.2">
                <MissingIndex Database="[Shop]" Schema="[dbo]" Table="[Orders]">
                  <ColumnGroup Usage="EQUALITY">
                    <Column Name="[CustomerEmail]" />
                  </ColumnGroup>
                  <ColumnGroup Usage="INCLUDE">
                    <Column Name="[OrderId]" />
                    <Column Name="[TotalAmount]" />
                  </ColumnGroup>
                </MissingIndex>
              </MissingIndexGroup>
            </MissingIndexes>
            <RelOp NodeId="0" PhysicalOp="Nested Loops" LogicalOp="Inner Join" EstimateRows="42" EstimatedTotalSubtreeCost="1.425" EstimateIO="0" EstimateCPU="0.002">
              <NestedLoops>
                <RelOp NodeId="1" PhysicalOp="Table Scan" LogicalOp="Table Scan" EstimateRows="42" EstimatedTotalSubtreeCost="1.18" EstimateIO="1.10" EstimateCPU="0.08">
                  <Warnings NoJoinPredicate="true" />
                  <TableScan>
                    <Object Database="[Shop]" Schema="[dbo]" Table="[Orders]" />
                  </TableScan>
                </RelOp>
                <RelOp NodeId="2" PhysicalOp="Key Lookup" LogicalOp="Key Lookup" EstimateRows="1" EstimatedTotalSubtreeCost="0.243" EstimateIO="0.20" EstimateCPU="0.043">
                  <IndexScan Lookup="true">
                    <Object Schema="[dbo]" Table="[Orders]" Index="[PK_Orders]" />
                  </IndexScan>
                </RelOp>
              </NestedLoops>
            </RelOp>
          </QueryPlan>
        </StmtSimple>
      </Statements>
    </Batch>
  </BatchSequence>
</ShowPlanXML>`;

export function parseSqlExecutionPlanXml(xml: string): SqlPlanSummary {
  const trimmed = xml.trim();
  if (!trimmed) throw new Error('Paste a SQL Server .sqlplan XML document.');
  if (typeof DOMParser === 'undefined') {
    throw new Error('XML parser is not available in this environment.');
  }
  const doc = new DOMParser().parseFromString(trimmed, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Invalid XML inside .sqlplan input.');
  }

  const stmtEl = doc.getElementsByTagName('StmtSimple')[0] ?? doc.getElementsByTagName('StmtCond')[0];
  const statementText = stmtEl?.getAttribute('StatementText')?.trim() || 'Query Plan';
  const statementCost = Number(stmtEl?.getAttribute('StatementSubTreeCost') ?? 0) || 0;

  const operators: SqlPlanOperator[] = [];
  const warnings: string[] = [];

  const relOps = doc.getElementsByTagName('RelOp');
  for (let i = 0; i < relOps.length; i++) {
    const el = relOps[i];
    const physicalOp = el.getAttribute('PhysicalOp') || 'Operator';
    const logicalOp = el.getAttribute('LogicalOp') || physicalOp;
    const nodeId = el.getAttribute('NodeId') || String(i);
    const subtreeCost = Number(el.getAttribute('EstimatedTotalSubtreeCost') ?? 0) || 0;
    const io = Number(el.getAttribute('EstimateIO') ?? 0) || 0;
    const cpu = Number(el.getAttribute('EstimateCPU') ?? 0) || 0;
    const estimatedCost = Number((io + cpu).toFixed(4));
    const estimatedRows = Number(el.getAttribute('EstimateRows') ?? 0) || 0;

    let depth = 0;
    let p: Node | null = el.parentNode;
    while (p) {
      if ((p as Element).tagName === 'RelOp') depth++;
      p = p.parentNode;
    }

    const objEl = el.getElementsByTagName('Object')[0];
    const objectName = objEl
      ? [objEl.getAttribute('Schema'), objEl.getAttribute('Table'), objEl.getAttribute('Index')].filter(Boolean).join('.')
      : '';

    const warnEl = el.getElementsByTagName('Warnings')[0];
    let warning = '';
    if (warnEl) {
      warning = Array.from(warnEl.attributes).map(a => `${a.name}=${a.value}`).join(', ') || 'Plan warning';
    } else if (/Table Scan/i.test(physicalOp)) {
      warning = 'Full Table Scan';
    } else if (/Key Lookup/i.test(physicalOp)) {
      warning = 'Bookmark / Key Lookup (consider INCLUDE columns)';
    }

    if (warning) warnings.push(`Node ${nodeId} (${physicalOp}): ${warning}`);

    const denom = statementCost > 0 ? statementCost : 1;
    operators.push({
      nodeId,
      physicalOp,
      logicalOp,
      estimatedCost,
      subtreeCost,
      estimatedRows,
      costPercent: Number(Math.min(100, (estimatedCost / denom) * 100).toFixed(1)),
      objectName,
      warning,
      depth,
    });
  }

  const missingIndexes: SqlPlanMissingIndex[] = [];
  const groups = doc.getElementsByTagName('MissingIndexGroup');
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const impact = g.getAttribute('Impact') || '0';
    const mi = g.getElementsByTagName('MissingIndex')[0];
    if (!mi) continue;
    const tbl = [mi.getAttribute('Schema'), mi.getAttribute('Table')].filter(Boolean).join('.') || '[Table]';
    const equalityCols: string[] = [];
    const inequalityCols: string[] = [];
    const includeCols: string[] = [];
    const colGroups = mi.getElementsByTagName('ColumnGroup');
    for (let j = 0; j < colGroups.length; j++) {
      const usage = (colGroups[j].getAttribute('Usage') || '').toUpperCase();
      const cols = Array.from(colGroups[j].getElementsByTagName('Column')).map(c => c.getAttribute('Name') || '').filter(Boolean);
      if (usage === 'EQUALITY') equalityCols.push(...cols);
      else if (usage === 'INEQUALITY') inequalityCols.push(...cols);
      else if (usage === 'INCLUDE') includeCols.push(...cols);
    }
    const keyCols = [...equalityCols, ...inequalityCols];
    const includeClause = includeCols.length ? ` INCLUDE (${includeCols.join(', ')})` : '';
    const createSql = `CREATE NONCLUSTERED INDEX [IX_${tbl.replace(/[\[\].]/g, '')}_Missing] ON ${tbl} (${keyCols.join(', ')})${includeClause};`;
    missingIndexes.push({ table: tbl, impact, equalityCols, inequalityCols, includeCols, createSql });
  }

  return { statementText, statementCost, operators, missingIndexes, warnings };
}
