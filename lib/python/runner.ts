import { HARNESS } from "./harness";
import {
  PYODIDE_URL,
  type FromWorker,
  type RunReport,
  type RunRequest,
  type ToWorker,
} from "./protocol";

export type RunOutcome =
  | { status: "done"; report: RunReport }
  | { status: "timeout" | "crash" | "loadError" };

export type RunnerWorker = Pick<
  Worker,
  "postMessage" | "terminate" | "onmessage" | "onerror"
>;

const RUN_TIMEOUT_MS = 10_000;
const WORKER_URL = "/python-worker.mjs";

const createWorker = (): RunnerWorker =>
  new Worker(WORKER_URL, { type: "module" });

/**
 * Runs Python in a background worker. A worker that hangs or crashes is thrown
 * away and replaced, so the page always stays usable.
 */
export class PythonRunner {
  private worker: RunnerWorker | null = null;
  private ready: Promise<boolean> | null = null;
  private pending: {
    id: number;
    finish: (outcome: RunOutcome) => void;
  } | null = null;
  private nextId = 1;

  constructor(
    private readonly spawn: () => RunnerWorker = createWorker,
    private readonly timeoutMs = RUN_TIMEOUT_MS,
  ) {}

  /** Starts downloading Python. Resolves to false if that fails. */
  load(): Promise<boolean> {
    this.ready ??= new Promise<boolean>((resolve) => {
      const worker = this.spawn();
      this.worker = worker;

      worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
        if (data.type === "ready") return resolve(true);
        if (data.type === "loadError") {
          this.reset();
          return resolve(false);
        }
        if (data.id !== this.pending?.id) return;
        if (data.type === "result") {
          this.pending.finish({ status: "done", report: data.report });
        } else {
          this.pending.finish({ status: "crash" });
          this.restart();
        }
      };
      worker.onerror = () => {
        const { pending } = this;
        this.reset();
        pending?.finish({ status: "crash" });
        resolve(false);
      };
      this.post({ type: "init", indexURL: PYODIDE_URL, harness: HARNESS });
    });
    return this.ready;
  }

  async run(request: RunRequest): Promise<RunOutcome> {
    if (!(await this.load())) return { status: "loadError" };
    if (this.pending) throw new Error("A program is already running");

    return new Promise((resolve) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending?.finish({ status: "timeout" });
        this.restart();
      }, this.timeoutMs);
      this.pending = {
        id,
        finish: (outcome) => {
          clearTimeout(timer);
          this.pending = null;
          resolve(outcome);
        },
      };
      this.post({ type: "run", id, request });
    });
  }

  dispose() {
    const { pending } = this;
    this.reset();
    pending?.finish({ status: "crash" });
  }

  private post(message: ToWorker) {
    this.worker?.postMessage(message);
  }

  private reset() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
  }

  private restart() {
    this.reset();
    void this.load();
  }
}
