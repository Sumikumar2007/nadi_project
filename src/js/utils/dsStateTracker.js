function getDefaultEmptyVisualState(dsId) {
  switch (dsId) {
    case "arrays":
      return {
        type: "array",
        items: [],
        pointers: [],
        highlightedIndices: [],
        comparingIndices: [],
        swappedIndices: []
      };
    case "strings":
      return {
        type: "string",
        text: "",
        characters: [],
        pointers: [],
        highlightedIndices: []
      };
    case "linked-lists":
      return {
        type: "linked-list",
        listType: "singly",
        nodes: [],
        headId: null,
        pointers: []
      };
    case "stacks":
      return {
        type: "stack",
        items: [],
        topIndex: -1,
        maxCapacity: 6,
        statusMessage: "Stack is empty. Ready for push/pop operations."
      };
    case "queues":
      return {
        type: "queue",
        isCircular: false,
        slots: [null, null, null, null, null, null],
        front: 0,
        rear: -1,
        capacity: 6,
        activeAction: "idle"
      };
    case "circular-queues":
      return {
        type: "queue",
        isCircular: true,
        slots: [null, null, null, null, null, null],
        front: 0,
        rear: -1,
        capacity: 6,
        activeAction: "idle"
      };
    case "hash-tables":
      return {
        type: "hash-table",
        mode: "chaining",
        capacity: 7,
        buckets: Array.from({ length: 7 }, (_, i) => ({ index: i, entries: [] }))
      };
    case "binary-trees":
      return {
        type: "tree",
        nodes: {},
        rootId: null,
        currentAction: "Binary Tree is empty."
      };
    case "bst":
      return {
        type: "tree",
        nodes: {},
        rootId: null,
        currentAction: "Binary Search Tree is empty."
      };
    case "heaps":
      return {
        type: "heap",
        heapType: "max",
        array: [],
        activeAction: "Heap is empty."
      };
    case "graphs":
      return {
        type: "graph",
        isDirected: false,
        vertices: [],
        edges: []
      };
    case "tries":
      return {
        type: "trie",
        root: {
          id: "root",
          char: "ROOT",
          isEndOfWord: false,
          children: {}
        },
        insertedWords: []
      };
    default:
      return {
        type: "array",
        items: []
      };
  }
}
function getStarterCodeForDS(dsId, lang) {
  if (lang === "python") {
    switch (dsId) {
      case "normal":
        return `# Python 3 Program
def solve():
    nums = [10, 25, 40, 55]
    total = sum(nums)
    print("Numbers:", nums)
    print("Total Sum:", total)

if __name__ == "__main__":
    solve()
`;
      case "arrays":
        return `# Array Traversal and Update
arr = [15, 28, 42, 59, 73]
print("Initial array:", arr)

arr[2] = 99
print("Updated index 2:", arr[2])

arr[0], arr[4] = arr[4], arr[0]
print("After swapping 0 and 4:", arr)
`;
      case "strings":
        return `# String Two-Pointer Traversal
s = "RACECAR"
left = 0
right = len(s) - 1

while left < right:
    print(f"Comparing {s[left]} and {s[right]}")
    if s[left] != s[right]:
        print("Not a palindrome")
        break
    left += 1
    right -= 1
else:
    print(f"'{s}' is a Palindrome!")
`;
      case "stacks":
        return `# Stack LIFO Operations (push & pop)
stack = []

stack.append(10)
stack.append(25)
stack.append(42)
print("Current Stack:", stack)

val = stack.pop()
print("Popped item:", val)
print("Stack after pop:", stack)
`;
      case "queues":
        return `# Linear Queue FIFO Operations
queue = []

queue.append(12)
queue.append(34)
queue.append(56)
print("Queue after enqueues:", queue)

first = queue.pop(0)
print("Dequeued from front:", first)
print("Remaining queue:", queue)
`;
      case "circular-queues":
        return `# Circular Queue (Ring Buffer)
capacity = 6
slots = [None] * capacity
front = 0
rear = -1
count = 0

for item in [10, 20, 30, 40]:
    rear = (rear + 1) % capacity
    slots[rear] = item
    count += 1
    print(f"Enqueued {item} at rear={rear}")

removed = slots[front]
slots[front] = None
front = (front + 1) % capacity
count -= 1
print(f"Dequeued {removed}, front is now {front}")
`;
      case "linked-lists":
        return `# Doubly Linked List [prev | data | next]
class Node:
    def __init__(self, val):
        self.val = val
        self.next = None
        self.prev = None

head = Node(10)
node2 = Node(20)
node3 = Node(30)

head.next = node2
node2.prev = head
node2.next = node3
node3.prev = node2

curr = head
while curr:
    print(f"Node val: {curr.val}")
    curr = curr.next
`;
      case "hash-tables":
        return `# Hash Table Key-Value Operations
hashmap = {}

hashmap["apple"] = 100
hashmap["banana"] = 250
hashmap["cherry"] = 400

print("Apple price:", hashmap["apple"])
print("Banana price:", hashmap["banana"])

del hashmap["apple"]
print("Remaining keys:", list(hashmap.keys()))
`;
      case "binary-trees":
      case "bst":
        return `# Binary Search Tree Structure
class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

root = TreeNode(50)
root.left = TreeNode(30)
root.right = TreeNode(70)
root.left.left = TreeNode(20)
root.left.right = TreeNode(40)

print(f"Root: {root.val}, Left: {root.left.val}, Right: {root.right.val}")
`;
      case "heaps":
        return `# Max Heap Array Representation
heap = [90, 75, 80, 45, 60, 70, 50]
print("Max heap array:", heap)
print("Root (max):", heap[0])

heap[0], heap[-1] = heap[-1], heap[0]
print("After swapping root with leaf:", heap)
`;
      case "graphs":
        return `# Graph Adjacency List
graph = {
    'A': ['B', 'D'],
    'B': ['A', 'C', 'E'],
    'C': ['B', 'E'],
    'D': ['A', 'E'],
    'E': ['B', 'C', 'D']
}

for node in graph:
    print(f"Vertex {node} -> Neighbors: {graph[node]}")
`;
      case "tries":
        return `# Trie Prefix Tree Insertions
words = ["cat", "car", "dog"]
trie = {}

for word in words:
    curr = trie
    for ch in word:
        if ch not in curr:
            curr[ch] = {}
        curr = curr[ch]
    curr["#"] = True
    print("Inserted into Trie:", word)

print("Prefix 'ca' exists:", "c" in trie and "a" in trie["c"])
`;
      default:
        return `# Write your Python code here
`;
    }
  }
  if (lang === "cpp") {
    switch (dsId) {
      case "normal":
        return `#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> nums = {10, 25, 40, 55};
    int sum = 0;
    for (int x : nums) {
        sum += x;
    }
    cout << "Elements count: " << nums.size() << endl;
    cout << "Total Sum: " << sum << endl;
    return 0;
}
`;
      case "arrays":
        return `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> arr = {15, 28, 42, 59, 73};
    arr[2] = 99;
    swap(arr[0], arr[4]);

    cout << "Array elements: ";
    int sum = 0;
    for (int x : arr) {
        cout << x << " ";
        sum += x;
    }
    cout << "\\nSum = " << sum << endl;
    return 0;
}
`;
      case "strings":
        return `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s = "RACECAR";
    int left = 0, right = (int)s.size() - 1;
    bool isPal = true;
    while (left < right) {
        cout << "Comparing " << s[left] << " and " << s[right] << endl;
        if (s[left] != s[right]) {
            isPal = false;
            break;
        }
        left++;
        right--;
    }
    cout << s << (isPal ? " is a Palindrome!" : " is Not a palindrome") << endl;
    return 0;
}
`;
      case "linked-lists":
        return `#include <iostream>
using namespace std;

struct Node {
    int val;
    Node* next;
    Node(int v) : val(v), next(nullptr) {}
};

int main() {
    Node* head = new Node(10);
    head->next = new Node(20);
    head->next->next = new Node(30);

    Node* curr = head;
    while (curr != nullptr) {
        cout << curr->val << (curr->next ? " -> " : "");
        curr = curr->next;
    }
    cout << endl;
    return 0;
}
`;
      case "stacks":
        return `#include <iostream>
#include <stack>
using namespace std;

int main() {
    stack<int> st;
    st.push(10);
    st.push(25);
    st.push(42);

    cout << "Stack top: " << st.top() << endl;
    while (!st.empty()) {
        cout << "Popped: " << st.top() << endl;
        st.pop();
    }
    return 0;
}
`;
      case "queues":
      case "circular-queues":
        return `#include <iostream>
#include <queue>
using namespace std;

int main() {
    queue<int> q;
    q.push(12);
    q.push(34);
    q.push(56);

    cout << "Queue size: " << q.size() << endl;
    while (!q.empty()) {
        cout << "Dequeued: " << q.front() << endl;
        q.pop();
    }
    return 0;
}
`;
      case "hash-tables":
        return `#include <iostream>
#include <unordered_map>
#include <string>
using namespace std;

int main() {
    unordered_map<string, int> prices;
    prices["apple"] = 100;
    prices["banana"] = 250;
    prices["cherry"] = 400;

    cout << "Apple price: " << prices["apple"] << endl;
    prices.erase("apple");
    cout << "Remaining entries: " << prices.size() << endl;
    return 0;
}
`;
      case "binary-trees":
      case "bst":
        return `#include <iostream>
using namespace std;

struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {}
};

TreeNode* insert(TreeNode* root, int val) {
    if (!root) return new TreeNode(val);
    if (val < root->val) root->left = insert(root->left, val);
    else if (val > root->val) root->right = insert(root->right, val);
    return root;
}

void inorder(TreeNode* root) {
    if (!root) return;
    inorder(root->left);
    cout << root->val << " ";
    inorder(root->right);
}

int main() {
    TreeNode* root = nullptr;
    int vals[] = {50, 30, 70, 20, 40, 60, 80};
    for (int v : vals) root = insert(root, v);

    cout << "Inorder traversal: ";
    inorder(root);
    cout << endl;
    return 0;
}
`;
      case "heaps":
        return `#include <iostream>
#include <queue>
using namespace std;

int main() {
    priority_queue<int> maxHeap;
    for (int v : {45, 90, 75, 30, 60}) maxHeap.push(v);

    cout << "Max element: " << maxHeap.top() << endl;
    maxHeap.pop();
    cout << "After extract, new top: " << maxHeap.top() << endl;
    return 0;
}
`;
      case "graphs":
        return `#include <iostream>
#include <vector>
#include <queue>
using namespace std;

int main() {
    int n = 5;
    vector<vector<int>> adj(n);
    adj[0] = {1, 3};
    adj[1] = {0, 2, 4};
    adj[2] = {1, 4};
    adj[3] = {0, 4};
    adj[4] = {1, 2, 3};

    vector<bool> vis(n, false);
    queue<int> q;
    q.push(0);
    vis[0] = true;

    cout << "BFS Order: ";
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        cout << u << " ";
        for (int v : adj[u]) {
            if (!vis[v]) {
                vis[v] = true;
                q.push(v);
            }
        }
    }
    cout << endl;
    return 0;
}
`;
      case "tries":
        return `#include <iostream>
#include <string>
using namespace std;

struct TrieNode {
    TrieNode* children[26] = {nullptr};
    bool isEnd = false;
};

void insertWord(TrieNode* root, const string& word) {
    TrieNode* curr = root;
    for (char ch : word) {
        int idx = ch - 'a';
        if (!curr->children[idx]) curr->children[idx] = new TrieNode();
        curr = curr->children[idx];
    }
    curr->isEnd = true;
}

bool searchWord(TrieNode* root, const string& word) {
    TrieNode* curr = root;
    for (char ch : word) {
        int idx = ch - 'a';
        if (!curr->children[idx]) return false;
        curr = curr->children[idx];
    }
    return curr->isEnd;
}

int main() {
    TrieNode* root = new TrieNode();
    insertWord(root, "cat");
    insertWord(root, "car");
    insertWord(root, "dog");

    cout << "search(car): " << (searchWord(root, "car") ? "true" : "false") << endl;
    cout << "search(ca): " << (searchWord(root, "ca") ? "true" : "false") << endl;
    return 0;
}
`;
      default:
        return `#include <iostream>
using namespace std;

int main() {
    return 0;
}
`;
    }
  }
  if (lang === "c") {
    switch (dsId) {
      case "normal":
        return `#include <stdio.h>

int main(void) {
    int nums[] = {10, 25, 40, 55};
    int n = 4, sum = 0;
    for (int i = 0; i < n; i++) {
        sum += nums[i];
    }
    printf("Elements count: %d\\n", n);
    printf("Total Sum: %d\\n", sum);
    return 0;
}
`;
      case "arrays":
        return `#include <stdio.h>

int main(void) {
    int arr[] = {15, 28, 42, 59, 73};
    int n = 5;
    arr[2] = 99;

    int temp = arr[0];
    arr[0] = arr[4];
    arr[4] = temp;

    int sum = 0;
    printf("Array: ");
    for (int i = 0; i < n; i++) {
        printf("%d ", arr[i]);
        sum += arr[i];
    }
    printf("\\nSum = %d\\n", sum);
    return 0;
}
`;
      case "strings":
        return `#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "RACECAR";
    int left = 0;
    int right = (int)strlen(s) - 1;
    int isPal = 1;

    while (left < right) {
        printf("Comparing %c and %c\\n", s[left], s[right]);
        if (s[left] != s[right]) {
            isPal = 0;
            break;
        }
        left++;
        right--;
    }
    printf("%s %s\\n", s, isPal ? "is a Palindrome!" : "is Not a palindrome");
    return 0;
}
`;
      case "linked-lists":
        return `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int val;
    struct Node* next;
} Node;

Node* createNode(int v) {
    Node* n = (Node*)malloc(sizeof(Node));
    n->val = v;
    n->next = NULL;
    return n;
}

int main(void) {
    Node* head = createNode(10);
    head->next = createNode(20);
    head->next->next = createNode(30);

    Node* curr = head;
    while (curr != NULL) {
        printf("%d%s", curr->val, curr->next ? " -> " : "");
        curr = curr->next;
    }
    printf("\\n");
    return 0;
}
`;
      case "stacks":
        return `#include <stdio.h>

int main(void) {
    int stack[10];
    int top = -1;

    stack[++top] = 10;
    stack[++top] = 25;
    stack[++top] = 42;
    printf("Top item: %d\\n", stack[top]);

    while (top >= 0) {
        printf("Popped: %d\\n", stack[top--]);
    }
    return 0;
}
`;
      case "queues":
      case "circular-queues":
        return `#include <stdio.h>

int main(void) {
    int q[6];
    int front = 0, rear = -1, count = 0;
    int cap = 6;
    int items[] = {12, 34, 56};

    for (int i = 0; i < 3; i++) {
        rear = (rear + 1) % cap;
        q[rear] = items[i];
        count++;
        printf("Enqueued %d\\n", items[i]);
    }

    while (count > 0) {
        printf("Dequeued: %d\\n", q[front]);
        front = (front + 1) % cap;
        count--;
    }
    return 0;
}
`;
      case "hash-tables":
        return `#include <stdio.h>

int hashKey(int key, int cap) {
    return key % cap;
}

int main(void) {
    int table[7];
    for (int i = 0; i < 7; i++) table[i] = -1;

    int keys[] = {15, 22, 31};
    for (int i = 0; i < 3; i++) {
        int idx = hashKey(keys[i], 7);
        while (table[idx] != -1) idx = (idx + 1) % 7;
        table[idx] = keys[i];
        printf("Inserted %d at bucket %d\\n", keys[i], idx);
    }
    return 0;
}
`;
      case "binary-trees":
      case "bst":
        return `#include <stdio.h>
#include <stdlib.h>

typedef struct TreeNode {
    int val;
    struct TreeNode *left, *right;
} TreeNode;

TreeNode* newNode(int v) {
    TreeNode* n = (TreeNode*)malloc(sizeof(TreeNode));
    n->val = v;
    n->left = n->right = NULL;
    return n;
}

TreeNode* insert(TreeNode* root, int v) {
    if (!root) return newNode(v);
    if (v < root->val) root->left = insert(root->left, v);
    else if (v > root->val) root->right = insert(root->right, v);
    return root;
}

void inorder(TreeNode* root) {
    if (!root) return;
    inorder(root->left);
    printf("%d ", root->val);
    inorder(root->right);
}

int main(void) {
    TreeNode* root = NULL;
    int vals[] = {50, 30, 70, 20, 40};
    for (int i = 0; i < 5; i++) root = insert(root, vals[i]);

    printf("Inorder: ");
    inorder(root);
    printf("\\n");
    return 0;
}
`;
      case "heaps":
        return `#include <stdio.h>

void swap(int* a, int* b) {
    int t = *a;
    *a = *b;
    *b = t;
}

int main(void) {
    int heap[10];
    int size = 0;
    int vals[] = {45, 90, 75, 30, 60};

    for (int k = 0; k < 5; k++) {
        heap[size] = vals[k];
        int i = size++;
        while (i > 0 && heap[(i - 1) / 2] < heap[i]) {
            swap(&heap[(i - 1) / 2], &heap[i]);
            i = (i - 1) / 2;
        }
    }
    printf("Max Heap Root: %d\\n", heap[0]);
    return 0;
}
`;
      case "graphs":
        return `#include <stdio.h>

int main(void) {
    int adj[4][4] = {
        {0, 1, 1, 0},
        {1, 0, 0, 1},
        {1, 0, 0, 1},
        {0, 1, 1, 0}
    };
    int vis[4] = {0};
    int queue[4];
    int front = 0, rear = 0;

    queue[rear++] = 0;
    vis[0] = 1;

    printf("BFS Order: ");
    while (front < rear) {
        int u = queue[front++];
        printf("%d ", u);
        for (int v = 0; v < 4; v++) {
            if (adj[u][v] && !vis[v]) {
                vis[v] = 1;
                queue[rear++] = v;
            }
        }
    }
    printf("\\n");
    return 0;
}
`;
      case "tries":
        return `#include <stdio.h>
#include <stdlib.h>

typedef struct TrieNode {
    struct TrieNode* children[26];
    int isEnd;
} TrieNode;

TrieNode* createTrie(void) {
    TrieNode* n = (TrieNode*)calloc(1, sizeof(TrieNode));
    return n;
}

void insertWord(TrieNode* root, const char* w) {
    TrieNode* curr = root;
    for (int i = 0; w[i]; i++) {
        int idx = w[i] - 'a';
        if (!curr->children[idx]) curr->children[idx] = createTrie();
        curr = curr->children[idx];
    }
    curr->isEnd = 1;
}

int searchWord(TrieNode* root, const char* w) {
    TrieNode* curr = root;
    for (int i = 0; w[i]; i++) {
        int idx = w[i] - 'a';
        if (!curr->children[idx]) return 0;
        curr = curr->children[idx];
    }
    return curr->isEnd;
}

int main(void) {
    TrieNode* root = createTrie();
    insertWord(root, "cat");
    insertWord(root, "car");
    printf("search(car)=%d search(ca)=%d\\n", searchWord(root, "car"), searchWord(root, "ca"));
    return 0;
}
`;
      default:
        return `#include <stdio.h>

int main(void) {
    return 0;
}
`;
    }
  }
  switch (dsId) {
    case "normal":
      return `import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] nums = {10, 25, 40, 55};
        int sum = 0;
        for (int x : nums) {
            sum += x;
        }
        System.out.println("Numbers: " + Arrays.toString(nums));
        System.out.println("Total Sum: " + sum);
    }
}
`;
    case "arrays":
      return `public class Main {
    public static void main(String[] args) {
        int[] arr = {15, 28, 42, 59, 73};
        System.out.println("Initial length: " + arr.length);

        arr[2] = 99;
        System.out.println("Updated index 2: " + arr[2]);

        int temp = arr[0];
        arr[0] = arr[4];
        arr[4] = temp;
        System.out.println("Swapped 0 and 4: " + arr[0] + ", " + arr[4]);
    }
}
`;
    case "strings":
      return `public class Main {
    public static void main(String[] args) {
        String s = "RACECAR";
        int left = 0;
        int right = s.length() - 1;

        while (left < right) {
            System.out.println("Comparing: " + s.charAt(left) + " and " + s.charAt(right));
            if (s.charAt(left) != s.charAt(right)) {
                System.out.println("Not a palindrome");
                return;
            }
            left++;
            right--;
        }
        System.out.println(s + " is a Palindrome!");
    }
}
`;
    case "stacks":
      return `import java.util.Stack;

public class Main {
    public static void main(String[] args) {
        Stack<Integer> stack = new Stack<>();

        stack.push(10);
        stack.push(25);
        stack.push(42);
        System.out.println("Stack size: " + stack.size());

        int popped = stack.pop();
        System.out.println("Popped item: " + popped);
    }
}
`;
    case "queues":
    case "circular-queues":
      return `import java.util.Queue;
import java.util.LinkedList;

public class Main {
    public static void main(String[] args) {
        Queue<Integer> queue = new LinkedList<>();

        queue.offer(12);
        queue.offer(34);
        queue.offer(56);
        System.out.println("Queue size: " + queue.size());

        int removed = queue.poll();
        System.out.println("Dequeued: " + removed);
    }
}
`;
    case "linked-lists":
      return `class Node {
    int val;
    Node prev;
    Node next;
    Node(int val) { this.val = val; }
}

public class Main {
    public static void main(String[] args) {
        Node head = new Node(10);
        Node node2 = new Node(20);
        Node node3 = new Node(30);

        head.next = node2;
        node2.prev = head;
        node2.next = node3;
        node3.prev = node2;

        Node curr = head;
        while (curr != null) {
            System.out.println("Node: " + curr.val);
            curr = curr.next;
        }
    }
}
`;
    case "hash-tables":
      return `import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        HashMap<String, Integer> map = new HashMap<>();

        map.put("apple", 100);
        map.put("banana", 250);
        map.put("cherry", 400);

        System.out.println("Apple: " + map.get("apple"));
        map.remove("apple");
        System.out.println("Remaining items: " + map.size());
    }
}
`;
    case "binary-trees":
      return `class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int val) { this.val = val; }
}

public class Main {
    public static void main(String[] args) {
        TreeNode root = new TreeNode(50);
        root.left = new TreeNode(30);
        root.right = new TreeNode(70);
        root.left.left = new TreeNode(20);
        root.left.right = new TreeNode(40);

        System.out.println("Root: " + root.val);
        System.out.println("Left subtree child: " + root.left.left.val);
    }
}
`;
    case "bst":
      return `class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int val) { this.val = val; }
}

public class Main {
    static TreeNode insert(TreeNode node, int val) {
        if (node == null) return new TreeNode(val);
        if (val < node.val) node.left = insert(node.left, val);
        else if (val > node.val) node.right = insert(node.right, val);
        return node;
    }

    public static void main(String[] args) {
        TreeNode root = null;
        int[] values = {50, 30, 70, 20, 40, 60, 80};
        for (int v : values) {
            root = insert(root, v);
        }
        System.out.println("BST Root: " + root.val + ", Left: " + root.left.val + ", Right: " + root.right.val);
    }
}
`;
    case "heaps":
      return `import java.util.PriorityQueue;
import java.util.Collections;

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Integer> maxHeap = new PriorityQueue<>(Collections.reverseOrder());
        maxHeap.offer(45);
        maxHeap.offer(90);
        maxHeap.offer(75);
        maxHeap.offer(30);
        maxHeap.offer(60);

        System.out.println("Max element: " + maxHeap.peek());
        int removed = maxHeap.poll();
        System.out.println("Extracted max: " + removed);
        System.out.println("New top: " + maxHeap.peek());
    }
}
`;
    case "graphs":
      return `import java.util.*;

public class Main {
    public static void main(String[] args) {
        HashMap<String, ArrayList<String>> adj = new HashMap<>();
        adj.put("A", new ArrayList<>(Arrays.asList("B", "D")));
        adj.put("B", new ArrayList<>(Arrays.asList("A", "C", "E")));
        adj.put("C", new ArrayList<>(Arrays.asList("B", "E")));
        adj.put("D", new ArrayList<>(Arrays.asList("A", "E")));
        adj.put("E", new ArrayList<>(Arrays.asList("B", "C", "D")));

        Queue<String> queue = new LinkedList<>();
        HashSet<String> visited = new HashSet<>();
        ArrayList<String> order = new ArrayList<>();

        queue.offer("A");
        visited.add("A");

        while (!queue.isEmpty()) {
            String curr = queue.poll();
            order.add(curr);
            System.out.println("Visited: " + curr);
            for (String next : adj.get(curr)) {
                if (!visited.contains(next)) {
                    visited.add(next);
                    queue.offer(next);
                }
            }
        }
        System.out.println("BFS Order: " + order);
    }
}
`;
    case "tries":
      return `class TrieNode {
    TrieNode[] children = new TrieNode[26];
    boolean isEndOfWord = false;
}

public class Main {
    static void insert(TrieNode root, String word) {
        TrieNode curr = root;
        for (char ch : word.toCharArray()) {
            int idx = ch - 'a';
            if (curr.children[idx] == null) {
                curr.children[idx] = new TrieNode();
            }
            curr = curr.children[idx];
        }
        curr.isEndOfWord = true;
    }

    public static void main(String[] args) {
        TrieNode root = new TrieNode();
        String[] words = {"cat", "car", "dog"};
        for (String w : words) {
            insert(root, w);
            System.out.println("Inserted into Trie: " + w);
        }
    }
}
`;
    default:
      return `public class Main {
    public static void main(String[] args) {
        // Write your Java code here
    }
}
`;
  }
}
function isPlainRecord(val) {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}
function hashKeyIndex(rawKey, capacity) {
  const str = String(rawKey);
  if (/^-?\d+$/.test(str)) {
    return Math.abs(parseInt(str, 10)) % capacity;
  }
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash + str.charCodeAt(i)) % capacity;
  }
  return hash;
}
function isTreeLikeObj(v) {
  return isPlainRecord(v) && ("left" in v || "right" in v);
}
function isListLikeObj(v) {
  return isPlainRecord(v) && "next" in v && !("left" in v) && !("right" in v);
}
function isTrieLikeObj(v) {
  return isPlainRecord(v) && ("children" in v && (Array.isArray(v.children) || isPlainRecord(v.children)) || "isEndOfWord" in v || "isEnd" in v || "endOfWord" in v);
}
function buildDSVisualState(targetDs, scope, context) {
  const { comparing = [], swapped = [], sorted = [], explanation = "" } = context;
  switch (targetDs) {
    case "arrays": {
      let items = [];
      if (context.primaryArrayName && Array.isArray(scope[context.primaryArrayName])) {
        items = [...scope[context.primaryArrayName]];
      } else {
        for (const k of ["arr", "nums", "a", "array", "data", "list"]) {
          if (Array.isArray(scope[k]) && !scope[k].some(Array.isArray)) {
            items = [...scope[k]];
            break;
          }
        }
        if (items.length === 0) {
          for (const [k, v] of Object.entries(scope)) {
            if (k === "args" || k.startsWith("__")) continue;
            if (Array.isArray(v) && v.__dsKind !== "stack" && v.__dsKind !== "queue") {
              items = Array.isArray(v[0]) ? [...v[0]] : [...v];
              break;
            }
          }
        }
      }
      const pointers = [];
      const pointerCandidates = ["i", "j", "k", "low", "mid", "high", "left", "right", "l", "r", "p", "curr", "pivot", "minIdx", "maxIdx", "slow", "fast"];
      const colorMap = {
        i: "#38bdf8",
        j: "#ec4899",
        k: "#10b981",
        low: "#38bdf8",
        mid: "#22d3ee",
        high: "#f59e0b",
        left: "#38bdf8",
        right: "#ec4899",
        l: "#38bdf8",
        r: "#ec4899",
        pivot: "#8b5cf6",
        minIdx: "#f59e0b",
        maxIdx: "#f59e0b"
      };
      for (const pName of pointerCandidates) {
        const val = scope[pName];
        if (typeof val === "number" && Number.isInteger(val) && val >= 0 && val < items.length) {
          pointers.push({
            name: pName,
            index: val,
            color: colorMap[pName] || "#60a5fa"
          });
        }
      }
      return {
        type: "array",
        items: items.map((x) => isPlainRecord(x) ? String(x.val ?? x.data ?? JSON.stringify(x)) : x),
        pointers,
        highlightedIndices: comparing.length > 0 ? comparing : void 0,
        comparingIndices: comparing.length > 0 ? comparing : void 0,
        swappedIndices: swapped.length > 0 ? swapped : void 0,
        sortedIndices: sorted.length > 0 ? sorted : void 0
      };
    }
    case "strings": {
      let text = "";
      for (const k of ["s", "str", "text", "word", "input", "sb", "ans", "res"]) {
        const val = scope[k];
        if (typeof val === "string") {
          text = val;
          break;
        }
        if (isPlainRecord(val) && typeof val.buf === "string") {
          text = val.buf;
          break;
        }
      }
      if (!text) {
        for (const [k, v] of Object.entries(scope)) {
          if (k === "args" || k.startsWith("__")) continue;
          if (typeof v === "string") {
            text = v;
            break;
          }
        }
      }
      const pointers = [];
      if (typeof scope["left"] === "number") pointers.push({ name: "left", index: scope["left"], color: "#38bdf8" });
      if (typeof scope["right"] === "number") pointers.push({ name: "right", index: scope["right"], color: "#ec4899" });
      if (typeof scope["l"] === "number") pointers.push({ name: "l", index: scope["l"], color: "#38bdf8" });
      if (typeof scope["r"] === "number") pointers.push({ name: "r", index: scope["r"], color: "#ec4899" });
      if (typeof scope["i"] === "number") pointers.push({ name: "i", index: scope["i"], color: "#a855f7" });
      if (typeof scope["j"] === "number") pointers.push({ name: "j", index: scope["j"], color: "#f59e0b" });
      return {
        type: "string",
        text,
        characters: text.split(""),
        pointers,
        highlightedIndices: comparing.length > 0 ? comparing : void 0,
        windowRange: typeof scope["left"] === "number" && typeof scope["right"] === "number" ? [scope["left"], scope["right"]] : typeof scope["l"] === "number" && typeof scope["r"] === "number" ? [scope["l"], scope["r"]] : void 0
      };
    }
    case "stacks": {
      let items = [];
      for (const v of Object.values(scope)) {
        if (Array.isArray(v) && v.__dsKind === "stack") {
          items = [...v];
          break;
        }
      }
      if (items.length === 0) {
        for (const k of ["stack", "stk", "st", "s"]) {
          if (Array.isArray(scope[k])) {
            items = [...scope[k]];
            break;
          }
        }
      }
      if (items.length === 0) {
        for (const [k, v] of Object.entries(scope)) {
          if (k === "args" || k.startsWith("__")) continue;
          if (Array.isArray(v)) {
            items = [...v];
            break;
          }
        }
      }
      const topIndex = items.length - 1;
      const statusMsg = explanation || (topIndex >= 0 ? `TOP element is ${items[topIndex]}` : "Stack is empty.");
      const isPushed = context.stackAction?.type === "push" || explanation.toLowerCase().includes("push") || explanation.toLowerCase().includes("append");
      const isPopped = context.stackAction?.type === "pop" || explanation.toLowerCase().includes("pop");
      return {
        type: "stack",
        items,
        topIndex,
        maxCapacity: Math.max(6, items.length),
        statusMessage: statusMsg,
        pushedItem: isPushed ? context.stackAction?.val ?? (topIndex >= 0 ? items[topIndex] : void 0) : void 0,
        poppedItem: isPopped ? context.stackAction?.val ?? scope["val"] ?? scope["popped"] ?? null : void 0
      };
    }
    case "queues":
    case "circular-queues": {
      const isCircular = targetDs === "circular-queues";
      let rawQueue = [];
      let foundTaggedOrNamed = false;
      if (Array.isArray(scope["slots"])) {
        rawQueue = [...scope["slots"]];
        foundTaggedOrNamed = true;
      }
      if (!foundTaggedOrNamed) {
        for (const v of Object.values(scope)) {
          if (Array.isArray(v) && (v.__dsKind === "queue" || v.__dsKind === "deque")) {
            rawQueue = [...v];
            foundTaggedOrNamed = true;
            break;
          }
        }
      }
      if (!foundTaggedOrNamed) {
        for (const k of ["queue", "q", "deque", "qu"]) {
          if (Array.isArray(scope[k])) {
            rawQueue = [...scope[k]];
            foundTaggedOrNamed = true;
            break;
          }
        }
      }
      if (!foundTaggedOrNamed) {
        for (const [k, v] of Object.entries(scope)) {
          if (k === "args" || k.startsWith("__")) continue;
          if (Array.isArray(v)) {
            rawQueue = [...v];
            break;
          }
        }
      }
      const explicitCapacity = typeof scope["capacity"] === "number" && scope["capacity"] > 0 ? scope["capacity"] : null;
      const capacity = explicitCapacity ?? Math.max(6, Math.min(10, rawQueue.length));
      const slots = Array(capacity).fill(null);
      let front = typeof scope["front"] === "number" ? scope["front"] : 0;
      let rear = typeof scope["rear"] === "number" ? scope["rear"] : -1;
      if (Array.isArray(scope["slots"])) {
        for (let i = 0; i < capacity; i++) {
          slots[i] = scope["slots"][i] ?? null;
        }
      } else {
        for (let i = 0; i < Math.min(rawQueue.length, capacity); i++) {
          slots[i] = rawQueue[i] ?? null;
        }
        if (rawQueue.length > 0) {
          front = 0;
          rear = Math.min(rawQueue.length, capacity) - 1;
        } else {
          front = 0;
          rear = -1;
        }
      }
      const lowExp = explanation.toLowerCase();
      const activeAction = context.queueAction ?? (lowExp.includes("enqueue") || lowExp.includes("offer") || lowExp.includes("added") ? "enqueue" : lowExp.includes("dequeue") || lowExp.includes("poll") || lowExp.includes("removed") ? "dequeue" : "idle");
      return {
        type: "queue",
        isCircular,
        slots,
        front: (front % capacity + capacity) % capacity,
        rear: rear >= 0 ? rear % capacity : -1,
        capacity,
        activeAction,
        lastProcessedVal: context.queueProcessedVal ?? scope["removed"] ?? scope["first"] ?? scope["polled"] ?? null
      };
    }
    case "linked-lists": {
      const nodes = [];
      let headId = null;
      let tailId = null;
      const objToId = /* @__PURE__ */ new Map();
      let startObj = isListLikeObj(scope["head"]) ? scope["head"] : null;
      if (!startObj) {
        for (const k of ["listHead", "node1", "n1", "first", "curr", "node"]) {
          if (isListLikeObj(scope[k])) {
            startObj = scope[k];
            break;
          }
        }
      }
      if (!startObj) {
        for (const v of Object.values(scope)) {
          if (isListLikeObj(v)) {
            startObj = v;
            break;
          }
        }
      }
      let isCirc = false;
      let hasPrevField = false;
      if (startObj) {
        let curr = startObj;
        const orderedObjs = [];
        while (curr && isPlainRecord(curr) && orderedObjs.length < 14) {
          if (objToId.has(curr)) {
            isCirc = true;
            break;
          }
          const id = `node-${orderedObjs.length + 1}`;
          objToId.set(curr, id);
          orderedObjs.push(curr);
          if ("prev" in curr) hasPrevField = true;
          curr = curr.next;
        }
        headId = orderedObjs.length > 0 ? objToId.get(orderedObjs[0]) : null;
        if (orderedObjs.length > 0) {
          tailId = objToId.get(orderedObjs[orderedObjs.length - 1]);
        }
        orderedObjs.forEach((obj, idx) => {
          const id = objToId.get(obj);
          const nextId = obj.next && objToId.has(obj.next) ? objToId.get(obj.next) : null;
          const prevId = obj.prev && objToId.has(obj.prev) ? objToId.get(obj.prev) : null;
          nodes.push({
            id,
            val: obj.val ?? obj.data ?? obj.key ?? idx,
            nextId,
            prevId
          });
        });
      } else {
        for (const [k, v] of Object.entries(scope)) {
          if (k === "args" || k.startsWith("__")) continue;
          if (Array.isArray(v) && (v.__dsKind === "list" || v.__dsKind === "queue" || k === "list" || k === "ll")) {
            hasPrevField = true;
            v.slice(0, 10).forEach((val, idx) => {
              const id = `node-${idx + 1}`;
              if (idx === 0) headId = id;
              tailId = id;
              nodes.push({
                id,
                val: isPlainRecord(val) ? val.val ?? val.data ?? JSON.stringify(val) : val,
                nextId: idx < v.length - 1 ? `node-${idx + 2}` : null,
                prevId: idx > 0 ? `node-${idx}` : null
              });
            });
            break;
          }
        }
      }
      if (!isCirc) {
        isCirc = explanation.toLowerCase().includes("circular") || Boolean(scope["circular"] || scope["cll"]);
      }
      const hasPrev = hasPrevField || nodes.some((n) => n.prevId !== void 0 && n.prevId !== null) || Boolean(scope["dll"] || scope["doubly"] || explanation.toLowerCase().includes("doubly"));
      let detectedListType = "singly";
      if (hasPrev && isCirc) detectedListType = "circular-doubly";
      else if (hasPrev) detectedListType = "doubly";
      else if (isCirc) detectedListType = "circular";
      const pointerDefs = [
        { name: "curr", color: "#38bdf8" },
        { name: "current", color: "#38bdf8" },
        { name: "prev", color: "#a855f7" },
        { name: "temp", color: "#f59e0b" },
        { name: "slow", color: "#10b981" },
        { name: "fast", color: "#ec4899" },
        { name: "p1", color: "#38bdf8" },
        { name: "p2", color: "#ec4899" }
      ];
      const activePointers = [];
      let activeNodeId = null;
      for (const pDef of pointerDefs) {
        const ref = scope[pDef.name];
        if (ref && objToId.has(ref)) {
          const nid = objToId.get(ref);
          activePointers.push({ name: pDef.name, nodeId: nid, color: pDef.color });
          if (!activeNodeId && ["curr", "current", "temp", "slow", "p1"].includes(pDef.name)) {
            activeNodeId = nid;
          }
        }
      }
      let standaloneNewNode;
      for (const k of ["newNode", "node", "inserted"]) {
        const candidate = scope[k];
        if (isListLikeObj(candidate) && !objToId.has(candidate)) {
          standaloneNewNode = { val: candidate.val ?? candidate.data ?? 0 };
          break;
        }
      }
      return {
        type: "linked-list",
        listType: detectedListType,
        nodes,
        headId,
        tailId,
        activeNodeId,
        pointers: activePointers,
        newNode: standaloneNewNode
      };
    }
    case "hash-tables": {
      const capacity = 7;
      const buckets = Array.from({ length: capacity }, (_, i) => ({ index: i, entries: [] }));
      let targetMap = null;
      let targetSet = null;
      for (const v of Object.values(scope)) {
        if (isPlainRecord(v) && v.__dsKind === "map") {
          targetMap = v;
          break;
        }
        if (Array.isArray(v) && v.__dsKind === "set") {
          targetSet = v;
          break;
        }
      }
      if (!targetMap && !targetSet) {
        for (const k of ["hashmap", "map", "dict", "table", "freq", "counts", "h", "hm", "mapObj"]) {
          if (isPlainRecord(scope[k]) && !isTreeLikeObj(scope[k]) && !isListLikeObj(scope[k])) {
            targetMap = scope[k];
            break;
          }
        }
      }
      if (!targetMap && !targetSet) {
        for (const k of ["set", "hashSet", "seen"]) {
          if (Array.isArray(scope[k])) {
            targetSet = scope[k];
            break;
          }
        }
      }
      if (!targetMap && !targetSet) {
        for (const [k, v] of Object.entries(scope)) {
          if (k.startsWith("__") || k === "args") continue;
          if (isPlainRecord(v) && !isTreeLikeObj(v) && !isListLikeObj(v) && !isTrieLikeObj(v) && !("buf" in v)) {
            targetMap = v;
            break;
          }
        }
      }
      if (targetMap) {
        Object.entries(targetMap).forEach(([k, v]) => {
          const hash = hashKeyIndex(k, capacity);
          buckets[hash].entries.push({ key: k, val: isPlainRecord(v) || Array.isArray(v) ? JSON.stringify(v) : v });
        });
      } else if (targetSet) {
        targetSet.forEach((k) => {
          const hash = hashKeyIndex(String(k), capacity);
          buckets[hash].entries.push({ key: String(k), val: "✓" });
        });
      }
      let currentOperation = context.hashOp;
      if (!currentOperation && explanation) {
        const putM = explanation.match(/Put key ['"]([^'"]+)['"] -> (.+?) in/i);
        const remM = explanation.match(/Removed key ['"]([^'"]+)['"]|Deleted key ['"]([^'"]+)['"]/i);
        if (putM) {
          const idx = hashKeyIndex(putM[1], capacity);
          currentOperation = {
            type: "insert",
            key: putM[1],
            val: putM[2],
            hashFormula: `hash("${putM[1]}") % ${capacity}`,
            computedIndex: idx,
            collisionOccurred: buckets[idx].entries.length > 1
          };
        } else if (remM) {
          const k = remM[1] || remM[2];
          currentOperation = {
            type: "delete",
            key: k,
            hashFormula: `hash("${k}") % ${capacity}`,
            computedIndex: hashKeyIndex(k, capacity)
          };
        }
      }
      return {
        type: "hash-table",
        mode: "chaining",
        capacity,
        buckets,
        currentOperation
      };
    }
    case "binary-trees":
    case "bst": {
      const nodes = {};
      let rootId = null;
      const objToId = /* @__PURE__ */ new Map();
      let rootObj = isTreeLikeObj(scope["root"]) ? scope["root"] : null;
      if (!rootObj) {
        for (const k of ["tree", "bst", "node"]) {
          if (isTreeLikeObj(scope[k])) {
            rootObj = scope[k];
            break;
          }
        }
      }
      if (!rootObj) {
        for (const v of Object.values(scope)) {
          if (isTreeLikeObj(v)) {
            rootObj = v;
            break;
          }
        }
      }
      if (rootObj) {
        let counter = 0;
        const buildNode = (obj) => {
          if (!obj || !isPlainRecord(obj) || counter >= 63) return null;
          if (objToId.has(obj)) return objToId.get(obj);
          const id = `n${counter++}`;
          objToId.set(obj, id);
          const leftId = buildNode(obj.left);
          const rightId = buildNode(obj.right);
          const rawVal = obj.val ?? obj.data ?? obj.key ?? 0;
          nodes[id] = {
            id,
            val: typeof rawVal === "number" ? rawVal : Number(rawVal) || 0,
            leftId,
            rightId
          };
          return id;
        };
        rootId = buildNode(rootObj);
      }
      let activeNodeId = null;
      for (const k of ["curr", "node", "temp", "current", "target", "root"]) {
        if (scope[k] && objToId.has(scope[k])) {
          activeNodeId = objToId.get(scope[k]);
          break;
        }
      }
      let traversalResult;
      for (const k of ["res", "result", "ans", "traversal", "inorder", "preorder", "postorder", "levelOrder", "order"]) {
        if (Array.isArray(scope[k]) && scope[k].every((x) => typeof x === "number")) {
          traversalResult = [...scope[k]];
          break;
        }
      }
      const visitedNodeIds = [];
      if (traversalResult && traversalResult.length > 0) {
        const resSet = new Set(traversalResult);
        for (const [id, tNode] of Object.entries(nodes)) {
          if (resSet.has(tNode.val)) visitedNodeIds.push(id);
        }
      }
      return {
        type: "tree",
        nodes,
        rootId,
        activeNodeId,
        visitedNodeIds,
        traversalResult,
        currentAction: explanation || (targetDs === "bst" ? "BST Visualization" : "Binary Tree Visualization")
      };
    }
    case "heaps": {
      let array = [];
      let detectedType = context.heapTypeHint;
      let matchedVarName = "";
      for (const [k, v] of Object.entries(scope)) {
        if (Array.isArray(v) && v.__dsKind === "pq") {
          array = v.map((x) => Number(x));
          matchedVarName = k;
          if (v.__isMaxHeap === false) detectedType = "min";
          else if (v.__isMaxHeap === true) detectedType = "max";
          break;
        }
      }
      if (array.length === 0) {
        for (const k of ["heap", "minHeap", "maxHeap", "pq", "heapArray", "minheap", "maxheap", "arr", "nums"]) {
          if (Array.isArray(scope[k])) {
            array = scope[k].map((x) => Number(x));
            matchedVarName = k;
            break;
          }
        }
      }
      if (array.length === 0) {
        for (const [k, v] of Object.entries(scope)) {
          if (k === "args" || k.startsWith("__")) continue;
          if (Array.isArray(v)) {
            array = v.map((x) => Number(x));
            matchedVarName = k;
            break;
          }
        }
      }
      if (!detectedType) {
        const lowerName = matchedVarName.toLowerCase();
        if (lowerName.includes("min")) detectedType = "min";
        else if (lowerName.includes("max")) detectedType = "max";
        else if (array.length > 1 && array[0] <= array[1]) detectedType = "min";
        else detectedType = "max";
      }
      return {
        type: "heap",
        heapType: detectedType,
        array,
        comparingIndices: comparing.length > 0 ? comparing : void 0,
        swappedIndices: swapped.length > 0 ? swapped : void 0,
        activeAction: explanation || (array.length > 0 ? `Root is ${array[0]}` : "Heap is empty")
      };
    }
    case "graphs": {
      const vertexSet = /* @__PURE__ */ new Set();
      const rawEdges = [];
      let adjCandidate = null;
      for (const k of ["adj", "adjList", "graph", "g", "edgesMap"]) {
        if (scope[k] !== void 0 && (isPlainRecord(scope[k]) || Array.isArray(scope[k]))) {
          adjCandidate = scope[k];
          break;
        }
      }
      if (isPlainRecord(adjCandidate)) {
        for (const [u, neighbors] of Object.entries(adjCandidate)) {
          vertexSet.add(String(u));
          if (Array.isArray(neighbors)) {
            for (const nb of neighbors) {
              if (Array.isArray(nb) && nb.length >= 2) {
                const v = String(nb[0]);
                const w = Number(nb[1]);
                vertexSet.add(v);
                rawEdges.push({ from: String(u), to: v, weight: Number.isNaN(w) ? void 0 : w });
              } else if (isPlainRecord(nb)) {
                const v = String(nb.to ?? nb.node ?? nb.v ?? nb.val ?? "");
                const w = nb.weight ?? nb.w ?? nb.cost;
                if (v) {
                  vertexSet.add(v);
                  rawEdges.push({ from: String(u), to: v, weight: typeof w === "number" ? w : void 0 });
                }
              } else if (nb !== null && nb !== void 0) {
                const v = String(nb);
                vertexSet.add(v);
                rawEdges.push({ from: String(u), to: v });
              }
            }
          }
        }
      } else if (Array.isArray(adjCandidate) && adjCandidate.length > 0) {
        const isMatrix = Array.isArray(adjCandidate[0]) && adjCandidate.every((row) => Array.isArray(row) && row.length === adjCandidate.length);
        if (isMatrix) {
          for (let r = 0; r < adjCandidate.length; r++) {
            vertexSet.add(String(r));
            for (let c = 0; c < adjCandidate[r].length; c++) {
              const val = Number(adjCandidate[r][c]);
              if (val > 0) {
                vertexSet.add(String(c));
                rawEdges.push({ from: String(r), to: String(c), weight: val > 1 ? val : void 0 });
              }
            }
          }
        } else {
          adjCandidate.forEach((neighbors, idx) => {
            vertexSet.add(String(idx));
            if (Array.isArray(neighbors)) {
              for (const nb of neighbors) {
                const v = Array.isArray(nb) ? String(nb[0]) : String(nb);
                const w = Array.isArray(nb) && nb.length > 1 ? Number(nb[1]) : void 0;
                vertexSet.add(v);
                rawEdges.push({ from: String(idx), to: v, weight: w });
              }
            }
          });
        }
      }
      const edgeKey = (a, b) => `${a}->${b}`;
      const existingEdgeKeys = new Set(rawEdges.map((e) => edgeKey(e.from, e.to)));
      let isDirected = false;
      for (const e of rawEdges) {
        if (!existingEdgeKeys.has(edgeKey(e.to, e.from))) {
          isDirected = true;
          break;
        }
      }
      const finalEdges = [];
      const seenUndirected = /* @__PURE__ */ new Set();
      for (const e of rawEdges) {
        if (!isDirected) {
          const canon = e.from < e.to ? `${e.from}--${e.to}` : `${e.to}--${e.from}`;
          if (seenUndirected.has(canon)) continue;
          seenUndirected.add(canon);
        }
        finalEdges.push({
          from: e.from,
          to: e.to,
          weight: e.weight,
          directed: isDirected
        });
      }
      const vertexIds = Array.from(vertexSet);
      const vertices = vertexIds.map((id, i) => {
        const angle = 2 * Math.PI * i / Math.max(1, vertexIds.length) - Math.PI / 2;
        const rx = vertexIds.length <= 3 ? 130 : 185;
        const ry = vertexIds.length <= 3 ? 65 : 88;
        return {
          id,
          label: id,
          x: Math.round(260 + rx * Math.cos(angle)),
          y: Math.round(135 + ry * Math.sin(angle))
        };
      });
      let activeVertexId = null;
      for (const k of ["curr", "node", "u", "v", "start", "src"]) {
        if (scope[k] !== void 0 && scope[k] !== null && vertexSet.has(String(scope[k]))) {
          activeVertexId = String(scope[k]);
          break;
        }
      }
      const visitedVertexIds = [];
      for (const k of ["visited", "vis", "seen"]) {
        const vis = scope[k];
        if (Array.isArray(vis)) {
          if (vis.every((x) => typeof x === "boolean")) {
            vis.forEach((flag, idx) => {
              if (flag && vertexSet.has(String(idx))) visitedVertexIds.push(String(idx));
            });
          } else {
            vis.forEach((x) => {
              if (vertexSet.has(String(x))) visitedVertexIds.push(String(x));
            });
          }
          break;
        }
      }
      let traversalOrder;
      for (const k of ["order", "res", "result", "bfs", "dfs", "traversal", "ans", "path"]) {
        if (Array.isArray(scope[k])) {
          traversalOrder = scope[k].map((x) => String(x));
          break;
        }
      }
      let traversalQueueOrStack;
      for (const k of ["queue", "q", "stack", "stk", "st"]) {
        if (Array.isArray(scope[k])) {
          traversalQueueOrStack = scope[k].map((x) => String(x));
          break;
        }
      }
      let distances;
      for (const k of ["dist", "distances", "d"]) {
        if (Array.isArray(scope[k])) {
          distances = {};
          scope[k].forEach((val, idx) => {
            distances[String(idx)] = val >= 2147483647 ? "∞" : val;
          });
          break;
        } else if (isPlainRecord(scope[k])) {
          distances = { ...scope[k] };
          break;
        }
      }
      if (activeVertexId) {
        finalEdges.forEach((edge) => {
          if (edge.from === activeVertexId || !isDirected && edge.to === activeVertexId) {
            edge.isHighlighted = true;
          }
        });
      }
      return {
        type: "graph",
        isDirected,
        vertices,
        edges: finalEdges,
        activeVertexId,
        visitedVertexIds,
        traversalQueueOrStack,
        distances,
        traversalOrder
      };
    }
    case "tries": {
      let rootTrieObj = null;
      for (const k of ["root", "trie", "head"]) {
        if (isTrieLikeObj(scope[k]) || isPlainRecord(scope[k]) && !Array.isArray(scope[k]) && k === "trie") {
          rootTrieObj = scope[k];
          break;
        }
      }
      if (!rootTrieObj) {
        for (const v of Object.values(scope)) {
          if (isTrieLikeObj(v)) {
            rootTrieObj = v;
            break;
          }
        }
      }
      const objToTrieId = /* @__PURE__ */ new Map();
      const insertedWords = [];
      let currPathIds = [];
      const convertTrieNode = (obj, id, chLabel, prefix) => {
        objToTrieId.set(obj, id);
        const isEnd = Boolean(obj?.isEndOfWord ?? obj?.isEnd ?? obj?.endOfWord ?? obj?.end ?? obj?.["#"] === true);
        if (isEnd && prefix.length > 0) {
          insertedWords.push(prefix);
        }
        const children = {};
        if (obj && isPlainRecord(obj)) {
          if (Array.isArray(obj.children)) {
            obj.children.forEach((childObj, idx) => {
              if (childObj && isPlainRecord(childObj)) {
                const letter = String.fromCharCode(97 + idx);
                const childId = `${id}_${letter}`;
                children[letter] = convertTrieNode(childObj, childId, letter.toUpperCase(), prefix + letter);
              }
            });
          } else if (isPlainRecord(obj.children)) {
            for (const [k, childObj] of Object.entries(obj.children)) {
              if (childObj && isPlainRecord(childObj)) {
                const childId = `${id}_${k}`;
                children[k] = convertTrieNode(childObj, childId, k.toUpperCase(), prefix + k);
              }
            }
          } else {
            for (const [k, val] of Object.entries(obj)) {
              if (k === "#" || k === "*" || k === "isEndOfWord" || k === "isEnd") continue;
              const childId = `${id}_${k}`;
              if (val === true) {
                children[k] = {
                  id: childId,
                  char: k.toUpperCase(),
                  isEndOfWord: true,
                  children: {}
                };
                insertedWords.push(prefix + k);
              } else if (isPlainRecord(val)) {
                children[k] = convertTrieNode(val, childId, k.toUpperCase(), prefix + k);
              }
            }
          }
        }
        return {
          id,
          char: chLabel,
          isEndOfWord: isEnd,
          children
        };
      };
      let rootNode = {
        id: "root",
        char: "ROOT",
        isEndOfWord: false,
        children: {}
      };
      if (rootTrieObj) {
        rootNode = convertTrieNode(rootTrieObj, "root", "ROOT", "");
      } else {
        const wordList = [];
        if (Array.isArray(scope["inserted"])) wordList.push(...scope["inserted"].map(String));
        else if (typeof scope["w"] === "string") wordList.push(scope["w"]);
        for (const w of wordList) {
          if (!insertedWords.includes(w)) insertedWords.push(w);
          let cur = rootNode;
          let path = "";
          for (const ch of w) {
            path += ch;
            if (!cur.children[ch]) {
              cur.children[ch] = {
                id: `root_${path}`,
                char: ch.toUpperCase(),
                isEndOfWord: false,
                children: {}
              };
            }
            cur = cur.children[ch];
          }
          cur.isEndOfWord = true;
        }
      }
      const currRef = scope["curr"] ?? scope["node"];
      if (currRef && objToTrieId.has(currRef)) {
        const targetId = objToTrieId.get(currRef);
        const parts = targetId.split("_");
        let acc = parts[0];
        currPathIds.push(acc);
        for (let i = 1; i < parts.length; i++) {
          acc = `${acc}_${parts[i]}`;
          currPathIds.push(acc);
        }
      }
      return {
        type: "trie",
        root: rootNode,
        activePathIds: currPathIds.length > 0 ? currPathIds : void 0,
        searchWord: context.trieSearchWord,
        searchResult: context.trieSearchResult,
        insertedWords
      };
    }
    default:
      return getDefaultEmptyVisualState(targetDs);
  }
}
export {
  buildDSVisualState,
  getDefaultEmptyVisualState,
  getStarterCodeForDS
};
