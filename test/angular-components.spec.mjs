import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angularCore, loadTypeScriptModule } from './helpers/angular-component-loader.mjs';

const { AppComponent } = loadTypeScriptModule('src/adapters/inbound/ui/app.component.ts');
const { DashboardComponent } = loadTypeScriptModule('src/adapters/inbound/ui/dashboard.component.ts');
const { JobCardsComponent } = loadTypeScriptModule('src/adapters/inbound/ui/job-cards.component.ts');
const { JobAgentUseCases } = loadTypeScriptModule('src/application/job-agent.use-cases.ts');

function createJob(overrides = {}) {
  return {
    id: 1,
    searchId: 10,
    title: 'Développeur',
    company: 'Acme',
    url: 'https://example.com/job',
    foundAt: '2026-12-01T10:00:00.000Z',
    appliedAt: null,
    rejectedAt: null,
    ...overrides,
  };
}

function createSearch(overrides = {}) {
  return {
    id: 10,
    title: 'Développeur',
    location: 'Lyon',
    status: 'idle',
    lastRunAt: null,
    lastError: null,
    ...overrides,
  };
}

function createApp(useCases) {
  const injector = angularCore.Injector.create({
    providers: [{ provide: JobAgentUseCases, useValue: useCases }],
  });
  return angularCore.runInInjectionContext(injector, () => new AppComponent());
}

test('AppComponent filters applied offers and updates both offer lists after toggling application status', async () => {
  const unappliedJob = createJob();
  const appliedJob = createJob({ appliedAt: '2026-12-02T10:00:00.000Z' });
  let updatedId;
  let appliedState;
  const app = createApp({
    setJobApplicationStatus: async (id, applied) => {
      updatedId = id;
      appliedState = applied;
      return appliedJob;
    },
  });
  app.searches = [createSearch()];
  app.selectedId = 10;
  app.jobs = [unappliedJob];
  app.allJobs = [unappliedJob];

  assert.equal(app.selected.id, 10);
  assert.deepEqual(app.appliedJobs, []);
  assert.deepEqual(app.visibleJobs, [unappliedJob]);

  await app.toggleApplication(unappliedJob);

  assert.deepEqual([updatedId, appliedState], [unappliedJob.id, true]);
  assert.deepEqual(app.jobs, [appliedJob]);
  assert.deepEqual(app.allJobs, [appliedJob]);
  assert.deepEqual(app.appliedJobs, [appliedJob]);
  app.ngOnDestroy();
});

test('AppComponent does not mark an offer as rejected unless it has been applied', async () => {
  let updateCount = 0;
  const appliedJob = createJob({ appliedAt: '2026-12-02T10:00:00.000Z' });
  const rejectedJob = createJob({
    appliedAt: appliedJob.appliedAt,
    rejectedAt: '2026-12-03T10:00:00.000Z',
  });
  const app = createApp({
    setJobRejectionStatus: async () => {
      updateCount += 1;
      return rejectedJob;
    },
  });
  app.jobs = [appliedJob];
  app.allJobs = [appliedJob];

  await app.toggleRejection(createJob());
  assert.equal(updateCount, 0);

  await app.toggleRejection(appliedJob);

  assert.equal(updateCount, 1);
  assert.deepEqual(app.jobs, [rejectedJob]);
  assert.deepEqual(app.allJobs, [rejectedJob]);
  app.ngOnDestroy();
});

test('AppComponent loads offers when switching to an offers tab', async () => {
  const jobs = [createJob()];
  let resolveJobs;
  const app = createApp({
    listAllJobs: () => new Promise((resolve) => {
      resolveJobs = resolve;
    }),
  });
  app.expandedJobId = 99;

  app.selectTab('applied');

  assert.equal(app.activeTab, 'applied');
  assert.equal(app.expandedJobId, null);
  assert.equal(app.allJobsLoading, true);
  resolveJobs(jobs);
  await new Promise((resolve) => setImmediate(resolve));

  assert.deepEqual(app.allJobs, jobs);
  assert.equal(app.allJobsLoading, false);
  app.ngOnDestroy();
});

test('DashboardComponent calculates its view state from its inputs and updates when inputs change', () => {
  const dashboard = new DashboardComponent();
  dashboard.searches = [createSearch()];
  dashboard.jobs = [
    createJob({ id: 1 }),
    createJob({ id: 2, appliedAt: '2026-12-02T10:00:00.000Z' }),
    createJob({
      id: 3,
      appliedAt: '2026-12-02T10:00:00.000Z',
      rejectedAt: '2026-12-03T10:00:00.000Z',
    }),
  ];

  const initialStats = dashboard.stats;
  assert.equal(dashboard.stats, initialStats);
  assert.deepEqual(dashboard.statusRows.map(({ label, value }) => ({ label, value })), [
    { label: 'À postuler', value: 1 },
    { label: 'En attente de réponse', value: 1 },
    { label: 'Refusées', value: 1 },
  ]);
  assert.equal(dashboard.maxSearchOffers, 3);

  dashboard.jobs = [createJob()];
  assert.notEqual(dashboard.stats, initialStats);
  assert.equal(dashboard.stats.totalOffers, 1);
});

test('DashboardComponent keeps chart scales valid when it has no searches or offers', () => {
  const dashboard = new DashboardComponent();

  assert.deepEqual(dashboard.statusRows.map(({ value }) => value), [0, 0, 0]);
  assert.equal(dashboard.maxSearchOffers, 1);
});

test('JobCardsComponent emits the next expanded card state when a card is toggled', () => {
  const cards = new JobCardsComponent();
  const emitted = [];
  cards.expandedJobIdChange.subscribe((id) => emitted.push(id));

  cards.toggleJob(4);
  cards.expandedJobId = 4;
  cards.toggleJob(4);
  cards.expandedJobId = 4;
  cards.toggleJob(7);

  assert.deepEqual(emitted, [4, null, 7]);
});

test('JobCardsComponent marks offers found within the last 24 hours as new', (context) => {
  const now = new Date('2026-12-04T10:00:00.000Z').getTime();
  context.mock.method(Date, 'now', () => now);
  const cards = new JobCardsComponent();

  assert.equal(cards.isNew(createJob({ foundAt: '2026-12-04T09:00:00.000Z' })), true);
  assert.equal(cards.isNew(createJob({ foundAt: '2026-12-03T10:00:00.000Z' })), false);
});
