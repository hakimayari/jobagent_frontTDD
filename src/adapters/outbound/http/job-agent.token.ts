import { InjectionToken } from '@angular/core';
import type { JobAgentPort } from '../../../application/ports/job-agent.port';

export const JOB_AGENT_PORT = new InjectionToken<JobAgentPort>('JOB_AGENT_PORT');
