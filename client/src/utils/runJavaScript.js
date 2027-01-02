const workerSource = `
self.onmessage = async ({ data: { code, stdin } }) => {
  const send = self.postMessage.bind(self);
  const lines = [];
  const log = (...args) => {
    if (lines.length < 100) {
      lines.push(args.map((arg) => typeof arg === "object" ? JSON.stringify(arg) : String(arg))
        .join(" ").slice(0, 1000));
    }
  };
  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const result = await new AsyncFunction("console", "stdin", code)(
      { log, warn: log, error: log }, stdin
    );
    send({ output: result === undefined ? lines.join("\\n") :
      typeof result === "object" ? JSON.stringify(result) : String(result) });
  } catch (error) {
    send({ error: String(error).slice(0, 1000) });
  }
};
`;

const sandbox = `<!doctype html>
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:">
<script>
addEventListener("message", ({ source, data }) => {
  if (source !== parent) return;
  const url = URL.createObjectURL(new Blob([${JSON.stringify(workerSource)}], { type: "text/javascript" }));
  const worker = new Worker(url);
  const finish = (result) => {
    worker.terminate();
    URL.revokeObjectURL(url);
    parent.postMessage(result, "*");
  };
  const timer = setTimeout(() => finish({ error: "Execution timed out." }), 2000);
  worker.onmessage = ({ data }) => {
    clearTimeout(timer);
    finish(data);
  };
  worker.onerror = () => {
    clearTimeout(timer);
    finish({ error: "The JavaScript runner failed." });
  };
  worker.postMessage(data);
}, { once: true });
</script>`;

export function runJavaScript(code, stdin = "") {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.setAttribute("sandbox", "allow-scripts");
    frame.setAttribute("title", "JavaScript runner");
    frame.srcdoc = sandbox;

    const finish = (result) => {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      frame.remove();
      if (typeof result?.output === "string") resolve(result.output);
      else reject(new Error(result?.error || "Invalid runner output."));
    };
    const receive = ({ source, origin, data }) => {
      if (source === frame.contentWindow && origin === "null") finish(data);
    };
    const timer = setTimeout(() => finish({ error: "Execution timed out." }), 3000);
    window.addEventListener("message", receive);
    frame.onload = () => frame.contentWindow.postMessage({ code, stdin }, "*");
    document.body.append(frame);
  });
}
