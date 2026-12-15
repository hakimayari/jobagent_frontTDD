import { bootstrapApplication } from '@angular/platform-browser';
import { provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import type { JobAgentPort } from './application/ports/job-agent.port';
import { JobAgentUseCases } from './application/job-agent.use-cases';
import { AppShellComponent } from './adapters/inbound/ui/app-shell.component';
import { appRoutes } from './app.routes';
import { HttpAuthenticationAdapter } from './adapters/outbound/http/http-authentication.adapter';
import { AUTHENTICATION_PORT } from './adapters/outbound/http/authentication.token';
import { HttpJobAgentAdapter } from './adapters/outbound/http/http-job-agent.adapter';
import { JOB_AGENT_PORT } from './adapters/outbound/http/job-agent.token';

bootstrapApplication(AppShellComponent, {
  providers: [
    provideZoneChangeDetection(),
    provideHttpClient(),
    provideRouter(appRoutes),
    HttpAuthenticationAdapter,
    { provide: AUTHENTICATION_PORT, useExisting: HttpAuthenticationAdapter },
    HttpJobAgentAdapter,
    { provide: JOB_AGENT_PORT, useExisting: HttpJobAgentAdapter },
    {
      provide: JobAgentUseCases,
      useFactory: (port: JobAgentPort) => new JobAgentUseCases(port),
      deps: [JOB_AGENT_PORT],
    },
  ],
})
  .catch((err) => console.error(err));
