// Given: types, exceptions and the in-memory repository. Don't edit; import what you need.

export const LANGUAGES = ['fr', 'en', 'de', 'it'] as const;
export type Language = (typeof LANGUAGES)[number];
export type JobStatus = 'queued' | 'running' | 'done' | 'failed';
export type TranslationJob = { id: string; documentId: string; targetLang: Language; status: JobStatus; progress: number };
export type HttpResponse = { status: number; body: unknown };

export interface JobsRepository {
  save(job: TranslationJob): void;
  findById(id: string): TranslationJob | undefined;
  findAll(): TranslationJob[];
}

export interface Queue {
  add(jobId: string): void;
}

export class HttpException extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}
export class BadRequestException extends HttpException {
  constructor(message: string) {
    super(400, message);
  }
}
export class NotFoundException extends HttpException {
  constructor(message: string) {
    super(404, message);
  }
}

export class InMemoryJobsRepository implements JobsRepository {
  private jobs = new Map<string, TranslationJob>();
  save(job: TranslationJob) {
    this.jobs.set(job.id, { ...job });
  }
  findById(id: string) {
    const job = this.jobs.get(id);
    return job && { ...job };
  }
  findAll() {
    return [...this.jobs.values()].map((job) => ({ ...job }));
  }
}
