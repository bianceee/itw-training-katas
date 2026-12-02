import { describe, test, vi } from "vitest";
import { must } from "../_shared/must.js";
import { InMemoryJobsRepository, type TranslationJob } from "./given.js";
import {
  TranslationJobsController,
  TranslationJobsService,
} from "./starter.js";

function setup() {
  const repository = new InMemoryJobsRepository();
  const queue = { add: vi.fn() };
  let count = 0;
  const service = new TranslationJobsService(
    repository,
    queue,
    () => `job-${++count}`,
  );
  const controller = new TranslationJobsController(service);
  return { repository, queue, service, controller };
}

const show = (value: unknown) => JSON.stringify(value);
const safe = <T>(run: () => T): T | Error => {
  try {
    return run();
  } catch (error) {
    return error as Error;
  }
};

describe("Translation jobs API", () => {
  test("POST valid → 201, queued job, id added to the queue", () => {
    const { controller, queue } = setup();
    const response = safe(() =>
      controller.post({ documentId: "bail-42", targetLang: "en" }),
    );
    must(
      !(response instanceof Error),
      `POST threw: ${(response as Error).message}`,
    );
    const { status, body } = response as {
      status: number;
      body: TranslationJob;
    };
    must(status === 201, `POST a new job returned ${status}. Expected 201.`);
    must(
      body.status === "queued" && body.progress === 0 && body.id === "job-1",
      `The new job is ${show(body)}. Expected id "job-1" (from the injected generator), status "queued", progress 0.`,
    );
    must(
      queue.add.mock.calls.length === 1 &&
        queue.add.mock.calls[0][0] === "job-1",
      `queue.add calls: ${show(queue.add.mock.calls)}. Expected one call with "job-1".`,
    );
  });

  test("invalid body → 400 { message }, nothing saved or queued", () => {
    const { controller, queue, repository } = setup();
    for (const body of [
      { documentId: "bail-42", targetLang: "es" },
      { documentId: "  ", targetLang: "fr" },
      null,
    ]) {
      const response = safe(() => controller.post(body));
      must(
        !(response instanceof Error),
        `POST ${show(body)} threw instead of returning 400: ${(response as Error).message}. Catch HttpException in the controller.`,
      );
      const { status, body: payload } = response as {
        status: number;
        body: { message?: string };
      };
      must(
        status === 400 && typeof payload?.message === "string",
        `POST ${show(body)} returned ${status} ${show(payload)}. Expected 400 { message }.`,
      );
    }
    must(
      queue.add.mock.calls.length === 0 && repository.findAll().length === 0,
      "An invalid request was saved or queued. Validate before anything else.",
    );
  });

  test("same document + language in progress → 200, same job, queued once", () => {
    const { controller, queue } = setup();
    const first = safe(() =>
      controller.post({ documentId: "bail-42", targetLang: "en" }),
    );
    const second = safe(() =>
      controller.post({ documentId: "bail-42", targetLang: "en" }),
    );
    must(
      !(first instanceof Error) && !(second instanceof Error),
      "POST threw.",
    );
    const [a, b] = [first, second] as {
      status: number;
      body: TranslationJob;
    }[];
    must(
      a.status === 201,
      `The first POST returned ${a.status}. Expected 201 (make the first check pass first).`,
    );
    must(
      b.status === 200 && b.body.id === a.body.id,
      `The second POST for the same document returned ${b.status} with id ${show(b.body?.id)}. Expected 200 and ${show(a.body?.id)}.`,
    );
    must(
      queue.add.mock.calls.length === 1,
      `The same document was queued ${queue.add.mock.calls.length} times. Expected once.`,
    );
    const other = safe(() =>
      controller.post({ documentId: "bail-42", targetLang: "de" }),
    ) as { status: number };
    must(
      other.status === 201,
      `Same document, other language returned ${other.status}. Expected 201: it's a different job.`,
    );
  });

  test("GET → 200 job, or 404 { message }", () => {
    const { controller } = setup();
    safe(() => controller.post({ documentId: "bail-42", targetLang: "en" }));
    const found = safe(() => controller.get("job-1")) as {
      status: number;
      body: TranslationJob;
    };
    must(
      found.status === 200 && found.body?.id === "job-1",
      `GET job-1 returned ${found.status} ${show(found.body)}. Expected 200 + the job.`,
    );
    const missing = safe(() => controller.get("nope"));
    must(
      !(missing instanceof Error),
      `GET of an unknown id threw: ${(missing as Error).message}. Return 404.`,
    );
    const { status, body } = missing as {
      status: number;
      body: { message?: string };
    };
    must(
      status === 404 && typeof body?.message === "string",
      `GET of an unknown id returned ${status} ${show(body)}. Expected 404 { message }.`,
    );
  });

  test("updateProgress → running, then done", () => {
    const { controller, service } = setup();
    safe(() => controller.post({ documentId: "bail-42", targetLang: "en" }));
    const running = safe(() => service.updateProgress("job-1", 0.5));
    must(
      !(running instanceof Error),
      `updateProgress threw: ${(running as Error).message}`,
    );
    const afterHalf = (
      safe(() => controller.get("job-1")) as { body: TranslationJob }
    ).body;
    must(
      afterHalf?.status === "running" && afterHalf.progress === 0.5,
      `After updateProgress(0.5), GET shows ${show(afterHalf)}. Expected running, 0.5. Save the updated job.`,
    );
    safe(() => service.updateProgress("job-1", 1));
    const afterDone = (
      safe(() => controller.get("job-1")) as { body: TranslationJob }
    ).body;
    must(
      afterDone?.status === "done",
      `After updateProgress(1) the status is ${show(afterDone?.status)}. Expected "done".`,
    );
    const again = safe(() =>
      controller.post({ documentId: "bail-42", targetLang: "en" }),
    ) as { status: number };
    must(
      again.status === 201,
      `Once done, a new POST for the same document returned ${again.status}. Expected 201: only queued/running jobs are reused.`,
    );
  });

  test("the service uses the injected repository", () => {
    const fake = { save: vi.fn(), findById: vi.fn(), findAll: vi.fn(() => []) };
    const service = new TranslationJobsService(
      fake,
      { add: vi.fn() },
      () => "job-x",
    );
    safe(() => service.create({ documentId: "bail-42", targetLang: "fr" }));
    must(
      fake.save.mock.calls.length === 1,
      "With a fake repository injected, create() never called its save(). Use this.repository, never `new InMemoryJobsRepository()` inside the service.",
    );
  });
});
