import assert from 'node:assert/strict';
import { test } from 'node:test';
import '@angular/compiler';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { angularCore, loadTypeScriptModule } from './helpers/angular-component-loader.mjs';

const { AppComponent } = loadTypeScriptModule('src/adapters/inbound/ui/app.component.ts');
const { AUTHENTICATION_PORT } = loadTypeScriptModule('src/adapters/outbound/http/authentication.token.ts');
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

function createApp(useCases, authentication = {
  currentUser: async () => ({ id: 1, email: 'admin@example.com' }),
  login: async () => ({ id: 1, email: 'admin@example.com' }),
  logout: async () => {},
}, initialUrl = '/search') {
  const initialPage = initialUrl.slice(1);
  const pageParameters = new BehaviorSubject({ get: () => initialPage });
  const router = {
    url: initialUrl,
    navigateByUrl(url) {
      this.url = url;
      pageParameters.next({ get: () => url.slice(1) });
      return Promise.resolve(true);
    },
  };
  const injector = angularCore.Injector.create({
    providers: [
      { provide: JobAgentUseCases, useValue: useCases },
      { provide: AUTHENTICATION_PORT, useValue: authentication },
      { provide: ActivatedRoute, useValue: { paramMap: pageParameters.asObservable() } },
      { provide: Router, useValue: router },
    ],
  });
  const app = angularCore.runInInjectionContext(injector, () => new AppComponent());
  app.testRouter = router;
  return app;
}

test('AppComponent restores the authenticated session before loading private data', async () => {
  const calls = [];
  let resolveSession;
  const app = createApp({
    listSearches: async () => { calls.push('searches'); return []; },
  }, {
    currentUser: () => new Promise((resolve) => { resolveSession = resolve; }),
    logout: async () => {},
  });

  app.ngOnInit();
  assert.equal(app.authChecking, true);
  assert.deepEqual(calls, []);

  resolveSession({ id: 1, email: 'admin@example.com' });
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(app.authenticatedUser.email, 'admin@example.com');
  assert.equal(app.authChecking, false);
  assert.deepEqual(calls, ['searches']);
  app.ngOnDestroy();
});

test('AppComponent follows the route on direct navigation and when changing tabs', async () => {
  const calls = [];
  const app = createApp({
    listSearches: async () => [],
    listAllJobs: async () => ({ items: [], total: 0, page: 1, totalPages: 1 }),
    getDashboardStats: async () => {
      calls.push('dashboard');
      return {};
    },
  }, undefined, '/dashboard');

  try {
    app.ngOnInit();
    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(app.activeTab, 'dashboard');
    assert.deepEqual(calls, ['dashboard']);

    app.selectTab('offers');

    assert.equal(app.testRouter.url, '/offers');
    assert.equal(app.activeTab, 'offers');
  } finally {
    app.ngOnDestroy();
  }
});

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
  resolveJobs({ items: jobs, total: 1, page: 1, limit: 30, totalPages: 1 });
  await new Promise((resolve) => setImmediate(resolve));

  assert.deepEqual(app.allJobs, jobs);
  assert.equal(app.appliedTotal, 1);
  assert.equal(app.allJobsLoading, false);
  app.ngOnDestroy();
});

test('AppComponent requests each offers page from the API with a maximum size of 30', async () => {
  const jobs = Array.from({ length: 65 }, (_, index) => createJob({ id: index + 1 }));
  const requests = [];
  const app = createApp({
    listAllJobs: async (page, limit, appliedOnly) => {
      requests.push({ page, limit, appliedOnly });
      return {
        items: jobs.slice((page - 1) * limit, page * limit),
        total: page === 1 ? jobs.length : null,
        page,
        limit,
        totalPages: page === 1 ? 3 : null,
      };
    },
  });
  app.activeTab = 'offers';
  app.offersTotal = jobs.length;
  app.allJobs = jobs.slice(0, 30);

  assert.equal(app.offersPageCount, 3);
  assert.deepEqual(app.paginatedJobs, jobs.slice(0, 30));

  await app.goToOffersPage(2);
  assert.deepEqual(app.paginatedJobs, jobs.slice(30, 60));

  await app.goToOffersPage(3);
  assert.deepEqual(app.paginatedJobs, jobs.slice(60));
  assert.deepEqual(requests, [
    { page: 2, limit: 30, appliedOnly: false },
    { page: 3, limit: 30, appliedOnly: false },
  ]);
  app.ngOnDestroy();
});

test('AppComponent rejects invalid page numbers and clamps the current page after offers refresh', async () => {
  const requests = [];
  const app = createApp({
    listAllJobs: async (page, limit) => {
      requests.push(page);
      const total = 31;
      return {
        items: page === 2 ? [createJob({ id: 31 })] : [],
        total: page === 1 ? total : null,
        page,
        limit,
        totalPages: page === 1 ? 2 : null,
      };
    },
  });
  app.activeTab = 'offers';
  app.offersTotal = 61;
  app.offersPage = 3;
  await app.goToOffersPage(0);
  assert.equal(app.offersPage, 3);
  await app.loadAllJobs();

  assert.equal(app.offersPageCount, 2);
  assert.equal(app.offersPage, 2);
  assert.equal(app.paginatedJobs.length, 1);
  assert.deepEqual(requests, [3, 1, 2]);
  app.ngOnDestroy();
});

test('AppComponent fetches aggregate dashboard statistics without requesting all job rows', async () => {
  const stats = {
    totalOffers: 400,
    appliedOffers: 20,
    rejectedOffers: 2,
    waitingOffers: 18,
    notAppliedOffers: 380,
    rejectionRate: 10,
    bySearch: [],
  };
  let listCalls = 0;
  const app = createApp({
    getDashboardStats: async () => stats,
    listAllJobs: async () => {
      listCalls += 1;
      return { items: [], total: 0, page: 1, limit: 30, totalPages: 1 };
    },
  });

  app.selectTab('dashboard');
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(app.dashboardStats, stats);
  assert.equal(app.dashboardLoading, false);
  assert.equal(listCalls, 0);
  app.ngOnDestroy();
});

test('DashboardComponent presents aggregate statistics received from the API', () => {
  const dashboard = new DashboardComponent();
  dashboard.stats = {
    totalOffers: 3,
    appliedOffers: 2,
    rejectedOffers: 1,
    waitingOffers: 1,
    notAppliedOffers: 1,
    rejectionRate: 50,
    bySearch: [{
      searchId: 10,
      title: 'Développeur',
      location: 'Lyon',
      totalOffers: 3,
      appliedOffers: 2,
      rejectedOffers: 1,
      waitingOffers: 1,
      notAppliedOffers: 1,
    }],
  };

  assert.deepEqual(dashboard.statusRows.map(({ label, value }) => ({ label, value })), [
    { label: 'À postuler', value: 1 },
    { label: 'En attente de réponse', value: 1 },
    { label: 'Refusées', value: 1 },
  ]);
  assert.equal(dashboard.maxSearchOffers, 3);
  assert.equal(dashboard.stats.totalOffers, 3);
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
