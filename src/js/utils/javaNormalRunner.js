import { buildDSVisualState } from "./dsStateTracker.js";
const KEYWORDS = /* @__PURE__ */ new Set([
  "public",
  "private",
  "protected",
  "static",
  "final",
  "class",
  "void",
  "return",
  "if",
  "else",
  "for",
  "while",
  "do",
  "switch",
  "case",
  "default",
  "break",
  "continue",
  "new",
  "true",
  "false",
  "null",
  "import",
  "package",
  "this"
]);
const PRIMITIVE_TYPES = /* @__PURE__ */ new Set([
  "int",
  "long",
  "double",
  "float",
  "boolean",
  "char",
  "byte",
  "short",
  "void"
]);
const KNOWN_TYPE_IDENTS = /* @__PURE__ */ new Set([
  "String",
  "Scanner",
  "StringBuilder",
  "Object",
  "Integer",
  "Double",
  "Long",
  "Boolean",
  "Character",
  "Stack",
  "Queue",
  "Deque",
  "ArrayDeque",
  "LinkedList",
  "ArrayList",
  "List",
  "PriorityQueue",
  "HashMap",
  "Map",
  "TreeMap",
  "HashSet",
  "Set",
  "TreeSet"
]);
const MULTI_OPS = [
  ">>>",
  ">>",
  "<<",
  "++",
  "--",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "==",
  "!=",
  "<=",
  ">=",
  "&&",
  "||",
  "->"
];
const SINGLE_OPS = /* @__PURE__ */ new Set(["+", "-", "*", "/", "%", "=", "<", ">", "!", "&", "|", "^", "~", "?", ":"]);
const PUNCTS = /* @__PURE__ */ new Set(["(", ")", "{", "}", "[", "]", ";", ",", "."]);
function tokenizeJava(source) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    if (ch === "\n") {
      line++;
      i++;
      continue;
    }
    if (ch === " " || ch === "	" || ch === "\r") {
      i++;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      i += 2;
      while (i < n && source[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      const startLine = line;
      i += 2;
      let closed = false;
      while (i < n) {
        if (source[i] === "\n") line++;
        if (source[i] === "*" && source[i + 1] === "/") {
          i += 2;
          closed = true;
          break;
        }
        i++;
      }
      if (!closed) {
        throw new Error(`SyntaxError at Line ${startLine}: Unterminated multi-line comment.`);
      }
      continue;
    }
    if (ch === '"') {
      const startLine = line;
      i++;
      let str = "";
      let closed = false;
      while (i < n) {
        const c = source[i];
        if (c === "\n") {
          throw new Error(`SyntaxError at Line ${startLine}: Unterminated string literal.`);
        }
        if (c === "\\") {
          const next = source[i + 1];
          if (next === "n") str += "\n";
          else if (next === "t") str += "	";
          else if (next === "r") str += "\r";
          else if (next === "\\") str += "\\";
          else if (next === '"') str += '"';
          else if (next === "'") str += "'";
          else if (next === "0") str += "\0";
          else str += next ?? "";
          i += 2;
          continue;
        }
        if (c === '"') {
          i++;
          closed = true;
          break;
        }
        str += c;
        i++;
      }
      if (!closed) {
        throw new Error(`SyntaxError at Line ${startLine}: Unterminated string literal.`);
      }
      tokens.push({ type: "string", value: str, line: startLine });
      continue;
    }
    if (ch === "'") {
      const startLine = line;
      i++;
      let val = "";
      if (i < n && source[i] === "\\") {
        const next = source[i + 1];
        if (next === "n") val = "\n";
        else if (next === "t") val = "	";
        else if (next === "r") val = "\r";
        else if (next === "\\") val = "\\";
        else if (next === "'") val = "'";
        else if (next === "0") val = "\0";
        else val = next ?? "";
        i += 2;
      } else if (i < n && source[i] !== "'") {
        val = source[i];
        i++;
      }
      if (i >= n || source[i] !== "'") {
        throw new Error(`SyntaxError at Line ${startLine}: Invalid or unterminated character literal.`);
      }
      i++;
      tokens.push({ type: "char", value: val, line: startLine });
      continue;
    }
    if (/[0-9]/.test(ch) || ch === "." && i + 1 < n && /[0-9]/.test(source[i + 1])) {
      let numStr = "";
      let hasDot = false;
      if (ch === "0" && (source[i + 1] === "x" || source[i + 1] === "X")) {
        numStr = source.slice(i, i + 2);
        i += 2;
        while (i < n && /[0-9a-fA-F_]/.test(source[i])) {
          if (source[i] !== "_") numStr += source[i];
          i++;
        }
      } else {
        while (i < n && (/[0-9_]/.test(source[i]) || source[i] === "." && !hasDot && /[0-9]/.test(source[i + 1] || ""))) {
          if (source[i] === ".") hasDot = true;
          if (source[i] !== "_") numStr += source[i];
          i++;
        }
        if (i < n && (source[i] === "e" || source[i] === "E")) {
          numStr += source[i++];
          if (i < n && (source[i] === "+" || source[i] === "-")) numStr += source[i++];
          while (i < n && /[0-9]/.test(source[i])) numStr += source[i++];
        }
      }
      if (i < n && /[lLfFdD]/.test(source[i])) {
        numStr += source[i++];
      }
      tokens.push({ type: "number", value: numStr, line });
      continue;
    }
    if (/[a-zA-Z_$]/.test(ch)) {
      let ident = "";
      while (i < n && /[a-zA-Z0-9_$]/.test(source[i])) {
        ident += source[i++];
      }
      tokens.push({
        type: KEYWORDS.has(ident) ? "keyword" : "ident",
        value: ident,
        line
      });
      continue;
    }
    const matchedMulti = MULTI_OPS.find((op) => source.startsWith(op, i));
    if (matchedMulti) {
      tokens.push({ type: "op", value: matchedMulti, line });
      i += matchedMulti.length;
      continue;
    }
    if (SINGLE_OPS.has(ch)) {
      tokens.push({ type: "op", value: ch, line });
      i++;
      continue;
    }
    if (PUNCTS.has(ch)) {
      tokens.push({ type: "punct", value: ch, line });
      i++;
      continue;
    }
    throw new Error(`SyntaxError at Line ${line}: Unexpected character '${ch}'.`);
  }
  tokens.push({ type: "eof", value: "", line });
  return tokens;
}
class JavaParser {
  tokens;
  pos = 0;
  constructor(tokens) {
    this.tokens = tokens;
  }
  peek(offset = 0) {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }
  advance() {
    const t = this.peek();
    if (t.type !== "eof") this.pos++;
    return t;
  }
  check(value, type) {
    const t = this.peek();
    if (type) return t.type === type && t.value === value;
    if (t.type === "string" || t.type === "char") return false;
    return t.value === value;
  }
  match(value) {
    if (this.check(value)) {
      this.advance();
      return true;
    }
    return false;
  }
  expect(value, context) {
    const t = this.peek();
    if (!this.check(value)) {
      throw new Error(
        `SyntaxError at Line ${t.line}: Expected '${value}'${context ? ` ${context}` : ""}, found '${t.value || "EOF"}'.`
      );
    }
    return this.advance();
  }
  isModifier(val) {
    return val === "public" || val === "private" || val === "protected" || val === "static" || val === "final";
  }
  /**
   * Scans past `<...>` starting at `idx` if and only if it is a syntactically valid generic type argument list.
   * Returns new cursor after closing `>`, or -1 if not a valid generic argument list.
   */
  scanGenericsEnd(startIdx) {
    if (this.peek(startIdx).value !== "<") return -1;
    let cur = startIdx;
    let depth = 0;
    while (true) {
      const t = this.peek(cur);
      if (t.type === "eof") return -1;
      if (t.value === "<") {
        depth++;
        cur++;
      } else if (t.value === ">") {
        depth--;
        cur++;
        if (depth === 0) return cur;
      } else if (t.value === ">>") {
        depth -= 2;
        cur++;
        if (depth <= 0) return cur;
      } else if (t.value === ">>>") {
        depth -= 3;
        cur++;
        if (depth <= 0) return cur;
      } else if (t.type === "ident" || PRIMITIVE_TYPES.has(t.value) || t.value === "," || t.value === "." || t.value === "?" || t.value === "[" || t.value === "]" || t.value === "extends" || t.value === "super") {
        cur++;
      } else {
        return -1;
      }
    }
  }
  /**
   * Advances cursor past a type starting at `offset` (including optional dotted segments, generics `<...>`, and `[]`).
   * Returns cursor right AFTER the type, or -1 if invalid.
   */
  scanTypeEnd(offset) {
    const t = this.peek(offset);
    if (t.type !== "ident" && !PRIMITIVE_TYPES.has(t.value)) return -1;
    let cur = offset + 1;
    while (this.peek(cur).value === "." && this.peek(cur + 1).type === "ident") {
      cur += 2;
    }
    if (this.peek(cur).value === "<") {
      const genEnd = this.scanGenericsEnd(cur);
      if (genEnd === -1) return -1;
      cur = genEnd;
    }
    while (this.peek(cur).value === "[" && this.peek(cur + 1).value === "]") {
      cur += 2;
    }
    return cur;
  }
  looksLikeTypeStart(offset = 0) {
    const t = this.peek(offset);
    if (t.type !== "ident" && !PRIMITIVE_TYPES.has(t.value)) return false;
    if (PRIMITIVE_TYPES.has(t.value) || KNOWN_TYPE_IDENTS.has(t.value)) {
      const end2 = this.scanTypeEnd(offset);
      if (end2 === -1) return false;
      return this.peek(end2).type === "ident";
    }
    const end = this.scanTypeEnd(offset);
    if (end === -1) return false;
    return this.peek(end).type === "ident";
  }
  skipBalancedGenerics() {
    if (!this.check("<")) return;
    let depth = 0;
    while (this.peek().type !== "eof") {
      const t = this.advance();
      if (t.value === "<") depth++;
      else if (t.value === ">") {
        depth--;
        if (depth <= 0) break;
      } else if (t.value === ">>") {
        depth -= 2;
        if (depth <= 0) break;
      } else if (t.value === ">>>") {
        depth -= 3;
        if (depth <= 0) break;
      }
    }
  }
  parseType() {
    const t = this.advance();
    if (t.type !== "ident" && !PRIMITIVE_TYPES.has(t.value)) {
      throw new Error(`SyntaxError at Line ${t.line}: Expected type name, found '${t.value}'.`);
    }
    let base = t.value;
    while (this.check(".") && this.peek(1).type === "ident") {
      this.advance();
      base = this.advance().value;
    }
    if (this.check("<")) {
      this.skipBalancedGenerics();
    }
    let dims = 0;
    while (this.check("[") && this.peek(1).value === "]") {
      this.advance();
      this.advance();
      dims++;
    }
    return { base, dims };
  }
  parseProgram() {
    const fields = [];
    const methods = [];
    const classes = {};
    let mainClassName = null;
    const looseStmts = [];
    while (this.peek().type !== "eof") {
      if (this.check("package") || this.check("import")) {
        while (this.peek().type !== "eof" && !this.check(";")) {
          this.advance();
        }
        this.match(";");
        continue;
      }
      const savedPos = this.pos;
      const modifiers = [];
      while (this.isModifier(this.peek().value)) {
        modifiers.push(this.advance().value);
      }
      if (this.check("class")) {
        const cls = this.parseClassBody(classes, fields, methods);
        if (cls.methods.some((m) => m.name === "main")) {
          mainClassName = cls.name;
        }
        continue;
      }
      if (this.looksLikeMethodDecl()) {
        const m = this.parseMethodDecl(modifiers.includes("static"));
        methods.push(m);
        continue;
      }
      this.pos = savedPos;
      looseStmts.push(this.parseStatement());
    }
    const hasMain = methods.some((m) => m.name === "main");
    if (!hasMain) {
      if (looseStmts.length > 0) {
        methods.push({
          name: "main",
          returnType: { base: "void", dims: 0 },
          params: [],
          body: { kind: "block", stmts: looseStmts, line: looseStmts[0].line },
          line: looseStmts[0].line,
          isStatic: true
        });
      } else {
        throw new Error("CompileError: No main() method found. Define `public static void main(String[] args)` inside your class.");
      }
    }
    return { fields, methods, classes, mainClassName };
  }
  parseClassBody(classes, programStaticFields, programMethods) {
    this.expect("class");
    const nameTok = this.peek();
    if (nameTok.type !== "ident") {
      throw new Error(`SyntaxError at Line ${nameTok.line}: Expected class name.`);
    }
    const className = this.advance().value;
    if (this.check("<")) this.skipBalancedGenerics();
    while (this.peek().type !== "eof" && !this.check("{")) {
      this.advance();
    }
    this.expect("{", "after class name");
    const clsFields = [];
    const clsConstructors = [];
    const clsMethods = [];
    while (this.peek().type !== "eof" && !this.check("}")) {
      if (this.match(";")) continue;
      const modifiers = [];
      while (this.isModifier(this.peek().value)) {
        modifiers.push(this.advance().value);
      }
      const isStaticMember = modifiers.includes("static");
      if (this.check("class")) {
        this.parseClassBody(classes, programStaticFields, programMethods);
        continue;
      }
      if (this.peek().type === "ident" && this.peek().value === className && this.peek(1).value === "(") {
        clsConstructors.push(this.parseConstructorDecl());
        continue;
      }
      if (this.looksLikeMethodDecl()) {
        const m = this.parseMethodDecl(isStaticMember);
        clsMethods.push(m);
        programMethods.push(m);
      } else {
        const line = this.peek().line;
        const varType = this.parseType();
        const declarators = this.parseDeclarators();
        this.expect(";", "after field declaration");
        const fd = { varType, declarators, line, isStatic: isStaticMember };
        clsFields.push(fd);
        if (isStaticMember) {
          programStaticFields.push(fd);
        }
      }
    }
    this.expect("}", "to close class body");
    const decl = {
      name: className,
      fields: clsFields,
      constructors: clsConstructors,
      methods: clsMethods
    };
    classes[className] = decl;
    return decl;
  }
  parseConstructorDecl() {
    const line = this.peek().line;
    this.advance();
    this.expect("(", "after constructor name");
    const params = this.parseParamList();
    this.expect(")", "after constructor parameters");
    const body = this.parseBlock();
    return { params, body, line };
  }
  parseParamList() {
    const params = [];
    if (!this.check(")")) {
      do {
        while (this.isModifier(this.peek().value)) this.advance();
        const pType = this.parseType();
        const pName = this.advance();
        if (pName.type !== "ident") {
          throw new Error(`SyntaxError at Line ${pName.line}: Expected parameter name.`);
        }
        let extraDims = 0;
        while (this.check("[") && this.peek(1).value === "]") {
          this.advance();
          this.advance();
          extraDims++;
        }
        params.push({ type: { base: pType.base, dims: pType.dims + extraDims }, name: pName.value });
      } while (this.match(","));
    }
    return params;
  }
  looksLikeMethodDecl() {
    const afterType = this.scanTypeEnd(0);
    if (afterType === -1) return false;
    if (this.peek(afterType).type !== "ident") return false;
    return this.peek(afterType + 1).value === "(";
  }
  parseMethodDecl(isStatic) {
    const line = this.peek().line;
    const returnType = this.parseType();
    const nameTok = this.advance();
    if (nameTok.type !== "ident") {
      throw new Error(`SyntaxError at Line ${nameTok.line}: Expected method name.`);
    }
    this.expect("(", "after method name");
    const params = this.parseParamList();
    this.expect(")", "after method parameters");
    if (this.peek().value === "throws") {
      this.advance();
      while (this.peek().type !== "eof" && !this.check("{")) this.advance();
    }
    const body = this.parseBlock();
    return { name: nameTok.value, returnType, params, body, line, isStatic };
  }
  parseBlock() {
    const startTok = this.expect("{");
    const stmts = [];
    while (this.peek().type !== "eof" && !this.check("}")) {
      stmts.push(this.parseStatement());
    }
    this.expect("}", "to close block");
    return { kind: "block", stmts, line: startTok.line };
  }
  parseDeclarators() {
    const list = [];
    do {
      const nameTok = this.advance();
      if (nameTok.type !== "ident") {
        throw new Error(`SyntaxError at Line ${nameTok.line}: Expected variable name.`);
      }
      let dimsExtra = 0;
      while (this.check("[") && this.peek(1).value === "]") {
        this.advance();
        this.advance();
        dimsExtra++;
      }
      let init = null;
      if (this.match("=")) {
        if (this.check("{")) {
          init = this.parseArrayInitializer();
        } else {
          init = this.parseExpression();
        }
      }
      list.push({ name: nameTok.value, dimsExtra, init });
    } while (this.match(","));
    return list;
  }
  parseStatement() {
    const tok = this.peek();
    if (this.check("{")) return this.parseBlock();
    if (this.match(";")) return { kind: "empty", line: tok.line };
    if (this.match("if")) {
      this.expect("(", "after if");
      const cond = this.parseExpression();
      this.expect(")", "after if condition");
      const thenBranch = this.parseStatement();
      let elseBranch = null;
      if (this.match("else")) {
        elseBranch = this.parseStatement();
      }
      return { kind: "if", cond, thenBranch, elseBranch, line: tok.line };
    }
    if (this.match("while")) {
      this.expect("(", "after while");
      const cond = this.parseExpression();
      this.expect(")", "after while condition");
      const body = this.parseStatement();
      return { kind: "while", cond, body, line: tok.line };
    }
    if (this.match("do")) {
      const body = this.parseStatement();
      this.expect("while", "after do-while body");
      this.expect("(");
      const cond = this.parseExpression();
      this.expect(")");
      this.expect(";");
      return { kind: "do-while", body, cond, line: tok.line };
    }
    if (this.match("for")) {
      this.expect("(", "after for");
      const saved = this.pos;
      let isForEach = false;
      let look = 0;
      if (this.peek(look).value === "final") look++;
      const typeEnd = this.scanTypeEnd(look);
      if (typeEnd !== -1 && this.peek(typeEnd).type === "ident" && this.peek(typeEnd + 1).value === ":") {
        isForEach = true;
      }
      if (isForEach) {
        if (this.peek().value === "final") this.advance();
        const varType = this.parseType();
        const varNameTok = this.advance();
        this.expect(":");
        const iterable = this.parseExpression();
        this.expect(")");
        const body2 = this.parseStatement();
        return { kind: "for-each", varType, varName: varNameTok.value, iterable, body: body2, line: tok.line };
      }
      this.pos = saved;
      let init = null;
      if (!this.match(";")) {
        if (this.peek().value === "final" || this.looksLikeTypeStart(0)) {
          if (this.peek().value === "final") this.advance();
          const varType = this.parseType();
          const declarators = this.parseDeclarators();
          init = { kind: "var-decl", varType, declarators, line: this.peek().line };
        } else {
          const exprs = [this.parseExpression()];
          while (this.match(",")) exprs.push(this.parseExpression());
          init = {
            kind: "block",
            stmts: exprs.map((e) => ({ kind: "expr", expr: e, line: e.line })),
            line: exprs[0].line
          };
        }
        this.expect(";", "after for initializer");
      }
      let cond = null;
      if (!this.check(";")) {
        cond = this.parseExpression();
      }
      this.expect(";", "after for condition");
      const update = [];
      if (!this.check(")")) {
        update.push(this.parseExpression());
        while (this.match(",")) {
          update.push(this.parseExpression());
        }
      }
      this.expect(")", "after for clauses");
      const body = this.parseStatement();
      return { kind: "for", init, cond, update, body, line: tok.line };
    }
    if (this.match("switch")) {
      this.expect("(", "after switch");
      const expr2 = this.parseExpression();
      this.expect(")", "after switch expression");
      this.expect("{", "to start switch block");
      const cases = [];
      while (this.peek().type !== "eof" && !this.check("}")) {
        const cLine = this.peek().line;
        if (this.match("case")) {
          const test = this.parseExpression();
          this.expect(":");
          const stmts = [];
          while (this.peek().type !== "eof" && !this.check("case") && !this.check("default") && !this.check("}")) {
            stmts.push(this.parseStatement());
          }
          cases.push({ test, stmts, line: cLine });
        } else if (this.match("default")) {
          this.expect(":");
          const stmts = [];
          while (this.peek().type !== "eof" && !this.check("case") && !this.check("default") && !this.check("}")) {
            stmts.push(this.parseStatement());
          }
          cases.push({ test: null, stmts, line: cLine });
        } else {
          throw new Error(`SyntaxError at Line ${cLine}: Expected 'case' or 'default' inside switch.`);
        }
      }
      this.expect("}", "to close switch block");
      return { kind: "switch", expr: expr2, cases, line: tok.line };
    }
    if (this.match("return")) {
      let expr2 = null;
      if (!this.check(";")) {
        expr2 = this.parseExpression();
      }
      this.expect(";", "after return statement");
      return { kind: "return", expr: expr2, line: tok.line };
    }
    if (this.match("break")) {
      this.expect(";", "after break");
      return { kind: "break", line: tok.line };
    }
    if (this.match("continue")) {
      this.expect(";", "after continue");
      return { kind: "continue", line: tok.line };
    }
    if (this.check("final") || this.looksLikeTypeStart(0)) {
      if (this.peek().value === "final") this.advance();
      const varType = this.parseType();
      const declarators = this.parseDeclarators();
      this.expect(";", "after variable declaration");
      return { kind: "var-decl", varType, declarators, line: tok.line };
    }
    const expr = this.parseExpression();
    this.expect(";", "after statement");
    return { kind: "expr", expr, line: tok.line };
  }
  parseArrayInitializer() {
    const start = this.expect("{");
    const elements = [];
    if (!this.check("}")) {
      do {
        if (this.check("}")) break;
        if (this.check("{")) {
          elements.push(this.parseArrayInitializer());
        } else {
          elements.push(this.parseExpression());
        }
      } while (this.match(","));
    }
    this.expect("}");
    return { kind: "array-init", elements, line: start.line };
  }
  parseExpression() {
    return this.parseAssignment();
  }
  parseAssignment() {
    const left = this.parseTernary();
    const t = this.peek();
    if (t.type === "op" && ["=", "+=", "-=", "*=", "/=", "%="].includes(t.value)) {
      this.advance();
      const right = this.parseAssignment();
      return { kind: "assign", op: t.value, target: left, value: right, line: t.line };
    }
    return left;
  }
  parseTernary() {
    let expr = this.parseLogicalOr();
    if (this.match("?")) {
      const thenExpr = this.parseExpression();
      this.expect(":");
      const elseExpr = this.parseTernary();
      expr = { kind: "ternary", cond: expr, thenExpr, elseExpr, line: expr.line };
    }
    return expr;
  }
  parseLogicalOr() {
    let expr = this.parseLogicalAnd();
    while (this.check("||")) {
      const op = this.advance();
      const right = this.parseLogicalAnd();
      expr = { kind: "binary", op: "||", left: expr, right, line: op.line };
    }
    return expr;
  }
  parseLogicalAnd() {
    let expr = this.parseBitwiseOr();
    while (this.check("&&")) {
      const op = this.advance();
      const right = this.parseBitwiseOr();
      expr = { kind: "binary", op: "&&", left: expr, right, line: op.line };
    }
    return expr;
  }
  parseBitwiseOr() {
    let expr = this.parseBitwiseXor();
    while (this.check("|")) {
      const op = this.advance();
      const right = this.parseBitwiseXor();
      expr = { kind: "binary", op: "|", left: expr, right, line: op.line };
    }
    return expr;
  }
  parseBitwiseXor() {
    let expr = this.parseBitwiseAnd();
    while (this.check("^")) {
      const op = this.advance();
      const right = this.parseBitwiseAnd();
      expr = { kind: "binary", op: "^", left: expr, right, line: op.line };
    }
    return expr;
  }
  parseBitwiseAnd() {
    let expr = this.parseEquality();
    while (this.check("&")) {
      const op = this.advance();
      const right = this.parseEquality();
      expr = { kind: "binary", op: "&", left: expr, right, line: op.line };
    }
    return expr;
  }
  parseEquality() {
    let expr = this.parseRelational();
    while (this.check("==") || this.check("!=")) {
      const op = this.advance();
      const right = this.parseRelational();
      expr = { kind: "binary", op: op.value, left: expr, right, line: op.line };
    }
    return expr;
  }
  parseRelational() {
    let expr = this.parseShift();
    while (this.check("<") || this.check("<=") || this.check(">") || this.check(">=")) {
      const op = this.advance();
      const right = this.parseShift();
      expr = { kind: "binary", op: op.value, left: expr, right, line: op.line };
    }
    return expr;
  }
  parseShift() {
    let expr = this.parseAdditive();
    while (this.check("<<") || this.check(">>") || this.check(">>>")) {
      const op = this.advance();
      const right = this.parseAdditive();
      expr = { kind: "binary", op: op.value, left: expr, right, line: op.line };
    }
    return expr;
  }
  parseAdditive() {
    let expr = this.parseMultiplicative();
    while (this.check("+") || this.check("-")) {
      const op = this.advance();
      const right = this.parseMultiplicative();
      expr = { kind: "binary", op: op.value, left: expr, right, line: op.line };
    }
    return expr;
  }
  parseMultiplicative() {
    let expr = this.parseUnary();
    while (this.check("*") || this.check("/") || this.check("%")) {
      const op = this.advance();
      const right = this.parseUnary();
      expr = { kind: "binary", op: op.value, left: expr, right, line: op.line };
    }
    return expr;
  }
  parseUnary() {
    const t = this.peek();
    if (this.check("(")) {
      const next = this.peek(1);
      if ((PRIMITIVE_TYPES.has(next.value) || KNOWN_TYPE_IDENTS.has(next.value)) && this.peek(2).value === ")") {
        const castTok = this.advance();
        const typeTok = this.advance();
        this.advance();
        const inner = this.parseUnary();
        return { kind: "cast", targetType: { base: typeTok.value, dims: 0 }, expr: inner, line: castTok.line };
      }
    }
    if (t.type === "op" && ["!", "-", "+", "~", "++", "--"].includes(t.value)) {
      this.advance();
      const expr = this.parseUnary();
      return { kind: "unary", op: t.value, expr, line: t.line };
    }
    return this.parsePostfix();
  }
  parsePostfix() {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match(".")) {
        const prop = this.advance();
        if (prop.type !== "ident" && prop.type !== "keyword") {
          throw new Error(`SyntaxError at Line ${prop.line}: Expected property or method name after '.'.`);
        }
        expr = { kind: "member", object: expr, prop: prop.value, line: prop.line };
      } else if (this.match("(")) {
        const args = [];
        if (!this.check(")")) {
          do {
            args.push(this.parseExpression());
          } while (this.match(","));
        }
        this.expect(")", "after method arguments");
        expr = { kind: "call", callee: expr, args, line: expr.line };
      } else if (this.match("[")) {
        const idx = this.parseExpression();
        this.expect("]", "after array index");
        expr = { kind: "index", array: expr, index: idx, line: expr.line };
      } else if (this.check("++") || this.check("--")) {
        const op = this.advance();
        expr = { kind: "postfix", op: op.value, target: expr, line: op.line };
      } else {
        break;
      }
    }
    return expr;
  }
  /**
   * Lookahead check for `(a, b) -> expr` or `() -> expr`
   */
  looksLikeLambda() {
    if (!this.check("(")) return null;
    let cur = 1;
    const params = [];
    if (this.peek(cur).value === ")") {
      cur++;
    } else {
      while (true) {
        const t = this.peek(cur);
        if (t.type !== "ident") return null;
        if (this.peek(cur + 1).type === "ident") {
          params.push(this.peek(cur + 1).value);
          cur += 2;
        } else {
          params.push(t.value);
          cur++;
        }
        if (this.peek(cur).value === ",") {
          cur++;
        } else if (this.peek(cur).value === ")") {
          cur++;
          break;
        } else {
          return null;
        }
      }
    }
    if (this.peek(cur).value === "->") {
      return params;
    }
    return null;
  }
  parsePrimary() {
    const t = this.peek();
    if (t.type === "number") {
      this.advance();
      const raw = t.value;
      const isFloat = raw.includes(".") || raw.toLowerCase().endsWith("f") || raw.toLowerCase().endsWith("d") || raw.toLowerCase().includes("e") && !raw.toLowerCase().startsWith("0x");
      const clean = raw.replace(/[lLfFdD]$/, "");
      const numVal = raw.toLowerCase().startsWith("0x") ? parseInt(clean, 16) : Number(clean);
      return { kind: "literal", value: numVal, litType: isFloat ? "double" : "int", line: t.line };
    }
    if (t.type === "string") {
      this.advance();
      return { kind: "literal", value: t.value, litType: "string", line: t.line };
    }
    if (t.type === "char") {
      this.advance();
      return { kind: "literal", value: t.value, litType: "char", line: t.line };
    }
    if (t.type === "keyword" && (t.value === "true" || t.value === "false")) {
      this.advance();
      return { kind: "literal", value: t.value === "true", litType: "boolean", line: t.line };
    }
    if (t.type === "keyword" && t.value === "null") {
      this.advance();
      return { kind: "literal", value: null, litType: "null", line: t.line };
    }
    if (this.match("new")) {
      let typeTok = this.advance();
      while (this.check(".") && this.peek(1).type === "ident") {
        this.advance();
        typeTok = this.advance();
      }
      if (this.check("<")) {
        this.skipBalancedGenerics();
      }
      if (this.check("[")) {
        const sizes = [];
        while (this.match("[")) {
          if (this.check("]")) {
            this.advance();
          } else {
            sizes.push(this.parseExpression());
            this.expect("]");
          }
        }
        let initializer;
        if (this.check("{")) {
          const arrInit = this.parseArrayInitializer();
          if (arrInit.kind === "array-init") {
            initializer = arrInit.elements;
          }
        }
        return { kind: "new-array", elemType: typeTok.value, sizes, initializer, line: t.line };
      }
      if (this.match("(")) {
        const args = [];
        if (!this.check(")")) {
          do {
            args.push(this.parseExpression());
          } while (this.match(","));
        }
        this.expect(")");
        return { kind: "new-object", className: typeTok.value, args, line: t.line };
      }
      throw new Error(`SyntaxError at Line ${t.line}: Invalid 'new' expression.`);
    }
    const lambdaParams = this.looksLikeLambda();
    if (lambdaParams !== null) {
      while (!this.check("->")) this.advance();
      this.advance();
      const bodyExpr = this.parseExpression();
      return { kind: "lambda", params: lambdaParams, bodyExpr, line: t.line };
    }
    if (this.match("(")) {
      const expr = this.parseExpression();
      this.expect(")", "to close grouping parentheses");
      return expr;
    }
    if (t.type === "ident" && this.peek(1).value === "->") {
      this.advance();
      this.advance();
      const bodyExpr = this.parseExpression();
      return { kind: "lambda", params: [t.value], bodyExpr, line: t.line };
    }
    if (t.type === "ident" || t.type === "keyword" && t.value === "this") {
      this.advance();
      return { kind: "ident", name: t.value, line: t.line };
    }
    throw new Error(`SyntaxError at Line ${t.line}: Unexpected token '${t.value || "EOF"}'.`);
  }
}
class MethodCompiler {
  code = [];
  scopeDepth = 0;
  loopStack = [];
  lambdaCounter = 0;
  extraMethods;
  ownerClass;
  constructor(extraMethods, ownerClass) {
    this.extraMethods = extraMethods;
    this.ownerClass = ownerClass;
  }
  emit(instr) {
    this.code.push(instr);
    return this.code.length - 1;
  }
  patch(idx, target) {
    const instr = this.code[idx];
    if ("target" in instr) {
      instr.target = target;
    }
  }
  compileStmt(stmt) {
    switch (stmt.kind) {
      case "empty":
        return;
      case "block": {
        this.scopeDepth++;
        this.emit({ op: "ENTER_SCOPE", line: stmt.line });
        for (const s of stmt.stmts) {
          this.compileStmt(s);
        }
        this.emit({ op: "EXIT_SCOPE", line: stmt.line });
        this.scopeDepth--;
        return;
      }
      case "var-decl": {
        for (const d of stmt.declarators) {
          const fullType = {
            base: stmt.varType.base,
            dims: stmt.varType.dims + d.dimsExtra
          };
          if (d.init) {
            this.compileExpr(d.init, fullType);
            this.emit({ op: "DECL_VAR", name: d.name, varType: fullType, hasInit: true, line: stmt.line });
          } else {
            this.emit({ op: "DECL_VAR", name: d.name, varType: fullType, hasInit: false, line: stmt.line });
          }
        }
        return;
      }
      case "expr": {
        this.compileExpr(stmt.expr);
        this.emit({ op: "POP", line: stmt.line });
        return;
      }
      case "if": {
        this.compileExpr(stmt.cond);
        const condLabel = this.describeExpr(stmt.cond);
        const jFalse = this.emit({ op: "JUMP_IF_FALSE", target: -1, recordCond: condLabel, line: stmt.line });
        this.compileStmt(stmt.thenBranch);
        if (stmt.elseBranch) {
          const jEnd = this.emit({ op: "JUMP", target: -1, line: stmt.line });
          this.patch(jFalse, this.code.length);
          this.compileStmt(stmt.elseBranch);
          this.patch(jEnd, this.code.length);
        } else {
          this.patch(jFalse, this.code.length);
        }
        return;
      }
      case "while": {
        const loopCtx = { breakJumps: [], continueJumps: [], scopeDepth: this.scopeDepth };
        this.loopStack.push(loopCtx);
        const loopStart = this.code.length;
        this.compileExpr(stmt.cond);
        const jFalse = this.emit({ op: "JUMP_IF_FALSE", target: -1, recordCond: this.describeExpr(stmt.cond), line: stmt.line });
        this.compileStmt(stmt.body);
        for (const cj of loopCtx.continueJumps) this.patch(cj.idx, loopStart);
        this.emit({ op: "JUMP", target: loopStart, line: stmt.line });
        const loopEnd = this.code.length;
        this.patch(jFalse, loopEnd);
        for (const bj of loopCtx.breakJumps) this.patch(bj.idx, loopEnd);
        this.loopStack.pop();
        return;
      }
      case "do-while": {
        const loopCtx = { breakJumps: [], continueJumps: [], scopeDepth: this.scopeDepth };
        this.loopStack.push(loopCtx);
        const bodyStart = this.code.length;
        this.compileStmt(stmt.body);
        const condStart = this.code.length;
        for (const cj of loopCtx.continueJumps) this.patch(cj.idx, condStart);
        this.compileExpr(stmt.cond);
        const jFalse = this.emit({ op: "JUMP_IF_FALSE", target: -1, recordCond: this.describeExpr(stmt.cond), line: stmt.line });
        this.emit({ op: "JUMP", target: bodyStart, line: stmt.line });
        const loopEnd = this.code.length;
        this.patch(jFalse, loopEnd);
        for (const bj of loopCtx.breakJumps) this.patch(bj.idx, loopEnd);
        this.loopStack.pop();
        return;
      }
      case "for": {
        this.scopeDepth++;
        this.emit({ op: "ENTER_SCOPE", line: stmt.line });
        if (stmt.init) this.compileStmt(stmt.init);
        const loopCtx = { breakJumps: [], continueJumps: [], scopeDepth: this.scopeDepth };
        this.loopStack.push(loopCtx);
        const condStart = this.code.length;
        let jFalse = -1;
        if (stmt.cond) {
          this.compileExpr(stmt.cond);
          jFalse = this.emit({ op: "JUMP_IF_FALSE", target: -1, recordCond: this.describeExpr(stmt.cond), line: stmt.line });
        }
        this.compileStmt(stmt.body);
        const updateStart = this.code.length;
        for (const cj of loopCtx.continueJumps) this.patch(cj.idx, updateStart);
        for (const u of stmt.update) {
          this.compileExpr(u);
          this.emit({ op: "POP", line: stmt.line });
        }
        this.emit({ op: "JUMP", target: condStart, line: stmt.line });
        const loopEnd = this.code.length;
        if (jFalse !== -1) this.patch(jFalse, loopEnd);
        for (const bj of loopCtx.breakJumps) this.patch(bj.idx, loopEnd);
        this.loopStack.pop();
        this.emit({ op: "EXIT_SCOPE", line: stmt.line });
        this.scopeDepth--;
        return;
      }
      case "for-each": {
        this.scopeDepth++;
        this.emit({ op: "ENTER_SCOPE", line: stmt.line });
        const arrTmp = `__fe_arr_${this.code.length}`;
        const idxTmp = `__fe_idx_${this.code.length}`;
        this.compileExpr(stmt.iterable);
        this.emit({ op: "DECL_VAR", name: arrTmp, varType: { base: "Object", dims: 1 }, hasInit: true, line: stmt.line });
        this.emit({ op: "PUSH_CONST", value: 0, valType: "int", line: stmt.line });
        this.emit({ op: "DECL_VAR", name: idxTmp, varType: { base: "int", dims: 0 }, hasInit: true, line: stmt.line });
        this.emit({ op: "DECL_VAR", name: stmt.varName, varType: stmt.varType, hasInit: false, line: stmt.line });
        const loopCtx = { breakJumps: [], continueJumps: [], scopeDepth: this.scopeDepth };
        this.loopStack.push(loopCtx);
        const condStart = this.code.length;
        this.emit({ op: "LOAD_VAR", name: idxTmp, line: stmt.line });
        this.emit({ op: "LOAD_VAR", name: arrTmp, line: stmt.line });
        this.emit({ op: "ITER_LENGTH", line: stmt.line });
        this.emit({ op: "BINARY", operator: "<", line: stmt.line });
        const jFalse = this.emit({ op: "JUMP_IF_FALSE", target: -1, recordCond: `${idxTmp} < ${arrTmp}.length`, line: stmt.line });
        this.emit({ op: "LOAD_VAR", name: arrTmp, line: stmt.line });
        this.emit({ op: "LOAD_VAR", name: idxTmp, line: stmt.line });
        this.emit({ op: "ITER_GET", line: stmt.line });
        this.emit({ op: "STORE_VAR", name: stmt.varName, assignOp: "=", line: stmt.line });
        this.emit({ op: "POP", line: stmt.line });
        this.compileStmt(stmt.body);
        const updateStart = this.code.length;
        for (const cj of loopCtx.continueJumps) this.patch(cj.idx, updateStart);
        this.emit({ op: "INC_DEC", isPrefix: true, delta: 1, targetKind: "var", varName: idxTmp, line: stmt.line });
        this.emit({ op: "POP", line: stmt.line });
        this.emit({ op: "JUMP", target: condStart, line: stmt.line });
        const loopEnd = this.code.length;
        this.patch(jFalse, loopEnd);
        for (const bj of loopCtx.breakJumps) this.patch(bj.idx, loopEnd);
        this.loopStack.pop();
        this.emit({ op: "EXIT_SCOPE", line: stmt.line });
        this.scopeDepth--;
        return;
      }
      case "switch": {
        this.scopeDepth++;
        this.emit({ op: "ENTER_SCOPE", line: stmt.line });
        const switchVar = `__sw_${this.code.length}`;
        this.compileExpr(stmt.expr);
        this.emit({ op: "DECL_VAR", name: switchVar, varType: { base: "Object", dims: 0 }, hasInit: true, line: stmt.line });
        const loopCtx = { breakJumps: [], continueJumps: [], scopeDepth: this.scopeDepth, isSwitch: true };
        this.loopStack.push(loopCtx);
        const caseJumpTable = [];
        let defaultIdx = -1;
        for (let ci = 0; ci < stmt.cases.length; ci++) {
          const c = stmt.cases[ci];
          if (c.test === null) {
            defaultIdx = ci;
          } else {
            this.emit({ op: "LOAD_VAR", name: switchVar, line: c.line });
            this.compileExpr(c.test);
            this.emit({ op: "BINARY", operator: "==", line: c.line });
            const jSkip = this.emit({ op: "JUMP_IF_FALSE", target: -1, line: c.line });
            const jBody = this.emit({ op: "JUMP", target: -1, line: c.line });
            this.patch(jSkip, this.code.length);
            caseJumpTable.push({ caseIdx: ci, targetJump: jBody });
          }
        }
        const jDefaultOrEnd = this.emit({ op: "JUMP", target: -1, line: stmt.line });
        const caseBodyOffsets = [];
        for (let ci = 0; ci < stmt.cases.length; ci++) {
          caseBodyOffsets.push(this.code.length);
          for (const s of stmt.cases[ci].stmts) this.compileStmt(s);
        }
        const switchEnd = this.code.length;
        for (const entry of caseJumpTable) this.patch(entry.targetJump, caseBodyOffsets[entry.caseIdx]);
        this.patch(jDefaultOrEnd, defaultIdx !== -1 ? caseBodyOffsets[defaultIdx] : switchEnd);
        for (const bj of loopCtx.breakJumps) this.patch(bj.idx, switchEnd);
        this.loopStack.pop();
        this.emit({ op: "EXIT_SCOPE", line: stmt.line });
        this.scopeDepth--;
        return;
      }
      case "break": {
        if (this.loopStack.length === 0) {
          throw new Error(`SyntaxError at Line ${stmt.line}: 'break' outside loop or switch.`);
        }
        const targetCtx = this.loopStack[this.loopStack.length - 1];
        for (let s = this.scopeDepth; s > targetCtx.scopeDepth; s--) {
          this.emit({ op: "EXIT_SCOPE", line: stmt.line });
        }
        const idx = this.emit({ op: "JUMP", target: -1, line: stmt.line });
        targetCtx.breakJumps.push({ idx, scopeDepth: targetCtx.scopeDepth });
        return;
      }
      case "continue": {
        let targetCtx = null;
        for (let i = this.loopStack.length - 1; i >= 0; i--) {
          if (!this.loopStack[i].isSwitch) {
            targetCtx = this.loopStack[i];
            break;
          }
        }
        if (!targetCtx) {
          throw new Error(`SyntaxError at Line ${stmt.line}: 'continue' outside loop.`);
        }
        for (let s = this.scopeDepth; s > targetCtx.scopeDepth; s--) {
          this.emit({ op: "EXIT_SCOPE", line: stmt.line });
        }
        const idx = this.emit({ op: "JUMP", target: -1, line: stmt.line });
        targetCtx.continueJumps.push({ idx, scopeDepth: targetCtx.scopeDepth });
        return;
      }
      case "return": {
        if (stmt.expr) {
          this.compileExpr(stmt.expr);
          this.emit({ op: "RETURN", hasValue: true, line: stmt.line });
        } else {
          this.emit({ op: "RETURN", hasValue: false, line: stmt.line });
        }
        return;
      }
    }
  }
  compileExpr(expr, _typeHint) {
    switch (expr.kind) {
      case "literal":
        this.emit({ op: "PUSH_CONST", value: expr.value, valType: expr.litType, line: expr.line });
        return;
      case "ident":
        this.emit({ op: "LOAD_VAR", name: expr.name, line: expr.line });
        return;
      case "lambda": {
        const lambdaKey = `__lambda_${expr.line}_${this.lambdaCounter++}`;
        const mc = new MethodCompiler(this.extraMethods, this.ownerClass);
        mc.compileExpr(expr.bodyExpr);
        mc.emit({ op: "RETURN", hasValue: true, line: expr.line });
        this.extraMethods[lambdaKey] = {
          key: lambdaKey,
          name: lambdaKey,
          params: expr.params.map((p) => ({ type: { base: "int", dims: 0 }, name: p })),
          returnType: { base: "int", dims: 0 },
          code: mc.code
        };
        this.emit({ op: "PUSH_LAMBDA", lambdaKey, line: expr.line });
        return;
      }
      case "array-init":
        for (const el of expr.elements) this.compileExpr(el);
        this.emit({ op: "MAKE_ARRAY_LIT", count: expr.elements.length, line: expr.line });
        return;
      case "new-array": {
        if (expr.initializer) {
          for (const el of expr.initializer) this.compileExpr(el);
          this.emit({ op: "MAKE_ARRAY_LIT", count: expr.initializer.length, line: expr.line });
        } else {
          for (const sz of expr.sizes) this.compileExpr(sz);
          this.emit({
            op: "NEW_ARRAY",
            elemType: expr.elemType,
            dimCount: expr.sizes.length,
            hasInitializer: false,
            line: expr.line
          });
        }
        return;
      }
      case "new-object": {
        for (const arg of expr.args) this.compileExpr(arg);
        this.emit({ op: "NEW_OBJECT", className: expr.className, argCount: expr.args.length, line: expr.line });
        return;
      }
      case "cast":
        this.compileExpr(expr.expr);
        this.emit({ op: "CAST", targetType: expr.targetType.base, line: expr.line });
        return;
      case "unary": {
        if (expr.op === "++" || expr.op === "--") {
          const delta = expr.op === "++" ? 1 : -1;
          if (expr.expr.kind === "ident") {
            this.emit({ op: "INC_DEC", isPrefix: true, delta, targetKind: "var", varName: expr.expr.name, line: expr.line });
          } else if (expr.expr.kind === "index") {
            this.compileExpr(expr.expr.array);
            this.compileExpr(expr.expr.index);
            this.emit({ op: "INC_DEC", isPrefix: true, delta, targetKind: "index", line: expr.line });
          } else if (expr.expr.kind === "member") {
            this.compileExpr(expr.expr.object);
            this.emit({ op: "INC_DEC", isPrefix: true, delta, targetKind: "member", prop: expr.expr.prop, line: expr.line });
          } else {
            throw new Error(`SyntaxError at Line ${expr.line}: Invalid target for '${expr.op}'.`);
          }
          return;
        }
        this.compileExpr(expr.expr);
        this.emit({ op: "UNARY", operator: expr.op, line: expr.line });
        return;
      }
      case "postfix": {
        const delta = expr.op === "++" ? 1 : -1;
        if (expr.target.kind === "ident") {
          this.emit({ op: "INC_DEC", isPrefix: false, delta, targetKind: "var", varName: expr.target.name, line: expr.line });
        } else if (expr.target.kind === "index") {
          this.compileExpr(expr.target.array);
          this.compileExpr(expr.target.index);
          this.emit({ op: "INC_DEC", isPrefix: false, delta, targetKind: "index", line: expr.line });
        } else if (expr.target.kind === "member") {
          this.compileExpr(expr.target.object);
          this.emit({ op: "INC_DEC", isPrefix: false, delta, targetKind: "member", prop: expr.target.prop, line: expr.line });
        } else {
          throw new Error(`SyntaxError at Line ${expr.line}: Invalid target for '${expr.op}'.`);
        }
        return;
      }
      case "binary": {
        if (expr.op === "&&") {
          this.compileExpr(expr.left);
          const jShort = this.emit({ op: "JUMP_IF_FALSE_KEEP", target: -1, line: expr.line });
          this.emit({ op: "POP", line: expr.line });
          this.compileExpr(expr.right);
          this.patch(jShort, this.code.length);
          return;
        }
        if (expr.op === "||") {
          this.compileExpr(expr.left);
          const jShort = this.emit({ op: "JUMP_IF_TRUE_KEEP", target: -1, line: expr.line });
          this.emit({ op: "POP", line: expr.line });
          this.compileExpr(expr.right);
          this.patch(jShort, this.code.length);
          return;
        }
        this.compileExpr(expr.left);
        this.compileExpr(expr.right);
        this.emit({ op: "BINARY", operator: expr.op, line: expr.line });
        return;
      }
      case "ternary": {
        this.compileExpr(expr.cond);
        const jFalse = this.emit({ op: "JUMP_IF_FALSE", target: -1, line: expr.line });
        this.compileExpr(expr.thenExpr);
        const jEnd = this.emit({ op: "JUMP", target: -1, line: expr.line });
        this.patch(jFalse, this.code.length);
        this.compileExpr(expr.elseExpr);
        this.patch(jEnd, this.code.length);
        return;
      }
      case "assign": {
        if (expr.target.kind === "ident") {
          this.compileExpr(expr.value);
          this.emit({ op: "STORE_VAR", name: expr.target.name, assignOp: expr.op, line: expr.line });
        } else if (expr.target.kind === "index") {
          this.compileExpr(expr.target.array);
          this.compileExpr(expr.target.index);
          this.compileExpr(expr.value);
          this.emit({ op: "STORE_INDEX", assignOp: expr.op, line: expr.line });
        } else if (expr.target.kind === "member") {
          this.compileExpr(expr.target.object);
          this.compileExpr(expr.value);
          this.emit({ op: "STORE_MEMBER", prop: expr.target.prop, assignOp: expr.op, line: expr.line });
        } else {
          throw new Error(`SyntaxError at Line ${expr.line}: Unsupported assignment target.`);
        }
        return;
      }
      case "index":
        this.compileExpr(expr.array);
        this.compileExpr(expr.index);
        this.emit({ op: "LOAD_INDEX", line: expr.line });
        return;
      case "member":
        this.compileExpr(expr.object);
        this.emit({ op: "GET_MEMBER", prop: expr.prop, line: expr.line });
        return;
      case "call": {
        if (expr.callee.kind === "ident") {
          for (const arg of expr.args) this.compileExpr(arg);
          this.emit({ op: "CALL_NAMED", name: expr.callee.name, argCount: expr.args.length, line: expr.line });
        } else if (expr.callee.kind === "member") {
          this.compileExpr(expr.callee.object);
          for (const arg of expr.args) this.compileExpr(arg);
          this.emit({ op: "CALL_MEMBER", methodName: expr.callee.prop, argCount: expr.args.length, line: expr.line });
        } else {
          throw new Error(`SyntaxError at Line ${expr.line}: Unsupported function call.`);
        }
        return;
      }
    }
  }
  describeExpr(expr) {
    switch (expr.kind) {
      case "literal":
        return expr.litType === "string" ? `"${expr.value}"` : String(expr.value);
      case "ident":
        return expr.name;
      case "unary":
        return `${expr.op}${this.describeExpr(expr.expr)}`;
      case "binary":
        return `${this.describeExpr(expr.left)} ${expr.op} ${this.describeExpr(expr.right)}`;
      case "index":
        return `${this.describeExpr(expr.array)}[${this.describeExpr(expr.index)}]`;
      case "member":
        return `${this.describeExpr(expr.object)}.${expr.prop}`;
      case "call":
        return `${this.describeExpr(expr.callee)}(${expr.args.map((a) => this.describeExpr(a)).join(", ")})`;
      default:
        return "condition";
    }
  }
}
function compileProgram(ast) {
  const methods = {};
  for (const m of ast.methods) {
    const mc = new MethodCompiler(methods);
    mc.compileStmt(m.body);
    mc.code.push({ op: "RETURN", hasValue: false, line: m.line });
    const compiled = {
      key: `${m.name}#${m.params.length}`,
      name: m.name,
      params: m.params,
      returnType: m.returnType,
      code: mc.code
    };
    methods[compiled.key] = compiled;
    if (!methods[m.name]) {
      methods[m.name] = compiled;
    }
  }
  for (const cls of Object.values(ast.classes)) {
    const ctors = cls.constructors.length > 0 ? cls.constructors : [{ params: [], body: { kind: "block", stmts: [], line: 1 }, line: 1 }];
    for (const ctor of ctors) {
      const ctorKey = `__ctor_${cls.name}#${ctor.params.length}`;
      const mc = new MethodCompiler(methods, cls.name);
      for (const fd of cls.fields) {
        if (fd.isStatic) continue;
        for (const decl of fd.declarators) {
          const fullType = { base: fd.varType.base, dims: fd.varType.dims + decl.dimsExtra };
          mc.compileExpr({ kind: "ident", name: "this", line: fd.line });
          if (decl.init) {
            mc.compileExpr(decl.init, fullType);
          } else {
            mc.compileExpr(
              {
                kind: "literal",
                value: defaultForType(fullType),
                litType: fullType.base === "boolean" ? "boolean" : fullType.base === "char" ? "char" : PRIMITIVE_TYPES.has(fullType.base) && fullType.dims === 0 ? "int" : "null",
                line: fd.line
              }
            );
          }
          mc.code.push({ op: "STORE_MEMBER", prop: decl.name, assignOp: "=", line: fd.line });
          mc.code.push({ op: "POP", line: fd.line });
        }
      }
      mc.compileStmt(ctor.body);
      mc.code.push({ op: "LOAD_VAR", name: "this", line: ctor.line });
      mc.code.push({ op: "RETURN", hasValue: true, line: ctor.line });
      methods[ctorKey] = {
        key: ctorKey,
        name: cls.name,
        params: ctor.params,
        returnType: { base: cls.name, dims: 0 },
        code: mc.code
      };
    }
    for (const m of cls.methods) {
      const mKey = `__cls_${cls.name}.${m.name}#${m.params.length}`;
      const mc = new MethodCompiler(methods, cls.name);
      mc.compileStmt(m.body);
      mc.code.push({ op: "RETURN", hasValue: false, line: m.line });
      methods[mKey] = {
        key: mKey,
        name: m.name,
        params: m.params,
        returnType: m.returnType,
        code: mc.code
      };
    }
  }
  return { methods, staticFields: ast.fields, classes: ast.classes };
}
const MAX_TICKS_PER_SLICE = 15e3;
function isArrayVal(v) {
  return typeof v === "object" && v !== null && v.__kind === "array";
}
function isObjectVal(v) {
  return typeof v === "object" && v !== null && v.__kind === "object";
}
function isCollectionVal(v) {
  return typeof v === "object" && v !== null && v.__kind === "collection";
}
function isScannerVal(v) {
  return typeof v === "object" && v !== null && v.__kind === "scanner";
}
function isStringBuilderVal(v) {
  return typeof v === "object" && v !== null && v.__kind === "stringbuilder";
}
function isBuiltinNs(v) {
  return typeof v === "object" && v !== null && v.__kind === "builtin-ns";
}
function isComparatorVal(v) {
  return typeof v === "object" && v !== null && v.__kind === "comparator";
}
function defaultForType(t) {
  if (t.dims > 0) return null;
  switch (t.base) {
    case "int":
    case "long":
    case "byte":
    case "short":
    case "double":
    case "float":
      return 0;
    case "boolean":
      return false;
    case "char":
      return "\0";
    default:
      return null;
  }
}
function defaultElemForName(base) {
  switch (base) {
    case "int":
    case "long":
    case "byte":
    case "short":
    case "double":
    case "float":
      return 0;
    case "boolean":
      return false;
    case "char":
      return "\0";
    default:
      return null;
  }
}
function coerceToType(val, baseType) {
  if (val === null || typeof val === "object") return val;
  if (baseType.endsWith("[]")) return val;
  if (baseType === "int" || baseType === "long" || baseType === "byte" || baseType === "short") {
    if (typeof val === "number") return val;
    if (typeof val === "string" && val.length === 1) return val.charCodeAt(0);
    return Number(val) || 0;
  }
  if (baseType === "char") {
    if (typeof val === "number") return String.fromCharCode(Math.trunc(val));
    if (typeof val === "string") return val.length > 0 ? val[0] : "\0";
  }
  if (baseType === "boolean") {
    return Boolean(val);
  }
  return val;
}
function formatJavaVal(val, vm) {
  if (val === null || val === void 0) return "null";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return Object.is(val, -0) ? "0" : String(val);
  if (typeof val === "string") return val;
  if (isArrayVal(val)) {
    const arr = vm.heapArrays[val.id];
    if (!arr) return "[]";
    return "[" + arr.data.map((el) => formatJavaVal(el, vm)).join(", ") + "]";
  }
  if (isCollectionVal(val)) {
    const col = vm.heapCollections[val.id];
    if (!col) return "[]";
    if (col.colType === "map") {
      return "{" + col.entries.map(([k, v]) => `${k}=${formatJavaVal(v, vm)}`).join(", ") + "}";
    }
    return "[" + col.data.map((el) => formatJavaVal(el, vm)).join(", ") + "]";
  }
  if (isObjectVal(val)) {
    const obj = vm.heapObjects[val.id];
    if (!obj) return `${val.className}@null`;
    const primary = obj.fields["val"] ?? obj.fields["data"] ?? obj.fields["key"];
    return primary !== void 0 ? `${val.className}(${formatJavaVal(primary, vm)})` : `${val.className}#${val.id}`;
  }
  if (isScannerVal(val)) return "Scanner(System.in)";
  if (isStringBuilderVal(val)) return val.buf;
  if (isComparatorVal(val)) return `Comparator(${val.mode})`;
  return String(val);
}
function formatVarDisplay(val, vm) {
  if (typeof val === "string") return `"${val}"`;
  return formatJavaVal(val, vm);
}
function materializeVal(val, vm, arrMemo, objMemo, colMemo) {
  if (val === null || val === void 0 || typeof val !== "object") return val;
  if (isScannerVal(val)) return "Scanner(System.in)";
  if (isStringBuilderVal(val)) return val.buf;
  if (isBuiltinNs(val) || isComparatorVal(val)) return void 0;
  if (isArrayVal(val)) {
    if (arrMemo.has(val.id)) return arrMemo.get(val.id);
    const arr = vm.heapArrays[val.id];
    const out = [];
    arrMemo.set(val.id, out);
    if (arr) {
      for (const el of arr.data) {
        out.push(materializeVal(el, vm, arrMemo, objMemo, colMemo));
      }
    }
    return out;
  }
  if (isObjectVal(val)) {
    if (objMemo.has(val.id)) return objMemo.get(val.id);
    const obj = vm.heapObjects[val.id];
    const out = {};
    Object.defineProperty(out, "__className", { value: val.className, enumerable: false });
    objMemo.set(val.id, out);
    if (obj) {
      for (const [fk, fv] of Object.entries(obj.fields)) {
        out[fk] = materializeVal(fv, vm, arrMemo, objMemo, colMemo);
      }
    }
    return out;
  }
  if (isCollectionVal(val)) {
    if (colMemo.has(val.id)) return colMemo.get(val.id);
    const col = vm.heapCollections[val.id];
    if (!col) return [];
    if (col.colType === "map") {
      const out = {};
      Object.defineProperty(out, "__dsKind", { value: "map", enumerable: false });
      colMemo.set(val.id, out);
      for (const [ek, ev] of col.entries) {
        out[ek] = materializeVal(ev, vm, arrMemo, objMemo, colMemo);
      }
      return out;
    } else {
      const out = [];
      Object.defineProperty(out, "__dsKind", { value: col.colType, enumerable: false });
      if (col.colType === "pq") {
        Object.defineProperty(out, "__isMaxHeap", { value: Boolean(col.isMaxHeap), enumerable: false });
      }
      colMemo.set(val.id, out);
      for (const item of col.data) {
        out.push(materializeVal(item, vm, arrMemo, objMemo, colMemo));
      }
      return out;
    }
  }
  return void 0;
}
function snapshotVariables(vm) {
  const vars = {};
  const arraysSnapshot = {};
  const dsScope = {};
  const arrMemo = /* @__PURE__ */ new Map();
  const objMemo = /* @__PURE__ */ new Map();
  const colMemo = /* @__PURE__ */ new Map();
  const recordBinding = (k, b) => {
    if (k.startsWith("__") || k === "this") return;
    if (k === "args" && b.typeName === "String[]" && isArrayVal(b.value) && (vm.heapArrays[b.value.id]?.data.length ?? 0) === 0) {
      return;
    }
    if (isScannerVal(b.value) || isBuiltinNs(b.value)) return;
    vars[k] = formatVarDisplay(b.value, vm);
    const mat = materializeVal(b.value, vm, arrMemo, objMemo, colMemo);
    dsScope[k] = mat;
    if (isArrayVal(b.value)) {
      const arr = vm.heapArrays[b.value.id];
      if (arr) arraysSnapshot[k] = arr.data.map((el) => isArrayVal(el) ? formatJavaVal(el, vm) : el);
    } else if (isCollectionVal(b.value)) {
      const col = vm.heapCollections[b.value.id];
      if (col && col.colType !== "map") {
        arraysSnapshot[k] = [...col.data];
      }
    }
  };
  for (const [k, b] of Object.entries(vm.globalScope)) {
    recordBinding(k, b);
  }
  for (let fIdx = 0; fIdx < vm.frames.length; fIdx++) {
    const fr = vm.frames[fIdx];
    for (const scope of fr.scopes) {
      for (const [k, b] of Object.entries(scope)) {
        recordBinding(k, b);
      }
    }
  }
  return { vars, arraysSnapshot, dsScope };
}
function snapshotCallStack(vm) {
  return vm.frames.map((f) => `${f.methodName}(${f.argsDisplay})`);
}
function safeBuildDSVisualState(targetDs, dsScope, ctx) {
  if (!targetDs) return void 0;
  try {
    return buildDSVisualState(targetDs, dsScope, ctx);
  } catch {
    return void 0;
  }
}
function recordStep(vm, line, explanation, trace, dsContext) {
  const { vars, arraysSnapshot, dsScope } = snapshotVariables(vm);
  if (Object.keys(arraysSnapshot).length > 0 && !trace.arraysSnapshot) {
    trace.arraysSnapshot = arraysSnapshot;
  }
  const comparing = dsContext?.comparing ?? [];
  const swapped = dsContext?.swapped ?? [];
  const dsVisualState = safeBuildDSVisualState(vm.targetDs, dsScope, {
    comparing,
    swapped,
    sorted: dsContext?.sorted,
    explanation,
    primaryArrayName: dsContext?.primaryArrayName ?? Object.keys(arraysSnapshot)[0] ?? null,
    hashOp: dsContext?.hashOp,
    queueAction: dsContext?.queueAction,
    queueProcessedVal: dsContext?.queueProcessedVal,
    stackAction: dsContext?.stackAction,
    heapTypeHint: dsContext?.heapTypeHint
  });
  vm.steps.push({
    stepNumber: vm.steps.length + 1,
    activeLine: line,
    explanation,
    variables: vars,
    comparing,
    swapped,
    sorted: dsContext?.sorted ?? [],
    outputSoFar: vm.output,
    callStack: snapshotCallStack(vm),
    normalTrace: trace,
    dsVisualState
  });
}
function findVarBinding(vm, name) {
  const topFrame = vm.frames[vm.frames.length - 1];
  if (topFrame) {
    for (let s = topFrame.scopes.length - 1; s >= 0; s--) {
      if (Object.prototype.hasOwnProperty.call(topFrame.scopes[s], name)) {
        return topFrame.scopes[s][name];
      }
    }
  }
  if (Object.prototype.hasOwnProperty.call(vm.globalScope, name)) {
    return vm.globalScope[name];
  }
  return null;
}
function isJavaIntegerType(val) {
  return typeof val === "number" && Number.isInteger(val);
}
function pqCompare(a, b, col) {
  const na = typeof a === "number" ? a : Number(a) || 0;
  const nb = typeof b === "number" ? b : Number(b) || 0;
  return col.isMaxHeap ? nb - na : na - nb;
}
function pqOffer(col, item) {
  col.data.push(item);
  let i = col.data.length - 1;
  while (i > 0) {
    const p = Math.floor((i - 1) / 2);
    if (pqCompare(col.data[i], col.data[p], col) < 0) {
      const tmp = col.data[p];
      col.data[p] = col.data[i];
      col.data[i] = tmp;
      i = p;
    } else {
      break;
    }
  }
}
function pqPoll(col) {
  if (col.data.length === 0) return null;
  const top = col.data[0];
  const last = col.data.pop();
  if (col.data.length > 0) {
    col.data[0] = last;
    let i = 0;
    const n = col.data.length;
    while (true) {
      let best = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n && pqCompare(col.data[l], col.data[best], col) < 0) best = l;
      if (r < n && pqCompare(col.data[r], col.data[best], col) < 0) best = r;
      if (best === i) break;
      const tmp = col.data[i];
      col.data[i] = col.data[best];
      col.data[best] = tmp;
      i = best;
    }
  }
  return top;
}
function formatPrintf(fmt, args, vm) {
  let argIdx = 0;
  return fmt.replace(/%([0-9.]*)([dfsbcnox%])/g, (_, spec, type) => {
    if (type === "%") return "%";
    if (type === "n") return "\n";
    const val = args[argIdx++];
    if (type === "d") return String(Math.trunc(Number(val) || 0));
    if (type === "f") {
      const m = /\.(\d+)/.exec(spec);
      const prec = m ? parseInt(m[1], 10) : 6;
      return (Number(val) || 0).toFixed(prec);
    }
    if (type === "s") return formatJavaVal(val, vm);
    if (type === "c") return typeof val === "string" ? val[0] || "" : String.fromCharCode(Number(val) || 0);
    if (type === "b") return Boolean(val) ? "true" : "false";
    return formatJavaVal(val, vm);
  });
}
function readFromInputBuffer(vm, scannerMethod, line) {
  const buf = vm.inputBuffer;
  const len = buf.length;
  if (scannerMethod === "nextLine") {
    if (vm.inputCursor >= len) {
      return { ok: false, pending: { scannerMethod, line, expectedType: "line" } };
    }
    let end2 = vm.inputCursor;
    while (end2 < len && buf[end2] !== "\n") end2++;
    const rawLine = buf.slice(vm.inputCursor, end2).replace(/\r$/, "");
    vm.inputCursor = end2 < len && buf[end2] === "\n" ? end2 + 1 : end2;
    return { ok: true, value: rawLine, rawRead: rawLine };
  }
  let cur = vm.inputCursor;
  while (cur < len && /\s/.test(buf[cur])) cur++;
  if (cur >= len) {
    const expectedType = scannerMethod === "nextInt" ? "int" : scannerMethod === "nextLong" ? "long" : scannerMethod === "nextDouble" ? "double" : scannerMethod === "nextFloat" ? "float" : scannerMethod === "nextBoolean" ? "boolean" : "word";
    return { ok: false, pending: { scannerMethod, line, expectedType } };
  }
  let end = cur;
  while (end < len && !/\s/.test(buf[end])) end++;
  const token = buf.slice(cur, end);
  vm.inputCursor = end;
  if (scannerMethod === "nextInt" || scannerMethod === "nextLong") {
    if (!/^[+-]?\d+$/.test(token)) {
      throw new Error(`InputMismatchException at Line ${line}: Expected integer for ${scannerMethod}(), got "${token}".`);
    }
    return { ok: true, value: parseInt(token, 10), rawRead: token };
  }
  if (scannerMethod === "nextDouble" || scannerMethod === "nextFloat") {
    const num = Number(token);
    if (Number.isNaN(num)) {
      throw new Error(`InputMismatchException at Line ${line}: Expected decimal number for ${scannerMethod}(), got "${token}".`);
    }
    return { ok: true, value: num, rawRead: token };
  }
  if (scannerMethod === "nextBoolean") {
    const low = token.toLowerCase();
    if (low !== "true" && low !== "false") {
      throw new Error(`InputMismatchException at Line ${line}: Expected boolean (true/false) for nextBoolean(), got "${token}".`);
    }
    return { ok: true, value: low === "true", rawRead: token };
  }
  return { ok: true, value: token, rawRead: token };
}
function buildWaitingPrompt(pending) {
  const typeLabelMap = {
    int: "an integer (int)",
    long: "an integer (long)",
    double: "a decimal number (double)",
    float: "a decimal number (float)",
    boolean: "a boolean (true/false)",
    word: "a word / token",
    line: "a line of text"
  };
  return {
    line: pending.line,
    scannerMethod: pending.scannerMethod,
    expectedType: pending.expectedType,
    label: `Line ${pending.line} is waiting for ${typeLabelMap[pending.expectedType]} via ${pending.scannerMethod}()`
  };
}
function hashBucketIndex(key) {
  if (/^-?\d+$/.test(key)) return Math.abs(parseInt(key, 10)) % 7;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h + key.charCodeAt(i)) % 7;
  return h;
}
function executeVMSlice(vm, recordSteps) {
  let sliceTicks = 0;
  try {
    if (vm.pendingInput) {
      const pending = vm.pendingInput;
      const readRes = readFromInputBuffer(vm, pending.scannerMethod, pending.line);
      if (!readRes.ok) {
        return {
          status: "waiting_for_input",
          output: vm.output,
          steps: vm.steps,
          waitingPrompt: buildWaitingPrompt(pending),
          vmState: vm
        };
      }
      vm.pendingInput = null;
      const frame = vm.frames[vm.frames.length - 1];
      frame.operandStack.push(readRes.value);
      if (recordSteps) {
        recordStep(vm, pending.line, `Received input ${JSON.stringify(readRes.rawRead)} from ${pending.scannerMethod}()`, {
          kind: "input-read",
          label: `Input: ${readRes.rawRead}`,
          detail: `${pending.scannerMethod}() -> ${readRes.rawRead}`
        });
      }
    }
    while (vm.frames.length > 0) {
      sliceTicks++;
      vm.totalTicks++;
      if (sliceTicks > MAX_TICKS_PER_SLICE) {
        throw new Error(`Execution limit reached (${MAX_TICKS_PER_SLICE} operations). Check for an infinite loop.`);
      }
      const frame = vm.frames[vm.frames.length - 1];
      const method = vm.methods[frame.methodKey] || vm.methods[frame.methodName];
      if (!method) {
        throw new Error(`RuntimeError: Method '${frame.methodName}' is not defined.`);
      }
      if (frame.pc >= method.code.length) {
        vm.frames.pop();
        continue;
      }
      const instr = method.code[frame.pc];
      const stack = frame.operandStack;
      switch (instr.op) {
        case "PUSH_CONST": {
          stack.push(instr.value);
          frame.pc++;
          break;
        }
        case "PUSH_LAMBDA": {
          stack.push({ __kind: "comparator", mode: "lambda", lambdaKey: instr.lambdaKey });
          frame.pc++;
          break;
        }
        case "LOAD_VAR": {
          const b = findVarBinding(vm, instr.name);
          if (b) {
            stack.push(b.value);
          } else {
            const thisBinding = findVarBinding(vm, "this");
            if (thisBinding && isObjectVal(thisBinding.value)) {
              const obj = vm.heapObjects[thisBinding.value.id];
              if (obj && Object.prototype.hasOwnProperty.call(obj.fields, instr.name)) {
                stack.push(obj.fields[instr.name]);
                frame.pc++;
                break;
              }
            }
            if (["System", "Math", "Integer", "Double", "Long", "Character", "Arrays", "String", "Collections", "List", "Map", "Set"].includes(
              instr.name
            )) {
              stack.push({ __kind: "builtin-ns", name: instr.name });
            } else {
              throw new Error(`CompileError at Line ${instr.line}: Cannot find symbol '${instr.name}'.`);
            }
          }
          frame.pc++;
          break;
        }
        case "ENTER_SCOPE": {
          frame.scopes.push({});
          frame.pc++;
          break;
        }
        case "EXIT_SCOPE": {
          if (vm.frames.length === 1 && frame.scopes.length === 2 && (recordSteps || vm.targetDs)) {
            const snap = snapshotVariables(vm);
            const vs = safeBuildDSVisualState(vm.targetDs, snap.dsScope, {
              explanation: "Program execution completed.",
              primaryArrayName: Object.keys(snap.arraysSnapshot)[0] ?? null
            });
            vm.lastCompletedSnapshot = {
              vars: snap.vars,
              arraysSnapshot: snap.arraysSnapshot,
              dsVisualState: vs
            };
          }
          if (frame.scopes.length > 1) {
            frame.scopes.pop();
          }
          frame.pc++;
          break;
        }
        case "DECL_VAR": {
          const fullTypeName = instr.varType.dims > 0 ? `${instr.varType.base}${"[]".repeat(instr.varType.dims)}` : instr.varType.base;
          const val = instr.hasInit ? coerceToType(stack.pop(), fullTypeName) : defaultForType(instr.varType);
          const currentScope = frame.scopes[frame.scopes.length - 1];
          currentScope[instr.name] = { value: val, typeName: fullTypeName };
          frame.pc++;
          if (recordSteps && !instr.name.startsWith("__") && !isScannerVal(val)) {
            const disp = formatVarDisplay(val, vm);
            recordStep(
              vm,
              instr.line,
              instr.hasInit ? `Declared ${fullTypeName} ${instr.name} = ${disp}` : `Declared ${fullTypeName} ${instr.name}`,
              {
                kind: "assign",
                label: `${instr.name} = ${disp}`,
                detail: `Declaration (${fullTypeName})`,
                changedVars: [instr.name]
              }
            );
          }
          break;
        }
        case "STORE_VAR": {
          const rhs = stack.pop();
          let binding = findVarBinding(vm, instr.name);
          if (!binding) {
            const thisBinding = findVarBinding(vm, "this");
            if (thisBinding && isObjectVal(thisBinding.value)) {
              const obj = vm.heapObjects[thisBinding.value.id];
              if (obj && Object.prototype.hasOwnProperty.call(obj.fields, instr.name)) {
                obj.fields[instr.name] = rhs;
                stack.push(rhs);
                frame.pc++;
                if (recordSteps) {
                  const disp = formatVarDisplay(rhs, vm);
                  recordStep(vm, instr.line, `Updated this.${instr.name} = ${disp}`, {
                    kind: "assign",
                    label: `this.${instr.name} = ${disp}`
                  });
                }
                break;
              }
            }
            throw new Error(`CompileError at Line ${instr.line}: Variable '${instr.name}' is not declared.`);
          }
          const prevStr = formatVarDisplay(binding.value, vm);
          let nextVal = rhs;
          if (instr.assignOp === "+=") {
            if (typeof binding.value === "string" || typeof rhs === "string") {
              nextVal = formatJavaVal(binding.value, vm) + formatJavaVal(rhs, vm);
            } else {
              nextVal = Number(binding.value) + Number(rhs);
            }
          } else if (instr.assignOp === "-=") {
            nextVal = Number(binding.value) - Number(rhs);
          } else if (instr.assignOp === "*=") {
            nextVal = Number(binding.value) * Number(rhs);
          } else if (instr.assignOp === "/=") {
            if (Number(rhs) === 0) throw new Error(`ArithmeticException at Line ${instr.line}: / by zero`);
            nextVal = isJavaIntegerType(binding.value) && isJavaIntegerType(rhs) ? Math.trunc(Number(binding.value) / Number(rhs)) : Number(binding.value) / Number(rhs);
          } else if (instr.assignOp === "%=") {
            if (Number(rhs) === 0) throw new Error(`ArithmeticException at Line ${instr.line}: / by zero`);
            nextVal = Number(binding.value) % Number(rhs);
          }
          nextVal = coerceToType(nextVal, binding.typeName);
          binding.value = nextVal;
          stack.push(nextVal);
          frame.pc++;
          if (recordSteps && !instr.name.startsWith("__")) {
            const nextStr = formatVarDisplay(nextVal, vm);
            recordStep(vm, instr.line, `Updated ${instr.name}: ${prevStr} -> ${nextStr}`, {
              kind: "assign",
              label: `${instr.name} = ${nextStr}`,
              detail: `${prevStr} -> ${nextStr}`,
              changedVars: [instr.name]
            });
          }
          break;
        }
        case "STORE_MEMBER": {
          const rhs = stack.pop();
          const receiver = stack.pop();
          if (!isObjectVal(receiver) || !vm.heapObjects[receiver.id]) {
            throw new Error(`NullPointerException at Line ${instr.line}: Cannot set field '.${instr.prop}' on null.`);
          }
          const obj = vm.heapObjects[receiver.id];
          const prev = obj.fields[instr.prop];
          let nextVal = rhs;
          if (instr.assignOp === "+=") nextVal = typeof prev === "string" || typeof rhs === "string" ? formatJavaVal(prev ?? "", vm) + formatJavaVal(rhs, vm) : Number(prev ?? 0) + Number(rhs);
          else if (instr.assignOp === "-=") nextVal = Number(prev ?? 0) - Number(rhs);
          else if (instr.assignOp === "*=") nextVal = Number(prev ?? 0) * Number(rhs);
          else if (instr.assignOp === "/=") {
            if (Number(rhs) === 0) throw new Error(`ArithmeticException at Line ${instr.line}: / by zero`);
            nextVal = Math.trunc(Number(prev ?? 0) / Number(rhs));
          }
          obj.fields[instr.prop] = nextVal;
          stack.push(nextVal);
          frame.pc++;
          if (recordSteps && frame.methodKey.startsWith("__ctor_") === false) {
            const disp = formatVarDisplay(nextVal, vm);
            recordStep(vm, instr.line, `Assigned ${receiver.className}.${instr.prop} = ${disp}`, {
              kind: "assign",
              label: `${receiver.className}.${instr.prop} = ${disp}`
            });
          }
          break;
        }
        case "NEW_ARRAY": {
          const sizes = [];
          for (let d = 0; d < instr.dimCount; d++) {
            sizes.unshift(Math.trunc(Number(stack.pop())));
          }
          if (sizes.some((s) => s < 0)) {
            throw new Error(`NegativeArraySizeException at Line ${instr.line}`);
          }
          if (sizes.length === 1) {
            const arrId = vm.nextArrayId++;
            const data = Array.from({ length: sizes[0] }, () => defaultElemForName(instr.elemType));
            vm.heapArrays[arrId] = { elemType: instr.elemType, data };
            stack.push({ __kind: "array", id: arrId, elemType: instr.elemType });
          } else if (sizes.length === 2) {
            const outerId = vm.nextArrayId++;
            const rows = [];
            for (let r = 0; r < sizes[0]; r++) {
              const rowId = vm.nextArrayId++;
              const rowData = Array.from({ length: sizes[1] }, () => defaultElemForName(instr.elemType));
              vm.heapArrays[rowId] = { elemType: instr.elemType, data: rowData };
              rows.push({ __kind: "array", id: rowId, elemType: instr.elemType });
            }
            vm.heapArrays[outerId] = { elemType: instr.elemType + "[]", data: rows };
            stack.push({ __kind: "array", id: outerId, elemType: instr.elemType + "[]" });
          } else {
            throw new Error(`RuntimeError at Line ${instr.line}: Arrays above 2 dimensions are not supported.`);
          }
          frame.pc++;
          break;
        }
        case "MAKE_ARRAY_LIT": {
          const items = [];
          for (let k = 0; k < instr.count; k++) items.unshift(stack.pop());
          const arrId = vm.nextArrayId++;
          vm.heapArrays[arrId] = { elemType: "var", data: items };
          stack.push({ __kind: "array", id: arrId, elemType: "var" });
          frame.pc++;
          break;
        }
        case "LOAD_INDEX": {
          const idx = Math.trunc(Number(stack.pop()));
          const target = stack.pop();
          if (!isArrayVal(target)) {
            throw new Error(`NullPointerException at Line ${instr.line}: Array is null or invalid.`);
          }
          const arr = vm.heapArrays[target.id];
          if (!arr || idx < 0 || idx >= arr.data.length) {
            throw new Error(`ArrayIndexOutOfBoundsException at Line ${instr.line}: Index ${idx} out of bounds for length ${arr ? arr.data.length : 0}.`);
          }
          stack.push(arr.data[idx]);
          frame.pc++;
          break;
        }
        case "STORE_INDEX": {
          const rhs = stack.pop();
          const idx = Math.trunc(Number(stack.pop()));
          const target = stack.pop();
          if (!isArrayVal(target)) {
            throw new Error(`NullPointerException at Line ${instr.line}: Array is null or invalid.`);
          }
          const arr = vm.heapArrays[target.id];
          if (!arr || idx < 0 || idx >= arr.data.length) {
            throw new Error(`ArrayIndexOutOfBoundsException at Line ${instr.line}: Index ${idx} out of bounds for length ${arr ? arr.data.length : 0}.`);
          }
          const oldVal = arr.data[idx];
          let nextVal = rhs;
          if (instr.assignOp === "+=") nextVal = Number(oldVal) + Number(rhs);
          else if (instr.assignOp === "-=") nextVal = Number(oldVal) - Number(rhs);
          else if (instr.assignOp === "*=") nextVal = Number(oldVal) * Number(rhs);
          else if (instr.assignOp === "/=") {
            if (Number(rhs) === 0) throw new Error(`ArithmeticException at Line ${instr.line}: / by zero`);
            nextVal = isJavaIntegerType(oldVal) && isJavaIntegerType(rhs) ? Math.trunc(Number(oldVal) / Number(rhs)) : Number(oldVal) / Number(rhs);
          } else if (instr.assignOp === "%=") {
            nextVal = Number(oldVal) % Number(rhs);
          }
          arr.data[idx] = nextVal;
          stack.push(nextVal);
          frame.pc++;
          if (recordSteps && !frame.methodKey.startsWith("__ctor_")) {
            const disp = formatVarDisplay(nextVal, vm);
            recordStep(
              vm,
              instr.line,
              `Updated array element [${idx}] = ${disp}`,
              {
                kind: "assign",
                label: `arr[${idx}] = ${disp}`,
                detail: `${formatVarDisplay(oldVal, vm)} -> ${disp}`
              },
              { swapped: [idx] }
            );
          }
          break;
        }
        case "GET_MEMBER": {
          const obj = stack.pop();
          if (isArrayVal(obj) && instr.prop === "length") {
            stack.push(vm.heapArrays[obj.id]?.data.length ?? 0);
          } else if (isObjectVal(obj)) {
            const heapObj = vm.heapObjects[obj.id];
            if (!heapObj) {
              throw new Error(`NullPointerException at Line ${instr.line}: Null object access '.${instr.prop}'.`);
            }
            if (!Object.prototype.hasOwnProperty.call(heapObj.fields, instr.prop)) {
              throw new Error(`CompileError at Line ${instr.line}: Field '${instr.prop}' not found on class '${obj.className}'.`);
            }
            stack.push(heapObj.fields[instr.prop]);
          } else if (isBuiltinNs(obj)) {
            if (obj.name === "System" && instr.prop === "out") {
              stack.push({ __kind: "builtin-ns", name: "System.out" });
            } else if (obj.name === "System" && instr.prop === "in") {
              stack.push({ __kind: "builtin-ns", name: "System.in" });
            } else if (obj.name === "Math" && instr.prop === "PI") {
              stack.push(Math.PI);
            } else if (obj.name === "Math" && instr.prop === "E") {
              stack.push(Math.E);
            } else if (obj.name === "Integer" && instr.prop === "MAX_VALUE") {
              stack.push(2147483647);
            } else if (obj.name === "Integer" && instr.prop === "MIN_VALUE") {
              stack.push(-2147483648);
            } else {
              throw new Error(`CompileError at Line ${instr.line}: Unknown member '${obj.name}.${instr.prop}'.`);
            }
          } else if (obj === null) {
            throw new Error(`NullPointerException at Line ${instr.line}: Cannot read '.${instr.prop}' on null.`);
          } else {
            throw new Error(`RuntimeError at Line ${instr.line}: Cannot read property '${instr.prop}'.`);
          }
          frame.pc++;
          break;
        }
        case "NEW_OBJECT": {
          const args = [];
          for (let k = 0; k < instr.argCount; k++) args.unshift(stack.pop());
          const cls = instr.className;
          if (cls === "Scanner") {
            stack.push({ __kind: "scanner" });
            frame.pc++;
            break;
          }
          if (cls === "StringBuilder") {
            const initStr = args.length > 0 ? formatJavaVal(args[0], vm) : "";
            stack.push({ __kind: "stringbuilder", buf: initStr });
            frame.pc++;
            break;
          }
          if (cls === "String") {
            if (args.length > 0 && isArrayVal(args[0])) {
              const chars = vm.heapArrays[args[0].id]?.data ?? [];
              stack.push(chars.map((c) => String(c)).join(""));
            } else {
              stack.push(args.length > 0 ? formatJavaVal(args[0], vm) : "");
            }
            frame.pc++;
            break;
          }
          if (["Stack", "Queue", "LinkedList", "ArrayDeque", "Deque", "ArrayList", "List", "PriorityQueue", "HashSet", "Set", "TreeSet", "HashMap", "Map", "TreeMap"].includes(cls)) {
            const colId = vm.nextColId++;
            const colType = cls === "Stack" ? "stack" : cls === "Queue" || cls === "LinkedList" ? "queue" : cls === "ArrayDeque" || cls === "Deque" ? "deque" : cls === "PriorityQueue" ? "pq" : cls === "HashSet" || cls === "Set" || cls === "TreeSet" ? "set" : cls === "HashMap" || cls === "Map" || cls === "TreeMap" ? "map" : "list";
            let initData = [];
            let isMaxHeap = false;
            if (args.length > 0) {
              if (colType === "pq" && isComparatorVal(args[0])) {
                isMaxHeap = args[0].mode === "reverse";
                if (args[0].mode === "lambda") {
                  const lm = vm.methods[args[0].lambdaKey || ""];
                  if (lm && lm.params.length === 2) {
                    const firstSubIdx = lm.code.findIndex((ci) => ci.op === "BINARY" && ci.operator === "-");
                    if (firstSubIdx >= 2) {
                      const c0 = lm.code[firstSubIdx - 2];
                      if (c0.op === "LOAD_VAR" && c0.name === lm.params[1].name) {
                        isMaxHeap = true;
                      }
                    }
                  }
                }
              } else if (isCollectionVal(args[0])) {
                const src = vm.heapCollections[args[0].id];
                if (src) initData = [...src.data];
              } else if (isArrayVal(args[0])) {
                const src = vm.heapArrays[args[0].id];
                if (src) initData = [...src.data];
              }
            }
            vm.heapCollections[colId] = {
              colType,
              data: initData,
              entries: [],
              isMaxHeap
            };
            stack.push({ __kind: "collection", id: colId, colType });
            frame.pc++;
            break;
          }
          const classDecl = vm.classes[cls];
          if (!classDecl) {
            throw new Error(`CompileError at Line ${instr.line}: Unknown class 'new ${cls}(...)'.`);
          }
          const ctorKey = `__ctor_${cls}#${args.length}`;
          const ctorMethod = vm.methods[ctorKey];
          if (!ctorMethod) {
            throw new Error(`CompileError at Line ${instr.line}: No matching constructor ${cls}(${args.length} args).`);
          }
          const objId = vm.nextObjId++;
          vm.heapObjects[objId] = { className: cls, fields: {} };
          const objRef = { __kind: "object", id: objId, className: cls };
          const ctorScope = {
            this: { value: objRef, typeName: cls }
          };
          const argsDesc = [];
          for (let p = 0; p < ctorMethod.params.length; p++) {
            const param = ctorMethod.params[p];
            const fullParamType = param.type.dims > 0 ? `${param.type.base}${"[]".repeat(param.type.dims)}` : param.type.base;
            const val = p < args.length ? coerceToType(args[p], fullParamType) : defaultForType(param.type);
            ctorScope[param.name] = { value: val, typeName: fullParamType };
            argsDesc.push(formatVarDisplay(val, vm));
          }
          frame.pc++;
          vm.frames.push({
            methodKey: ctorKey,
            methodName: `new ${cls}`,
            pc: 0,
            scopes: [ctorScope],
            operandStack: [],
            returnType: ctorMethod.returnType,
            argsDisplay: argsDesc.join(", "),
            ownerClass: cls
          });
          break;
        }
        case "CAST": {
          const v = stack.pop();
          stack.push(coerceToType(v, instr.targetType));
          frame.pc++;
          break;
        }
        case "UNARY": {
          const v = stack.pop();
          if (instr.operator === "!") stack.push(!v);
          else if (instr.operator === "-") stack.push(-Number(v));
          else if (instr.operator === "+") stack.push(+Number(v));
          else if (instr.operator === "~") stack.push(~Math.trunc(Number(v)));
          frame.pc++;
          break;
        }
        case "INC_DEC": {
          if (instr.targetKind === "var" && instr.varName) {
            const b = findVarBinding(vm, instr.varName);
            if (!b) throw new Error(`CompileError at Line ${instr.line}: Variable '${instr.varName}' not found.`);
            const oldNum = typeof b.value === "string" && b.value.length === 1 ? b.value.charCodeAt(0) : Number(b.value);
            const newNum = oldNum + instr.delta;
            const stored = coerceToType(newNum, b.typeName);
            b.value = stored;
            stack.push(instr.isPrefix ? stored : coerceToType(oldNum, b.typeName));
            if (recordSteps && !instr.varName.startsWith("__")) {
              recordStep(vm, instr.line, `${instr.varName}${instr.delta > 0 ? "++" : "--"} (${oldNum} -> ${newNum})`, {
                kind: "assign",
                label: `${instr.varName} = ${formatVarDisplay(stored, vm)}`,
                detail: `${oldNum} -> ${newNum}`,
                changedVars: [instr.varName]
              });
            }
          } else if (instr.targetKind === "index") {
            const idx = Math.trunc(Number(stack.pop()));
            const target = stack.pop();
            if (!isArrayVal(target)) throw new Error(`NullPointerException at Line ${instr.line}`);
            const arr = vm.heapArrays[target.id];
            if (!arr || idx < 0 || idx >= arr.data.length) {
              throw new Error(`ArrayIndexOutOfBoundsException at Line ${instr.line}`);
            }
            const oldNum = Number(arr.data[idx]);
            const newNum = oldNum + instr.delta;
            arr.data[idx] = newNum;
            stack.push(instr.isPrefix ? newNum : oldNum);
            if (recordSteps) {
              recordStep(vm, instr.line, `arr[${idx}]${instr.delta > 0 ? "++" : "--"} (${oldNum} -> ${newNum})`, {
                kind: "assign",
                label: `arr[${idx}] = ${newNum}`,
                detail: `${oldNum} -> ${newNum}`
              });
            }
          } else if (instr.targetKind === "member" && instr.prop) {
            const receiver = stack.pop();
            if (!isObjectVal(receiver) || !vm.heapObjects[receiver.id]) {
              throw new Error(`NullPointerException at Line ${instr.line}`);
            }
            const obj = vm.heapObjects[receiver.id];
            const oldNum = Number(obj.fields[instr.prop] ?? 0);
            const newNum = oldNum + instr.delta;
            obj.fields[instr.prop] = newNum;
            stack.push(instr.isPrefix ? newNum : oldNum);
            if (recordSteps) {
              recordStep(vm, instr.line, `${receiver.className}.${instr.prop}${instr.delta > 0 ? "++" : "--"} (${oldNum} -> ${newNum})`, {
                kind: "assign",
                label: `${receiver.className}.${instr.prop} = ${newNum}`
              });
            }
          }
          frame.pc++;
          break;
        }
        case "BINARY": {
          const right = stack.pop();
          const left = stack.pop();
          const op = instr.operator;
          let res;
          if (op === "+") {
            if (typeof left === "string" || typeof right === "string") {
              res = formatJavaVal(left, vm) + formatJavaVal(right, vm);
            } else {
              res = Number(left) + Number(right);
            }
          } else if (op === "-") {
            const l = typeof left === "string" && left.length === 1 ? left.charCodeAt(0) : Number(left);
            const r = typeof right === "string" && right.length === 1 ? right.charCodeAt(0) : Number(right);
            res = l - r;
          } else if (op === "*") {
            res = Number(left) * Number(right);
          } else if (op === "/") {
            if (Number(right) === 0) throw new Error(`ArithmeticException at Line ${instr.line}: Division by zero.`);
            res = isJavaIntegerType(left) && isJavaIntegerType(right) ? Math.trunc(Number(left) / Number(right)) : Number(left) / Number(right);
          } else if (op === "%") {
            if (Number(right) === 0) throw new Error(`ArithmeticException at Line ${instr.line}: Modulo by zero.`);
            res = Number(left) % Number(right);
          } else if (op === "==") {
            if (isObjectVal(left) && isObjectVal(right)) res = left.id === right.id;
            else if (isArrayVal(left) && isArrayVal(right)) res = left.id === right.id;
            else if (isCollectionVal(left) && isCollectionVal(right)) res = left.id === right.id;
            else res = left === right;
          } else if (op === "!=") {
            if (isObjectVal(left) && isObjectVal(right)) res = left.id !== right.id;
            else if (isArrayVal(left) && isArrayVal(right)) res = left.id !== right.id;
            else if (isCollectionVal(left) && isCollectionVal(right)) res = left.id !== right.id;
            else res = left !== right;
          } else if (op === "<") {
            res = (typeof left === "string" && left.length === 1 ? left.charCodeAt(0) : Number(left)) < (typeof right === "string" && right.length === 1 ? right.charCodeAt(0) : Number(right));
          } else if (op === "<=") {
            res = (typeof left === "string" && left.length === 1 ? left.charCodeAt(0) : Number(left)) <= (typeof right === "string" && right.length === 1 ? right.charCodeAt(0) : Number(right));
          } else if (op === ">") {
            res = (typeof left === "string" && left.length === 1 ? left.charCodeAt(0) : Number(left)) > (typeof right === "string" && right.length === 1 ? right.charCodeAt(0) : Number(right));
          } else if (op === ">=") {
            res = (typeof left === "string" && left.length === 1 ? left.charCodeAt(0) : Number(left)) >= (typeof right === "string" && right.length === 1 ? right.charCodeAt(0) : Number(right));
          } else if (op === "&") {
            res = Math.trunc(Number(left)) & Math.trunc(Number(right));
          } else if (op === "|") {
            res = Math.trunc(Number(left)) | Math.trunc(Number(right));
          } else if (op === "^") {
            res = Math.trunc(Number(left)) ^ Math.trunc(Number(right));
          } else if (op === "<<") {
            res = Math.trunc(Number(left)) << Math.trunc(Number(right));
          } else if (op === ">>") {
            res = Math.trunc(Number(left)) >> Math.trunc(Number(right));
          } else if (op === ">>>") {
            res = Math.trunc(Number(left)) >>> Math.trunc(Number(right));
          } else {
            throw new Error(`RuntimeError at Line ${instr.line}: Unsupported operator '${op}'.`);
          }
          stack.push(res);
          frame.pc++;
          break;
        }
        case "JUMP": {
          frame.pc = instr.target;
          break;
        }
        case "JUMP_IF_FALSE": {
          const cond = Boolean(stack.pop());
          if (recordSteps && instr.recordCond && !instr.recordCond.startsWith("__fe_")) {
            recordStep(vm, instr.line, `Condition (${instr.recordCond}) evaluated to ${cond}`, {
              kind: "condition",
              label: `${instr.recordCond} -> ${cond ? "TRUE" : "FALSE"}`,
              conditionResult: cond
            });
          }
          frame.pc = cond ? frame.pc + 1 : instr.target;
          break;
        }
        case "JUMP_IF_FALSE_KEEP": {
          const top = stack[stack.length - 1];
          frame.pc = !top ? instr.target : frame.pc + 1;
          break;
        }
        case "JUMP_IF_TRUE_KEEP": {
          const top = stack[stack.length - 1];
          frame.pc = top ? instr.target : frame.pc + 1;
          break;
        }
        case "POP": {
          if (stack.length > 0) stack.pop();
          frame.pc++;
          break;
        }
        case "DUP": {
          stack.push(stack[stack.length - 1]);
          frame.pc++;
          break;
        }
        case "DUP2": {
          const a = stack[stack.length - 2];
          const b = stack[stack.length - 1];
          stack.push(a, b);
          frame.pc++;
          break;
        }
        case "SWAP": {
          const b = stack.pop();
          const a = stack.pop();
          stack.push(b, a);
          frame.pc++;
          break;
        }
        case "ITER_LENGTH": {
          const container = stack.pop();
          if (isArrayVal(container)) {
            stack.push(vm.heapArrays[container.id]?.data.length ?? 0);
          } else if (isCollectionVal(container)) {
            const col = vm.heapCollections[container.id];
            stack.push(col ? col.colType === "map" ? col.entries.length : col.data.length : 0);
          } else {
            throw new Error(`RuntimeError at Line ${instr.line}: Enhanced for expects an array or collection.`);
          }
          frame.pc++;
          break;
        }
        case "ITER_GET": {
          const idx = Math.trunc(Number(stack.pop()));
          const container = stack.pop();
          if (isArrayVal(container)) {
            stack.push(vm.heapArrays[container.id].data[idx]);
          } else if (isCollectionVal(container)) {
            const col = vm.heapCollections[container.id];
            stack.push(col.colType === "map" ? col.entries[idx]?.[0] ?? null : col.data[idx]);
          } else {
            throw new Error(`RuntimeError at Line ${instr.line}: Enhanced for expects an array or collection.`);
          }
          frame.pc++;
          break;
        }
        case "CALL_NAMED": {
          const args = [];
          for (let k = 0; k < instr.argCount; k++) args.unshift(stack.pop());
          let targetMethod;
          let extraThisBinding = null;
          if (frame.ownerClass) {
            const clsMethodKey = `__cls_${frame.ownerClass}.${instr.name}#${args.length}`;
            if (vm.methods[clsMethodKey]) {
              targetMethod = vm.methods[clsMethodKey];
              const thisBinding = findVarBinding(vm, "this");
              if (thisBinding) extraThisBinding = { this: thisBinding };
            }
          }
          if (!targetMethod) {
            targetMethod = vm.methods[`${instr.name}#${args.length}`] || vm.methods[instr.name];
          }
          if (!targetMethod) {
            throw new Error(`CompileError at Line ${instr.line}: Method '${instr.name}(${args.length} args)' is not defined.`);
          }
          if (vm.frames.length >= 140) {
            throw new Error(`StackOverflowError at Line ${instr.line}: Maximum recursion depth (140) exceeded.`);
          }
          const paramScope = extraThisBinding ? { ...extraThisBinding } : {};
          const argsDesc = [];
          for (let p = 0; p < targetMethod.params.length; p++) {
            const param = targetMethod.params[p];
            const fullParamType = param.type.dims > 0 ? `${param.type.base}${"[]".repeat(param.type.dims)}` : param.type.base;
            const val = p < args.length ? coerceToType(args[p], fullParamType) : defaultForType(param.type);
            paramScope[param.name] = { value: val, typeName: fullParamType };
            argsDesc.push(formatVarDisplay(val, vm));
          }
          frame.pc++;
          vm.frames.push({
            methodKey: targetMethod.key,
            methodName: targetMethod.name,
            pc: 0,
            scopes: [paramScope],
            operandStack: [],
            returnType: targetMethod.returnType,
            argsDisplay: argsDesc.join(", "),
            ownerClass: frame.ownerClass
          });
          if (recordSteps) {
            recordStep(vm, instr.line, `Calling ${targetMethod.name}(${argsDesc.join(", ")})`, {
              kind: "call",
              label: `Call ${targetMethod.name}(${argsDesc.join(", ")})`,
              methodCall: { name: targetMethod.name, args: argsDesc }
            });
          }
          break;
        }
        case "RETURN": {
          const retVal = instr.hasValue ? stack.pop() : null;
          if (vm.frames.length === 1 && (recordSteps || vm.targetDs) && (frame.scopes.length > 1 || !vm.lastCompletedSnapshot)) {
            const snap = snapshotVariables(vm);
            const vs = safeBuildDSVisualState(vm.targetDs, snap.dsScope, {
              explanation: "Program execution completed.",
              primaryArrayName: Object.keys(snap.arraysSnapshot)[0] ?? null
            });
            vm.lastCompletedSnapshot = {
              vars: snap.vars,
              arraysSnapshot: snap.arraysSnapshot,
              dsVisualState: vs
            };
          }
          const popped = vm.frames.pop();
          if (vm.frames.length > 0) {
            const caller = vm.frames[vm.frames.length - 1];
            caller.operandStack.push(retVal);
            if (recordSteps && !popped.methodKey.startsWith("__ctor_")) {
              const disp = popped.returnType.base === "void" ? "void" : formatVarDisplay(retVal, vm);
              recordStep(
                vm,
                instr.line,
                popped.returnType.base === "void" ? `Finished ${popped.methodName}()` : `Returning ${disp} from ${popped.methodName}()`,
                {
                  kind: "return",
                  label: popped.returnType.base === "void" ? `Return from ${popped.methodName}()` : `Return ${disp}`,
                  methodReturn: { name: popped.methodName, value: disp }
                }
              );
            }
          }
          break;
        }
        case "CALL_MEMBER": {
          const args = [];
          for (let k = 0; k < instr.argCount; k++) args.unshift(stack.pop());
          const receiver = stack.pop();
          const mName = instr.methodName;
          if (isBuiltinNs(receiver) && receiver.name === "System.out") {
            let printed = "";
            if (mName === "println") {
              printed = (args.length > 0 ? formatJavaVal(args[0], vm) : "") + "\n";
            } else if (mName === "print") {
              printed = args.length > 0 ? formatJavaVal(args[0], vm) : "";
            } else if (mName === "printf") {
              printed = formatPrintf(String(args[0] ?? ""), args.slice(1), vm);
            } else {
              throw new Error(`CompileError at Line ${instr.line}: Unsupported System.out.${mName}()`);
            }
            vm.output += printed;
            stack.push(null);
            frame.pc++;
            if (recordSteps) {
              const preview = printed.replace(/\n$/, "");
              recordStep(vm, instr.line, `Printed to console: "${preview}"`, {
                kind: "output",
                label: `Output: "${preview}"`,
                detail: printed
              });
            }
            break;
          }
          if (isScannerVal(receiver)) {
            if (mName === "close") {
              stack.push(null);
              frame.pc++;
              break;
            }
            if (mName.startsWith("hasNext")) {
              const rem = vm.inputBuffer.slice(vm.inputCursor).trim();
              if (!rem) stack.push(false);
              else if (mName === "hasNextInt") stack.push(/^[+-]?\d+$/.test(rem.split(/\s+/)[0]));
              else if (mName === "hasNextDouble") stack.push(!Number.isNaN(Number(rem.split(/\s+/)[0])));
              else stack.push(true);
              frame.pc++;
              break;
            }
            if (["nextInt", "nextLong", "nextDouble", "nextFloat", "nextBoolean", "next", "nextLine"].includes(mName)) {
              const readRes = readFromInputBuffer(vm, mName, instr.line);
              if (!readRes.ok) {
                frame.pc++;
                vm.pendingInput = readRes.pending;
                if (recordSteps) {
                  recordStep(vm, instr.line, `Paused: waiting for user input (${mName}())`, {
                    kind: "input-wait",
                    label: `Waiting for ${mName}()`,
                    detail: `Line ${instr.line}`
                  });
                }
                return {
                  status: "waiting_for_input",
                  output: vm.output,
                  steps: vm.steps,
                  waitingPrompt: buildWaitingPrompt(readRes.pending),
                  vmState: vm
                };
              }
              stack.push(readRes.value);
              frame.pc++;
              if (recordSteps) {
                recordStep(vm, instr.line, `Read input ${JSON.stringify(readRes.rawRead)} via ${mName}()`, {
                  kind: "input-read",
                  label: `Input: ${readRes.rawRead}`,
                  detail: `${mName}() -> ${readRes.rawRead}`
                });
              }
              break;
            }
            throw new Error(`CompileError at Line ${instr.line}: Unsupported Scanner.${mName}()`);
          }
          if (typeof receiver === "string") {
            if (mName === "length") stack.push(receiver.length);
            else if (mName === "charAt") {
              const idx = Math.trunc(Number(args[0]));
              if (idx < 0 || idx >= receiver.length) throw new Error(`StringIndexOutOfBoundsException at Line ${instr.line}: index ${idx}`);
              stack.push(receiver[idx]);
            } else if (mName === "substring") {
              const s = Math.trunc(Number(args[0]));
              const e = args.length > 1 ? Math.trunc(Number(args[1])) : receiver.length;
              stack.push(receiver.slice(s, e));
            } else if (mName === "equals") stack.push(receiver === String(args[0]));
            else if (mName === "equalsIgnoreCase") stack.push(receiver.toLowerCase() === String(args[0]).toLowerCase());
            else if (mName === "compareTo") stack.push(receiver < String(args[0]) ? -1 : receiver > String(args[0]) ? 1 : 0);
            else if (mName === "indexOf") stack.push(receiver.indexOf(String(args[0]), args.length > 1 ? Number(args[1]) : 0));
            else if (mName === "lastIndexOf") stack.push(receiver.lastIndexOf(String(args[0])));
            else if (mName === "contains") stack.push(receiver.includes(String(args[0])));
            else if (mName === "startsWith") stack.push(receiver.startsWith(String(args[0])));
            else if (mName === "endsWith") stack.push(receiver.endsWith(String(args[0])));
            else if (mName === "toUpperCase") stack.push(receiver.toUpperCase());
            else if (mName === "toLowerCase") stack.push(receiver.toLowerCase());
            else if (mName === "trim") stack.push(receiver.trim());
            else if (mName === "isEmpty") stack.push(receiver.length === 0);
            else if (mName === "replace") stack.push(receiver.split(String(args[0])).join(String(args[1])));
            else if (mName === "concat") stack.push(receiver + String(args[0]));
            else if (mName === "split") {
              const parts = receiver.split(String(args[0]));
              const arrId = vm.nextArrayId++;
              vm.heapArrays[arrId] = { elemType: "String", data: parts };
              stack.push({ __kind: "array", id: arrId, elemType: "String" });
            } else if (mName === "toCharArray") {
              const arrId = vm.nextArrayId++;
              vm.heapArrays[arrId] = { elemType: "char", data: receiver.split("") };
              stack.push({ __kind: "array", id: arrId, elemType: "char" });
            } else {
              throw new Error(`CompileError at Line ${instr.line}: Unsupported String.${mName}()`);
            }
            frame.pc++;
            break;
          }
          if (isStringBuilderVal(receiver)) {
            if (mName === "append") {
              receiver.buf += formatJavaVal(args[0], vm);
              stack.push(receiver);
            } else if (mName === "toString") {
              stack.push(receiver.buf);
            } else if (mName === "reverse") {
              receiver.buf = receiver.buf.split("").reverse().join("");
              stack.push(receiver);
            } else if (mName === "length") {
              stack.push(receiver.buf.length);
            } else if (mName === "charAt") {
              stack.push(receiver.buf[Math.trunc(Number(args[0]))] ?? "\0");
            } else if (mName === "deleteCharAt") {
              const idx = Math.trunc(Number(args[0]));
              receiver.buf = receiver.buf.slice(0, idx) + receiver.buf.slice(idx + 1);
              stack.push(receiver);
            } else {
              throw new Error(`CompileError at Line ${instr.line}: Unsupported StringBuilder.${mName}()`);
            }
            frame.pc++;
            break;
          }
          if (isCollectionVal(receiver)) {
            const col = vm.heapCollections[receiver.id];
            if (!col) throw new Error(`NullPointerException at Line ${instr.line}`);
            if (col.colType === "map") {
              const findEntryIdx = (k) => {
                const ks = formatJavaVal(k, vm);
                return col.entries.findIndex(([ek]) => ek === ks);
              };
              if (mName === "put" || mName === "putIfAbsent") {
                const keyStr = formatJavaVal(args[0], vm);
                const val = args[1];
                const idx = findEntryIdx(args[0]);
                const bucketIdx = hashBucketIndex(keyStr);
                let prevVal = null;
                if (idx !== -1) {
                  prevVal = col.entries[idx][1];
                  if (mName === "put") col.entries[idx][1] = val;
                } else {
                  col.entries.push([keyStr, val]);
                }
                stack.push(prevVal);
                frame.pc++;
                if (recordSteps) {
                  recordStep(
                    vm,
                    instr.line,
                    `Map ${mName}("${keyStr}", ${formatVarDisplay(val, vm)})`,
                    { kind: "assign", label: `put("${keyStr}", ${formatVarDisplay(val, vm)})` },
                    {
                      hashOp: {
                        type: "insert",
                        key: keyStr,
                        val: formatJavaVal(val, vm),
                        hashFormula: `hash("${keyStr}") % 7`,
                        computedIndex: bucketIdx
                      }
                    }
                  );
                }
                break;
              }
              if (mName === "get" || mName === "getOrDefault") {
                const keyStr = formatJavaVal(args[0], vm);
                const idx = findEntryIdx(args[0]);
                const res = idx !== -1 ? col.entries[idx][1] : mName === "getOrDefault" ? args[1] : null;
                stack.push(res);
                frame.pc++;
                if (recordSteps) {
                  recordStep(
                    vm,
                    instr.line,
                    `Map ${mName}("${keyStr}") -> ${formatVarDisplay(res, vm)}`,
                    { kind: "info", label: `get("${keyStr}")` },
                    {
                      hashOp: {
                        type: "search",
                        key: keyStr,
                        hashFormula: `hash("${keyStr}") % 7`,
                        computedIndex: hashBucketIndex(keyStr),
                        found: idx !== -1
                      }
                    }
                  );
                }
                break;
              }
              if (mName === "containsKey") {
                const idx = findEntryIdx(args[0]);
                stack.push(idx !== -1);
                frame.pc++;
                break;
              }
              if (mName === "containsValue") {
                stack.push(col.entries.some(([, v]) => v === args[0]));
                frame.pc++;
                break;
              }
              if (mName === "remove") {
                const keyStr = formatJavaVal(args[0], vm);
                const idx = findEntryIdx(args[0]);
                const prev = idx !== -1 ? col.entries.splice(idx, 1)[0][1] : null;
                stack.push(prev);
                frame.pc++;
                if (recordSteps) {
                  recordStep(
                    vm,
                    instr.line,
                    `Removed key "${keyStr}" from Map`,
                    { kind: "assign", label: `remove("${keyStr}")` },
                    {
                      hashOp: {
                        type: "delete",
                        key: keyStr,
                        hashFormula: `hash("${keyStr}") % 7`,
                        computedIndex: hashBucketIndex(keyStr)
                      }
                    }
                  );
                }
                break;
              }
              if (mName === "keySet") {
                const newColId = vm.nextColId++;
                vm.heapCollections[newColId] = {
                  colType: "set",
                  data: col.entries.map(([k]) => k),
                  entries: []
                };
                stack.push({ __kind: "collection", id: newColId, colType: "set" });
                frame.pc++;
                break;
              }
              if (mName === "values") {
                const newColId = vm.nextColId++;
                vm.heapCollections[newColId] = {
                  colType: "list",
                  data: col.entries.map(([, v]) => v),
                  entries: []
                };
                stack.push({ __kind: "collection", id: newColId, colType: "list" });
                frame.pc++;
                break;
              }
              if (mName === "size") {
                stack.push(col.entries.length);
                frame.pc++;
                break;
              }
              if (mName === "isEmpty") {
                stack.push(col.entries.length === 0);
                frame.pc++;
                break;
              }
              if (mName === "clear") {
                col.entries = [];
                stack.push(null);
                frame.pc++;
                break;
              }
              throw new Error(`CompileError at Line ${instr.line}: Unsupported Map.${mName}()`);
            }
            if (col.colType === "set") {
              if (mName === "add") {
                const exists = col.data.some((x) => x === args[0]);
                if (!exists) col.data.push(args[0]);
                stack.push(!exists);
                frame.pc++;
                if (recordSteps) {
                  const keyStr = formatJavaVal(args[0], vm);
                  recordStep(vm, instr.line, `Set.add(${formatVarDisplay(args[0], vm)})`, {
                    kind: "assign",
                    label: `add(${keyStr})`
                  }, {
                    hashOp: {
                      type: "insert",
                      key: keyStr,
                      val: "✓",
                      hashFormula: `hash("${keyStr}") % 7`,
                      computedIndex: hashBucketIndex(keyStr)
                    }
                  });
                }
                break;
              }
              if (mName === "remove") {
                const idx = col.data.findIndex((x) => x === args[0]);
                if (idx !== -1) col.data.splice(idx, 1);
                stack.push(idx !== -1);
                frame.pc++;
                if (recordSteps) {
                  const keyStr = formatJavaVal(args[0], vm);
                  recordStep(vm, instr.line, `Removed '${keyStr}' from Set`, { kind: "assign", label: `remove(${keyStr})` });
                }
                break;
              }
              if (mName === "contains") {
                stack.push(col.data.includes(args[0]));
                frame.pc++;
                break;
              }
              if (mName === "size") {
                stack.push(col.data.length);
                frame.pc++;
                break;
              }
              if (mName === "isEmpty") {
                stack.push(col.data.length === 0);
                frame.pc++;
                break;
              }
              if (mName === "clear") {
                col.data = [];
                stack.push(null);
                frame.pc++;
                break;
              }
              throw new Error(`CompileError at Line ${instr.line}: Unsupported Set.${mName}()`);
            }
            if (col.colType === "pq") {
              if (mName === "offer" || mName === "add") {
                pqOffer(col, args[0]);
                stack.push(true);
                frame.pc++;
                if (recordSteps) {
                  recordStep(vm, instr.line, `Inserted ${formatVarDisplay(args[0], vm)} into PriorityQueue`, {
                    kind: "assign",
                    label: `offer(${formatVarDisplay(args[0], vm)})`
                  }, { heapTypeHint: col.isMaxHeap ? "max" : "min" });
                }
                break;
              }
              if (mName === "poll" || mName === "remove") {
                if (args.length === 1 && mName === "remove") {
                  const idx = col.data.indexOf(args[0]);
                  if (idx !== -1) col.data.splice(idx, 1);
                  stack.push(idx !== -1);
                } else {
                  const top = pqPoll(col);
                  stack.push(top);
                  if (recordSteps) {
                    recordStep(vm, instr.line, `Polled ${formatVarDisplay(top, vm)} from PriorityQueue`, {
                      kind: "assign",
                      label: `poll() -> ${formatVarDisplay(top, vm)}`
                    }, { heapTypeHint: col.isMaxHeap ? "max" : "min" });
                  }
                }
                frame.pc++;
                break;
              }
              if (mName === "peek" || mName === "element") {
                stack.push(col.data.length > 0 ? col.data[0] : null);
                frame.pc++;
                break;
              }
              if (mName === "size") {
                stack.push(col.data.length);
                frame.pc++;
                break;
              }
              if (mName === "isEmpty") {
                stack.push(col.data.length === 0);
                frame.pc++;
                break;
              }
              if (mName === "contains") {
                stack.push(col.data.includes(args[0]));
                frame.pc++;
                break;
              }
              if (mName === "clear") {
                col.data = [];
                stack.push(null);
                frame.pc++;
                break;
              }
              throw new Error(`CompileError at Line ${instr.line}: Unsupported PriorityQueue.${mName}()`);
            }
            if (mName === "push") {
              col.data.push(args[0]);
              stack.push(args[0]);
              frame.pc++;
              if (recordSteps) {
                recordStep(vm, instr.line, `Pushed ${formatVarDisplay(args[0], vm)} onto Stack`, {
                  kind: "assign",
                  label: `push(${formatVarDisplay(args[0], vm)})`
                }, { stackAction: { type: "push", val: formatJavaVal(args[0], vm) } });
              }
              break;
            }
            if (mName === "pop") {
              if (col.data.length === 0) throw new Error(`EmptyStackException at Line ${instr.line}: Stack is empty.`);
              const popped = col.data.pop();
              stack.push(popped);
              frame.pc++;
              if (recordSteps) {
                recordStep(vm, instr.line, `Popped ${formatVarDisplay(popped, vm)} from Stack`, {
                  kind: "assign",
                  label: `pop() -> ${formatVarDisplay(popped, vm)}`
                }, { stackAction: { type: "pop", val: formatJavaVal(popped, vm) } });
              }
              break;
            }
            if (mName === "offer" || mName === "offerLast" || mName === "addLast") {
              col.data.push(args[0]);
              stack.push(true);
              frame.pc++;
              if (recordSteps) {
                recordStep(vm, instr.line, `Enqueued ${formatVarDisplay(args[0], vm)} into Queue`, {
                  kind: "assign",
                  label: `${mName}(${formatVarDisplay(args[0], vm)})`
                }, { queueAction: "enqueue", queueProcessedVal: formatJavaVal(args[0], vm) });
              }
              break;
            }
            if (mName === "addFirst" || mName === "offerFirst") {
              col.data.unshift(args[0]);
              stack.push(true);
              frame.pc++;
              if (recordSteps) {
                recordStep(vm, instr.line, `Added ${formatVarDisplay(args[0], vm)} at front`, {
                  kind: "assign",
                  label: `${mName}(${formatVarDisplay(args[0], vm)})`
                }, { queueAction: "enqueue", queueProcessedVal: formatJavaVal(args[0], vm) });
              }
              break;
            }
            if (mName === "add") {
              if (args.length === 2) {
                const idx = Math.trunc(Number(args[0]));
                col.data.splice(idx, 0, args[1]);
              } else {
                col.data.push(args[0]);
              }
              stack.push(true);
              frame.pc++;
              if (recordSteps) {
                const vDisp = formatVarDisplay(args[args.length - 1], vm);
                recordStep(vm, instr.line, `Added ${vDisp}`, { kind: "assign", label: `add(${vDisp})` }, {
                  queueAction: "enqueue",
                  queueProcessedVal: formatJavaVal(args[args.length - 1], vm)
                });
              }
              break;
            }
            if (mName === "poll" || mName === "pollFirst" || mName === "removeFirst") {
              const removed = col.data.length > 0 ? col.data.shift() : null;
              stack.push(removed);
              frame.pc++;
              if (recordSteps) {
                recordStep(vm, instr.line, `Dequeued ${formatVarDisplay(removed, vm)} from front`, {
                  kind: "assign",
                  label: `${mName}() -> ${formatVarDisplay(removed, vm)}`
                }, { queueAction: "dequeue", queueProcessedVal: formatJavaVal(removed, vm) });
              }
              break;
            }
            if (mName === "pollLast" || mName === "removeLast") {
              const removed = col.data.length > 0 ? col.data.pop() : null;
              stack.push(removed);
              frame.pc++;
              if (recordSteps) {
                recordStep(vm, instr.line, `Removed ${formatVarDisplay(removed, vm)} from rear`, {
                  kind: "assign",
                  label: `${mName}() -> ${formatVarDisplay(removed, vm)}`
                }, { queueAction: "dequeue", queueProcessedVal: formatJavaVal(removed, vm) });
              }
              break;
            }
            if (mName === "remove") {
              if (args.length === 0) {
                if (col.data.length === 0) throw new Error(`NoSuchElementException at Line ${instr.line}: Queue is empty.`);
                const removed = col.data.shift();
                stack.push(removed);
                if (recordSteps) {
                  recordStep(vm, instr.line, `Removed front element ${formatVarDisplay(removed, vm)}`, {
                    kind: "assign",
                    label: `remove() -> ${formatVarDisplay(removed, vm)}`
                  }, { queueAction: "dequeue", queueProcessedVal: formatJavaVal(removed, vm) });
                }
              } else {
                const idx = Math.trunc(Number(args[0]));
                if (idx < 0 || idx >= col.data.length) throw new Error(`IndexOutOfBoundsException at Line ${instr.line}`);
                const removed = col.data.splice(idx, 1)[0];
                stack.push(removed);
                if (recordSteps) {
                  recordStep(vm, instr.line, `Removed index ${idx} (${formatVarDisplay(removed, vm)})`, {
                    kind: "assign",
                    label: `remove(${idx})`
                  });
                }
              }
              frame.pc++;
              break;
            }
            if (mName === "peek" || mName === "peekLast" || mName === "element") {
              if (col.colType === "stack") {
                stack.push(col.data.length > 0 ? col.data[col.data.length - 1] : null);
              } else {
                stack.push(col.data.length > 0 ? col.data[0] : null);
              }
              frame.pc++;
              break;
            }
            if (mName === "peekFirst") {
              stack.push(col.data.length > 0 ? col.data[0] : null);
              frame.pc++;
              break;
            }
            if (mName === "get") {
              const idx = Math.trunc(Number(args[0]));
              if (idx < 0 || idx >= col.data.length) throw new Error(`IndexOutOfBoundsException at Line ${instr.line}: index ${idx}`);
              stack.push(col.data[idx]);
              frame.pc++;
              break;
            }
            if (mName === "set") {
              const idx = Math.trunc(Number(args[0]));
              if (idx < 0 || idx >= col.data.length) throw new Error(`IndexOutOfBoundsException at Line ${instr.line}: index ${idx}`);
              const old = col.data[idx];
              col.data[idx] = args[1];
              stack.push(old);
              frame.pc++;
              if (recordSteps) {
                recordStep(vm, instr.line, `Set index ${idx} = ${formatVarDisplay(args[1], vm)}`, { kind: "assign", label: `set(${idx}, ...)` }, { swapped: [idx] });
              }
              break;
            }
            if (mName === "size") {
              stack.push(col.data.length);
              frame.pc++;
              break;
            }
            if (mName === "isEmpty" || mName === "empty") {
              stack.push(col.data.length === 0);
              frame.pc++;
              break;
            }
            if (mName === "contains") {
              stack.push(col.data.includes(args[0]));
              frame.pc++;
              break;
            }
            if (mName === "indexOf") {
              stack.push(col.data.indexOf(args[0]));
              frame.pc++;
              break;
            }
            if (mName === "clear") {
              col.data = [];
              stack.push(null);
              frame.pc++;
              break;
            }
            if (mName === "search") {
              const idx = col.data.lastIndexOf(args[0]);
              stack.push(idx === -1 ? -1 : col.data.length - idx);
              frame.pc++;
              break;
            }
            throw new Error(`CompileError at Line ${instr.line}: Unsupported collection method '.${mName}()'.`);
          }
          if (isObjectVal(receiver)) {
            const clsKey = `__cls_${receiver.className}.${mName}#${args.length}`;
            const targetMethod = vm.methods[clsKey];
            if (!targetMethod) {
              throw new Error(`CompileError at Line ${instr.line}: Method '${receiver.className}.${mName}(${args.length} args)' is not defined.`);
            }
            if (vm.frames.length >= 140) {
              throw new Error(`StackOverflowError at Line ${instr.line}: Maximum recursion depth (140) exceeded.`);
            }
            const paramScope = {
              this: { value: receiver, typeName: receiver.className }
            };
            const argsDesc = [];
            for (let p = 0; p < targetMethod.params.length; p++) {
              const param = targetMethod.params[p];
              const fullParamType = param.type.dims > 0 ? `${param.type.base}${"[]".repeat(param.type.dims)}` : param.type.base;
              const val = p < args.length ? coerceToType(args[p], fullParamType) : defaultForType(param.type);
              paramScope[param.name] = { value: val, typeName: fullParamType };
              argsDesc.push(formatVarDisplay(val, vm));
            }
            frame.pc++;
            vm.frames.push({
              methodKey: targetMethod.key,
              methodName: `${receiver.className}.${mName}`,
              pc: 0,
              scopes: [paramScope],
              operandStack: [],
              returnType: targetMethod.returnType,
              argsDisplay: argsDesc.join(", "),
              ownerClass: receiver.className
            });
            if (recordSteps) {
              recordStep(vm, instr.line, `Calling ${receiver.className}.${mName}(${argsDesc.join(", ")})`, {
                kind: "call",
                label: `${mName}(${argsDesc.join(", ")})`,
                methodCall: { name: `${receiver.className}.${mName}`, args: argsDesc }
              });
            }
            break;
          }
          if (isBuiltinNs(receiver)) {
            if (receiver.name === "Math") {
              const a = Number(args[0]);
              const b = Number(args[1]);
              if (mName === "abs") stack.push(Math.abs(a));
              else if (mName === "max") stack.push(Math.max(a, b));
              else if (mName === "min") stack.push(Math.min(a, b));
              else if (mName === "pow") stack.push(Math.pow(a, b));
              else if (mName === "sqrt") stack.push(Math.sqrt(a));
              else if (mName === "cbrt") stack.push(Math.cbrt(a));
              else if (mName === "floor") stack.push(Math.floor(a));
              else if (mName === "ceil") stack.push(Math.ceil(a));
              else if (mName === "round") stack.push(Math.round(a));
              else if (mName === "log") stack.push(Math.log(a));
              else if (mName === "log10") stack.push(Math.log10(a));
              else if (mName === "sin") stack.push(Math.sin(a));
              else if (mName === "cos") stack.push(Math.cos(a));
              else if (mName === "tan") stack.push(Math.tan(a));
              else if (mName === "random") stack.push(Math.random());
              else throw new Error(`CompileError at Line ${instr.line}: Unsupported Math.${mName}()`);
              frame.pc++;
              break;
            }
            if (receiver.name === "Integer") {
              if (mName === "parseInt") {
                const parsed = parseInt(String(args[0]).trim(), 10);
                if (Number.isNaN(parsed)) throw new Error(`NumberFormatException at Line ${instr.line}: "${args[0]}"`);
                stack.push(parsed);
              } else if (mName === "toString") {
                stack.push(String(Math.trunc(Number(args[0]))));
              } else {
                throw new Error(`CompileError at Line ${instr.line}: Unsupported Integer.${mName}()`);
              }
              frame.pc++;
              break;
            }
            if (receiver.name === "Double" || receiver.name === "Long") {
              if (mName === "parseDouble" || mName === "parseLong") {
                const n = Number(String(args[0]).trim());
                if (Number.isNaN(n)) throw new Error(`NumberFormatException at Line ${instr.line}: "${args[0]}"`);
                stack.push(receiver.name === "Long" ? Math.trunc(n) : n);
              } else {
                throw new Error(`CompileError at Line ${instr.line}: Unsupported ${receiver.name}.${mName}()`);
              }
              frame.pc++;
              break;
            }
            if (receiver.name === "Character") {
              const ch = String(args[0] ?? "")[0] || "";
              if (mName === "isDigit") stack.push(/[0-9]/.test(ch));
              else if (mName === "isLetter") stack.push(/[a-zA-Z]/.test(ch));
              else if (mName === "isLetterOrDigit") stack.push(/[a-zA-Z0-9]/.test(ch));
              else if (mName === "isWhitespace") stack.push(/\s/.test(ch));
              else if (mName === "toUpperCase") stack.push(ch.toUpperCase());
              else if (mName === "toLowerCase") stack.push(ch.toLowerCase());
              else if (mName === "getNumericValue") stack.push(parseInt(ch, 10) || 0);
              else throw new Error(`CompileError at Line ${instr.line}: Unsupported Character.${mName}()`);
              frame.pc++;
              break;
            }
            if (receiver.name === "String") {
              if (mName === "valueOf") stack.push(formatJavaVal(args[0], vm));
              else throw new Error(`CompileError at Line ${instr.line}: Unsupported String.${mName}()`);
              frame.pc++;
              break;
            }
            if (receiver.name === "Arrays") {
              if (mName === "asList") {
                const colId = vm.nextColId++;
                const items = args.length === 1 && isArrayVal(args[0]) ? [...vm.heapArrays[args[0].id]?.data ?? []] : [...args];
                vm.heapCollections[colId] = { colType: "list", data: items, entries: [] };
                stack.push({ __kind: "collection", id: colId, colType: "list" });
                frame.pc++;
                break;
              }
              const arrArg = args[0];
              if (!isArrayVal(arrArg) || !vm.heapArrays[arrArg.id]) {
                throw new Error(`NullPointerException at Line ${instr.line}: Arrays.${mName}() received null array.`);
              }
              const arrObj = vm.heapArrays[arrArg.id];
              if (mName === "toString" || mName === "deepToString") {
                stack.push(formatJavaVal(arrArg, vm));
              } else if (mName === "sort") {
                arrObj.data.sort((x, y) => Number(x) - Number(y));
                stack.push(null);
                if (recordSteps) {
                  recordStep(vm, instr.line, "Sorted array using Arrays.sort()", { kind: "assign", label: "Arrays.sort()" }, {
                    sorted: arrObj.data.map((_, idx) => idx)
                  });
                }
              } else if (mName === "fill") {
                arrObj.data.fill(args[1]);
                stack.push(null);
                if (recordSteps) {
                  recordStep(vm, instr.line, `Filled array with ${formatVarDisplay(args[1], vm)}`, { kind: "assign", label: "Arrays.fill()" });
                }
              } else if (mName === "copyOf") {
                const newLen = Math.trunc(Number(args[1]));
                const newId = vm.nextArrayId++;
                const copied = Array.from(
                  { length: newLen },
                  (_, idx) => idx < arrObj.data.length ? arrObj.data[idx] : defaultElemForName(arrObj.elemType)
                );
                vm.heapArrays[newId] = { elemType: arrObj.elemType, data: copied };
                stack.push({ __kind: "array", id: newId, elemType: arrObj.elemType });
              } else if (mName === "copyOfRange") {
                const from = Math.trunc(Number(args[1]));
                const to = Math.trunc(Number(args[2]));
                const newId = vm.nextArrayId++;
                vm.heapArrays[newId] = { elemType: arrObj.elemType, data: arrObj.data.slice(from, to) };
                stack.push({ __kind: "array", id: newId, elemType: arrObj.elemType });
              } else if (mName === "binarySearch") {
                const key = args[1];
                let lo = 0, hi = arrObj.data.length - 1, found = -1;
                while (lo <= hi) {
                  const mid = lo + hi >> 1;
                  if (arrObj.data[mid] === key) {
                    found = mid;
                    break;
                  }
                  if (Number(arrObj.data[mid]) < Number(key)) lo = mid + 1;
                  else hi = mid - 1;
                }
                stack.push(found);
              } else {
                throw new Error(`CompileError at Line ${instr.line}: Unsupported Arrays.${mName}()`);
              }
              frame.pc++;
              break;
            }
            if (receiver.name === "Collections") {
              if (mName === "reverseOrder") {
                stack.push({ __kind: "comparator", mode: "reverse" });
                frame.pc++;
                break;
              }
              const target = args[0];
              if (!isCollectionVal(target) || !vm.heapCollections[target.id]) {
                throw new Error(`NullPointerException at Line ${instr.line}: Collections.${mName}() requires a collection.`);
              }
              const col = vm.heapCollections[target.id];
              if (mName === "sort") {
                const rev = isComparatorVal(args[1]) && args[1].mode === "reverse";
                col.data.sort((x, y) => rev ? Number(y) - Number(x) : Number(x) - Number(y));
                stack.push(null);
                if (recordSteps) {
                  recordStep(vm, instr.line, "Sorted collection using Collections.sort()", { kind: "assign", label: "Collections.sort()" }, {
                    sorted: col.data.map((_, idx) => idx)
                  });
                }
              } else if (mName === "reverse") {
                col.data.reverse();
                stack.push(null);
                if (recordSteps) {
                  recordStep(vm, instr.line, "Reversed collection using Collections.reverse()", { kind: "assign", label: "Collections.reverse()" });
                }
              } else if (mName === "swap") {
                const i1 = Math.trunc(Number(args[1]));
                const i2 = Math.trunc(Number(args[2]));
                const tmp = col.data[i1];
                col.data[i1] = col.data[i2];
                col.data[i2] = tmp;
                stack.push(null);
                if (recordSteps) {
                  recordStep(vm, instr.line, `Swapped indices ${i1} and ${i2}`, { kind: "assign", label: `swap(${i1}, ${i2})` }, { swapped: [i1, i2] });
                }
              } else if (mName === "max") {
                stack.push(Math.max(...col.data.map(Number)));
              } else if (mName === "min") {
                stack.push(Math.min(...col.data.map(Number)));
              } else {
                throw new Error(`CompileError at Line ${instr.line}: Unsupported Collections.${mName}()`);
              }
              frame.pc++;
              break;
            }
            if (receiver.name === "List" && mName === "of") {
              const colId = vm.nextColId++;
              vm.heapCollections[colId] = { colType: "list", data: [...args], entries: [] };
              stack.push({ __kind: "collection", id: colId, colType: "list" });
              frame.pc++;
              break;
            }
          }
          if (receiver === null) {
            throw new Error(`NullPointerException at Line ${instr.line}: Cannot invoke '.${mName}()' on null.`);
          }
          throw new Error(`CompileError at Line ${instr.line}: Unsupported method '.${mName}()'.`);
        }
      }
    }
    const prevStep = vm.steps.length > 0 ? vm.steps[vm.steps.length - 1] : null;
    const finalSnap = vm.lastCompletedSnapshot;
    const finalDsVisualState = finalSnap?.dsVisualState ?? prevStep?.dsVisualState;
    if (recordSteps && prevStep) {
      const lastLine = prevStep.activeLine || 1;
      vm.steps.push({
        stepNumber: vm.steps.length + 1,
        activeLine: lastLine,
        explanation: "Program execution completed.",
        variables: finalSnap ? { ...finalSnap.vars } : { ...prevStep.variables },
        comparing: [],
        swapped: [],
        sorted: prevStep.sorted ?? [],
        outputSoFar: vm.output,
        callStack: [],
        normalTrace: {
          kind: "complete",
          label: "Program Completed",
          arraysSnapshot: finalSnap?.arraysSnapshot ?? prevStep.normalTrace?.arraysSnapshot
        },
        dsVisualState: finalDsVisualState
      });
    }
    return {
      status: "completed",
      output: vm.output,
      steps: vm.steps,
      finalDsVisualState,
      vmState: vm
    };
  } catch (err) {
    return {
      status: "error",
      output: vm.output,
      error: err?.message || String(err),
      steps: vm.steps,
      vmState: vm
    };
  }
}
function startNormalJavaExecution(code, rawInput, isDryRun, targetDs) {
  try {
    if (!code.trim()) {
      return {
        status: "error",
        output: "",
        error: "No code provided. Write a Java program in the editor before running.",
        steps: []
      };
    }
    const tokens = tokenizeJava(code);
    const parser = new JavaParser(tokens);
    const ast = parser.parseProgram();
    const compiled = compileProgram(ast);
    const vm = {
      methods: compiled.methods,
      classes: compiled.classes,
      globalScope: {},
      heapArrays: {},
      heapObjects: {},
      heapCollections: {},
      nextArrayId: 1,
      nextObjId: 1,
      nextColId: 1,
      frames: [],
      output: "",
      inputBuffer: rawInput,
      inputCursor: 0,
      steps: [],
      pendingInput: null,
      totalTicks: 0,
      targetDs
    };
    if (compiled.staticFields.length > 0) {
      const initCompiler = new MethodCompiler(vm.methods);
      for (const f of compiled.staticFields) {
        initCompiler.compileStmt({
          kind: "var-decl",
          varType: f.varType,
          declarators: f.declarators,
          line: f.line
        });
      }
      const initName = "__static_init__";
      vm.methods[initName] = {
        key: initName,
        name: initName,
        params: [],
        returnType: { base: "void", dims: 0 },
        code: [...initCompiler.code, { op: "RETURN", hasValue: false, line: 1 }]
      };
      vm.frames.push({
        methodKey: initName,
        methodName: initName,
        pc: 0,
        scopes: [vm.globalScope],
        operandStack: [],
        returnType: { base: "void", dims: 0 },
        argsDisplay: ""
      });
      const initRes = executeVMSlice(vm, false);
      if (initRes.status !== "completed") return initRes;
      delete vm.methods[initName];
    }
    const mainMethod = vm.methods["main#1"] || vm.methods["main"];
    if (!mainMethod) {
      return {
        status: "error",
        output: "",
        error: "CompileError: No main(String[] args) method found.",
        steps: []
      };
    }
    const mainScope = {};
    if (mainMethod.params.length > 0) {
      const argsArrId = vm.nextArrayId++;
      vm.heapArrays[argsArrId] = { elemType: "String", data: [] };
      mainScope[mainMethod.params[0].name] = {
        value: { __kind: "array", id: argsArrId, elemType: "String" },
        typeName: "String[]"
      };
    }
    vm.frames.push({
      methodKey: mainMethod.key,
      methodName: mainMethod.name,
      pc: 0,
      scopes: [mainScope],
      operandStack: [],
      returnType: mainMethod.returnType,
      argsDisplay: mainMethod.params.length > 0 ? "args" : ""
    });
    if (isDryRun) {
      const entryLine = ast.methods.find((m) => m.name === "main")?.line || 1;
      recordStep(vm, entryLine, `Started execution in ${mainMethod.name}()`, {
        kind: "call",
        label: `Enter ${mainMethod.name}()`,
        methodCall: { name: mainMethod.name, args: [] }
      });
    }
    return executeVMSlice(vm, isDryRun);
  } catch (err) {
    return {
      status: "error",
      output: "",
      error: err?.message || String(err),
      steps: []
    };
  }
}
function resumeNormalJavaExecution(vmState, submittedInput, isDryRun) {
  const atEnd = vmState.inputCursor >= vmState.inputBuffer.length;
  if (vmState.inputBuffer.length > 0 && !/\s$/.test(vmState.inputBuffer)) {
    vmState.inputBuffer += "\n";
    if (atEnd) {
      vmState.inputCursor = vmState.inputBuffer.length;
    }
  }
  vmState.inputBuffer += submittedInput;
  const res = executeVMSlice(vmState, isDryRun);
  return {
    ...res,
    steps: [...res.steps]
  };
}
export {
  resumeNormalJavaExecution,
  startNormalJavaExecution
};
