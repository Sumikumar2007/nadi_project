import { runUserCode } from './src/js/utils/codeRunner.js';

interface TestCase {
  id: number;
  name: string;
  lang: 'python' | 'java';
  code: string;
  input: string;
  expectedOutput: string;
}

const testCases: TestCase[] = [
  // 1. Printing an integer variable
  {
    id: 1,
    name: 'Python - Printing an integer variable',
    lang: 'python',
    code: `a = 42\nprint(a)`,
    input: '',
    expectedOutput: '42\n'
  },
  {
    id: 1,
    name: 'Java - Printing an integer variable',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        int a = 42;\n        System.out.println(a);\n    }\n}`,
    input: '',
    expectedOutput: '42\n'
  },

  // 2. Printing a string variable
  {
    id: 2,
    name: 'Python - Printing a string variable',
    lang: 'python',
    code: `msg = "Hello NADI"\nprint(msg)`,
    input: '',
    expectedOutput: 'Hello NADI\n'
  },
  {
    id: 2,
    name: 'Java - Printing a string variable',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        String msg = "Hello NADI";\n        System.out.println(msg);\n    }\n}`,
    input: '',
    expectedOutput: 'Hello NADI\n'
  },

  // 3. Printing a quoted string literal
  {
    id: 3,
    name: 'Python - Printing a quoted string literal',
    lang: 'python',
    code: `print("sum")`,
    input: '',
    expectedOutput: 'sum\n'
  },
  {
    id: 3,
    name: 'Java - Printing a quoted string literal',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("sum");\n    }\n}`,
    input: '',
    expectedOutput: 'sum\n'
  },

  // 4. Printing an arithmetic expression
  {
    id: 4,
    name: 'Python - Printing an arithmetic expression',
    lang: 'python',
    code: `a = 15\nb = 25\nprint(a + b)`,
    input: '',
    expectedOutput: '40\n'
  },
  {
    id: 4,
    name: 'Java - Printing an arithmetic expression',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        int a = 15;\n        int b = 25;\n        System.out.println(a + b);\n    }\n}`,
    input: '',
    expectedOutput: '40\n'
  },

  // 5. Printing text concatenated with a variable
  {
    id: 5,
    name: 'Python - Printing text concatenated with a variable',
    lang: 'python',
    code: `sum = 30\nprint("Sum = " + str(sum))`,
    input: '',
    expectedOutput: 'Sum = 30\n'
  },
  {
    id: 5,
    name: 'Java - Printing text concatenated with a variable',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        int sum = 30;\n        System.out.println("Sum = " + sum);\n    }\n}`,
    input: '',
    expectedOutput: 'Sum = 30\n'
  },

  // 6. Printing multiple arguments
  {
    id: 6,
    name: 'Python - Printing multiple arguments',
    lang: 'python',
    code: `a = 10\nb = 20\nsum = a + b\nprint("Sum =", sum)`,
    input: '',
    expectedOutput: 'Sum = 30\n'
  },
  {
    id: 6,
    name: 'Java - Printing multiple concatenated segments',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        int a = 10;\n        int b = 20;\n        int sum = a + b;\n        System.out.println("a = " + a + ", b = " + b + ", sum = " + sum);\n    }\n}`,
    input: '',
    expectedOutput: 'a = 10, b = 20, sum = 30\n'
  },

  // 7. Printing a variable whose value changes inside a loop
  {
    id: 7,
    name: 'Python - Printing variable changing inside a loop',
    lang: 'python',
    code: `sum = 0\nfor i in range(1, 4):\n    sum += i\n    print(sum)`,
    input: '',
    expectedOutput: '1\n3\n6\n'
  },
  {
    id: 7,
    name: 'Java - Printing variable changing inside a loop',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        int sum = 0;\n        for (int i = 1; i <= 3; i++) {\n            sum += i;\n            System.out.println(sum);\n        }\n    }\n}`,
    input: '',
    expectedOutput: '1\n3\n6\n'
  },

  // 8. Printing the same variable at multiple execution steps
  {
    id: 8,
    name: 'Python - Printing the same variable at multiple steps',
    lang: 'python',
    code: `count = 10\nprint(count)\ncount = 20\nprint(count)\ncount = 30\nprint(count)`,
    input: '',
    expectedOutput: '10\n20\n30\n'
  },
  {
    id: 8,
    name: 'Java - Printing the same variable at multiple steps',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        int count = 10;\n        System.out.println(count);\n        count = 20;\n        System.out.println(count);\n        count = 30;\n        System.out.println(count);\n    }\n}`,
    input: '',
    expectedOutput: '10\n20\n30\n'
  },

  // Example from user prompt for Java
  {
    id: 9,
    name: 'Java - Exact prompt example',
    lang: 'java',
    code: `public class Main {\n    public static void main(String[] args) {\n        int a = 10;\n        int b = 20;\n        int sum = a + b;\n\n        System.out.println(sum);\n        System.out.println("sum");\n        System.out.println("Sum = " + sum);\n    }\n}`,
    input: '',
    expectedOutput: '30\nsum\nSum = 30\n'
  },

  // Example from user prompt for Python
  {
    id: 10,
    name: 'Python - Exact prompt example',
    lang: 'python',
    code: `a = 10\nb = 20\nsum = a + b\n\nprint(sum)\nprint("sum")\nprint("Sum =", sum)`,
    input: '',
    expectedOutput: '30\nsum\nSum = 30\n'
  }
];

console.log('=== RUNNING NADI COMPILER REGRESSION TESTS ===\n');
let passed = 0;
let failed = 0;

for (const tc of testCases) {
  // Test Run Code
  const runResult = runUserCode(tc.code, tc.lang, tc.input, false);
  const normalizedActual = runResult.output.replace(/\r\n/g, '\n');
  const normalizedExpected = tc.expectedOutput.replace(/\r\n/g, '\n');
  const runPassed = normalizedActual === normalizedExpected && !runResult.error;

  // Test Dry Run
  const dryResult = runUserCode(tc.code, tc.lang, tc.input, true);
  const dryNormalizedActual = dryResult.output.replace(/\r\n/g, '\n');
  const dryPassed = dryNormalizedActual === normalizedExpected && !dryResult.error;

  if (runPassed && dryPassed) {
    console.log(`[PASS] ${tc.name}`);
    passed++;
  } else {
    console.log(`[FAIL] ${tc.name}`);
    console.log(`   Expected:\n${JSON.stringify(normalizedExpected)}`);
    console.log(`   Actual Run Output:\n${JSON.stringify(normalizedActual)}`);
    console.log(`   Actual Dry Output:\n${JSON.stringify(dryNormalizedActual)}`);
    if (runResult.error) console.log(`   Run Error: ${runResult.error}`);
    if (dryResult.error) console.log(`   Dry Error: ${dryResult.error}`);
    failed++;
  }
}

console.log(`\n==============================================`);
console.log(`Total: ${testCases.length} | Passed: ${passed} | Failed: ${failed}`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('ALL REGRESSION TESTS PASSED!');
}
