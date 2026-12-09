import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JobAgentUseCases } from '../src/application/job-agent.use-cases.ts';
import { toggleExpandedJob } from '../src/adapters/inbound/ui/job-card-state.ts';
import { isSearchRunComplete } from '../src/adapters/inbound/ui/search-run-state.ts';
import { calculateDashboardStats } from '../src/adapters/inbound/ui/dashboard-stats.ts';

test('createSearch trims the search values before calling the API port', async () => {
  let created;
  const api = {
    searches: async () => [],
    create: async (title, location) => {
      created = { title, location };
      return { id: 1, title, location };
    },
    run: async () => {},
    remove: async () => {},
    jobs: async () => [],
  };
  const useCases = new JobAgentUseCases(api);

  await useCases.createSearch('  développeur web  ', ' Lyon ');

  assert.deepEqual(created, { title: 'développeur web', location: 'Lyon' });
});

test('listAllJobs forwards pagination and applied-offer filters to the API port', async () => {
  let request;
  const api = {
    jobsPage: async (page, limit, appliedOnly) => {
      request = { page, limit, appliedOnly };
      return { items: [], total: 0, page, limit, totalPages: 1 };
    },
  };
  const useCases = new JobAgentUseCases(api);

  const result = await useCases.listAllJobs(2, 30, true);

  assert.deepEqual(request, { page: 2, limit: 30, appliedOnly: true });
  assert.deepEqual(result, { items: [], total: 0, page: 2, limit: 30, totalPages: 1 });
});

test('getDashboardStats delegates aggregated statistics to the API port', async () => {
  const stats = { totalOffers: 0, appliedOffers: 0, rejectedOffers: 0, waitingOffers: 0, notAppliedOffers: 0, rejectionRate: 0, bySearch: [] };
  const useCases = new JobAgentUseCases({ dashboardStats: async () => stats });

  assert.equal(await useCases.getDashboardStats(), stats);
});

test('setJobApplicationStatus delegates the applied state to the API port', async () => {
  let updated;
  const api = {
    searches: async () => [],
    create: async () => {},
    run: async () => {},
    remove: async () => {},
    jobs: async () => [],
    setJobApplicationStatus: async (id, applied) => {
      updated = { id, applied };
      return { id, appliedAt: applied ? '2026-12-02T10:00:00.000Z' : null };
    },
  };
  const useCases = new JobAgentUseCases(api);

  await useCases.setJobApplicationStatus(22, true);

  assert.deepEqual(updated, { id: 22, applied: true });
});

test('setJobRejectionStatus delegates the rejected state to the API port', async () => {
  let updated;
  const api = {
    searches: async () => [],
    create: async () => {},
    run: async () => {},
    remove: async () => {},
    jobs: async () => [],
    setJobRejectionStatus: async (id, rejected) => {
      updated = { id, rejected };
      return { id, rejectedAt: rejected ? '2026-12-02T10:00:00.000Z' : null };
    },
  };
  const useCases = new JobAgentUseCases(api);

  await useCases.setJobRejectionStatus(22, true);

  assert.deepEqual(updated, { id: 22, rejected: true });
});

test('opening a card closes it when clicked again and switches to another card', () => {
  assert.equal(toggleExpandedJob(null, 12), 12);
  assert.equal(toggleExpandedJob(12, 12), null);
  assert.equal(toggleExpandedJob(12, 15), 15);
});

test('an idle search remains pending until its run completion timestamp changes', () => {
  const startedAt = new Date('2026-12-02T10:00:00Z');
  const finishedAt = new Date('2026-12-02T10:02:00Z');

  assert.equal(isSearchRunComplete({
    status: 'idle',
    lastRunAt: startedAt,
  }, startedAt, false), false);
  assert.equal(isSearchRunComplete({
    status: 'idle',
    lastRunAt: finishedAt,
  }, startedAt, false), true);
  assert.equal(isSearchRunComplete({
    status: 'error',
    lastRunAt: startedAt,
  }, startedAt, false), true);
  assert.equal(isSearchRunComplete({
    status: 'running',
    lastRunAt: finishedAt,
  }, startedAt, true), false);
});

test('dashboard statistics count applications, refusals, pending replies, and group by search', () => {
  const searches = [
    { id: 1, title: 'Développeur', location: 'Lyon' },
    { id: 2, title: 'QA', location: 'Paris' },
  ];
  const jobs = [
    { id: 1, searchId: 1, searchIds: [1], appliedAt: null, rejectedAt: null },
    { id: 2, searchId: 1, searchIds: [1, 2], appliedAt: '2026-12-01', rejectedAt: null },
    { id: 3, searchId: 1, searchIds: [1], appliedAt: '2026-12-02', rejectedAt: '2026-12-03' },
    { id: 4, searchId: 2, searchIds: [2], appliedAt: '2026-12-03', rejectedAt: null },
  ];

  assert.deepEqual(calculateDashboardStats(searches, jobs), {
    totalOffers: 4,
    appliedOffers: 3,
    rejectedOffers: 1,
    waitingOffers: 2,
    notAppliedOffers: 1,
    rejectionRate: 33,
    bySearch: [
      {
        searchId: 1,
        title: 'Développeur',
        location: 'Lyon',
        totalOffers: 3,
        appliedOffers: 2,
        rejectedOffers: 1,
        waitingOffers: 1,
        notAppliedOffers: 1,
      },
      {
        searchId: 2,
        title: 'QA',
        location: 'Paris',
        totalOffers: 2,
        appliedOffers: 2,
        rejectedOffers: 0,
        waitingOffers: 2,
        notAppliedOffers: 0,
      },
    ],
  });
});

test('dashboard statistics stay at zero when there are no offers', () => {
  assert.deepEqual(calculateDashboardStats([], []), {
    totalOffers: 0,
    appliedOffers: 0,
    rejectedOffers: 0,
    waitingOffers: 0,
    notAppliedOffers: 0,
    rejectionRate: 0,
    bySearch: [],
  });
});
