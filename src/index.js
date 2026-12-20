import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import Resolver from '@forge/resolver';

const resolver = new Resolver();
const ASSESSMENT_PREFIX = 'assessment:v1:';

function currentIssueKey(request) {
  const issueKey = request.context?.extension?.issue?.key;
  if (typeof issueKey !== 'string' || !/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
    throw new Error('Open this panel from a Jira issue to load its assessment.');
  }
  return issueKey;
}

function plainTextFromAdf(value) {
  if (typeof value === 'string') {
    return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  if (!value || typeof value !== 'object') return '';
  if (value.type === 'text' && typeof value.text === 'string') return value.text;
  if (!Array.isArray(value.content)) return '';
  return value.content.map(plainTextFromAdf).filter(Boolean).join(' ');
}

function normalizeAssessment(input = {}) {
  const intent = typeof input.intent === 'string' ? input.intent.trim().slice(0, 2000) : '';
  const requirements = Array.isArray(input.requirements)
    ? input.requirements
      .filter((item) => item && typeof item.text === 'string')
      .slice(0, 50)
      .map((item) => ({ text: item.text.trim().slice(0, 500) }))
      .filter((item) => item.text)
    : [];
  const evidence = Array.isArray(input.evidence)
    ? input.evidence
      .filter((item) => item && Number.isInteger(item.requirementIndex) &&
        typeof item.sourceUrl === 'string')
      .slice(0, 100)
      .map((item) => ({
        requirementIndex: item.requirementIndex,
        sourceUrl: item.sourceUrl.trim().slice(0, 2048),
        note: typeof item.note === 'string' ? item.note.trim().slice(0, 500) : ''
      }))
      .filter((item) => item.sourceUrl)
    : [];
  const decisions = Array.isArray(input.decisions)
    ? input.decisions
      .filter((item) => typeof item === 'string')
      .slice(0, 50)
      .map((item) => item.trim().slice(0, 500))
      .filter(Boolean)
    : [];

  if (evidence.some((item) => item.requirementIndex < 0 ||
      item.requirementIndex >= requirements.length ||
      !/^https?:\/\//i.test(item.sourceUrl))) {
    throw new Error('Evidence must reference an existing requirement and use an HTTP(S) URL.');
  }

  return {
    schemaVersion: 1,
    intent,
    requirements,
    evidence,
    decisions,
    updatedAt: new Date().toISOString()
  };
}

resolver.define('loadContext', async (request) => {
  const issueKey = currentIssueKey(request);
  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,labels`
  );
  if (!response.ok) {
    throw new Error(`Jira issue lookup failed with HTTP ${response.status}.`);
  }

  const issue = await response.json();
  const assessment = await kvs.get(`${ASSESSMENT_PREFIX}${issueKey}`);
  const pageIds = Array.isArray(request.payload?.confluencePageIds)
    ? request.payload.confluencePageIds
      .filter((id) => typeof id === 'string' && /^\d+$/.test(id.trim()))
      .slice(0, 10)
      .map((id) => id.trim())
    : [];
  const confluencePages = [];
  for (const pageId of pageIds) {
    try {
      const pageResponse = await api.asUser().requestConfluence(
        route`/wiki/api/v2/pages/${pageId}?body-format=storage`
      );
      if (!pageResponse.ok) {
        confluencePages.push({
          id: pageId,
          status: 'unavailable',
          reason: `HTTP ${pageResponse.status}`
        });
        continue;
      }
      const page = await pageResponse.json();
      confluencePages.push({
        id: pageId,
        status: 'available',
        title: page.title ?? `Confluence page ${pageId}`,
        excerpt: plainTextFromAdf(page.body?.storage?.value).slice(0, 1200)
      });
    } catch (error) {
      confluencePages.push({
        id: pageId,
        status: 'unavailable',
        reason: error instanceof Error ? error.message : 'Confluence context unavailable'
      });
    }
  }
  return {
    issue: {
      key: issue.key,
      summary: issue.fields?.summary ?? '',
      description: plainTextFromAdf(issue.fields?.description),
      status: issue.fields?.status?.name ?? 'Unknown',
      labels: issue.fields?.labels ?? []
    },
    assessment: assessment ?? null,
    confluencePages
  };
});

resolver.define('saveAssessment', async (request) => {
  const issueKey = currentIssueKey(request);
  const assessment = normalizeAssessment(request.payload);
  await kvs.set(`${ASSESSMENT_PREFIX}${issueKey}`, assessment);
  return assessment;
});

export const handler = resolver.getDefinitions();
