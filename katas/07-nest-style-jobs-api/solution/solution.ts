import {
  BadRequestException, HttpException, LANGUAGES, NotFoundException,
  type HttpResponse, type JobsRepository, type Language, type Queue, type TranslationJob,
} from '../given';

const IN_PROGRESS = ['queued', 'running'];

export class TranslationJobsService {
  constructor(private readonly repository: JobsRepository, private readonly queue: Queue, private readonly newId: () => string) {}

  create(dto: unknown): { job: TranslationJob; created: boolean } {
    const { documentId, targetLang } = (dto ?? {}) as Record<string, unknown>;
    if (typeof documentId !== 'string' || !documentId.trim()) throw new BadRequestException('documentId is required');
    if (!LANGUAGES.includes(targetLang as Language)) throw new BadRequestException(`targetLang must be one of ${LANGUAGES.join(', ')}`);

    const existing = this.repository
      .findAll()
      .find((job) => job.documentId === documentId && job.targetLang === targetLang && IN_PROGRESS.includes(job.status));
    if (existing) return { job: existing, created: false };

    const job: TranslationJob = { id: this.newId(), documentId, targetLang: targetLang as Language, status: 'queued', progress: 0 };
    this.repository.save(job);
    this.queue.add(job.id);
    return { job, created: true };
  }

  findOne(id: string): TranslationJob {
    const job = this.repository.findById(id);
    if (!job) throw new NotFoundException(`Translation job ${id} not found`);
    return job;
  }

  updateProgress(id: string, progress: number): TranslationJob {
    let status: TranslationJob['status'] = 'running';
    if (progress >= 1) status = 'done';
    const job: TranslationJob = { ...this.findOne(id), progress, status };
    this.repository.save(job);
    return job;
  }
}

function toResponse(run: () => HttpResponse): HttpResponse {
  try {
    return run();
  } catch (error) {
    if (error instanceof HttpException) return { status: error.status, body: { message: error.message } };
    throw error;
  }
}

export class TranslationJobsController {
  constructor(private readonly service: TranslationJobsService) {}

  post(body: unknown): HttpResponse {
    return toResponse(() => {
      const { job, created } = this.service.create(body);
      if (created) return { status: 201, body: job };
      return { status: 200, body: job }; // same idempotency key: the existing job
    });
  }

  get(id: string): HttpResponse {
    return toResponse(() => ({ status: 200, body: this.service.findOne(id) }));
  }
}
