/**
 * Runs Python in the background. Served as a plain file because Pyodide needs a
 * module worker and Turbopack turns bundled workers into classic ones.
 * Messages are described in lib/python/protocol.ts.
 */
let runRequest = null;

const describe = (error) =>
  error instanceof Error ? error.message : String(error);

self.onmessage = async ({ data }) => {
  if (data.type === "init") {
    try {
      const { loadPyodide } = await import(`${data.indexURL}pyodide.mjs`);
      const pyodide = await loadPyodide({ indexURL: data.indexURL });
      pyodide.runPython(data.harness);
      runRequest = pyodide.globals.get("run_request");
      self.postMessage({ type: "ready" });
    } catch (error) {
      self.postMessage({ type: "loadError", message: describe(error) });
    }
    return;
  }

  try {
    const report = JSON.parse(runRequest(JSON.stringify(data.request)));
    self.postMessage({ type: "result", id: data.id, report });
  } catch (error) {
    // Python itself failed, for example by running out of memory.
    self.postMessage({ type: "crash", id: data.id, message: describe(error) });
  }
};
