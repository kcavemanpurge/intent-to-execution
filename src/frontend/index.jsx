import React, { useEffect, useMemo, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  TextArea
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { assessReadiness } from '../engine/readiness';

const emptyAssessment = {
  intent: '',
  requirements: [],
  evidence: [],
  decisions: []
};

function parseLines(value) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function parseEvidence(value, requirements) {
  return parseLines(value).map((line) => {
    const [number, sourceUrl, ...note] = line.split('|').map((part) => part.trim());
    const requirementIndex = Number(number) - 1;
    if (!Number.isInteger(requirementIndex) || !requirements[requirementIndex] ||
        !/^https?:\/\//i.test(sourceUrl ?? '')) {
      throw new Error('Use: requirement number | HTTP(S) URL | optional note.');
    }
    return { requirementIndex, sourceUrl, note: note.join(' | ') };
  });
}

function statusLabel(status) {
  if (status === 'evidence-linked-unverified') return 'Evidence linked';
  if (status === 'evidence-incomplete') return 'Evidence incomplete';
  return 'Needs review';
}

function App() {
  const [issue, setIssue] = useState(null);
  const [assessment, setAssessment] = useState(emptyAssessment);
  const [criteriaText, setCriteriaText] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [decisionsText, setDecisionsText] = useState('');
  const [confluencePageIdsText, setConfluencePageIdsText] = useState('');
  const [confluencePages, setConfluencePages] = useState([]);
  const [activeSection, setActiveSection] = useState('intent');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    invoke('loadContext', { confluencePageIds: [] })
      .then(({ issue: loadedIssue, assessment: storedAssessment, confluencePages: pages }) => {
        const next = storedAssessment ?? emptyAssessment;
        setIssue(loadedIssue);
        setAssessment(next);
        setConfluencePages(pages ?? []);
        setCriteriaText((next.requirements ?? []).map((item) => item.text).join('\n'));
        setEvidenceText((next.evidence ?? []).map((item) =>
          `${item.requirementIndex + 1} | ${item.sourceUrl} | ${item.note ?? ''}`
        ).join('\n'));
        setDecisionsText((next.decisions ?? []).join('\n'));
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : String(cause)))
      .finally(() => setLoading(false));
  }, []);

  const requirements = parseLines(criteriaText).map((text) => ({ text }));
  let evidence = [];
  let evidenceError = '';
  try {
    evidence = parseEvidence(evidenceText, requirements);
  } catch (cause) {
    evidenceError = cause instanceof Error ? cause.message : String(cause);
  }
  const readiness = useMemo(
    () => assessReadiness({ requirements, evidence }),
    [criteriaText, evidenceText]
  );

  const linkedCount = readiness.checks.filter(
    (check) => check.status === 'evidence-linked-unverified'
  ).length;
  const coverage = readiness.requirementCount
    ? Math.round((linkedCount / readiness.requirementCount) * 100)
    : 0;

  async function save() {
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const savedAssessment = await invoke('saveAssessment', {
        intent: assessment.intent,
        requirements,
        evidence,
        decisions: parseLines(decisionsText)
      });
      setAssessment(savedAssessment);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSaving(false);
    }

    async function refreshConfluence() {
      setError('');
      try {
        const pageIds = parseLines(confluencePageIdsText);
        const result = await invoke('loadContext', { confluencePageIds: pageIds });
        setConfluencePages(result.confluencePages ?? []);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      }
    }
  }

  if (loading) {
    return (
      <Box padding="space.300">
        <Spinner size="large" />
      </Box>
    );
  }

  if (error && !issue) {
    return (
      <SectionMessage appearance="error">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }

  const sections = [
    ['intent', '01', 'Intent'],
    ['evidence', '02', 'Evidence'],
    ['decisions', '03', 'Decisions']
  ];

  return (
    <Stack space="space.200">
      <Box
        padding="space.300"
        backgroundColor="color.background.neutral.bold"
        borderRadius="border.radius.100"
      >
        <Stack space="space.100">
          <Text>
            <strong>{issue?.key ?? 'ISSUE'}</strong> · EXECUTION DOSSIER
          </Text>
          <Heading size="large">{issue?.summary ?? 'Intent to Execution'}</Heading>
          <Inline alignBlock="center" spread="space-between">
            <Text>{issue?.status ?? 'Unknown status'}</Text>
            <Text>{coverage}% linked</Text>
          </Inline>
        </Stack>
      </Box>

      <Inline spread="space-between" alignBlock="center">
        <Text>
          <strong>Readiness</strong>
        </Text>
        <Box
          padding="space.050"
          backgroundColor={coverage === 100 ? 'color.background.success' : 'color.background.warning'}
          borderRadius="border.radius.100"
        >
          <Text>{statusLabel(readiness.status)}</Text>
        </Box>
      </Inline>

      <Box
        padding="space.100"
        backgroundColor="color.background.neutral"
        borderRadius="border.radius.100"
      >
        <Inline spread="space-between">
          {sections.map(([key, number, label]) => (
            <Box
              key={key}
              padding="space.100"
              backgroundColor={activeSection === key
                ? 'color.background.selected'
                : 'color.background.neutral'}
              borderRadius="border.radius.100"
            >
              <Button
                appearance={activeSection === key ? 'primary' : 'subtle'}
                onClick={() => setActiveSection(key)}
              >
                {number} · {label}
              </Button>
            </Box>
          ))}
        </Inline>
      </Box>

      {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
      {saved && (
        <SectionMessage appearance="confirmation">
          <Text>Dossier checkpoint saved.</Text>
        </SectionMessage>
      )}

      {activeSection === 'intent' && (
        <Stack space="space.200">
          <Box
            padding="space.200"
            backgroundColor="color.background.neutral.subtle"
            borderRadius="border.radius.100"
          >
            <Heading size="small">The mandate</Heading>
            <Text>Record the outcome, then decompose it into observable success criteria.</Text>
          </Box>
          <TextArea
            label="Intended outcome"
            value={assessment.intent}
            onChange={(value) => setAssessment((current) => ({ ...current, intent: value }))}
            minimumRows={4}
          />
          <TextArea
            label="Success criteria — one criterion per line"
            value={criteriaText}
            onChange={setCriteriaText}
            minimumRows={5}
          />
          {readiness.requirementCount > 0 && (
            <Box padding="space.150" backgroundColor="color.background.neutral" borderRadius="border.radius.100">
              <Stack space="space.050">
                {readiness.checks.map((check, index) => (
                  <Inline key={`${check.requirement}-${index}`} spread="space-between">
                    <Text>{String(index + 1).padStart(2, '0')} · {check.requirement}</Text>
                    <Text>{check.status === 'not-found' ? 'NOT FOUND' : 'LINKED'}</Text>
                  </Inline>
                ))}
              </Stack>
            </Box>
          )}
        </Stack>
      )}

      {activeSection === 'evidence' && (
        <Stack space="space.200">
          <Box
            padding="space.200"
            backgroundColor="color.background.neutral.subtle"
            borderRadius="border.radius.100"
          >
            <Heading size="small">Source trail</Heading>
            <Text>Evidence links are recorded, not fetched or certified as passing.</Text>
          </Box>
          <TextArea
            label="Evidence — criterion number | URL | optional note"
            value={evidenceText}
            onChange={setEvidenceText}
            minimumRows={7}
          />
          <Box
            padding="space.200"
            backgroundColor="color.background.neutral.subtle"
            borderRadius="border.radius.100"
          >
            <Heading size="small">Confluence context</Heading>
            <Text>Enter numeric page IDs. Each source is fetched live and shown as available or unavailable.</Text>
            <TextArea
              label="Confluence page IDs — one per line"
              value={confluencePageIdsText}
              onChange={setConfluencePageIdsText}
              minimumRows={3}
            />
            <Inline>
              <Button appearance="subtle" onClick={refreshConfluence}>
                Refresh Confluence
              </Button>
            </Inline>
            {confluencePages.map((page) => (
              <Box
                key={page.id}
                padding="space.100"
                backgroundColor="color.background.neutral"
                borderRadius="border.radius.100"
              >
                <Stack space="space.050">
                  <Text>
                    <strong>{page.status === 'available' ? page.title : `Page ${page.id}`}</strong>
                  </Text>
                  <Text>
                    {page.status === 'available'
                      ? page.excerpt || 'No extractable text.'
                      : `Unavailable — ${page.reason ?? 'not accessible'}`}
                  </Text>
                </Stack>
              </Box>
            ))}
          </Box>
          {evidenceError && (
            <SectionMessage appearance="warning">
              <Text>{evidenceError}</Text>
            </SectionMessage>
          )}
          <Box padding="space.150" backgroundColor="color.background.neutral" borderRadius="border.radius.100">
            <Text>
              {linkedCount} of {readiness.requirementCount} criteria have linked references.
              Missing evidence is marked “not found,” not failure.
            </Text>
          </Box>
        </Stack>
      )}

      {activeSection === 'decisions' && (
        <Stack space="space.200">
          <Box
            padding="space.200"
            backgroundColor="color.background.neutral.subtle"
            borderRadius="border.radius.100"
          >
            <Heading size="small">Decision ledger</Heading>
            <Text>Capture the reasons work moved this way, one decision per line.</Text>
          </Box>
          <TextArea
            label="Decisions"
            value={decisionsText}
            onChange={setDecisionsText}
            minimumRows={8}
          />
        </Stack>
      )}

      <Inline spread="space-between" alignBlock="center">
        <Text>Jira context: read-only · Assessment: app-owned</Text>
        <Button appearance="primary" onClick={save} isDisabled={saving || Boolean(evidenceError)}>
          {saving ? 'Saving checkpoint…' : 'Save dossier'}
        </Button>
      </Inline>
    </Stack>
  );
}

ForgeReconciler.render(<App />);
