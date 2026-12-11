import { buildDSVisualState } from "./dsStateTracker.js";
import { startNormalJavaExecution } from "./javaNormalRunner.js";
function createTokenStream(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      tokens: [],
      lines: [],
      hasMore: () => false,
      nextToken: () => null,
      nextLine: () => null
    };
  }
  const lines = rawInput.split(/\r?\n/);
  let lineIdx = 0;
  const tokens = trimmed.split(/\s+/);
  let tokenIdx = 0;
  return {
    tokens,
    lines,
    hasMore: () => tokenIdx < tokens.length,
    nextToken: () => {
      if (tokenIdx < tokens.length) {
        return tokens[tokenIdx++];
      }
      return null;
    },
    nextLine: () => {
      if (lineIdx < lines.length) {
        return lines[lineIdx++];
      }
      return null;
    }
  };
}
function splitTopLevelCommas(str) {
  const result = [];
  let current = "";
  let inQuote = null;
  let parenDepth = 0;
  let bracketDepth = 0;
  let braceDepth = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (inQuote) {
      current += ch;
      if (ch === inQuote && str[i - 1] !== "\\") {
        inQuote = null;
      }
    } else {
      if (ch === '"' || ch === "'") {
        inQuote = ch;
        current += ch;
      } else if (ch === "(") {
        parenDepth++;
        current += ch;
      } else if (ch === ")") {
        parenDepth--;
        current += ch;
      } else if (ch === "[") {
        bracketDepth++;
        current += ch;
      } else if (ch === "]") {
        bracketDepth--;
        current += ch;
      } else if (ch === "{") {
        braceDepth++;
        current += ch;
      } else if (ch === "}") {
        braceDepth--;
        current += ch;
      } else if (ch === "," && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
  }
  if (current.trim()) {
    result.push(current.trim());
  }
  return result;
}
function stripPythonComment(line) {
  let inQuote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuote) {
      if (ch === inQuote && line[i - 1] !== "\\") inQuote = null;
    } else {
      if (ch === '"' || ch === "'") inQuote = ch;
      else if (ch === "#") return line.slice(0, i);
    }
  }
  return line;
}
function transformToJsExpr(expr) {
  const parts = [];
  let inQuote = null;
  let current = "";
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (inQuote) {
      current += ch;
      if (ch === inQuote && expr[i - 1] !== "\\") {
        inQuote = null;
        parts.push(current);
        current = "";
      }
    } else {
      if (ch === '"' || ch === "'") {
        if (current) parts.push(current);
        current = ch;
        inQuote = ch;
      } else {
        current += ch;
      }
    }
  }
  if (current) parts.push(current);
  let js = parts.map((part) => {
    if (part.startsWith('"') && part.endsWith('"') || part.startsWith("'") && part.endsWith("'")) {
      return part;
    }
    return part.replace(/\bTrue\b/g, "true").replace(/\bFalse\b/g, "false").replace(/\bNone\b/g, "null").replace(/\bnot\s+in\b/g, "__PY_NOT_IN__").replace(/\bin\b/g, "__PY_IN__").replace(/\band\b/g, "&&").replace(/\bor\b/g, "||").replace(/\bnot\b/g, "!").replace(/\blen\(([^)]+)\)/g, "($1.length)").replace(/\bstr\(([^)]+)\)/g, "String($1)").replace(/\bint\(([^)]+)\)/g, "parseInt($1, 10)").replace(/\blist\(([^)]+)\.keys\(\)\)/g, "Object.keys($1)").replace(/\blist\(([^)]+)\.values\(\)\)/g, "Object.values($1)").replace(/\blist\(([^)]+)\)/g, "Array.from($1)").replace(/([a-zA-Z_]\w*)\[-(\d+)\]/g, "$1[$1.length - $2]").replace(/\[None\]\s*\*\s*([a-zA-Z0-9_]+)/g, "new Array($1).fill(null)").replace(/(\S+)\s*\/\/\s*(\S+)/g, "Math.trunc(($1) / ($2))");
  }).join("");
  js = js.replace(/([a-zA-Z0-9_."'\[\]]+)\s+__PY_NOT_IN__\s+([a-zA-Z0-9_."'\[\]]+)/g, "!__pyIn($1, $2)");
  js = js.replace(/([a-zA-Z0-9_."'\[\]]+)\s+__PY_IN__\s+([a-zA-Z0-9_."'\[\]]+)/g, "__pyIn($1, $2)");
  return js;
}
function __pyIn(needle, container) {
  if (Array.isArray(container) || typeof container === "string") {
    return container.includes(needle);
  }
  if (container && typeof container === "object") {
    return Object.prototype.hasOwnProperty.call(container, needle);
  }
  return false;
}
function evaluateExpression(expr, scope, extraFns = {}) {
  expr = expr.trim();
  if (!expr) return void 0;
  if (Object.prototype.hasOwnProperty.call(scope, expr)) {
    return scope[expr];
  }
  if (expr.startsWith('f"') && expr.endsWith('"')) {
    const inner = expr.slice(2, -1);
    return inner.replace(/\{([^}]+)\}/g, (_, subExpr) => {
      const val = evaluateExpression(subExpr, scope, extraFns);
      return val !== void 0 ? Array.isArray(val) ? `[${val.join(", ")}]` : String(val) : "";
    });
  }
  if (expr.startsWith("f'") && expr.endsWith("'")) {
    const inner = expr.slice(2, -1);
    return inner.replace(/\{([^}]+)\}/g, (_, subExpr) => {
      const val = evaluateExpression(subExpr, scope, extraFns);
      return val !== void 0 ? Array.isArray(val) ? `[${val.join(", ")}]` : String(val) : "";
    });
  }
  if (expr.startsWith('"') && expr.endsWith('"') && expr.indexOf('"', 1) === expr.length - 1 || expr.startsWith("'") && expr.endsWith("'") && expr.indexOf("'", 1) === expr.length - 1) {
    return expr.slice(1, -1);
  }
  if (/^-?\d+(\.\d+)?$/.test(expr)) {
    return expr.includes(".") ? parseFloat(expr) : parseInt(expr, 10);
  }
  if (expr === "true" || expr === "True") return true;
  if (expr === "false" || expr === "False") return false;
  if (expr === "null" || expr === "None") return null;
  const arrIndexMatch = expr.match(/^([a-zA-Z_]\w*)\[([^\]]+)\]$/);
  if (arrIndexMatch) {
    const arrName = arrIndexMatch[1];
    let idx = evaluateExpression(arrIndexMatch[2], scope, extraFns);
    if (Array.isArray(scope[arrName]) && typeof idx === "number") {
      if (idx < 0) idx = scope[arrName].length + idx;
      return scope[arrName][idx];
    }
    if (scope[arrName] && typeof scope[arrName] === "object" && idx !== void 0) {
      return scope[arrName][idx];
    }
  }
  const popMatch = expr.match(/^([a-zA-Z_]\w*)\.pop\s*\((.*)\)$/);
  if (popMatch) {
    const target = scope[popMatch[1]];
    if (Array.isArray(target)) {
      if (target.length === 0) throw new Error("IndexError: pop from empty list.");
      const arg = popMatch[2].trim();
      return arg === "0" ? target.shift() : target.pop();
    }
  }
  const ctorMatch = expr.match(/^([A-Z]\w*)\s*\((.*)\)$/);
  if (ctorMatch && !extraFns[ctorMatch[1]]) {
    const clsName = ctorMatch[1];
    const arg = ctorMatch[2].trim();
    const innerVal = arg ? evaluateExpression(arg, scope, extraFns) : null;
    if (clsName === "TreeNode") {
      return { val: innerVal, left: null, right: null };
    }
    return { val: innerVal, next: null, prev: null };
  }
  try {
    const jsExpr = transformToJsExpr(expr);
    const validKeys = ["__pyIn"];
    const validVals = [__pyIn];
    for (const [k, v] of Object.entries(extraFns)) {
      if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k)) {
        validKeys.push(k);
        validVals.push(v);
      }
    }
    for (const [k, v] of Object.entries(scope)) {
      if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k)) {
        validKeys.push(k);
        validVals.push(v);
      }
    }
    const fn = new Function(...validKeys, `return (${jsExpr});`);
    return fn(...validVals);
  } catch {
    return void 0;
  }
}
function runUserCode(code, language, rawInput, isDryRun = false, targetDs = "arrays") {
  const trimmedCode = code.trim();
  if (!trimmedCode) {
    return {
      output: "",
      error: "Empty code: Please enter your program in the editor."
    };
  }
  if (language === "java") {
    const res = startNormalJavaExecution(code, rawInput, isDryRun, targetDs);
    return {
      output: res.output,
      error: res.error,
      steps: res.steps,
      finalDsVisualState: res.finalDsVisualState
    };
  }
  const stdin = createTokenStream(rawInput);
  const codeLines = code.split("\n");
  const scope = {};
  const steps = [];
  let currentOutput = "";
  let primaryArrayName = null;
  let sortedIndices = [];
  const recordStep = (lineNum, explanation, comparing = [], swapped = []) => {
    if (!isDryRun) return;
    const varSnapshot = {};
    for (const [k, v] of Object.entries(scope)) {
      if (k.startsWith("__")) continue;
      if (Array.isArray(v)) {
        varSnapshot[k] = `[${v.join(", ")}]`;
      } else if (typeof v === "object" && v !== null) {
        try {
          varSnapshot[k] = JSON.stringify(v);
        } catch {
          varSnapshot[k] = "{Object}";
        }
      } else {
        varSnapshot[k] = v;
      }
    }
    const currentArr = primaryArrayName && Array.isArray(scope[primaryArrayName]) ? [...scope[primaryArrayName]] : void 0;
    let currentDsVisualState = void 0;
    try {
      currentDsVisualState = buildDSVisualState(targetDs, scope, {
        comparing,
        swapped,
        explanation,
        primaryArrayName
      });
    } catch {
      currentDsVisualState = void 0;
    }
    steps.push({
      stepNumber: steps.length + 1,
      activeLine: lineNum,
      explanation,
      variables: varSnapshot,
      array: currentArr,
      comparing,
      swapped,
      sorted: [...sortedIndices],
      outputSoFar: currentOutput,
      callStack: ["<module>"],
      dsVisualState: currentDsVisualState
    });
  };
  try {
    const numberedLines = codeLines.map((line, i) => ({ line, lineNum: i + 1 }));
    const ctx = {
      stdin,
      scope,
      recordStep,
      writeOutput: (txt) => {
        currentOutput += txt;
      },
      setPrimaryArray: (name) => {
        primaryArrayName = name;
      },
      sortedIndices,
      funcs: {},
      safetyCounter: 0
    };
    executePythonLines(numberedLines, ctx);
    if (isDryRun) {
      if (steps.length === 0) {
        recordStep(1, "Program execution began.");
      }
      const lastArr = primaryArrayName && Array.isArray(scope[primaryArrayName]) ? scope[primaryArrayName] : [];
      if (lastArr.length > 0) {
        sortedIndices = Array.from({ length: lastArr.length }, (_, i) => i);
      }
      recordStep(codeLines.length, "Program execution completed.");
    }
    let finalDsVisualState = void 0;
    try {
      finalDsVisualState = buildDSVisualState(targetDs, scope, {
        explanation: "Program execution completed.",
        primaryArrayName
      });
    } catch {
      finalDsVisualState = void 0;
    }
    return {
      output: currentOutput || "(Program executed with no output)",
      steps: isDryRun ? steps : void 0,
      finalDsVisualState
    };
  } catch (err) {
    return {
      output: currentOutput,
      error: err?.message || "Execution error"
    };
  }
}
function collectIndentedBlock(lines, startIdx, baseIndent) {
  const block = [];
  let pc = startIdx;
  while (pc < lines.length) {
    const raw = lines[pc].line;
    const stripped = stripPythonComment(raw).trim();
    if (!stripped) {
      pc++;
      continue;
    }
    const indent = raw.match(/^(\s*)/)?.[1].length || 0;
    if (indent <= baseIndent) break;
    block.push(lines[pc]);
    pc++;
  }
  return { block, nextIdx: pc };
}
function resolveLValueParent(targetExpr, scope, extraFns) {
  const dotIdx = targetExpr.lastIndexOf(".");
  const bracketIdx = targetExpr.lastIndexOf("[");
  if (bracketIdx > dotIdx && targetExpr.endsWith("]")) {
    const containerExpr = targetExpr.slice(0, bracketIdx).trim();
    const keyExpr = targetExpr.slice(bracketIdx + 1, -1).trim();
    const container = evaluateExpression(containerExpr, scope, extraFns);
    let key = evaluateExpression(keyExpr, scope, extraFns);
    if (Array.isArray(container) && typeof key === "number" && key < 0) {
      key = container.length + key;
    }
    return container && typeof container === "object" ? { obj: container, prop: key } : null;
  }
  if (dotIdx > 0) {
    const objExpr = targetExpr.slice(0, dotIdx).trim();
    const prop = targetExpr.slice(dotIdx + 1).trim();
    const obj = evaluateExpression(objExpr, scope, extraFns);
    return obj && typeof obj === "object" ? { obj, prop } : null;
  }
  return null;
}
function executePythonLines(lines, ctx) {
  const MAX_STEPS = 1200;
  let pc = 0;
  let swapPattern = null;
  const { scope, stdin, recordStep, writeOutput, setPrimaryArray } = ctx;
  const pyFns = {};
  for (const [fnName, fnDef] of Object.entries(ctx.funcs)) {
    pyFns[fnName] = (...callArgs) => {
      const saved = {};
      const hadKey = {};
      fnDef.params.forEach((p, idx) => {
        hadKey[p] = Object.prototype.hasOwnProperty.call(scope, p);
        saved[p] = scope[p];
        scope[p] = callArgs[idx];
      });
      const sig = executePythonLines(fnDef.body, ctx);
      fnDef.params.forEach((p) => {
        if (hadKey[p]) scope[p] = saved[p];
        else delete scope[p];
      });
      return sig.type === "return" ? sig.value : void 0;
    };
  }
  while (pc < lines.length) {
    if (++ctx.safetyCounter > MAX_STEPS) {
      throw new Error("Execution limit reached (possible infinite loop). Maximum trace step limit is 1200.");
    }
    const rawLine = lines[pc].line;
    const lineNum = lines[pc].lineNum;
    const trimmed = stripPythonComment(rawLine).trim();
    if (!trimmed) {
      pc++;
      continue;
    }
    const baseIndent = rawLine.match(/^(\s*)/)?.[1].length || 0;
    if (trimmed.includes("{") && !trimmed.includes("}") || trimmed.includes("[") && !trimmed.includes("]")) {
      let combined = trimmed;
      let nextPc = pc + 1;
      let braceBalance = (combined.match(/\{/g) || []).length - (combined.match(/\}/g) || []).length;
      let bracketBalance = (combined.match(/\[/g) || []).length - (combined.match(/\]/g) || []).length;
      while (nextPc < lines.length && (braceBalance > 0 || bracketBalance > 0)) {
        const sub = stripPythonComment(lines[nextPc].line).trim();
        combined += " " + sub;
        braceBalance = (combined.match(/\{/g) || []).length - (combined.match(/\}/g) || []).length;
        bracketBalance = (combined.match(/\[/g) || []).length - (combined.match(/\]/g) || []).length;
        nextPc++;
      }
      const assignM = combined.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
      if (assignM) {
        const val = evaluateExpression(assignM[2], scope, pyFns);
        scope[assignM[1]] = val;
        if (Array.isArray(val)) setPrimaryArray(assignM[1]);
        recordStep(lineNum, `Initialized '${assignM[1]}'.`);
        pc = nextPc;
        continue;
      }
    }
    if (trimmed === "break") {
      recordStep(lineNum, "Break out of loop.");
      return { type: "break" };
    }
    if (trimmed === "continue") {
      recordStep(lineNum, "Continue to next loop iteration.");
      return { type: "continue" };
    }
    if (trimmed === "pass") {
      pc++;
      continue;
    }
    if (trimmed.startsWith("return")) {
      const expr = trimmed.slice(6).trim();
      const val = expr ? evaluateExpression(expr, scope, pyFns) : void 0;
      recordStep(lineNum, `Return ${val !== void 0 ? val : ""}`.trim());
      return { type: "return", value: val };
    }
    if (trimmed.startsWith("class ")) {
      recordStep(lineNum, `Defined class ${trimmed.slice(6).replace(":", "").trim()}`);
      const collected = collectIndentedBlock(lines, pc + 1, baseIndent);
      pc = collected.nextIdx;
      continue;
    }
    const defMatch = trimmed.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:$/);
    if (defMatch) {
      const fnName = defMatch[1];
      const params = defMatch[2].split(",").map((s) => s.trim()).filter(Boolean);
      const collected = collectIndentedBlock(lines, pc + 1, baseIndent);
      ctx.funcs[fnName] = { name: fnName, params, body: collected.block };
      pyFns[fnName] = (...callArgs) => {
        const saved = {};
        const hadKey = {};
        params.forEach((p, idx) => {
          hadKey[p] = Object.prototype.hasOwnProperty.call(scope, p);
          saved[p] = scope[p];
          scope[p] = callArgs[idx];
        });
        const sig = executePythonLines(collected.block, ctx);
        params.forEach((p) => {
          if (hadKey[p]) scope[p] = saved[p];
          else delete scope[p];
        });
        return sig.type === "return" ? sig.value : void 0;
      };
      recordStep(lineNum, `Defined function def ${fnName}(${params.join(", ")})`);
      pc = collected.nextIdx;
      continue;
    }
    const inputAssign = trimmed.match(/^([a-zA-Z_]\w*)\s*=\s*(int\s*\(\s*)?input\s*\(\s*\)?\s*\)?$/);
    if (inputAssign) {
      const varName = inputAssign[1];
      const isInt = !!inputAssign[2];
      const token = stdin.nextToken();
      if (token === null) {
        throw new Error(`EOFError: EOF when reading input for '${varName}'. Please enter input in Custom Input.`);
      }
      const val = isInt ? parseInt(token, 10) : token;
      scope[varName] = val;
      recordStep(lineNum, `Read '${varName} = ${val}' from stdin.`);
      pc++;
      continue;
    }
    const arrayInput = trimmed.match(/^([a-zA-Z_]\w*)\s*=\s*list\s*\(\s*map\s*\(\s*int\s*,\s*input\s*\(\s*\)\.split\s*\(\s*\)\s*\)\s*\)$/);
    if (arrayInput) {
      const arrName = arrayInput[1];
      const readCount = scope["n"] || 100;
      const elements = [];
      for (let i = 0; i < readCount; i++) {
        if (!stdin.hasMore()) {
          if (elements.length === 0) throw new Error(`EOFError: Stdin is empty while reading '${arrName}'.`);
          break;
        }
        const tok = stdin.nextToken();
        if (tok !== null) elements.push(parseInt(tok, 10));
      }
      scope[arrName] = elements;
      setPrimaryArray(arrName);
      recordStep(lineNum, `Initialized array '${arrName}' = [${elements.join(", ")}]`);
      pc++;
      continue;
    }
    const printMatch = trimmed.match(/^print\s*\((.*)\)$/);
    if (printMatch) {
      const argsExpr = printMatch[1].trim();
      const evaluatedArgs = [];
      if (argsExpr) {
        const parts = splitTopLevelCommas(argsExpr);
        for (const part of parts) {
          const val = evaluateExpression(part, scope, pyFns);
          if (val !== void 0) {
            evaluatedArgs.push(Array.isArray(val) ? `[${val.join(", ")}]` : String(val));
          } else {
            evaluatedArgs.push(part);
          }
        }
      }
      const outText = evaluatedArgs.join(" ") + "\n";
      writeOutput(outText);
      recordStep(lineNum, `Printed: ${outText.trim()}`);
      pc++;
      continue;
    }
    const whileMatch = trimmed.match(/^while\s+(.+?)\s*:$/);
    if (whileMatch) {
      const condExpr = whileMatch[1];
      const { block, nextIdx } = collectIndentedBlock(lines, pc + 1, baseIndent);
      let elseBlock = null;
      let afterIdx = nextIdx;
      if (nextIdx < lines.length) {
        const maybeElseRaw = lines[nextIdx].line;
        const maybeElseTrim = stripPythonComment(maybeElseRaw).trim();
        const maybeElseIndent = maybeElseRaw.match(/^(\s*)/)?.[1].length || 0;
        if (maybeElseIndent === baseIndent && maybeElseTrim === "else:") {
          const collectedElse = collectIndentedBlock(lines, nextIdx + 1, baseIndent);
          elseBlock = collectedElse.block;
          afterIdx = collectedElse.nextIdx;
        }
      }
      let brokeOut = false;
      while (Boolean(evaluateExpression(condExpr, scope, pyFns))) {
        if (++ctx.safetyCounter > MAX_STEPS) {
          throw new Error("Execution limit reached (possible infinite loop).");
        }
        recordStep(lineNum, `While condition '${condExpr}' is true.`);
        const sig = executePythonLines(block, ctx);
        if (sig.type === "break") {
          brokeOut = true;
          break;
        }
        if (sig.type === "return") return sig;
      }
      if (!brokeOut && elseBlock) {
        recordStep(lineNum, `While loop finished; executing else branch.`);
        const sig = executePythonLines(elseBlock, ctx);
        if (sig.type === "return") return sig;
      }
      pc = afterIdx;
      continue;
    }
    const forRangeMatch = trimmed.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+range\((.*)\)\s*:$/);
    if (forRangeMatch) {
      const loopVar = forRangeMatch[1];
      const rangeArgs = splitTopLevelCommas(forRangeMatch[2]);
      let start = 0, stop = 0, step = 1;
      if (rangeArgs.length === 1) {
        stop = Number(evaluateExpression(rangeArgs[0], scope, pyFns)) || 0;
      } else if (rangeArgs.length >= 2) {
        start = Number(evaluateExpression(rangeArgs[0], scope, pyFns)) || 0;
        stop = Number(evaluateExpression(rangeArgs[1], scope, pyFns)) || 0;
        if (rangeArgs.length === 3) step = Number(evaluateExpression(rangeArgs[2], scope, pyFns)) || 1;
      }
      const { block, nextIdx } = collectIndentedBlock(lines, pc + 1, baseIndent);
      for (let v = start; step > 0 ? v < stop : v > stop; v += step) {
        scope[loopVar] = v;
        recordStep(lineNum, `Loop '${loopVar} = ${v}'`);
        const sig = executePythonLines(block, ctx);
        if (sig.type === "break") break;
        if (sig.type === "return") return sig;
      }
      pc = nextIdx;
      continue;
    }
    const forEachMatch = trimmed.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+?)\s*:$/);
    if (forEachMatch) {
      const loopVar = forEachMatch[1];
      const iterableVal = evaluateExpression(forEachMatch[2], scope, pyFns);
      const { block, nextIdx } = collectIndentedBlock(lines, pc + 1, baseIndent);
      const items = Array.isArray(iterableVal) ? iterableVal : typeof iterableVal === "string" ? iterableVal.split("") : iterableVal && typeof iterableVal === "object" ? Object.keys(iterableVal) : [];
      for (const item of items) {
        scope[loopVar] = item;
        recordStep(lineNum, `Loop '${loopVar} = ${Array.isArray(item) ? `[${item.join(", ")}]` : item}'`);
        const sig = executePythonLines(block, ctx);
        if (sig.type === "break") break;
        if (sig.type === "return") return sig;
      }
      pc = nextIdx;
      continue;
    }
    const ifMatch = trimmed.match(/^if\s+(.+?)\s*:$/);
    if (ifMatch) {
      const branches = [];
      const first = collectIndentedBlock(lines, pc + 1, baseIndent);
      branches.push({ condExpr: ifMatch[1], lineNum, block: first.block });
      let cursor = first.nextIdx;
      while (cursor < lines.length) {
        const nextRaw = lines[cursor].line;
        const nextTrim = stripPythonComment(nextRaw).trim();
        const nextIndent = nextRaw.match(/^(\s*)/)?.[1].length || 0;
        if (nextIndent !== baseIndent) break;
        const elifM = nextTrim.match(/^elif\s+(.+?)\s*:$/);
        if (elifM) {
          const b = collectIndentedBlock(lines, cursor + 1, baseIndent);
          branches.push({ condExpr: elifM[1], lineNum: lines[cursor].lineNum, block: b.block });
          cursor = b.nextIdx;
        } else if (nextTrim === "else:") {
          const b = collectIndentedBlock(lines, cursor + 1, baseIndent);
          branches.push({ condExpr: null, lineNum: lines[cursor].lineNum, block: b.block });
          cursor = b.nextIdx;
          break;
        } else {
          break;
        }
      }
      for (const br of branches) {
        if (br.condExpr === null) {
          recordStep(br.lineNum, "Executing else branch.");
          const sig = executePythonLines(br.block, ctx);
          if (sig.type !== "none") return sig;
          break;
        }
        let comparingIndices = [];
        const compMatch = br.condExpr.match(/([a-zA-Z_]\w*)\[([^\]]+)\]\s*(?:>|<|>=|<=|==|!=)\s*([a-zA-Z_]\w*)\[([^\]]+)\]/);
        if (compMatch) {
          const idx1 = evaluateExpression(compMatch[2], scope, pyFns);
          const idx2 = evaluateExpression(compMatch[4], scope, pyFns);
          if (typeof idx1 === "number" && typeof idx2 === "number") comparingIndices = [idx1, idx2];
        }
        const condRes = Boolean(evaluateExpression(br.condExpr, scope, pyFns));
        recordStep(
          br.lineNum,
          `Evaluated '${br.condExpr}' -> ${condRes ? "True" : "False"}`,
          comparingIndices
        );
        if (condRes) {
          const sig = executePythonLines(br.block, ctx);
          if (sig.type !== "none") return sig;
          break;
        }
      }
      pc = cursor;
      continue;
    }
    const swapMatch = trimmed.match(/^([a-zA-Z_]\w*)\[([^\]]+)\]\s*,\s*\1\[([^\]]+)\]\s*=\s*\1\[([^\]]+)\]\s*,\s*\1\[([^\]]+)\]$/);
    if (swapMatch) {
      const arrName = swapMatch[1];
      let idx1 = evaluateExpression(swapMatch[2], scope, pyFns);
      let idx2 = evaluateExpression(swapMatch[3], scope, pyFns);
      if (Array.isArray(scope[arrName])) {
        const arr = scope[arrName];
        if (typeof idx1 === "number" && idx1 < 0) idx1 = arr.length + idx1;
        if (typeof idx2 === "number" && idx2 < 0) idx2 = arr.length + idx2;
        const temp = arr[idx1];
        arr[idx1] = arr[idx2];
        arr[idx2] = temp;
        recordStep(lineNum, `Swapped ${arrName}[${idx1}] and ${arrName}[${idx2}].`, [], [idx1, idx2]);
      }
      pc++;
      continue;
    }
    const appendMatch = trimmed.match(/^([a-zA-Z_]\w*)\.append\s*\((.*)\)$/);
    if (appendMatch) {
      const varName = appendMatch[1];
      const val = evaluateExpression(appendMatch[2], scope, pyFns);
      if (!scope[varName]) scope[varName] = [];
      if (Array.isArray(scope[varName])) {
        scope[varName].push(val);
        setPrimaryArray(varName);
        recordStep(lineNum, `Appended ${val} to '${varName}'.`);
      }
      pc++;
      continue;
    }
    const popStmt = trimmed.match(/^([a-zA-Z_]\w*)\.pop\s*\((.*)\)$/);
    if (popStmt) {
      const varName = popStmt[1];
      const arg = popStmt[2].trim();
      if (Array.isArray(scope[varName]) && scope[varName].length > 0) {
        const removed = arg === "0" ? scope[varName].shift() : scope[varName].pop();
        recordStep(lineNum, `Popped ${removed} from '${varName}'.`);
      }
      pc++;
      continue;
    }
    const delMatch = trimmed.match(/^del\s+([a-zA-Z_]\w*)\[([^\]]+)\]$/);
    if (delMatch) {
      const dictName = delMatch[1];
      const keyVal = evaluateExpression(delMatch[2], scope, pyFns);
      if (scope[dictName]) {
        delete scope[dictName][keyVal];
        recordStep(lineNum, `Deleted key '${keyVal}' from '${dictName}'.`);
      }
      pc++;
      continue;
    }
    const compoundMatch = trimmed.match(/^([a-zA-Z_]\w*)\s*(\+=|-=|\*=|\/=|%=)\s*(.+)$/);
    if (compoundMatch) {
      const varName = compoundMatch[1];
      const op = compoundMatch[2];
      const val = evaluateExpression(compoundMatch[3], scope, pyFns);
      if (op === "+=") scope[varName] = (scope[varName] ?? 0) + val;
      else if (op === "-=") scope[varName] = (scope[varName] ?? 0) - val;
      else if (op === "*=") scope[varName] = (scope[varName] ?? 0) * val;
      else if (op === "/=") scope[varName] = (scope[varName] ?? 0) / val;
      else if (op === "%=") scope[varName] = (scope[varName] ?? 0) % val;
      recordStep(lineNum, `Updated '${varName} = ${scope[varName]}'.`);
      pc++;
      continue;
    }
    const eqPos = trimmed.indexOf("=");
    if (eqPos > 0 && trimmed[eqPos - 1] !== "!" && trimmed[eqPos - 1] !== "<" && trimmed[eqPos - 1] !== ">" && trimmed[eqPos + 1] !== "=") {
      const lhs = trimmed.slice(0, eqPos).trim();
      const rhs = trimmed.slice(eqPos + 1).trim();
      const lvParent = resolveLValueParent(lhs, scope, pyFns);
      if (lvParent) {
        const val = evaluateExpression(rhs, scope, pyFns);
        lvParent.obj[lvParent.prop] = val;
        const directIdxM = lhs.match(/^([a-zA-Z_]\w*)\[([^\]]+)\]$/);
        if (directIdxM && swapPattern && swapPattern.arrName === directIdxM[1]) {
          const targetName = directIdxM[1];
          const indexVal = lvParent.prop;
          if (!swapPattern.step1Done && indexVal === swapPattern.idxA) {
            const m2 = rhs.match(/^([a-zA-Z_]\w*)\[([^\]]+)\]$/);
            if (m2 && m2[1] === targetName) {
              swapPattern.step1Done = true;
              swapPattern.idxB = evaluateExpression(m2[2], scope, pyFns);
            }
          } else if (swapPattern.step1Done && typeof swapPattern.idxB === "number" && indexVal === swapPattern.idxB && rhs === swapPattern.tempVar) {
            const swA = swapPattern.idxA;
            const swB = swapPattern.idxB;
            swapPattern = null;
            recordStep(lineNum, `Swapped ${targetName}[${swA}] and ${targetName}[${swB}].`, [], [swA, swB]);
            pc++;
            continue;
          }
        }
        recordStep(lineNum, `Updated ${lhs}.`);
        pc++;
        continue;
      }
      if (/^[a-zA-Z_]\w*$/.test(lhs)) {
        const val = evaluateExpression(rhs, scope, pyFns);
        scope[lhs] = val;
        if (Array.isArray(val)) setPrimaryArray(lhs);
        const arrElemMatch = rhs.match(/^([a-zA-Z_]\w*)\[([^\]]+)\]$/);
        if (arrElemMatch && Array.isArray(scope[arrElemMatch[1]])) {
          swapPattern = {
            tempVar: lhs,
            arrName: arrElemMatch[1],
            idxA: evaluateExpression(arrElemMatch[2], scope, pyFns),
            step1Done: false
          };
        } else {
          swapPattern = null;
        }
        recordStep(
          lineNum,
          `Assigned '${lhs} = ${Array.isArray(val) ? `[${val.join(", ")}]` : typeof val === "object" && val ? val.val ?? "{Object}" : val}'.`
        );
        pc++;
        continue;
      }
    }
    evaluateExpression(trimmed, scope, pyFns);
    recordStep(lineNum, `Executed: ${trimmed}`);
    pc++;
  }
  return { type: "none" };
}
export {
  createTokenStream,
  evaluateExpression,
  runUserCode,
  splitTopLevelCommas
};
