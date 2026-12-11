import { runUserCode } from "./codeRunner.js";
import { buildDSVisualState } from "./dsStateTracker.js";
import { getAuthToken } from "./apiClient.js";
function safeBuildVisual(targetDs, scope, explanation) {
  if (!targetDs) return void 0;
  try {
    return buildDSVisualState(targetDs, scope, { explanation });
  } catch {
    return void 0;
  }
}
async function executeBackendProgram(language, code, stdin, mode, targetDs) {
  try {
    const headers = { "Content-Type": "application/json" };
    const token = getAuthToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    const response = await fetch("/api/execute", {
      method: "POST",
      headers,
      body: JSON.stringify({
        language,
        code,
        stdin,
        target_ds: targetDs || "normal",
        mode: language === "python" && mode === "trace" ? "trace" : "run"
      })
    });
    const data = await response.json();
    if (data.status === "error") {
      if (data.runtimeMissing && language === "python") {
        const fallback = runUserCode(code, "python", stdin, mode === "trace", targetDs || "arrays");
        if (fallback.error) {
          return {
            status: "error",
            stage: "runtime",
            output: fallback.output || "",
            error: fallback.error
          };
        }
        return {
          status: "completed",
          output: fallback.output,
          steps: fallback.steps,
          finalDsVisualState: fallback.finalDsVisualState
        };
      }
      return {
        status: "error",
        stage: data.stage,
        output: data.output || "",
        error: data.error || "Execution failed."
      };
    }
    const stdout = data.output ?? "";
    if (language === "python" && mode === "trace" && Array.isArray(data.steps)) {
      const mappedSteps = data.steps.map((s, idx) => ({
        stepNumber: idx + 1,
        activeLine: s.line,
        explanation: s.explanation,
        variables: s.variables || {},
        comparing: [],
        swapped: [],
        sorted: [],
        outputSoFar: s.outputSoFar ?? "",
        callStack: s.callStack?.length ? s.callStack : ["<module>"],
        dsVisualState: safeBuildVisual(targetDs, s.rawScope || {}, s.explanation),
        normalTrace: {
          kind: idx === data.steps.length - 1 ? "complete" : "info",
          label: `Line ${s.line}`,
          detail: s.explanation
        }
      }));
      const lastStep = mappedSteps[mappedSteps.length - 1];
      return {
        status: "completed",
        output: stdout,
        steps: mappedSteps,
        finalDsVisualState: lastStep?.dsVisualState
      };
    }
    let finalDsVisualState;
    if (language === "python" && targetDs && mode === "run") {
      try {
        const localTrace = runUserCode(code, "python", stdin, false, targetDs);
        if (!localTrace.error) {
          finalDsVisualState = localTrace.finalDsVisualState;
        }
      } catch {
      }
    }
    return {
      status: "completed",
      output: stdout,
      finalDsVisualState
    };
  } catch (networkErr) {
    if (language === "python") {
      const fallback = runUserCode(code, "python", stdin, mode === "trace", targetDs || "arrays");
      if (fallback.error) {
        return {
          status: "error",
          stage: "runtime",
          output: fallback.output || "",
          error: fallback.error
        };
      }
      return {
        status: "completed",
        output: fallback.output,
        steps: fallback.steps,
        finalDsVisualState: fallback.finalDsVisualState
      };
    }
    const msg = networkErr instanceof Error ? networkErr.message : String(networkErr);
    return {
      status: "error",
      stage: "runtime",
      output: "",
      error: `Unable to reach ${language.toUpperCase()} compiler service (${msg}).`
    };
  }
}
export {
  executeBackendProgram
};
