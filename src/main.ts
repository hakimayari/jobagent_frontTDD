import { bootstrapApplication } from '@angular/platform-browser';
import { InjectionToken } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import type { JobAgentPort } from './application/ports/job-agent.port';
import { JobAgentUseCases } from './application/job-agent.use-cases';
import { AppComponent } from './adapters/inbound/ui/app.component';
import { HttpJobAgentAdapter } from './adapters/outbound/http/http-job-agent.adapter';
import { JOB_AGENT_PORT } from './adapters/outbound/http/job-agent.token';

bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(),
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
