# Kata 07 · How the solution works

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

## Who does what

| Layer | Does | Doesn't |
|---|---|---|
| Controller | HTTP in/out, `201` vs `200`, exception → status | validation, rules |
| Service | validation, "reuse in-progress job", status from progress | know about HTTP codes |
| Repository / Queue | storage, background work | business rules |

`toResponse` is a tiny **exception filter**: in Nest you'd get it for free, since `HttpException` subclasses are turned into responses automatically.

## The NestJS version (what to say in the interview)

```ts
@Module({
  controllers: [TranslationJobsController],
  providers: [TranslationJobsService, { provide: JOBS_REPOSITORY, useClass: PostgresJobsRepository }],
  imports: [BullModule.registerQueue({ name: 'translations' })],
})
export class TranslationsModule {}

export class CreateTranslationDto {
  @IsString() @IsNotEmpty() documentId!: string;
  @IsIn(['fr', 'en', 'de', 'it']) targetLang!: Language;
}
```

- **Module**: groups controllers + providers. **Provider**: anything injectable (service, repository, config).
- **Pipes** validate/transform input (`ValidationPipe` + DTO). **Guards** decide access (auth, roles). **Interceptors** wrap the call (logging, caching, mapping the response).
- Tests: `Test.createTestingModule({ providers: [Service, { provide: JOBS_REPOSITORY, useValue: fakeRepo }] })`. Same idea as passing fakes to the constructor here.

## Interview talking points

- Reusing an in-progress job makes `POST` **idempotent** for the user who double-clicks. A real system would also accept an `Idempotency-Key` header.
- The check-then-insert has a race with two servers: a unique partial index on `(document_id, target_lang) WHERE status IN ('queued','running')` makes the database the referee.
