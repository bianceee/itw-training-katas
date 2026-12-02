// Kata 07 · A NestJS-style translation jobs API
// Run: npm run kata 07   ·   Check: npm run check 07   ·   Stuck: npm run hint 07

import { type HttpResponse, type JobsRepository, type Queue, type TranslationJob } from './given';

export class TranslationJobsService {
  // Spec: README → What to build
  constructor(private readonly repository: JobsRepository, private readonly queue: Queue, private readonly newId: () => string) {}

  /** Validates, reuses an in-progress job for the same document + language, or creates and queues a new one. */
  create(dto: unknown): { job: TranslationJob; created: boolean } {
    // Spec: README → What to build
    throw new Error('Not implemented yet: TranslationJobsService.create');
  }

  findOne(id: string): TranslationJob {
    // Spec: README → What to build
    throw new Error('Not implemented yet: TranslationJobsService.findOne');
  }

  updateProgress(id: string, progress: number): TranslationJob {
    // Spec: README → What to build
    throw new Error('Not implemented yet: TranslationJobsService.updateProgress');
  }
}

export class TranslationJobsController {
  constructor(private readonly service: TranslationJobsService) {}

  /** POST /translations */
  post(body: unknown): HttpResponse {
    // Spec: README → What to build
    return { status: 501, body: { message: 'Not implemented' } };
  }

  /** GET /translations/:id */
  get(id: string): HttpResponse {
    // Spec: README → What to build
    return { status: 501, body: { message: 'Not implemented' } };
  }
}
