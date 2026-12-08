import { MD_HEADING, MD_SECTION_TITLE, MD_TEXT } from '../consts/markdown';
import type { AttackSurface, GroundedClaim } from '../types/report';
import { codeRef } from './markdownUtils';

const renderClaim = (claim: GroundedClaim): string => {
  const refs = claim.evidence.map(codeRef).join(', ');

  return `- ${claim.claim} — ${refs} _(read by ${claim.supportingCallIds.join(', ')})_`;
};

const renderClaims = (title: string, claims: GroundedClaim[]): string => {
  const body = claims.length > 0 ? claims.map(renderClaim).join('\n') : `- _${MD_TEXT.noClaims}_`;

  return `**${title}**\n\n${body}\n`;
};

export function renderAttackSurface(surface: AttackSurface | null): string {
  if (!surface) {
    return `_${MD_TEXT.noAttackSurface}_\n`;
  }
  const { projectOverview: overview } = surface;
  const sections = [
    `${MD_HEADING.projectOverview}\n`,
    renderClaims(MD_SECTION_TITLE.languages, overview.languages),
    renderClaims(MD_SECTION_TITLE.frameworksAndRuntimes, overview.frameworksAndRuntimes),
    renderClaims(MD_SECTION_TITLE.howItRuns, overview.howItRuns),
    `${MD_HEADING.surface}\n`,
    renderClaims(MD_SECTION_TITLE.entryPoints, surface.entryPoints),
    renderClaims(MD_SECTION_TITLE.trustBoundaries, surface.trustBoundaries),
    renderClaims(MD_SECTION_TITLE.secretsAndConfig, surface.secretsAndConfig),
    renderClaims(MD_SECTION_TITLE.dependencies, surface.dependencies),
  ];

  return sections.join('\n');
}
