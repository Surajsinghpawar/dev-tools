export const REPO_URL = 'https://github.com/Surajsinghpawar/dev-tools';
export const REPO_ISSUES_NEW_URL = `${REPO_URL}/issues/new`;

/** Builds a pre-filled GitHub issue URL with app version and active tool route (never includes user data). */
export function buildFeedbackIssueUrl(version: string, activeRoute: string, kind: 'bug' | 'feature' = 'bug'): string {
  const title = kind === 'bug'
    ? `[Bug] Tool: /${activeRoute || 'tools'} (v${version})`
    : `[Feature Request] Dev Tools v${version}`;
  const body = [
    `**App Version:** v${version}`,
    `**Route:** /${activeRoute || 'tools'}`,
    '',
    '### Description',
    'Describe what happened or what you would like added:',
    '',
    '*(No personal or input data was attached automatically.)*',
  ].join('\n');
  const params = new URLSearchParams({ title, body });
  return `${REPO_ISSUES_NEW_URL}?${params.toString()}`;
}
