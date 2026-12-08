import path from 'node:path';
import { MD_HEADING, MD_TEXT } from '../consts/markdown';
import { STOP_REASON } from '../consts/stopReasons';
import type { Report } from '../types/report';
import { bulletList, tableRows } from './markdownUtils';
import { renderAttackSurface } from './renderAttackSurface';
import { renderObservations } from './renderObservations';

const renderSummary = (report: Report): string => {
  const meta = report.stopMetadata;
  const completed = meta.stoppedReason === STOP_REASON.completed;
  const status = completed ? MD_TEXT.completed : `${MD_TEXT.stoppedEarly} (${meta.stoppedReason})`;
  const cost = meta.costKnown ? `$${meta.costUsd.toFixed(4)}` : MD_TEXT.costUnknown;

  return tableRows([
    ['Status', status],
    ['Model', `${meta.provider} / ${meta.model}`],
    ['Steps', String(meta.stepsExecuted)],
    ['Cost', cost],
    ['Duration', `${(meta.durationMs / 1000).toFixed(1)}s`],
    ['Generated', report.generatedAt],
  ]);
};

// A view of report.json, nothing more: every value here comes from the validated Report.
export function renderMarkdown(report: Report): string {
  const meta = report.stopMetadata;
  const sections = [
    `${MD_TEXT.titlePrefix} ${path.basename(report.workspace)}`,
    renderSummary(report),
    MD_TEXT.traceNote,
    MD_HEADING.attackSurface,
    renderAttackSurface(report.attackSurface),
    `${MD_HEADING.observations} (${report.observations.length})`,
    renderObservations(report.observations),
    MD_HEADING.checked,
    bulletList(report.checkedAreas, MD_TEXT.noCheckedAreas),
    MD_HEADING.runRecord,
    `**Stop:** ${meta.stoppedReason}: ${meta.stopDetail}`,
    bulletList(meta.failures, MD_TEXT.noFailures),
  ];

  return `${sections.map((s) => s.trimEnd()).join('\n\n')}\n`;
}
