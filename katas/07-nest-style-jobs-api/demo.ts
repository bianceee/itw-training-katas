import { InMemoryJobsRepository } from './given';
import { TranslationJobsController, TranslationJobsService } from './starter';

// The "module": wire everything by hand, like Nest's DI container would.
const log = document.querySelector<HTMLPreElement>('#log')!;
const service = new TranslationJobsService(new InMemoryJobsRepository(), { add: (id) => print(`queue.add(${id})`) }, () => crypto.randomUUID().slice(0, 8));
const controller = new TranslationJobsController(service);

function print(line: string) {
  log.textContent = `${line}\n${log.textContent}`;
}

document.querySelector('#post')!.addEventListener('click', () => {
  const documentId = document.querySelector<HTMLInputElement>('#doc')!.value;
  const targetLang = document.querySelector<HTMLSelectElement>('#lang')!.value;
  const response = controller.post({ documentId, targetLang });
  print(`POST /translations → ${response.status} ${JSON.stringify(response.body)}`);
});
document.querySelector('#get')!.addEventListener('click', () => {
  const id = document.querySelector<HTMLInputElement>('#id')!.value;
  const response = controller.get(id);
  print(`GET /translations/${id} → ${response.status} ${JSON.stringify(response.body)}`);
});
