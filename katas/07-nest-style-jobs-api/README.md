# Kata 07 · A NestJS-style translation jobs API

**Level 3/5** · ~30 min · Doctrine stack: NestJS (your gap) · Scribe roadmap: PDF translation

## Goal

Doctrine's backend is **NestJS**: controllers handle HTTP, services hold the logic, and dependencies are **injected** through the constructor. No framework here, just the same shape in plain TypeScript.

Write `TranslationJobsService` and `TranslationJobsController` for:

| Request | Response |
|---|---|
| `POST /translations { documentId, targetLang }` | `201` + the new job (`status: 'queued'`, `progress: 0`), and the job id is added to the queue |
| same `documentId` + `targetLang` while that job is `queued` or `running` | `200` + **the same job** (no duplicate, nothing re-queued) |
| invalid body (`documentId` not a non-empty string, `targetLang` not one of `fr en de it`) | `400 { message }` |
| `GET /translations/:id` | `200` + the job, or `404 { message }` |

And `service.updateProgress(id, progress)`: `0 < progress < 1` → `'running'`, `1` → `'done'`.

## Schema

```mermaid
flowchart LR
    R["request"] --> C["Controller<br/>HTTP in/out, error → status"]
    C --> S["Service<br/>validation, rules"]
    S --> DB["JobsRepository (injected)"]
    S --> Q["Queue (injected)"]
```

NestJS equivalent:

```ts
@Controller('translations')
export class TranslationJobsController {
  constructor(private readonly service: TranslationJobsService) {}
  @Post() create(@Body() dto: CreateTranslationDto) { return this.service.create(dto); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
}
```

## Real-life analogy

A restaurant. The waiter (controller) takes the order and brings back the plate or an apology. The cook (service) decides how it's made. The cook doesn't build his own oven: the restaurant gives him one (injection), so you can swap in a test oven.

## What to build

In `starter.ts`:

- [ ] `POST` valid → `201`, job queued, id added to the queue
- [ ] Invalid body → `400 { message }`, nothing saved or queued
- [ ] Same document + language in progress → `200`, same job, queued once
- [ ] `GET` → `200` job / `404 { message }`
- [ ] `updateProgress` → `'running'` then `'done'`
- [ ] The service uses the **injected** repository and queue (no `new` inside)

## Hints

<details>
<summary>Hint 1: exceptions in the service, status codes in the controller</summary>

The service throws `new BadRequestException('...')` or `new NotFoundException('...')` (given). The controller catches `HttpException` and returns `{ status: error.status, body: { message: error.message } }`. That's what Nest's exception filter does for you.
</details>

<details>
<summary>Hint 2: create returns whether it's new</summary>

```ts
create(dto: unknown): { job: TranslationJob; created: boolean }
```

The controller picks `201` or `200` from `created`.
</details>

<details>
<summary>Hint 3: validation</summary>

`dto` is `unknown` (it comes from the network). Narrow it:

```ts
const { documentId, targetLang } = (dto ?? {}) as Record<string, unknown>;
if (typeof documentId !== 'string' || !documentId.trim()) throw new BadRequestException('documentId is required');
```

In Nest: a DTO class with `class-validator` decorators and a global `ValidationPipe`.
</details>

## Common mistakes

**Business logic in the controller.** Keep it thin: parse, call the service, map errors.

**`new InMemoryJobsRepository()` inside the service.** Then tests can't replace it and you can't switch to Postgres. Take it in the constructor.
