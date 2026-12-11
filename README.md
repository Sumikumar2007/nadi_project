# NADI — DSA Learning & Coding Practice Platform

NADI is a DSA learning and code visualization web application designed to help developers and students understand algorithmic logic through interactive step-by-step animations and an in-browser coding playground.

## Architecture & Features

### 1. Page One — Landing Page
- **Navigation Bar**: Custom electric-blue NADI wave emblem, primary navigation routes (`Home`, `Learn DSA`, `Practice`, `Algorithms`, `About`), and `Login` / `Sign Up` dialogs.
- **Hero Section**: Two-column layout with DSA Learning Platform badge, bold typography (*"Understand the Logic. Visualize the Code."*), and primary CTAs (`Explore DSA →`, `Open Practice Playground </>`).
- **Technical Illustration**: Floating code panel with mini circular/bar charts, color-coded array blocks `[5, 2, 8, 1, 9]`, binary search badge, and an interactive binary tree structure with connecting blue branches.
- **Featured Algorithms**: 4 interactive cards (`Binary Search`, `Merge Sort`, `Binary Tree Traversal`, `Breadth First Search`) linking directly to guided visualizations.

### 2. Page Two — Learn DSA
- **Dual Language Support**: Instant switching between **Python** and **Java** with full source-code display, syntax highlighting, and synchronized line markers (`step.activeLine` for Python and `step.activeJavaLine` for Java).
- **Algorithm Sidebar**: Selection for sorting algorithms (`Bubble Sort`, `Selection Sort`, `Insertion Sort`, `Merge Sort`, `Quick Sort`, `Heap Sort`) and foundational categories (`Arrays and Searching`, `Data Structures`, `Trees`, `Graphs`, `Recursion and Fundamentals`).
- **Interactive Visualization**: Proportional array bars with dynamic color coding for compared (cyan), swapped (orange), and sorted (green) elements.
- **Playback Deck**: Play, Pause, Next Step, Previous Step, Reset, and animation speed slider (0.5x–3x).
- **Inspector Deck**: Problem statement card with input/output examples, step-by-step operation explanation, and color legend.
- **Bottom Triple Panels**: Synchronized pseudocode, syntax-highlighted code (Python / Java) with active line indicator, and time/space complexity analysis.

### 3. Page Three — Practice Playground
- **Completely Blank Initial State**: Opens directly with an empty Monaco Editor (`vs-dark`), empty custom input, empty console, and an inviting empty-state placeholder in the visualization panel (*"Write your code and start a dry run."*).
- **Independent Language State**: Supports **Python** and **Java** with separate code buffers preserved across language switches.
- **Strict Custom Input / stdin**:
  - Requires explicit user-supplied stdin in the multiline input panel.
  - Zero autofilling or silent sample substitutions.
  - If input is missing or exhausted, throws descriptive `EOFError` (Python) or `NoSuchElementException` (Java).
- **Dual Execution Actions**:
  - **Run Code**: Compiles and executes code against stdin, producing real program output and runtime diagnostics.
  - **Start Dry Run**: Generates an interactive, step-by-step execution trace tracking source lines, variables, array memory, pointer comparisons, and swaps.
- **Synchronized Editor Highlighting**: The active line during a dry run is dynamically highlighted in Monaco Editor with an electric-blue accent line and auto-scrolled into center.
- **Keyboard Shortcuts**:
  - <kbd>→</kbd> (Right Arrow): Next step
  - <kbd>←</kbd> (Left Arrow): Previous step
  - <kbd>Space</kbd>: Play / Pause trace
  - <kbd>R</kbd>: Reset trace to step 1
  - <kbd>Esc</kbd>: Stop playback
  - *Context-aware protection*: Shortcuts operate strictly during playback outside editable Monaco editor areas, text fields, and dropdowns. Normal typing and arrow navigation inside code or stdin remain completely unaffected.
- **Playback Deck**: Step scrubber, slider, step counter (`Step X / Y`), and speed selector (`0.5x`, `1x`, `2x`). Disabled states at the beginning and end of traces prevent out-of-bound errors.
- **Triple Console Deck**: Multiline `Custom Input / stdin` with clear button, `Console` output terminal with clear button, and `Errors` status indicator.

### 4. Page Four — All Algorithms Catalog
- **Catalog Navigation**: Instant search filter and category sidebar with exact item counts (`All (36)`, `Arrays and Searching (3)`, `Sorting (6)`, `Data Structures (7)`, `Trees (6)`, `Graphs (3)`, `Recursion and Fundamentals (5)`).
- **3-Column Grid**: Comprehensive algorithm cards with specialized domain icons, descriptions, category chips, and difficulty tags (`Easy`, `Medium`, `Hard`).
- **Deep Linking**: Clicking any algorithm instantly loads its interactive visualizer on the Learn DSA page.

---

## Supported Syntax & Execution Engine

### Python
- Input: `input()`, `int(input())`, `list(map(int, input().split()))`, `input().split()`
- Variables & Expressions: Integers, floats, booleans, strings, lists, arithmetic, logic operators (`and`, `or`, `not`)
- Loops: `for i in range(...)`, nested loops, loop bodies
- Conditionals: `if condition:`, nested condition evaluation
- Array Operations: Index access `arr[i]`, single element assignment `arr[i] = x`, tuple unpacking swap `arr[j], arr[j+1] = arr[j+1], arr[j]`
- Output: `print(...)`, comma-separated values, string concatenation

### Java
- Input: `Scanner sc = new Scanner(System.in)`, `sc.nextInt()`, `sc.nextLine()`
- Array Allocations & Population: `int[] arr = new int[n]`, loop-based array input `for (int i = 0; i < n; i++) arr[i] = sc.nextInt()`
- Loops & Logic: Standard `for (int i = 0; ...; ...)` loops, nested loops, `if` statements, element comparisons
- Array Operations: Index access `arr[i]`, swaps via temporary variable `int temp = arr[j]; arr[j] = arr[j+1]; arr[j+1] = temp;`
- Output: `System.out.println(...)`, `System.out.print(...)`, `Arrays.toString(arr)`

### Known Limitations
- The in-browser trace engine is tailored for algorithmic patterns, array manipulations, sorting, searching, and fundamentals up to 500 execution steps to safeguard against infinite loops.
- File system access, network socket APIs, multi-threading, and third-party external libraries are restricted in the sandbox.
