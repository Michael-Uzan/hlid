import { MD_TEXT } from '../consts/markdown';
import type { Evidence, Observation } from '../types/report';
import { codeRef, fencedBlock } from './markdownUtils';

const renderEvidence = (e: Evidence): string =>
  e.excerpt ? `- ${codeRef(e)}\n\n${fencedBlock(e.excerpt)}` : `- ${codeRef(e)}`;

const renderObservation = (o: Observation): string => {
  const meta = `**Category:** ${o.category} · **Confidence:** ${o.confidence} · **Supported by:** ${o.supportingCallIds.join(', ')}`;
  const evidence = o.evidence.map(renderEvidence).join('\n');

  return [
    `### ${o.id} · ${o.title}`,
    meta,
    o.summary,
    `**Impact and context:** ${o.impactAndContext}`,
    `**Evidence**\n\n${evidence}`,
  ].join('\n\n');
};

export function renderObservations(observations: Observation[]): string {
  if (observations.length === 0) {
    return `_${MD_TEXT.noObservations}_\n`;
  }

  return `${observations.map(renderObservation).join('\n\n')}\n`;
}
