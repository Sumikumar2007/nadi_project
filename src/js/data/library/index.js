// Algorithm Reference Library (43 guides across 12 categories)
const C = [{ id: `lib-binary-search`, name: `Binary Search`, category: `Arrays`, difficulty: `Beginner`, shortDesc: `Divide-and-conquer search on sorted arrays in logarithmic O(log n) time`, status: `completed`, learnVisualizationId: `array-binary-search`, overview: { whatIsIt: `Binary Search is an efficient algorithm for locating a target value within a sorted array. It repeatedly halves the search space by comparing the target to the middle element.`, whyNeeded: `Linear search requires O(n) comparisons, which is inefficient for large datasets. Binary search drops comparisons from 1,000,000 to just 20 in the worst case.`, whenToUse: `Use whenever you need to search for a value or condition over a sorted sequence or monotonic function.`, prerequisites: [`Sorted array or monotonic condition`, `Random access indexing in O(1)`] }, howItWorks: { steps: [`Initialize two pointers: low = 0 and high = length - 1.`, `While low <= high, compute mid = low + (high - low) // 2.`, `If arr[mid] == target, return the index mid immediately.`, `If arr[mid] < target, the target must lie in the right half: update low = mid + 1.`, `If arr[mid] > target, the target must lie in the left half: update high = mid - 1.`, `If low exceeds high without finding target, return -1 indicating element is absent.`], observations: [`Computing mid using low + (high - low) / 2 prevents integer 32-bit overflow in Java/C++.`, `Each comparison strictly eliminates half of the remaining elements.`, `Can be adapted to find first/last occurrences, square roots, and boundary conditions.`], commonMistakes: [`Using while (low < high) instead of low <= high, missing single-element checks.`, `Forgetting that the input MUST be sorted beforehand.`, `Using (low + high) / 2 which risks integer overflow for arrays with > 10^9 elements.`], edgeCases: [`Empty array: low > high initially, cleanly returns -1.`, `Target is smaller than first element or larger than last element.`, `Array of size 1 where element matches or does not match target.`] }, pseudocode: [`function binarySearch(arr, target):`, `    low = 0, high = length(arr) - 1`, `    while low <= high:`, `        mid = low + (high - low) / 2`, `        if arr[mid] == target: return mid`, `        else if arr[mid] < target: low = mid + 1`, `        else: high = mid - 1`, `    return -1`], code: { python: `def binary_search(arr: list[int], target: int) -> int:
    """Performs binary search on a sorted array returning index or -1."""
    low = 0
    high = len(arr) - 1
    
    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
            
    return -1

if __name__ == "__main__":
    numbers = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
    target = 23
    result = binary_search(numbers, target)
    print(f"Array: {numbers}")
    print(f"Target {target} found at index: {result}")`, java: `public class Main {
    public static int binarySearch(int[] arr, int target) {
        int low = 0;
        int high = arr.length - 1;
        
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) {
                return mid;
            } else if (arr[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return -1;
    }

    public static void main(String[] args) {
        int[] numbers = {2, 5, 8, 12, 16, 23, 38, 56, 72, 91};
        int target = 23;
        int result = binarySearch(numbers, target);
        System.out.println("Target " + target + " found at index: " + result);
    }
}` }, example: { input: `arr = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], target = 23`, output: `Index 5`, explanation: `Array has 10 elements. Mid is index 4 (16). 23 > 16, so search right half [23, 38, 56, 72, 91]. New mid is index 7 (56). 23 < 56, so search left. New mid is index 5 (23) which matches.`, dryRunTable: [{ step: 1, state: `low=0, high=9`, action: `mid = 4, arr[4]=16 < 23`, variables: `low updated to 5` }, { step: 2, state: `low=5, high=9`, action: `mid = 7, arr[7]=56 > 23`, variables: `high updated to 6` }, { step: 3, state: `low=5, high=6`, action: `mid = 5, arr[5]=23 == 23`, variables: `MATCH FOUND! Return 5` }] }, complexity: { time: `O(log n)`, space: `O(1)`, bestCase: `O(1) when target is at the exact middle on step 1`, averageCase: `O(log n)`, worstCase: `O(log n) when target is absent or near boundary`, explanation: `With each comparison, the candidate interval is halved: n -> n/2 -> n/4 -> ... -> 1. Total steps = log2(n).` }, related: { similar: [`Linear Search`, `Ternary Search`, `Exponential Search`], confusedWith: [`Linear Search (works on unsorted arrays, O(n))`, `Quick Select`], nextTopic: `Two Pointers and Sliding Window` } }, { id: `lib-kadane`, name: `Kadane's Algorithm \u2014 Maximum Subarray Sum`, category: `Arrays`, difficulty: `Intermediate`, shortDesc: `Find contiguous subarray with maximum sum in linear O(n) time`, status: `completed`, learnVisualizationId: `array-kadanes`, overview: { whatIsIt: `Kadane's Algorithm solves the Maximum Subarray problem by finding the contiguous subarray within a one-dimensional array of numbers which has the largest sum.`, whyNeeded: `Brute force checks all O(n^2) pairs of subarrays. Kadane solves this in a single pass O(n) time with O(1) memory.`, whenToUse: `Stock profit calculations, maximum revenue periods, signal processing, and audio amplitude peaks.`, prerequisites: [`Arrays`, `Dynamic programming concept of local vs global maximum`] }, howItWorks: { steps: [`Initialize current_sum = arr[0] and max_sum = arr[0].`, `Iterate from index 1 to n - 1.`, `At each element x, decide: extend existing subarray (current_sum + x) or start fresh with x alone (max(x, current_sum + x)).`, `Update max_sum = max(max_sum, current_sum).`, `Return max_sum after inspecting all elements.`], observations: [`If current_sum ever drops below 0, it can only hurt subsequent subarray sums, so we reset.`, `Correctly handles arrays where all numbers are negative by picking the least negative number.`], commonMistakes: [`Initializing max_sum to 0 instead of arr[0] (fails when all numbers are negative).`, `Confusing subsequence (can skip elements) with subarray (must be contiguous).`], edgeCases: [`All negative numbers: returns the single maximum element (e.g. [-5, -2, -8] returns -2).`, `Array of length 1: returns the single value directly.`, `All positive numbers: returns the sum of the entire array.`] }, pseudocode: [`function maxSubarray(arr):`, `    currSum = arr[0], maxSum = arr[0]`, `    for i from 1 to length(arr) - 1:`, `        currSum = max(arr[i], currSum + arr[i])`, `        maxSum = max(maxSum, currSum)`, `    return maxSum`], code: { python: `def max_sub_array(nums: list[int]) -> int:
    """Kadane's algorithm for Maximum Subarray Sum."""
    current_sum = nums[0]
    max_sum = nums[0]
    
    for x in nums[1:]:
        current_sum = max(x, current_sum + x)
        max_sum = max(max_sum, current_sum)
        
    return max_sum

if __name__ == "__main__":
    arr = [-2, 1, -3, 4, -1, 2, 1, -5, 4]
    result = max_sub_array(arr)
    print(f"Input: {arr}")
    print(f"Maximum Subarray Sum: {result}") # Subarray [4, -1, 2, 1] sum = 6`, java: `public class Main {
    public static int maxSubArray(int[] nums) {
        int currentSum = nums[0];
        int maxSum = nums[0];
        
        for (int i = 1; i < nums.length; i++) {
            currentSum = Math.max(nums[i], currentSum + nums[i]);
            maxSum = Math.max(maxSum, currentSum);
        }
        return maxSum;
    }

    public static void main(String[] args) {
        int[] arr = {-2, 1, -3, 4, -1, 2, 1, -5, 4};
        int result = maxSubArray(arr);
        System.out.println("Maximum Subarray Sum: " + result); // 6
    }
}` }, example: { input: `[-2, 1, -3, 4, -1, 2, 1, -5, 4]`, output: `6`, explanation: `The contiguous subarray [4, -1, 2, 1] has the largest sum = 6.`, dryRunTable: [{ step: 1, state: `i=0, val=-2`, action: `curr=-2, max=-2`, variables: `init` }, { step: 2, state: `i=1, val=1`, action: `curr=max(1, -1)=1`, variables: `max=1` }, { step: 3, state: `i=2, val=-3`, action: `curr=max(-3, -2)=-2`, variables: `max=1` }, { step: 4, state: `i=3, val=4`, action: `curr=max(4, 2)=4`, variables: `max=4` }, { step: 5, state: `i=4, val=-1`, action: `curr=max(-1, 3)=3`, variables: `max=4` }, { step: 6, state: `i=5, val=2`, action: `curr=max(2, 5)=5`, variables: `max=5` }, { step: 7, state: `i=6, val=1`, action: `curr=max(1, 6)=6`, variables: `max=6 (PEAK)` }] }, complexity: { time: `O(n)`, space: `O(1)`, bestCase: `O(n)`, averageCase: `O(n)`, worstCase: `O(n)`, explanation: `A single linear scan through the array with constant time operations per element.` }, related: { similar: [`Sliding Window`, `Maximum Product Subarray`, `Prefix Sum`], confusedWith: [`Longest Common Subsequence (not contiguous)`, `Knapsack Problem`], nextTopic: `Prefix Sum & Two Pointers` } }, { id: `lib-two-sum`, name: `Two Sum`, category: `Arrays`, difficulty: `Beginner`, shortDesc: `Find two indices whose numbers add up to a specific target`, status: `completed`, learnVisualizationId: `array-two-sum`, overview: { whatIsIt: `Two Sum finds indices of two numbers in an array such that they add up to a target sum.`, whyNeeded: `Fundamental hash map technique reducing brute-force O(n^2) to O(n) one-pass lookup.`, whenToUse: `Pair searching problems, complement finding, financial accounting reconciliation.`, prerequisites: [`Hash Table / HashMap concept`, `Key-value lookup`] }, howItWorks: { steps: [`Initialize an empty hash map (value -> index).`, `Iterate through the array with index i and value x.`, `Compute complement = target - x.`, `If complement is present in map, return [map[complement], i].`, `Otherwise, store map[x] = i and continue.`, `If loop finishes without pair, return empty or not found.`], observations: [`Only needs a single pass since we check against previously seen elements.`, `Never reuses the same index twice because map lookup precedes insertion.`], commonMistakes: [`Adding all elements to map first, which causes collisions with duplicate numbers.`, `Returning values instead of 0-based indices.`], edgeCases: [`Target formed by two identical numbers (e.g. target 6 with [3, 3]).`, `Negative numbers and zeros in array.`] }, pseudocode: [`function twoSum(nums, target):`, `    seen = {}`, `    for i from 0 to length(nums) - 1:`, `        complement = target - nums[i]`, `        if complement in seen: return [seen[complement], i]`, `        seen[nums[i]] = i`, `    return []`], code: { python: `def two_sum(nums: list[int], target: int) -> list[int]:
    """Finds indices of two numbers that add up to target."""
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []

if __name__ == "__main__":
    nums = [2, 7, 11, 15]
    target = 9
    res = two_sum(nums, target)
    print(f"Indices: {res} -> nums[{res[0]}] + nums[{res[1]}] = {nums[res[0]] + nums[res[1]]}")`, java: `import java.util.HashMap;
import java.util.Map;

public class Main {
    public static int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (seen.containsKey(complement)) {
                return new int[] { seen.get(complement), i };
            }
            seen.put(nums[i], i);
        }
        return new int[] {};
    }

    public static void main(String[] args) {
        int[] nums = {2, 7, 11, 15};
        int target = 9;
        int[] res = twoSum(nums, target);
        System.out.println("Indices: [" + res[0] + ", " + res[1] + "]");
    }
}` }, example: { input: `nums = [2, 7, 11, 15], target = 9`, output: `[0, 1]`, explanation: `nums[0] + nums[1] = 2 + 7 = 9. Returns indices [0, 1].`, dryRunTable: [{ step: 1, state: `i=0, num=2`, action: `comp=7 not in seen`, variables: `seen={2:0}` }, { step: 2, state: `i=1, num=7`, action: `comp=2 FOUND in seen!`, variables: `return [seen[2], 1] = [0, 1]` }] }, complexity: { time: `O(n)`, space: `O(n)`, explanation: `Traverses array of size n once; hash table lookup and insertion take O(1) on average.` }, related: { similar: [`Three Sum`, `Two Sum II (Sorted)`, `Subarray Sum Equals K`], confusedWith: [`Subset Sum (NP-complete)`, `Two Pointers (requires sorted array)`], nextTopic: `Three Sum & Hashing` } }, { id: `lib-two-pointers-reverse`, name: `Reverse an Array (Two Pointers)`, category: `Arrays`, difficulty: `Beginner`, shortDesc: `Reverse array in-place using converging left and right pointers`, status: `completed`, learnVisualizationId: `array-two-pointers`, overview: { whatIsIt: `Inverts the order of elements in an array in-place by swapping symmetrical pairs.`, whyNeeded: `Avoids allocating O(n) auxiliary memory by reusing the existing array container.`, whenToUse: `Reversing data buffers, rotating arrays, palindrome checks, and string manipulation.`, prerequisites: [`Two pointers pattern`, `In-place swapping`] }, howItWorks: { steps: [`Set left = 0 and right = n - 1.`, `While left < right:`, `  Swap arr[left] with arr[right].`, `  Increment left by 1 and decrement right by 1.`, `Array is fully reversed in-place.`], observations: [`Takes exactly floor(n / 2) swaps.`], commonMistakes: [`Using left <= right causing unnecessary self-swap at midpoint.`], edgeCases: [`Array of length 0 or 1: no swaps required.`] }, pseudocode: [`function reverse(arr):`, `    left = 0, right = length(arr) - 1`, `    while left < right:`, `        swap(arr[left], arr[right])`, `        left++, right--`], code: { python: `def reverse_array(arr: list[int]) -> None:
    """Reverses array in-place."""
    left, right = 0, len(arr) - 1
    while left < right:
        arr[left], arr[right] = arr[right], arr[left]
        left += 1
        right -= 1

if __name__ == "__main__":
    nums = [1, 2, 3, 4, 5, 6]
    reverse_array(nums)
    print("Reversed:", nums)`, java: `public class Main {
    public static void reverse(int[] arr) {
        int left = 0, right = arr.length - 1;
        while (left < right) {
            int temp = arr[left];
            arr[left] = arr[right];
            arr[right] = temp;
            left++;
            right--;
        }
    }

    public static void main(String[] args) {
        int[] nums = {1, 2, 3, 4, 5, 6};
        reverse(nums);
        System.out.print("Reversed: ");
        for (int n : nums) System.out.print(n + " ");
    }
}` }, example: { input: `[1, 2, 3, 4, 5, 6]`, output: `[6, 5, 4, 3, 2, 1]`, explanation: `Swaps (1,6), (2,5), (3,4) until pointers cross.`, dryRunTable: [{ step: 1, state: `left=0, right=5`, action: `swap 1 and 6`, variables: `[6, 2, 3, 4, 5, 1]` }, { step: 2, state: `left=1, right=4`, action: `swap 2 and 5`, variables: `[6, 5, 3, 4, 2, 1]` }, { step: 3, state: `left=2, right=3`, action: `swap 3 and 4`, variables: `[6, 5, 4, 3, 2, 1]` }] }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `Performs n/2 swaps, in O(1) extra space.` }, related: { similar: [`Rotate Array by K`, `Palindrome String`], confusedWith: [`Out-of-place reverse`], nextTopic: `Sliding Window Technique` } }, { id: `lib-sliding-window`, name: `Sliding Window Technique`, category: `Arrays`, difficulty: `Intermediate`, shortDesc: `Compute rolling subarray statistics in linear O(n) without re-summing`, status: `completed`, learnVisualizationId: `array-sliding-window`, overview: { whatIsIt: `Sliding Window maintains a window range [L, R] over sequential data, shifting boundaries to avoid O(k) recomputation per step.`, whyNeeded: `Reduces nested loops from O(n * k) to linear O(n).`, whenToUse: `Max/min sum subarray of fixed size k, longest substring with k distinct characters.`, prerequisites: [`Arrays`, `Two Pointers`] }, howItWorks: { steps: [`Compute sum of first k elements.`, `Slide window by 1: subtract outgoing element arr[i - k] and add incoming element arr[i].`, `Track maximum rolling sum.`], observations: [`Only 2 operations per slide instead of k additions.`], commonMistakes: [`Off-by-one window boundary indexing.`], edgeCases: [`Array size smaller than k.`] }, pseudocode: [`windowSum = sum(arr[0..k-1])`, `maxSum = windowSum`, `for i from k to n-1:`, `  windowSum += arr[i] - arr[i - k]`, `  maxSum = max(maxSum, windowSum)`], code: { python: `def max_sum_subarray_k(arr: list[int], k: int) -> int:
    if len(arr) < k: return -1
    window_sum = sum(arr[:k])
    max_sum = window_sum
    for i in range(k, len(arr)):
        window_sum += arr[i] - arr[i - k]
        max_sum = max(max_sum, window_sum)
    return max_sum

if __name__ == "__main__":
    nums = [2, 1, 5, 1, 3, 2]
    k = 3
    print("Max sum of window size 3:", max_sum_subarray_k(nums, k))`, java: `public class Main {
    public static int maxSumSubarray(int[] arr, int k) {
        if (arr.length < k) return -1;
        int windowSum = 0;
        for (int i = 0; i < k; i++) windowSum += arr[i];
        int maxSum = windowSum;
        for (int i = k; i < arr.length; i++) {
            windowSum += arr[i] - arr[i - k];
            maxSum = Math.max(maxSum, windowSum);
        }
        return maxSum;
    }

    public static void main(String[] args) {
        int[] nums = {2, 1, 5, 1, 3, 2};
        int k = 3;
        System.out.println("Max sum: " + maxSumSubarray(nums, k));
    }
}` }, example: { input: `arr = [2, 1, 5, 1, 3, 2], k = 3`, output: `9`, explanation: `Subarray [5, 1, 3] yields maximum sum = 9.`, dryRunTable: [{ step: 1, state: `Initial [2,1,5]`, action: `sum = 8`, variables: `max=8` }, { step: 2, state: `Slide to [1,5,1]`, action: `8 - 2 + 1 = 7`, variables: `max=8` }, { step: 3, state: `Slide to [5,1,3]`, action: `7 - 1 + 3 = 9`, variables: `max=9` }, { step: 4, state: `Slide to [1,3,2]`, action: `9 - 5 + 2 = 6`, variables: `max=9` }] }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `Each element enters and exits the window once.` }, related: { similar: [`Prefix Sum`, `Variable Sized Sliding Window`], confusedWith: [`Two Pointers with opposing ends`], nextTopic: `Longest Substring Without Repeating Characters` } }, { id: `lib-boyer-moore`, name: `Majority Element \u2014 Boyer-Moore Voting`, category: `Arrays`, difficulty: `Intermediate`, shortDesc: `Find element appearing > n/2 times in O(n) time and O(1) space`, status: `completed`, learnVisualizationId: `array-boyer-moore`, overview: { whatIsIt: `Boyer-Moore voting algorithm finds the majority element (element occurring strictly more than n/2 times) in linear time using a single counter.`, whyNeeded: `Hash map approach requires O(n) space. Boyer-Moore achieves O(1) space.`, whenToUse: `Election tallies, consensus determination in distributed systems.`, prerequisites: [`Array traversal`, `Majority existence guarantee`] }, howItWorks: { steps: [`Maintain candidate = null and count = 0.`, `For each element x:`, `  If count == 0: candidate = x.`, `  If x == candidate: count += 1.`, `  Else: count -= 1.`, `Candidate is the guaranteed majority element.`], observations: [`Pairs of distinct elements cancel each other out, leaving majority standing.`], commonMistakes: [`Assuming it works when no element appears > n/2 times without verification pass.`], edgeCases: [`Array with all identical elements.`, `Array of size 1.`] }, pseudocode: [`candidate = None, count = 0`, `for num in nums:`, `  if count == 0: candidate = num`, `  count += (1 if num == candidate else -1)`, `return candidate`], code: { python: `def majority_element(nums: list[int]) -> int:
    candidate = None
    count = 0
    for num in nums:
        if count == 0:
            candidate = num
        count += (1 if num == candidate else -1)
    return candidate

if __name__ == "__main__":
    arr = [2, 2, 1, 1, 1, 2, 2]
    print("Majority element:", majority_element(arr))`, java: `public class Main {
    public static int majorityElement(int[] nums) {
        int candidate = nums[0];
        int count = 0;
        for (int num : nums) {
            if (count == 0) candidate = num;
            count += (num == candidate) ? 1 : -1;
        }
        return candidate;
    }

    public static void main(String[] args) {
        int[] arr = {2, 2, 1, 1, 1, 2, 2};
        System.out.println("Majority: " + majorityElement(arr));
    }
}` }, example: { input: `[2, 2, 1, 1, 1, 2, 2]`, output: `2`, explanation: `2 appears 4 times out of 7, which is > 7/2 = 3.5.`, dryRunTable: [{ step: 1, state: `x=2`, action: `cand=2, count=1`, variables: `c=2, cnt=1` }, { step: 2, state: `x=2`, action: `cand=2, count=2`, variables: `c=2, cnt=2` }, { step: 3, state: `x=1`, action: `cand=2, count=1`, variables: `c=2, cnt=1` }, { step: 4, state: `x=1`, action: `cand=2, count=0`, variables: `c=2, cnt=0` }, { step: 5, state: `x=1`, action: `cand=1, count=1`, variables: `c=1, cnt=1` }, { step: 6, state: `x=2`, action: `cand=1, count=0`, variables: `c=1, cnt=0` }, { step: 7, state: `x=2`, action: `cand=2, count=1`, variables: `c=2, cnt=1` }] }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `Single linear scan with two scalar variables.` }, related: { similar: [`Majority Element II (appearing > n/3 times)`], confusedWith: [`Mode of array`], nextTopic: `Bit Manipulation & Missing Number` } }, { id: `lib-array-traversal`, name: `Array Traversal & Inspection`, category: `Arrays`, difficulty: `Beginner`, shortDesc: `Sequential inspection of contiguous memory elements`, status: `completed`, learnVisualizationId: `array-traversal`, overview: { whatIsIt: `Accesses each index from 0 to n-1 sequentially.`, whyNeeded: `The foundation for counting, accumulating, and inspecting elements.`, whenToUse: `Whenever every item in an array must be processed.`, prerequisites: [`0-indexed arrays`] }, howItWorks: { steps: [`Start index at 0.`, `Access arr[i].`, `Increment i until i == n.`], observations: [`Contiguous memory provides cache spatial locality.`], commonMistakes: [`Accessing index out of bounds.`], edgeCases: [`Empty array.`] }, pseudocode: [`for i from 0 to n - 1: visit(arr[i])`], code: { python: `def traverse(arr: list[int]) -> int:
    total = 0
    for x in arr:
        total += x
    return total

if __name__ == "__main__":
    print("Sum:", traverse([10, 20, 30, 40]))`, java: `public class Main {
    public static void main(String[] args) {
        int[] arr = {10, 20, 30, 40};
        int sum = 0;
        for (int x : arr) sum += x;
        System.out.println("Sum: " + sum);
    }
}` }, example: { input: `[10, 20, 30, 40]`, output: `Sum: 100`, explanation: `Visits each item and computes total sum 100.` }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `One step per element.` }, related: { similar: [`Linear Search`], confusedWith: [`Linked List traversal`], nextTopic: `Linear Search` } }, { id: `lib-move-zeroes`, name: `Move Zeroes to End`, category: `Arrays`, difficulty: `Beginner`, shortDesc: `Move all zeroes to the end of the array maintaining relative order`, status: `completed`, learnVisualizationId: `array-move-zeroes`, overview: { whatIsIt: `Shifts all zeros in an array to the end while keeping non-zero elements in their original order.`, whyNeeded: `In-place compaction without allocating extra memory.`, whenToUse: `Sparse array compaction, data cleaning, filtering blank entries.`, prerequisites: [`Two pointers`] }, howItWorks: { steps: [`Pointer insertPos = 0.`, `Iterate through array: if arr[i] != 0, write arr[insertPos++] = arr[i].`, `Fill remaining slots from insertPos to end with 0.`], observations: [`Can be done in one pass by swapping.`], commonMistakes: [`Losing relative order of non-zero numbers.`], edgeCases: [`No zeroes in array.`, `All zeroes in array.`] }, pseudocode: [`insertPos = 0`, `for i from 0 to n - 1: if arr[i] != 0: swap(arr[insertPos++], arr[i])`], code: { python: `def move_zeroes(nums: list[int]) -> None:
    insert_pos = 0
    for i in range(len(nums)):
        if nums[i] != 0:
            nums[insert_pos], nums[i] = nums[i], nums[insert_pos]
            insert_pos += 1

if __name__ == "__main__":
    nums = [0, 1, 0, 3, 12]
    move_zeroes(nums)
    print("Result:", nums)`, java: `public class Main {
    public static void moveZeroes(int[] nums) {
        int insertPos = 0;
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] != 0) {
                int temp = nums[insertPos];
                nums[insertPos] = nums[i];
                nums[i] = temp;
                insertPos++;
            }
        }
    }
    public static void main(String[] args) {
        int[] nums = {0, 1, 0, 3, 12};
        moveZeroes(nums);
        for (int n : nums) System.out.print(n + " ");
    }
}` }, example: { input: `[0, 1, 0, 3, 12]`, output: `[1, 3, 12, 0, 0]`, explanation: `Preserves 1, 3, 12 and shifts zeros to tail.` }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `Single linear scan.` }, related: { similar: [`Remove Duplicates`, `Sort by Parity`], confusedWith: [`Dutch National Flag`], nextTopic: `Sort Array by Parity` } }, { id: `lib-prefix-sum`, name: `Prefix Sum Array`, category: `Arrays`, difficulty: `Beginner`, shortDesc: `Precompute cumulative sums for O(1) range sum queries`, status: `completed`, learnVisualizationId: `array-prefix-sum`, overview: { whatIsIt: `Constructs an array where prefix[i] stores the sum of all elements from index 0 to i.`, whyNeeded: `Answering Q range sum queries in O(1) instead of O(Q * n).`, whenToUse: `Range sum queries, 2D image integral calculations, subarray sum equals K.`, prerequisites: [`Arrays`] }, howItWorks: { steps: [`prefix[0] = arr[0].`, `For i from 1 to n - 1: prefix[i] = prefix[i - 1] + arr[i].`, `Query range [L, R] = prefix[R] - (L > 0 ? prefix[L - 1] : 0).`], observations: [`Subarray sum query takes O(1) time.`], commonMistakes: [`Off-by-one error when L == 0.`], edgeCases: [`L == 0.`] }, pseudocode: [`prefix[i] = prefix[i - 1] + arr[i]`, `query(L, R) = prefix[R] - prefix[L - 1]`], code: { python: `class PrefixSum:
    def __init__(self, arr: list[int]):
        self.pref = [0] * len(arr)
        if arr:
            self.pref[0] = arr[0]
            for i in range(1, len(arr)):
                self.pref[i] = self.pref[i - 1] + arr[i]
    def query(self, L: int, R: int) -> int:
        return self.pref[R] - (self.pref[L - 1] if L > 0 else 0)

if __name__ == "__main__":
    ps = PrefixSum([2, 4, 6, 8, 10])
    print("Range [1, 3] sum:", ps.query(1, 3)) # 4 + 6 + 8 = 18`, java: `public class Main {
    static class PrefixSum {
        int[] pref;
        PrefixSum(int[] arr) {
            pref = new int[arr.length];
            if (arr.length > 0) {
                pref[0] = arr[0];
                for (int i = 1; i < arr.length; i++) pref[i] = pref[i - 1] + arr[i];
            }
        }
        int query(int L, int R) {
            return pref[R] - (L > 0 ? pref[L - 1] : 0);
        }
    }
    public static void main(String[] args) {
        PrefixSum ps = new PrefixSum(new int[]{2, 4, 6, 8, 10});
        System.out.println("Range [1, 3]: " + ps.query(1, 3)); // 18
    }
}` }, example: { input: `arr = [2, 4, 6, 8, 10], query = [1, 3]`, output: `18`, explanation: `prefix = [2, 6, 12, 20, 30]. query(1, 3) = prefix[3] - prefix[0] = 20 - 2 = 18.` }, complexity: { time: `O(n) preprocessing, O(1) per query`, space: `O(n)`, explanation: `Linear space to store prefix sums.` }, related: { similar: [`Difference Array`, `Fenwick Tree`], confusedWith: [`Sliding Window`], nextTopic: `Difference Array` } }], w = [{ id: `lib-string-palindrome`, name: `Palindrome Verification`, category: `Strings`, difficulty: `Beginner`, shortDesc: `Verify if a string reads identically forward and backward using two pointers`, status: `completed`, learnVisualizationId: `string-palindrome`, overview: { whatIsIt: `A palindrome is a word, phrase, or sequence that reads the same backward as forward. The verification compares characters symmetrically from edges to center.`, whyNeeded: `Core string symmetry check used in genome sequencing, text verification, and palindrome decomposition problems.`, whenToUse: `Valid palindrome verification, palindrome partitioning, longest palindromic substring.`, prerequisites: [`Two pointers`, `Character comparison`] }, howItWorks: { steps: [`Set left = 0 and right = length - 1.`, `While left < right:`, `  If s[left] != s[right], return False immediately.`, `  Increment left by 1 and decrement right by 1.`, `If all symmetrical pairs match, return True.`], observations: [`Only needs to check up to the middle of the string (n/2 comparisons).`], commonMistakes: [`Not ignoring casing or non-alphanumeric characters if required by problem variation.`], edgeCases: [`Empty string or 1-character string (trivially palindromes).`] }, pseudocode: [`function isPalindrome(s):`, `    left = 0, right = length(s) - 1`, `    while left < right:`, `        if s[left] != s[right]: return false`, `        left++, right--`, `    return true`], code: { python: `def is_palindrome(s: str) -> bool:
    """Checks if a string is a palindrome."""
    left = 0
    right = len(s) - 1
    while left < right:
        if s[left] != s[right]:
            return False
        left += 1
        right -= 1
    return True

if __name__ == "__main__":
    test_word = "RACECAR"
    print(f"'{test_word}' is palindrome:", is_palindrome(test_word))`, java: `public class Main {
    public static boolean isPalindrome(String s) {
        int left = 0;
        int right = s.length() - 1;
        while (left < right) {
            if (s.charAt(left) != s.charAt(right)) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }

    public static void main(String[] args) {
        String testWord = "RACECAR";
        System.out.println("'" + testWord + "' is palindrome: " + isPalindrome(testWord));
    }
}` }, example: { input: `"RACECAR"`, output: `True`, explanation: `Symmetrical pairs (R, R), (A, A), (C, C) all match around center E.`, dryRunTable: [{ step: 1, state: `left=0(R), right=6(R)`, action: `Match`, variables: `left=1, right=5` }, { step: 2, state: `left=1(A), right=5(A)`, action: `Match`, variables: `left=2, right=4` }, { step: 3, state: `left=2(C), right=4(C)`, action: `Match`, variables: `left=3, right=3 (End)` }] }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `At most n/2 character comparisons in constant auxiliary space.` }, related: { similar: [`Reverse a String`, `Valid Palindrome II (1 deletion)`], confusedWith: [`Anagram (different order allowed)`], nextTopic: `Valid Anagram` } }, { id: `lib-valid-anagram`, name: `Valid Anagram Check`, category: `Strings`, difficulty: `Beginner`, shortDesc: `Determine if two strings contain identical character frequency distributions`, status: `completed`, learnVisualizationId: `string-anagram`, overview: { whatIsIt: `An anagram is a word formed by rearranging the letters of another, using all the original letters exactly once.`, whyNeeded: `Frequency table matching tests character multisets in linear time.`, whenToUse: `Anagram detection, word unscramblers, cryptography cipher verification.`, prerequisites: [`Character frequency counting`] }, howItWorks: { steps: [`If lengths differ, return False immediately.`, `Use an array of size 26 or dictionary to count frequencies.`, `Increment count for chars in string 1; decrement for string 2.`, `If any count is non-zero, return False. Else True.`], observations: [`A 26-element array provides O(1) auxiliary space for English lowercase letters.`], commonMistakes: [`Sorting strings first (takes O(n log n) instead of optimal O(n)).`], edgeCases: [`Strings with unicode characters (use hash map instead of fixed 26 array).`] }, pseudocode: [`if len(s) != len(t): return false`, `freq = array of 26 zeros`, `for char in s: freq[char]++`, `for char in t: freq[char]--`, `return all freq == 0`], code: { python: `def is_anagram(s: str, t: str) -> bool:
    if len(s) != len(t):
        return False
    counts = {}
    for c in s:
        counts[c] = counts.get(c, 0) + 1
    for c in t:
        if c not in counts or counts[c] == 0:
            return False
        counts[c] -= 1
    return True

if __name__ == "__main__":
    s1, s2 = "anagram", "nagaram"
    print(f"'{s1}' & '{s2}' are anagrams:", is_anagram(s1, s2))`, java: `public class Main {
    public static boolean isAnagram(String s, String t) {
        if (s.length() != t.length()) return false;
        int[] freq = new int[26];
        for (char c : s.toCharArray()) freq[c - 'a']++;
        for (char c : t.toCharArray()) {
            if (--freq[c - 'a'] < 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        String s1 = "anagram", s2 = "nagaram";
        System.out.println("Are anagrams: " + isAnagram(s1, s2));
    }
}` }, example: { input: `s = "silent", t = "listen"`, output: `True`, explanation: `Both contain e:1, i:1, l:1, n:1, s:1, t:1.` }, complexity: { time: `O(n)`, space: `O(1) fixed 26 alphabet slots`, explanation: `Two single-pass scans over strings of length n.` }, related: { similar: [`Group Anagrams`, `Find All Anagrams in a String`], confusedWith: [`Isomorphic Strings`], nextTopic: `Group Anagrams using Hash Table` } }, { id: `lib-kmp`, name: `Knuth-Morris-Pratt (KMP) Pattern Matching`, category: `Strings`, difficulty: `Advanced`, shortDesc: `Search substring in O(n + m) time using longest prefix suffix (LPS) array`, status: `completed`, learnVisualizationId: `string-kmp`, overview: { whatIsIt: `KMP searches for occurrences of a pattern within a text by precomputing a Longest Prefix Suffix (LPS) array, ensuring the text pointer never backtracks.`, whyNeeded: `Naive search takes O(n * m) worst case. KMP guarantees linear O(n + m) worst-case time.`, whenToUse: `Bioinformatics DNA sequence matching, text editors, document search engines.`, prerequisites: [`Prefixes and Suffixes`, `Two pointers`] }, howItWorks: { steps: [`Precompute the LPS array of size m for the pattern.`, `LPS[i] stores the length of the longest proper prefix of pattern[0..i] that is also a suffix of pattern[0..i].`, `Scan the text with pointer i and pattern with pointer j.`, `When mismatch occurs after j matches, look up LPS[j - 1] to resume without restarting text index i.`, `When j reaches m, pattern is found at index i - m.`], observations: [`Text pointer i strictly moves forward; only pattern pointer j resets according to LPS.`], commonMistakes: [`Off-by-one errors in LPS computation.`], edgeCases: [`Pattern longer than text.`, `Repeating pattern like "AAAAA" in text "AAAAAAA".`] }, pseudocode: [`lps = computeLPS(pattern)`, `i = 0, j = 0`, `while i < len(text):`, `  if text[i] == pattern[j]: i++, j++`, `  if j == len(pattern): record match; j = lps[j-1]`, `  else if i < n and text[i] != pattern[j]:`, `    if j != 0: j = lps[j-1]`, `    else: i++`], code: { python: `def compute_lps(pattern: str) -> list[int]:
    lps = [0] * len(pattern)
    length = 0
    i = 1
    while i < len(pattern):
        if pattern[i] == pattern[length]:
            length += 1
            lps[i] = length
            i += 1
        else:
            if length != 0:
                length = lps[length - 1]
            else:
                lps[i] = 0
                i += 1
    return lps

def kmp_search(text: str, pattern: str) -> list[int]:
    n, m = len(text), len(pattern)
    if m == 0 or n < m: return []
    lps = compute_lps(pattern)
    matches = []
    i = j = 0
    while i < n:
        if text[i] == pattern[j]:
            i += 1
            j += 1
        if j == m:
            matches.append(i - j)
            j = lps[j - 1]
        elif i < n and text[i] != pattern[j]:
            if j != 0:
                j = lps[j - 1]
            else:
                i += 1
    return matches

if __name__ == "__main__":
    t = "ABABDABACDABABCABAB"
    p = "ABABCABAB"
    res = kmp_search(t, p)
    print(f"Pattern found at indices: {res}")`, java: `import java.util.ArrayList;
import java.util.List;

public class Main {
    private static int[] computeLPS(String pat) {
        int[] lps = new int[pat.length()];
        int len = 0, i = 1;
        while (i < pat.length()) {
            if (pat.charAt(i) == pat.charAt(len)) {
                len++;
                lps[i] = len;
                i++;
            } else {
                if (len != 0) len = lps[len - 1];
                else { lps[i] = 0; i++; }
            }
        }
        return lps;
    }

    public static List<Integer> kmpSearch(String text, String pat) {
        List<Integer> matches = new ArrayList<>();
        int n = text.length(), m = pat.length();
        if (m == 0 || n < m) return matches;
        int[] lps = computeLPS(pat);
        int i = 0, j = 0;
        while (i < n) {
            if (text.charAt(i) == pat.charAt(j)) { i++; j++; }
            if (j == m) {
                matches.add(i - j);
                j = lps[j - 1];
            } else if (i < n && text.charAt(i) != pat.charAt(j)) {
                if (j != 0) j = lps[j - 1];
                else i++;
            }
        }
        return matches;
    }

    public static void main(String[] args) {
        String t = "ABABDABACDABABCABAB";
        String p = "ABABCABAB";
        System.out.println("Pattern indices: " + kmpSearch(t, p));
    }
}` }, example: { input: `Text = "ABABDABACDABABCABAB", Pattern = "ABABCABAB"`, output: `Index 10`, explanation: `LPS avoids re-checking prefix "AB" after mismatch, completing search in O(n + m) time.` }, complexity: { time: `O(n + m)`, space: `O(m) for LPS array`, explanation: `O(m) to build LPS, O(n) to traverse text without backtracking.` }, related: { similar: [`Rabin-Karp Algorithm`, `Boyer-Moore String Search`, `Z-Algorithm`], confusedWith: [`Naive Pattern Search (O(n*m))`], nextTopic: `Trie Data Structure` } }, { id: `lib-longest-substring-no-repeat`, name: `Longest Substring Without Repeating Characters`, category: `Strings`, difficulty: `Intermediate`, shortDesc: `Find maximum length of substring containing distinct characters using sliding window`, status: `completed`, learnVisualizationId: `string-longest-unique`, overview: { whatIsIt: `Finds the length of the longest contiguous block of characters where no character appears more than once.`, whyNeeded: `Key interview question illustrating variable-sized sliding window with hash map last-seen tracking.`, whenToUse: `Data compression tokenization, packet framing, unique character intervals.`, prerequisites: [`Sliding Window`, `Hash Map`] }, howItWorks: { steps: [`Maintain left pointer and map of char -> last seen index.`, `Iterate right pointer from 0 to n - 1.`, `If char s[right] was seen at or after left, move left = map[s[right]] + 1.`, `Update map[s[right]] = right.`, `Update max_len = max(max_len, right - left + 1).`], observations: [`Jumping left directly to map[char] + 1 skips redundant inner loops.`], commonMistakes: [`Not checking whether the duplicate index is >= current left pointer.`], edgeCases: [`All identical characters ("bbbbb" -> 1).`, `Empty string -> 0.`] }, pseudocode: [`lastSeen = {}, left = 0, maxLen = 0`, `for right from 0 to len(s) - 1:`, `  if s[right] in lastSeen and lastSeen[s[right]] >= left:`, `    left = lastSeen[s[right]] + 1`, `  lastSeen[s[right]] = right`, `  maxLen = max(maxLen, right - left + 1)`, `return maxLen`], code: { python: `def length_of_longest_substring(s: str) -> int:
    last_seen = {}
    left = 0
    max_len = 0
    for right, c in enumerate(s):
        if c in last_seen and last_seen[c] >= left:
            left = last_seen[c] + 1
        last_seen[c] = right
        max_len = max(max_len, right - left + 1)
    return max_len

if __name__ == "__main__":
    text = "abcabcbb"
    print("Longest non-repeating substring length:", length_of_longest_substring(text)) # 3 ("abc")`, java: `import java.util.HashMap;
import java.util.Map;

public class Main {
    public static int lengthOfLongestSubstring(String s) {
        Map<Character, Integer> lastSeen = new HashMap<>();
        int left = 0, maxLen = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            if (lastSeen.containsKey(c) && lastSeen.get(c) >= left) {
                left = lastSeen.get(c) + 1;
            }
            lastSeen.put(c, right);
            maxLen = Math.max(maxLen, right - left + 1);
        }
        return maxLen;
    }

    public static void main(String[] args) {
        String s = "abcabcbb";
        System.out.println("Length: " + lengthOfLongestSubstring(s)); // 3
    }
}` }, example: { input: `"abcabcbb"`, output: `3`, explanation: `The answer is "abc", with the length of 3.` }, complexity: { time: `O(n)`, space: `O(min(m, n)) where m is charset size`, explanation: `Right pointer traverses text once; left pointer only moves forward.` }, related: { similar: [`Minimum Window Substring`, `Longest Substring with At Most K Distinct Characters`], confusedWith: [`Longest Palindromic Substring`], nextTopic: `Sliding Window Substrings` } }], T = [{ id: `lib-bubble-sort`, name: `Bubble Sort`, category: `Sorting`, difficulty: `Beginner`, shortDesc: `Repeatedly step through the list, compare adjacent pairs, and swap them if in wrong order`, status: `completed`, learnVisualizationId: `array-bubble-sort`, overview: { whatIsIt: `Bubble Sort is a simple comparison-based sorting algorithm where smaller elements bubble up to the beginning or larger elements sink to the end through adjacent swaps.`, whyNeeded: `Ideal conceptual algorithm for teaching stability, invariant analysis, and algorithm efficiency.`, whenToUse: `Small datasets or nearly sorted arrays where an early-exit optimization achieves O(n) performance.`, prerequisites: [`Arrays`, `Nested loops`, `Swapping`] }, howItWorks: { steps: [`Iterate through array from i = 0 to n - 1.`, `Inner loop compares arr[j] with arr[j + 1] from j = 0 to n - i - 2.`, `If arr[j] > arr[j + 1], swap them.`, `Track whether any swap occurred; if not, array is already sorted, break early.`], observations: [`After pass i, the i-th largest element is guaranteed to be settled at the end of the array.`, `It is a stable sort: identical elements maintain their relative order.`], commonMistakes: [`Forgetting the swapped flag, causing the algorithm to always run O(n^2) even on sorted input.`], edgeCases: [`Already sorted array (completes in 1 pass, O(n)).`, `Reverse sorted array (worst case O(n^2)).`] }, pseudocode: [`for i from 0 to n - 1:`, `  swapped = false`, `  for j from 0 to n - i - 2:`, `    if arr[j] > arr[j + 1]:`, `      swap(arr[j], arr[j + 1]); swapped = true`, `  if not swapped: break`], code: { python: `def bubble_sort(arr: list[int]) -> list[int]:
    n = len(arr)
    for i in range(n):
        swapped = False
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break
    return arr

if __name__ == "__main__":
    nums = [64, 34, 25, 12, 22, 11, 90]
    print("Original:", nums)
    bubble_sort(nums)
    print("Sorted:  ", nums)`, java: `public class Main {
    public static void bubbleSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++) {
            boolean swapped = false;
            for (int j = 0; j < n - i - 1; j++) {
                if (arr[j] > arr[j + 1]) {
                    int temp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = temp;
                    swapped = true;
                }
            }
            if (!swapped) break;
        }
    }

    public static void main(String[] args) {
        int[] nums = {64, 34, 25, 12, 22, 11, 90};
        bubbleSort(nums);
        System.out.print("Sorted: ");
        for (int x : nums) System.out.print(x + " ");
    }
}` }, example: { input: `[64, 34, 25, 12, 22, 11, 90]`, output: `[11, 12, 22, 25, 34, 64, 90]`, explanation: `90 sinks to end in pass 1, 64 in pass 2, until fully sorted.`, dryRunTable: [{ step: 1, state: `Pass 1`, action: `Sinks 90 to index 6`, variables: `[34, 25, 12, 22, 11, 64, 90]` }, { step: 2, state: `Pass 2`, action: `Sinks 64 to index 5`, variables: `[25, 12, 22, 11, 34, 64, 90]` }, { step: 3, state: `Pass 3`, action: `Sinks 34 to index 4`, variables: `[12, 22, 11, 25, 34, 64, 90]` }] }, complexity: { time: `O(n^2)`, space: `O(1)`, bestCase: `O(n) when array is already sorted`, averageCase: `O(n^2)`, worstCase: `O(n^2) when array is reverse sorted`, explanation: `n*(n-1)/2 comparisons in worst/average cases; single pass with early exit in best case.` }, related: { similar: [`Selection Sort`, `Insertion Sort`, `Cocktail Shaker Sort`], confusedWith: [`Selection Sort (selects min per pass)`], nextTopic: `Selection Sort` } }, { id: `lib-merge-sort`, name: `Merge Sort`, category: `Sorting`, difficulty: `Intermediate`, shortDesc: `Divide-and-conquer stable sorting algorithm with guaranteed O(n log n) worst case`, status: `completed`, learnVisualizationId: `array-merge-sort`, overview: { whatIsIt: `Merge Sort divides the unsorted list into n sublists until each has 1 element, then repeatedly merges sublists to produce new sorted sublists until complete.`, whyNeeded: `Guarantees O(n log n) runtime in ALL cases (best, average, worst) while preserving relative ordering of duplicates (stable).`, whenToUse: `Sorting linked lists, external sorting of massive disk-bound files, systems requiring guaranteed predictability.`, prerequisites: [`Recursion`, `Divide and Conquer`, `Two-way merge`] }, howItWorks: { steps: [`Base case: If length <= 1, array is already sorted.`, `Find mid = length // 2.`, `Recursively sort left half: mergeSort(arr[0..mid]).`, `Recursively sort right half: mergeSort(arr[mid..end]).`, `Merge the two sorted halves into a single sorted array.`], observations: [`Recursion tree has depth log2(n). At each level, merging takes total O(n) work.`, `Requires O(n) temporary auxiliary memory during merge.`], commonMistakes: [`Forgetting base case in recursion.`, `Incorrect merge index pointer boundary checks.`], edgeCases: [`Array of size 0 or 1.`] }, pseudocode: [`function mergeSort(arr):`, `    if len(arr) <= 1: return arr`, `    mid = len(arr) // 2`, `    left = mergeSort(arr[:mid])`, `    right = mergeSort(arr[mid:])`, `    return merge(left, right)`], code: { python: `def merge_sort(arr: list[int]) -> list[int]:
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    
    # Merge step
    merged = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged

if __name__ == "__main__":
    nums = [38, 27, 43, 3, 9, 82, 10]
    sorted_nums = merge_sort(nums)
    print("Sorted:", sorted_nums)`, java: `public class Main {
    public static void mergeSort(int[] arr, int l, int r) {
        if (l < r) {
            int m = l + (r - l) / 2;
            mergeSort(arr, l, m);
            mergeSort(arr, m + 1, r);
            merge(arr, l, m, r);
        }
    }

    private static void merge(int[] arr, int l, int m, int r) {
        int n1 = m - l + 1, n2 = r - m;
        int[] L = new int[n1], R = new int[n2];
        for (int i = 0; i < n1; ++i) L[i] = arr[l + i];
        for (int j = 0; j < n2; ++j) R[j] = arr[m + 1 + j];

        int i = 0, j = 0, k = l;
        while (i < n1 && j < n2) {
            if (L[i] <= R[j]) arr[k++] = L[i++];
            else arr[k++] = R[j++];
        }
        while (i < n1) arr[k++] = L[i++];
        while (j < n2) arr[k++] = R[j++];
    }

    public static void main(String[] args) {
        int[] nums = {38, 27, 43, 3, 9, 82, 10};
        mergeSort(nums, 0, nums.length - 1);
        System.out.print("Sorted: ");
        for (int x : nums) System.out.print(x + " ");
    }
}` }, example: { input: `[38, 27, 43, 3, 9, 82, 10]`, output: `[3, 9, 10, 27, 38, 43, 82]`, explanation: `Splits down to singletons [38], [27], [43]... and merges in sorted order.` }, complexity: { time: `O(n log n)`, space: `O(n)`, bestCase: `O(n log n)`, averageCase: `O(n log n)`, worstCase: `O(n log n)`, explanation: `log2(n) levels of division, each level performs n comparisons during merge.` }, related: { similar: [`Quick Sort`, `TimSort`, `External Merge Sort`], confusedWith: [`Quick Sort (in-place, partition-based, not stable)`], nextTopic: `Quick Sort` } }, { id: `lib-quick-sort`, name: `Quick Sort`, category: `Sorting`, difficulty: `Intermediate`, shortDesc: `Divide-and-conquer partition algorithm with high cache efficiency and O(n log n) average time`, status: `completed`, learnVisualizationId: `array-quick-sort`, overview: { whatIsIt: `Quick Sort selects a "pivot" element and partitions array into values less than pivot and values greater than pivot, recursively sorting partitions.`, whyNeeded: `Usually faster in practice than Merge Sort due to in-place cache locality and low constant factors.`, whenToUse: `General-purpose in-memory sorting where stability is not required.`, prerequisites: [`Partitioning (Lomuto or Hoare)`, `Recursion`] }, howItWorks: { steps: [`Pick a pivot element (e.g. last element, random, or median of three).`, `Partition array: place pivot in its correct sorted position; all elements <= pivot go left; all > pivot go right.`, `Recursively call quickSort on left subarray.`, `Recursively call quickSort on right subarray.`], observations: [`Hoare partition scheme does fewer swaps on average than Lomuto.`, `Choosing a random pivot prevents O(n^2) degradation on sorted data.`], commonMistakes: [`Stack overflow on sorted input when always picking first or last element as pivot.`], edgeCases: [`Array with all identical elements.`] }, pseudocode: [`function quickSort(arr, low, high):`, `    if low < high:`, `        p = partition(arr, low, high)`, `        quickSort(arr, low, p - 1)`, `        quickSort(arr, p + 1, high)`], code: { python: `def partition(arr, low, high):
    pivot = arr[high]
    i = low - 1
    for j in range(low, high):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i + 1], arr[high] = arr[high], arr[i + 1]
    return i + 1

def quick_sort(arr, low, high):
    if low < high:
        pi = partition(arr, low, high)
        quick_sort(arr, low, pi - 1)
        quick_sort(arr, pi + 1, high)

if __name__ == "__main__":
    nums = [10, 7, 8, 9, 1, 5]
    quick_sort(nums, 0, len(nums) - 1)
    print("Sorted:", nums)`, java: `public class Main {
    public static int partition(int[] arr, int low, int high) {
        int pivot = arr[high];
        int i = low - 1;
        for (int j = low; j < high; j++) {
            if (arr[j] <= pivot) {
                i++;
                int temp = arr[i]; arr[i] = arr[j]; arr[j] = temp;
            }
        }
        int temp = arr[i + 1]; arr[i + 1] = arr[high]; arr[high] = temp;
        return i + 1;
    }

    public static void quickSort(int[] arr, int low, int high) {
        if (low < high) {
            int pi = partition(arr, low, high);
            quickSort(arr, low, pi - 1);
            quickSort(arr, pi + 1, high);
        }
    }

    public static void main(String[] args) {
        int[] nums = {10, 7, 8, 9, 1, 5};
        quickSort(nums, 0, nums.length - 1);
        System.out.print("Sorted: ");
        for (int x : nums) System.out.print(x + " ");
    }
}` }, example: { input: `[10, 7, 8, 9, 1, 5]`, output: `[1, 5, 7, 8, 9, 10]`, explanation: `Pivot 5 partitions into [1] and [10, 7, 8, 9], recursively sorted.` }, complexity: { time: `O(n log n) average, O(n^2) worst case`, space: `O(log n) call stack`, bestCase: `O(n log n) when pivot splits evenly`, averageCase: `O(n log n)`, worstCase: `O(n^2) when pivot is always min or max`, explanation: `Average recursion depth log n with n work per level; worst case depth n.` }, related: { similar: [`Quickselect (O(n) kth element)`, `IntroSort`], confusedWith: [`Merge Sort (O(n) memory, stable)`], nextTopic: `Heap Sort` } }, { id: `lib-heap-sort`, name: `Heap Sort`, category: `Sorting`, difficulty: `Intermediate`, shortDesc: `In-place comparison sort using a Binary Heap structure in guaranteed O(n log n) time`, status: `completed`, learnVisualizationId: `heap-sort`, overview: { whatIsIt: `Heap Sort builds a Max-Heap from the array in O(n), then repeatedly swaps root (max element) to the end and sifts down.`, whyNeeded: `Combines the O(n log n) worst-case guarantee of Merge Sort with the O(1) in-place space advantage of Quick Sort.`, whenToUse: `Embedded systems with strict memory bounds where worst-case O(n log n) is required.`, prerequisites: [`Binary Heap`, `Heapify down`] }, howItWorks: { steps: [`Build Max-Heap from input array: sift down from n/2 - 1 to 0 in O(n) time.`, `Repeat from i = n - 1 down to 1:`, `  Swap arr[0] (current max) with arr[i].`, `  Call heapify on reduced heap of size i to restore heap invariant at root.`, `Array is sorted in ascending order.`], observations: [`Not stable: swapping leaves can alter relative order of equal keys.`], commonMistakes: [`Building heap via n insertions (takes O(n log n) instead of bottom-up O(n)).`], edgeCases: [`Array with all identical elements.`] }, pseudocode: [`buildMaxHeap(arr)`, `for i from n - 1 down to 1:`, `  swap(arr[0], arr[i])`, `  heapify(arr, size = i, root = 0)`], code: { python: `def heapify(arr, n, i):
    largest = i
    left = 2 * i + 1
    right = 2 * i + 2
    if left < n and arr[left] > arr[largest]: largest = left
    if right < n and arr[right] > arr[largest]: largest = right
    if largest != i:
        arr[i], arr[largest] = arr[largest], arr[i]
        heapify(arr, n, largest)

def heap_sort(arr):
    n = len(arr)
    # Build max heap
    for i in range(n // 2 - 1, -1, -1):
        heapify(arr, n, i)
    # Extract elements
    for i in range(n - 1, 0, -1):
        arr[0], arr[i] = arr[i], arr[0]
        heapify(arr, i, 0)

if __name__ == "__main__":
    nums = [12, 11, 13, 5, 6, 7]
    heap_sort(nums)
    print("Sorted:", nums)`, java: `public class Main {
    static void heapify(int[] arr, int n, int i) {
        int largest = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < n && arr[l] > arr[largest]) largest = l;
        if (r < n && arr[r] > arr[largest]) largest = r;
        if (largest != i) {
            int swap = arr[i]; arr[i] = arr[largest]; arr[largest] = swap;
            heapify(arr, n, largest);
        }
    }
    public static void heapSort(int[] arr) {
        int n = arr.length;
        for (int i = n / 2 - 1; i >= 0; i--) heapify(arr, n, i);
        for (int i = n - 1; i > 0; i--) {
            int temp = arr[0]; arr[0] = arr[i]; arr[i] = temp;
            heapify(arr, i, 0);
        }
    }
    public static void main(String[] args) {
        int[] nums = {12, 11, 13, 5, 6, 7};
        heapSort(nums);
        System.out.print("Sorted: ");
        for (int x : nums) System.out.print(x + " ");
    }
}` }, example: { input: `[12, 11, 13, 5, 6, 7]`, output: `[5, 6, 7, 11, 12, 13]`, explanation: `Max-Heap [13, 11, 12, 5, 6, 7] repeatedly extracts root to end.` }, complexity: { time: `O(n log n)`, space: `O(1)`, bestCase: `O(n log n)`, averageCase: `O(n log n)`, worstCase: `O(n log n)`, explanation: `Build heap takes O(n); n-1 extractions each take O(log n).` }, related: { similar: [`Selection Sort`, `PriorityQueue`], confusedWith: [`Tree Sort (O(n) auxiliary memory)`], nextTopic: `Counting Sort` } }, { id: `lib-counting-sort`, name: `Counting Sort`, category: `Sorting`, difficulty: `Intermediate`, shortDesc: `Non-comparison integer sorting algorithm running in O(n + k) linear time`, status: `completed`, learnVisualizationId: `array-counting-sort`, overview: { whatIsIt: `Counting Sort tallies the occurrences of each distinct integer value in a count array, then computes cumulative positions to place elements in sorted order.`, whyNeeded: `Breaches the theoretical O(n log n) comparison barrier by utilizing direct key indexing.`, whenToUse: `When keys are integers spanning a known, relatively small range k (e.g. grades 0..100, ages 0..120).`, prerequisites: [`Direct index mapping`, `Cumulative prefix sums`] }, howItWorks: { steps: [`Find minimum and maximum element in array to determine range k.`, `Create count array of size k initialized to 0.`, `Iterate through array and increment count[num - min].`, `Calculate prefix sums of count array to determine final output indices.`, `Iterate backwards from n - 1 to 0 and place elements into output array (ensuring stability).`], observations: [`Stable when iterating backwards through original array.`], commonMistakes: [`Using it when range k is massive (e.g. k = 10^9), causing Memory Limit Exceeded.`], edgeCases: [`Array containing negative numbers (offset by min element).`] }, pseudocode: [`count = array of size (max - min + 1) with zeros`, `for x in arr: count[x - min]++`, `for i from 1 to len(count)-1: count[i] += count[i-1]`, `for i from n-1 down to 0: output[--count[arr[i]-min]] = arr[i]`], code: { python: `def counting_sort(arr: list[int]) -> list[int]:
    if not arr: return []
    min_val, max_val = min(arr), max(arr)
    k = max_val - min_val + 1
    count = [0] * k
    output = [0] * len(arr)
    
    for x in arr:
        count[x - min_val] += 1
    for i in range(1, k):
        count[i] += count[i - 1]
    for x in reversed(arr):
        output[count[x - min_val] - 1] = x
        count[x - min_val] -= 1
    return output

if __name__ == "__main__":
    nums = [4, 2, 2, 8, 3, 3, 1]
    print("Sorted:", counting_sort(nums))`, java: `public class Main {
    public static int[] countingSort(int[] arr) {
        if (arr.length == 0) return arr;
        int min = arr[0], max = arr[0];
        for (int x : arr) { if (x < min) min = x; if (x > max) max = x; }
        int k = max - min + 1;
        int[] count = new int[k];
        int[] output = new int[arr.length];

        for (int x : arr) count[x - min]++;
        for (int i = 1; i < k; i++) count[i] += count[i - 1];
        for (int i = arr.length - 1; i >= 0; i--) {
            output[count[arr[i] - min] - 1] = arr[i];
            count[arr[i] - min]--;
        }
        return output;
    }
    public static void main(String[] args) {
        int[] nums = {4, 2, 2, 8, 3, 3, 1};
        int[] res = countingSort(nums);
        System.out.print("Sorted: ");
        for (int x : res) System.out.print(x + " ");
    }
}` }, example: { input: `[4, 2, 2, 8, 3, 3, 1]`, output: `[1, 2, 2, 3, 3, 4, 8]`, explanation: `Count frequencies: 1:1, 2:2, 3:2, 4:1, 8:1; reconstructs sorted order.` }, complexity: { time: `O(n + k)`, space: `O(n + k)`, explanation: `n to scan array, k to compute prefix counts.` }, related: { similar: [`Radix Sort`, `Bucket Sort`], confusedWith: [`Bucket Sort (handles floating point numbers)`], nextTopic: `Radix Sort` } }], E = [{ id: `lib-reverse-linked-list`, name: `Reverse a Linked List`, category: `Linked Lists`, difficulty: `Beginner`, shortDesc: `Invert pointer directions of a singly linked list in linear O(n) time and O(1) space`, status: `completed`, learnVisualizationId: `singly-ll-reverse`, overview: { whatIsIt: `Reverses the next pointers of every node in a singly linked list so the tail becomes the new head and the original head points to null.`, whyNeeded: `Fundamental pointer manipulation building block for palindrome lists, add two numbers, and reorder list problems.`, whenToUse: `Reversing lists, reversing subsegments from index L to R, implementing undo histories.`, prerequisites: [`ListNode structure`, `Three-pointer technique (prev, curr, next)`] }, howItWorks: { steps: [`Initialize prev = null and curr = head.`, `While curr is not null:`, `  Save next_node = curr.next.`, `  Reverse link: curr.next = prev.`, `  Advance prev = curr.`, `  Advance curr = next_node.`, `Return prev as the new head.`], observations: [`Every node is visited once and its single next pointer is reversed in-place.`], commonMistakes: [`Overwriting curr.next before storing reference to the original next node, severing the rest of the list.`], edgeCases: [`Empty list (head is null) -> returns null.`, `Single-node list -> returns head.`] }, pseudocode: [`prev = null, curr = head`, `while curr != null:`, `  next = curr.next`, `  curr.next = prev`, `  prev = curr`, `  curr = next`, `return prev`], code: { python: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def reverse_list(head: ListNode | None) -> ListNode | None:
    prev = None
    curr = head
    while curr:
        next_node = curr.next
        curr.next = prev
        prev = curr
        curr = next_node
    return prev

if __name__ == "__main__":
    # Create 1 -> 2 -> 3 -> 4 -> 5 -> None
    head = ListNode(1, ListNode(2, ListNode(3, ListNode(4, ListNode(5)))))
    new_head = reverse_list(head)
    
    # Print reversed
    curr = new_head
    out = []
    while curr:
        out.append(str(curr.val))
        curr = curr.next
    print("Reversed:", " -> ".join(out))`, java: `public class Main {
    static class ListNode {
        int val;
        ListNode next;
        ListNode(int val) { this.val = val; }
        ListNode(int val, ListNode next) { this.val = val; this.next = next; }
    }

    public static ListNode reverseList(ListNode head) {
        ListNode prev = null;
        ListNode curr = head;
        while (curr != null) {
            ListNode nextNode = curr.next;
            curr.next = prev;
            prev = curr;
            curr = nextNode;
        }
        return prev;
    }

    public static void main(String[] args) {
        ListNode head = new ListNode(1, new ListNode(2, new ListNode(3, new ListNode(4))));
        ListNode rev = reverseList(head);
        System.out.print("Reversed: ");
        while (rev != null) {
            System.out.print(rev.val + (rev.next != null ? " -> " : ""));
            rev = rev.next;
        }
        System.out.println();
    }
}` }, example: { input: `1 -> 2 -> 3 -> 4 -> 5 -> null`, output: `5 -> 4 -> 3 -> 2 -> 1 -> null`, explanation: `Iteratively points each node backwards to its predecessor.`, dryRunTable: [{ step: 1, state: `curr=1`, action: `1.next = null`, variables: `prev=1, curr=2` }, { step: 2, state: `curr=2`, action: `2.next = 1`, variables: `prev=2, curr=3` }, { step: 3, state: `curr=3`, action: `3.next = 2`, variables: `prev=3, curr=4` }, { step: 4, state: `curr=4`, action: `4.next = 3`, variables: `prev=4, curr=null` }] }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `Traverses n nodes exactly once with 3 pointer variables.` }, related: { similar: [`Reverse Linked List II (between L and R)`, `Reverse Nodes in k-Group`], confusedWith: [`Array reverse (arrays use random index swaps)`], nextTopic: `Detect Cycle (Floyd's Algorithm)` } }, { id: `lib-detect-cycle-floyd`, name: `Detect Cycle \u2014 Floyd's Algorithm`, category: `Linked Lists`, difficulty: `Intermediate`, shortDesc: `Determine if a linked list contains a cycle using Tortoise and Hare pointers`, status: `completed`, learnVisualizationId: `singly-ll-cycle-detection`, overview: { whatIsIt: `Floyd's Cycle-Finding Algorithm uses two pointers moving at different speeds (slow moves 1 step, fast moves 2 steps). If there is a cycle, the fast pointer will eventually catch up and meet the slow pointer.`, whyNeeded: `Detecting infinite loops without using a hash set, which saves O(n) memory.`, whenToUse: `Graph/List cycle detection, finding duplicate number in read-only array, PRNG periodicity tests.`, prerequisites: [`Two pointers`, `Modular arithmetic of cycles`] }, howItWorks: { steps: [`Initialize slow = head and fast = head.`, `While fast is not null and fast.next is not null:`, `  Advance slow by 1 step: slow = slow.next.`, `  Advance fast by 2 steps: fast = fast.next.next.`, `  If slow == fast: return True (cycle detected).`, `If fast reaches null: return False (no cycle).`], observations: [`Each iteration, relative distance between fast and slow decreases by 1 in the loop, guaranteeing a collision within the cycle length.`], commonMistakes: [`Checking fast.next.next without verifying fast.next != null, throwing NullPointerException.`], edgeCases: [`List with 0 or 1 node without cycle.`] }, pseudocode: [`slow = head, fast = head`, `while fast != null and fast.next != null:`, `  slow = slow.next`, `  fast = fast.next.next`, `  if slow == fast: return true`, `return false`], code: { python: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def has_cycle(head: ListNode | None) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow == fast:
            return True
    return False

if __name__ == "__main__":
    n1 = ListNode(3)
    n2 = ListNode(2)
    n3 = ListNode(0)
    n4 = ListNode(-4)
    n1.next = n2
    n2.next = n3
    n3.next = n4
    n4.next = n2 # Cycle back to n2
    print("Has cycle:", has_cycle(n1))`, java: `public class Main {
    static class ListNode {
        int val;
        ListNode next;
        ListNode(int val) { this.val = val; }
    }

    public static boolean hasCycle(ListNode head) {
        ListNode slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) return true;
        }
        return false;
    }

    public static void main(String[] args) {
        ListNode n1 = new ListNode(3);
        ListNode n2 = new ListNode(2);
        ListNode n3 = new ListNode(0);
        ListNode n4 = new ListNode(-4);
        n1.next = n2; n2.next = n3; n3.next = n4; n4.next = n2; // loop
        System.out.println("Has cycle: " + hasCycle(n1));
    }
}` }, example: { input: `3 -> 2 -> 0 -> -4 -> loops back to 2`, output: `True`, explanation: `Slow moves [3, 2, 0, -4]; fast moves [3, 0, 2, -4] and they collide at node -4.` }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `Linear time: fast catches slow within cycle length C <= n.` }, related: { similar: [`Find Cycle Start Node (Floyd II)`, `Find Middle of Linked List`], confusedWith: [`Hash Set cycle detection (takes O(n) space)`], nextTopic: `Find Middle Node` } }, { id: `lib-middle-node`, name: `Find Middle of Linked List`, category: `Linked Lists`, difficulty: `Beginner`, shortDesc: `Find midpoint in a single pass using Fast & Slow pointers`, status: `completed`, learnVisualizationId: `singly-ll-middle`, overview: { whatIsIt: `Finds the middle node of a linked list in a single pass by advancing fast pointer twice as fast as slow pointer.`, whyNeeded: `Crucial for splitting linked lists in Merge Sort without counting length first.`, whenToUse: `Linked List Merge Sort, Palindrome Linked List check.`, prerequisites: [`Two pointers`] }, howItWorks: { steps: [`Set slow = head and fast = head.`, `While fast != null and fast.next != null:`, `  slow = slow.next`, `  fast = fast.next.next`, `When fast reaches end, slow is at the middle node.`], observations: [`For even length (e.g. 6 nodes), slow lands on second middle (node 4).`], commonMistakes: [`Forgetting null checks for fast and fast.next.`], edgeCases: [`List of size 1 (returns head directly).`] }, pseudocode: [`slow = head, fast = head`, `while fast != null and fast.next != null:`, `  slow = slow.next`, `  fast = fast.next.next`, `return slow`], code: { python: `def find_middle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow`, java: `public class Main {
    public static ListNode findMiddle(ListNode head) {
        ListNode slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
        }
        return slow;
    }
}` }, example: { input: `10 -> 20 -> 30 -> 40 -> 50 -> null`, output: `Node 30`, explanation: `When fast reaches 50, slow is at 30.` }, complexity: { time: `O(n)`, space: `O(1)`, explanation: `Traverses n/2 nodes with slow pointer.` }, related: { similar: [`Merge Sort on Linked List`], confusedWith: [`Length calculation pass`], nextTopic: `Merge Two Sorted Lists` } }], D = [{ id: `lib-valid-parentheses`, name: `Valid Parentheses`, category: `Stack and Queue`, difficulty: `Beginner`, shortDesc: `Verify balanced brackets and correct nesting using a LIFO Stack`, status: `completed`, learnVisualizationId: `stack-valid-parentheses`, overview: { whatIsIt: `Determines if an input string of brackets '()', '[]', '{}' has every opening bracket closed by the same type in the correct order.`, whyNeeded: `Syntax verification in compilers, IDE code linters, JSON/XML parsers, and mathematical expression evaluation.`, whenToUse: `Compiler parser design, HTML tag balancing, equation checking.`, prerequisites: [`Stack data structure (LIFO)`] }, howItWorks: { steps: [`Initialize an empty stack.`, `Define a map of closing bracket -> expected opening bracket.`, `For each character in the string:`, `  If opening bracket: push onto stack.`, `  If closing bracket:`, `    If stack is empty: return False.`, `    Pop top element. If top != expected opening bracket: return False.`, `After loop, return True if stack is empty, else False.`], observations: [`The most recently opened bracket must be the first closed (LIFO property).`], commonMistakes: [`Returning True without checking if stack is empty (fails on "(()").`], edgeCases: [`Single character like "(" or ")".`, `Odd string length (immediately invalid).`] }, pseudocode: [`stack = []`, `for c in s:`, `  if c is opening: stack.push(c)`, `  else: if stack.isEmpty() or stack.pop() != match(c): return false`, `return stack.isEmpty()`], code: { python: `def is_valid_parentheses(s: str) -> bool:
    stack = []
    mapping = {')': '(', '}': '{', ']': '['}
    
    for c in s:
        if c in mapping:
            top = stack.pop() if stack else '#'
            if mapping[c] != top:
                return False
        else:
            stack.append(c)
            
    return len(stack) == 0

if __name__ == "__main__":
    test_str = "{[()]}"
    print(f"'{test_str}' is valid:", is_valid_parentheses(test_str))`, java: `import java.util.Stack;

public class Main {
    public static boolean isValid(String s) {
        Stack<Character> stack = new Stack<>();
        for (char c : s.toCharArray()) {
            if (c == '(') stack.push(')');
            else if (c == '{') stack.push('}');
            else if (c == '[') stack.push(']');
            else {
                if (stack.isEmpty() || stack.pop() != c) return false;
            }
        }
        return stack.isEmpty();
    }

    public static void main(String[] args) {
        String test = "{[()]}";
        System.out.println("Valid: " + isValid(test));
    }
}` }, example: { input: `"({[]})"`, output: `True`, explanation: `All brackets are matched and closed in the correct reverse order of their opening.`, dryRunTable: [{ step: 1, state: `c='('`, action: `Push '('`, variables: `stack=['(']` }, { step: 2, state: `c='{'`, action: `Push '{'`, variables: `stack=['(', '{']` }, { step: 3, state: `c='['`, action: `Push '['`, variables: `stack=['(', '{', '[']` }, { step: 4, state: `c=']'`, action: `Pop '[' -> match!`, variables: `stack=['(', '{']` }, { step: 5, state: `c='}'`, action: `Pop '{' -> match!`, variables: `stack=['(']` }, { step: 6, state: `c=')'`, action: `Pop '(' -> match!`, variables: `stack=[] (Valid)` }] }, complexity: { time: `O(n)`, space: `O(n)`, explanation: `Scans string of size n once; stack stores at most n characters.` }, related: { similar: [`Generate Parentheses`, `Longest Valid Parentheses`, `Minimum Add to Make Parentheses Valid`], confusedWith: [`Palindromic brackets (parentheses match type, not symmetric character value)`], nextTopic: `Next Greater Element (Monotonic Stack)` } }, { id: `lib-next-greater-element`, name: `Next Greater Element (Monotonic Stack)`, category: `Stack and Queue`, difficulty: `Intermediate`, shortDesc: `Find the first greater element to the right for each element in linear O(n) time`, status: `completed`, learnVisualizationId: `stack-next-greater`, overview: { whatIsIt: `Finds the next greater element to the right for every index in an array using a monotonic decreasing stack.`, whyNeeded: `Brute-force nested loops take O(n^2). Monotonic stack inspects each element at most twice, running in linear O(n).`, whenToUse: `Stock span problem, largest rectangle in histogram, trapping rain water, daily temperatures.`, prerequisites: [`Stack data structure`, `Monotonic invariant`] }, howItWorks: { steps: [`Initialize output array with -1 and empty stack.`, `Iterate from index n - 1 down to 0 (or left to right).`, `While stack is not empty and stack.top <= arr[i]: pop element (smaller elements cannot be next greater for any element to the left).`, `If stack is not empty: output[i] = stack.top.`, `Push arr[i] onto stack.`], observations: [`The stack maintains elements in strictly decreasing order from bottom to top.`], commonMistakes: [`Iterating in wrong direction without storing indices.`], edgeCases: [`Array sorted in descending order (all outputs are -1).`] }, pseudocode: [`res = [-1] * n`, `stack = []`, `for i from n - 1 down to 0:`, `  while stack and stack.top <= arr[i]: stack.pop()`, `  if stack: res[i] = stack.top`, `  stack.push(arr[i])`, `return res`], code: { python: `def next_greater_element(arr: list[int]) -> list[int]:
    n = len(arr)
    res = [-1] * n
    stack = []
    
    for i in range(n - 1, -1, -1):
        while stack and stack[-1] <= arr[i]:
            stack.pop()
        if stack:
            res[i] = stack[-1]
        stack.append(arr[i])
        
    return res

if __name__ == "__main__":
    nums = [4, 5, 2, 25]
    print(f"Input: {nums}")
    print(f"Next greater: {next_greater_element(nums)}") # [5, 25, 25, -1]`, java: `import java.util.Stack;

public class Main {
    public static int[] nextGreaterElement(int[] arr) {
        int n = arr.length;
        int[] res = new int[n];
        Stack<Integer> stack = new Stack<>();
        
        for (int i = n - 1; i >= 0; i--) {
            while (!stack.isEmpty() && stack.peek() <= arr[i]) {
                stack.pop();
            }
            res[i] = stack.isEmpty() ? -1 : stack.peek();
            stack.push(arr[i]);
        }
        return res;
    }

    public static void main(String[] args) {
        int[] nums = {4, 5, 2, 25};
        int[] res = nextGreaterElement(nums);
        System.out.print("Next Greater: ");
        for (int x : res) System.out.print(x + " ");
        System.out.println();
    }
}` }, example: { input: `[4, 5, 2, 25]`, output: `[5, 25, 25, -1]`, explanation: `Next greater for 4 is 5; for 5 is 25; for 2 is 25; for 25 is -1 (none).` }, complexity: { time: `O(n)`, space: `O(n)`, explanation: `Each element is pushed and popped at most once across the entire algorithm.` }, related: { similar: [`Daily Temperatures`, `Largest Rectangle in Histogram`, `Trapping Rain Water`], confusedWith: [`Next smaller element`], nextTopic: `Queue Using Two Stacks` } }, { id: `lib-queue-using-stacks`, name: `Queue Using Stacks`, category: `Stack and Queue`, difficulty: `Beginner`, shortDesc: `Implement FIFO queue operations using two LIFO stacks`, status: `completed`, learnVisualizationId: `queue-two-stacks`, overview: { whatIsIt: `Simulates a First-In First-Out queue using two Last-In First-Out stacks (inStack and outStack).`, whyNeeded: `Classic design pattern demonstrating how to invert collection access semantics using auxiliary buffers.`, whenToUse: `Custom runtime message buffering, functional programming immutability patterns.`, prerequisites: [`Stack LIFO semantics`, `Amortized analysis`] }, howItWorks: { steps: [`Push: push element onto inStack.`, `Pop/Peek: if outStack is empty, pop all elements from inStack and push them onto outStack (reversing order).`, `Pop from outStack.`], observations: [`Each element is transferred between stacks at most once, giving amortized O(1) time per operation.`], commonMistakes: [`Transferring elements on every push, which slows down push to O(n).`], edgeCases: [`Popping when both stacks are empty.`] }, pseudocode: [`def push(x): inStack.push(x)`, `def pop():`, `  if outStack.isEmpty(): while inStack: outStack.push(inStack.pop())`, `  return outStack.pop()`], code: { python: `class MyQueue:
    def __init__(self):
        self.in_stack = []
        self.out_stack = []
        
    def push(self, x: int) -> None:
        self.in_stack.append(x)
        
    def pop(self) -> int:
        self._shift()
        return self.out_stack.pop()
        
    def peek(self) -> int:
        self._shift()
        return self.out_stack[-1]
        
    def _shift(self):
        if not self.out_stack:
            while self.in_stack:
                self.out_stack.append(self.in_stack.pop())

if __name__ == "__main__":
    q = MyQueue()
    q.push(1)
    q.push(2)
    q.push(3)
    print("Dequeued:", q.pop()) # 1
    print("Front:", q.peek())    # 2`, java: `import java.util.Stack;

public class Main {
    static class MyQueue {
        Stack<Integer> inStack = new Stack<>();
        Stack<Integer> outStack = new Stack<>();

        public void push(int x) { inStack.push(x); }

        public int pop() {
            shift();
            return outStack.pop();
        }

        public int peek() {
            shift();
            return outStack.peek();
        }

        private void shift() {
            if (outStack.isEmpty()) {
                while (!inStack.isEmpty()) {
                    outStack.push(inStack.pop());
                }
            }
        }
    }

    public static void main(String[] args) {
        MyQueue q = new MyQueue();
        q.push(1); q.push(2); q.push(3);
        System.out.println("Popped: " + q.pop()); // 1
        System.out.println("Peek: " + q.peek());   // 2
    }
}` }, example: { input: `push(1), push(2), push(3), pop()`, output: `1`, explanation: `First in (1) is first out (1).` }, complexity: { time: `Amortized O(1) for push and pop`, space: `O(n)`, explanation: `Each element enters inStack once and outStack once.` }, related: { similar: [`Stack Using Queues`, `Deque using Doubly Linked List`], confusedWith: [`Circular Queue`], nextTopic: `Circular Queue (Ring Buffer)` } }], O = [{ id: `lib-hash-group-anagrams`, name: `Group Anagrams`, category: `Hashing`, difficulty: `Intermediate`, shortDesc: `Cluster words containing identical character frequencies into buckets in O(n * k) time`, status: `completed`, learnVisualizationId: `hash-group-anagrams`, overview: { whatIsIt: `Groups an array of strings such that anagrams are placed into the same sublist.`, whyNeeded: `Demonstrates canonical key hashing: transforming different permutations into a single standardized key.`, whenToUse: `Deduplicating permuted phrases, word games, cryptographic signature clustering.`, prerequisites: [`Hash Table / HashMap`, `Canonical signature design`] }, howItWorks: { steps: [`Initialize a hash map (signature -> list of strings).`, `For each word in the array:`, `  Generate signature by sorting its characters or by counting character frequencies (e.g. #1#0#0... for "a").`, `  Append the word to map[signature].`, `Return all values of the hash map.`], observations: [`Frequency tuple key takes O(k) per word instead of O(k log k) for sorting.`], commonMistakes: [`Using mutable list as map key in Python.`], edgeCases: [`Array containing empty strings.`, `Single character words.`] }, pseudocode: [`groups = {}`, `for word in words:`, `  key = sort(word)`, `  groups[key].append(word)`, `return groups.values()`], code: { python: `from collections import defaultdict

def group_anagrams(strs: list[str]) -> list[list[str]]:
    groups = defaultdict(list)
    for s in strs:
        # Use sorted tuple as canonical signature
        key = "".join(sorted(s))
        groups[key].append(s)
    return list(groups.values())

if __name__ == "__main__":
    words = ["eat", "tea", "tan", "ate", "nat", "bat"]
    print("Grouped anagrams:")
    for group in group_anagrams(words):
        print(" ", group)`, java: `import java.util.*;

public class Main {
    public static List<List<String>> groupAnagrams(String[] strs) {
        Map<String, List<String>> map = new HashMap<>();
        for (String s : strs) {
            char[] ca = s.toCharArray();
            Arrays.sort(ca);
            String key = String.valueOf(ca);
            map.computeIfAbsent(key, k -> new ArrayList<>()).add(s);
        }
        return new ArrayList<>(map.values());
    }

    public static void main(String[] args) {
        String[] words = {"eat", "tea", "tan", "ate", "nat", "bat"};
        System.out.println("Grouped: " + groupAnagrams(words));
    }
}` }, example: { input: `["eat", "tea", "tan", "ate", "nat", "bat"]`, output: `[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]`, explanation: `"eat", "tea", "ate" share sorted key "aet" and are grouped together.` }, complexity: { time: `O(n * k log k) where k is max word length`, space: `O(n * k)`, explanation: `Processes n words, sorting each in k log k time, stored in hash map.` }, related: { similar: [`Valid Anagram`, `Find All Anagrams in a String`], confusedWith: [`Subarray Sum Equals K`], nextTopic: `Collision Handling: Chaining & Open Addressing` } }, { id: `lib-hash-chaining`, name: `Collision Handling: Separate Chaining & Open Addressing`, category: `Hashing`, difficulty: `Intermediate`, shortDesc: `Resolve hash index conflicts via linked bucket chains or linear probing`, status: `completed`, learnVisualizationId: `hash-chaining-insert`, overview: { whatIsIt: `Handles collisions when two distinct keys map to the exact same bucket index hash(key) % capacity.`, whyNeeded: `The pigeonhole principle guarantees collisions whenever the number of items exceeds or approaches table capacity.`, whenToUse: `Designing custom hash tables, database indexing, key-value stores.`, prerequisites: [`Hash functions`, `Linked lists`, `Modulo arithmetic`] }, howItWorks: { steps: [`Compute bucket = hash(key) % capacity.`, `Separate Chaining: Traverse linked list at bucket. If key found, update; else append node to list.`, `Open Addressing (Linear Probing): If bucket occupied, probe (bucket + 1) % capacity until empty slot discovered.`], observations: [`Chaining handles load factors > 1 gracefully; open addressing degrades when load factor exceeds 0.7.`], commonMistakes: [`Forgetting tombstone markers during deletion in open addressing.`], edgeCases: [`Table full in open addressing (requires rehashing/resizing).`] }, pseudocode: [`// Chaining:`, `idx = hash(k) % size`, `for entry in table[idx]: if entry.key == k: return entry.val`, `table[idx].add(new Entry(k, v))`], code: { python: `class HashTableChaining:
    def __init__(self, size=7):
        self.size = size
        self.table = [[] for _ in range(size)]
        
    def put(self, key, val):
        idx = hash(key) % self.size
        for i, (k, v) in enumerate(self.table[idx]):
            if k == key:
                self.table[idx][i] = (key, val)
                return
        self.table[idx].append((key, val))
        
    def get(self, key):
        idx = hash(key) % self.size
        for k, v in self.table[idx]:
            if k == key:
                return v
        return None

if __name__ == "__main__":
    ht = HashTableChaining()
    ht.put(15, "apple")
    ht.put(22, "banana") # 22 % 7 = 1 (Collision with 15 % 7 = 1)
    print("Key 15:", ht.get(15))
    print("Key 22:", ht.get(22))`, java: `import java.util.LinkedList;

public class Main {
    static class Entry {
        int key; String val;
        Entry(int k, String v) { key = k; val = v; }
    }
    static class HashTable {
        LinkedList<Entry>[] table = new LinkedList[7];
        HashTable() {
            for (int i = 0; i < 7; i++) table[i] = new LinkedList<>();
        }
        void put(int k, String v) {
            int idx = Math.abs(k) % table.length;
            for (Entry e : table[idx]) {
                if (e.key == k) { e.val = v; return; }
            }
            table[idx].add(new Entry(k, v));
        }
        String get(int k) {
            int idx = Math.abs(k) % table.length;
            for (Entry e : table[idx]) if (e.key == k) return e.val;
            return null;
        }
    }
    public static void main(String[] args) {
        HashTable ht = new HashTable();
        ht.put(15, "apple");
        ht.put(22, "banana");
        System.out.println("Key 15: " + ht.get(15));
        System.out.println("Key 22: " + ht.get(22));
    }
}` }, example: { input: `Insert keys 15, 22 into size 7 table`, output: `Bucket 1 contains chain [15: apple -> 22: banana]`, explanation: `Both 15 % 7 and 22 % 7 equal 1; chained in linked list at bucket 1.` }, complexity: { time: `O(1) average, O(n) worst case if all keys collide`, space: `O(n + m)`, explanation: `Uniform hashing distributes keys evenly across m buckets.` }, related: { similar: [`Quadratic Probing`, `Double Hashing`, `Cuckoo Hashing`], confusedWith: [`Perfect Hashing`], nextTopic: `Trees & BST` } }], k = [{ id: `recursion-factorial-fibonacci`, name: `Recursion Fundamentals: Factorial & Fibonacci`, category: `Recursion and Backtracking`, difficulty: `Beginner`, shortDesc: `Foundational recursive decomposition: defining base cases, recurrence relations, and the call stack.`, status: `completed`, learnVisualizationId: `recursion-factorial`, overview: { whatIsIt: `Recursion is a programming technique where a function solves a problem by calling a smaller instance of itself until reaching a termination condition known as the base case.`, whyNeeded: `Many natural structures (trees, graphs, mathematical series, divide-and-conquer) are defined self-referentially. Recursion provides clean, mathematically sound solutions without complex state tracking.`, whenToUse: `When a problem can be decomposed into smaller, identical subproblems, such as tree traversals, combinatorial generation, and divide-and-conquer algorithms.`, prerequisites: [`Functions and Call Stack`, `Mathematical Induction`, `Conditionals`] }, howItWorks: { steps: [`Identify the Base Case: The smallest trivial input where the result is known directly without any recursive call (e.g., n <= 1 for factorial).`, `Identify the Recurrence Relation: Express the solution for n in terms of smaller subproblems (e.g., F(n) = F(n-1) + F(n-2)).`, `Call the function with modified arguments moving strictly toward the base case.`, `Combine or return results as the execution unwinds off the call stack.`], observations: [`Each recursive call creates a new stack frame storing local variables and return addresses.`, `Without a proper base case, recursion leads to StackOverflowError / maximum recursion depth exceeded.`, `Naive Fibonacci exhibits exponential redundant recalculations (O(2^n)), motivating memoization or iteration.`], commonMistakes: [`Missing or unreachable base case leading to infinite recursion.`, `Not moving toward the base case in the recursive argument (e.g., calling f(n) instead of f(n-1)).`, `Accidentally modifying global state across recursive branches without restoring it.`], edgeCases: [`n = 0 or negative inputs`, `Large n causing call stack overflow`, `Integer overflow for large factorials (n > 20 in 64-bit integers)`] }, pseudocode: [`function factorial(n):`, `    if n <= 1: return 1`, `    return n * factorial(n - 1)`, ``, `function fibonacci(n):`, `    if n <= 0: return 0`, `    if n == 1: return 1`, `    return fibonacci(n - 1) + fibonacci(n - 2)`], code: { python: `def factorial(n: int) -> int:
    """Compute n! recursively."""
    if n < 0:
        raise ValueError("Factorial is undefined for negative numbers.")
    if n <= 1:
        return 1
    return n * factorial(n - 1)

def fibonacci(n: int) -> int:
    """Compute the n-th Fibonacci number recursively (0-indexed)."""
    if n < 0:
        raise ValueError("Index cannot be negative.")
    if n == 0:
        return 0
    if n == 1:
        return 1
    return fibonacci(n - 1) + fibonacci(n - 2)

if __name__ == "__main__":
    n = 5
    print(f"Factorial of {n}: {factorial(n)}")
    print(f"Fibonacci({n}): {fibonacci(n)}")
    for i in range(8):
        print(f"F({i}) = {fibonacci(i)}", end=" | ")
    print()`, java: `public class Main {
    public static long factorial(int n) {
        if (n < 0) throw new IllegalArgumentException("Negative input undefined");
        if (n <= 1) return 1;
        return (long) n * factorial(n - 1);
    }

    public static int fibonacci(int n) {
        if (n < 0) throw new IllegalArgumentException("Negative index undefined");
        if (n == 0) return 0;
        if (n == 1) return 1;
        return fibonacci(n - 1) + fibonacci(n - 2);
    }

    public static void main(String[] args) {
        int n = 5;
        System.out.println("Factorial of " + n + ": " + factorial(n));
        System.out.println("Fibonacci(" + n + "): " + fibonacci(n));
        for (int i = 0; i <= 7; i++) {
            System.out.print("F(" + i + ")=" + fibonacci(i) + " ");
        }
        System.out.println();
    }
}` }, example: { input: `n = 4`, output: `Factorial: 24, Fibonacci: 3`, explanation: `Factorial(4) = 4 * 3 * 2 * 1 = 24. Fibonacci sequence: [0, 1, 1, 2, 3, 5], so F(4) = 3.`, dryRunTable: [{ step: 1, state: `Call fact(4)`, action: `n > 1 -> evaluate 4 * fact(3)`, variables: `n = 4, stack depth = 1` }, { step: 2, state: `Call fact(3)`, action: `n > 1 -> evaluate 3 * fact(2)`, variables: `n = 3, stack depth = 2` }, { step: 3, state: `Call fact(2)`, action: `n > 1 -> evaluate 2 * fact(1)`, variables: `n = 2, stack depth = 3` }, { step: 4, state: `Call fact(1)`, action: `Base case reached -> returns 1`, variables: `n = 1, returns 1` }, { step: 5, state: `Unwind fact(2)`, action: `Computes 2 * 1 = 2`, variables: `returns 2` }, { step: 6, state: `Unwind fact(3)`, action: `Computes 3 * 2 = 6`, variables: `returns 6` }, { step: 7, state: `Unwind fact(4)`, action: `Computes 4 * 6 = 24`, variables: `final result = 24` }] }, complexity: { time: `Factorial: O(n), Naive Fibonacci: O(2^n)`, space: `O(n) auxiliary call stack space`, bestCase: `O(1) if n <= 1`, averageCase: `O(n) for factorial`, worstCase: `O(2^n) for naive Fibonacci`, explanation: `Factorial makes n sequential calls. Naive Fibonacci branches into two subcalls at every step, creating a binary recursion tree of depth n with ~2^n nodes.` }, related: { similar: [`Tail Recursion`, `Memoization (DP)`, `Iterative Accumulation`], confusedWith: [`Infinite Loop vs Infinite Recursion`, `Iteration`], nextTopic: `Backtracking and State Space Trees` } }, { id: `backtracking-subsets`, name: `Subsets & Power Set (Backtracking)`, category: `Recursion and Backtracking`, difficulty: `Intermediate`, shortDesc: `Generate all 2^n possible subsets of a unique element collection using include/exclude decision trees.`, status: `completed`, learnVisualizationId: `backtracking-subsets`, overview: { whatIsIt: `Backtracking algorithm that explores every possible subset of a set of elements by deciding at each step whether to include or exclude the current element.`, whyNeeded: `Essential foundation for combinatorial search, subset-sum problems, 0/1 knapsack, and Boolean satisfiability.`, whenToUse: `When you need to explore or enumerate all combinations, powersets, or subsets of a bounded collection.`, prerequisites: [`Recursion Fundamentals`, `Lists/Arrays Dynamic Appending`, `State Restoration`] }, howItWorks: { steps: [`At index i, add a copy of the current accumulator path to the global result list.`, `Iterate through candidate elements starting from the current index to avoid duplicate combinations.`, `Make a choice: append candidate element to current path.`, `Recurse to the next index (i + 1).`, `Backtrack: remove the appended element from current path before exploring the next candidate.`], observations: [`A set with n distinct elements has exactly 2^n subsets.`, `Backtracking mutates a single path in-place and reverts changes, keeping memory usage proportional to recursion depth O(n) rather than allocating new lists at every step.`, `Sorting inputs upfront helps handle duplicates cleanly if elements can repeat.`], commonMistakes: ["Forgetting to create a deep copy or slice of `path` when adding to `result` (saving references results in empty lists at the end).", `Failing to pop the element during the backtrack step.`, "Starting the loop from 0 instead of `start_index`, which generates permutations instead of subsets."], edgeCases: [`Empty set input [] -> yields [[]]`, `Single element [x] -> yields [[], [x]]`, `Duplicate elements requiring duplicate-skipping logic`] }, pseudocode: [`function backtrack(start, currentPath):`, `    result.append(copy(currentPath))`, `    for i from start to length(nums) - 1:`, `        currentPath.append(nums[i])`, `        backtrack(i + 1, currentPath)`, `        currentPath.pop() // backtrack`], code: { python: `from typing import List

def subsets(nums: List[int]) -> List[List[int]]:
    """Generate all subsets (power set) of a unique integer list."""
    result = []
    
    def backtrack(start: int, path: List[int]):
        # Add a snapshot of current path
        result.append(list(path))
        
        for i in range(start, len(nums)):
            # 1. Choose
            path.append(nums[i])
            # 2. Explore
            backtrack(i + 1, path)
            # 3. Un-choose (backtrack)
            path.pop()

    backtrack(0, [])
    return result

if __name__ == "__main__":
    nums = [1, 2, 3]
    all_subsets = subsets(nums)
    print(f"Total subsets of {nums}: {len(all_subsets)}")
    for s in all_subsets:
        print(s)
`, java: `import java.util.ArrayList;
import java.util.List;

public class Main {
    public static List<List<Integer>> subsets(int[] nums) {
        List<List<Integer>> result = new ArrayList<>();
        backtrack(0, nums, new ArrayList<>(), result);
        return result;
    }

    private static void backtrack(int start, int[] nums, List<Integer> path, List<List<Integer>> result) {
        // Add snapshot of the current subset
        result.add(new ArrayList<>(path));

        for (int i = start; i < nums.length; i++) {
            // 1. Choose
            path.add(nums[i]);
            // 2. Recurse
            backtrack(i + 1, nums, path, result);
            // 3. Backtrack
            path.remove(path.size() - 1);
        }
    }

    public static void main(String[] args) {
        int[] nums = {1, 2, 3};
        List<List<Integer>> result = subsets(nums);
        System.out.println("Total subsets: " + result.size());
        for (List<Integer> subset : result) {
            System.out.println(subset);
        }
    }
}` }, example: { input: `nums = [1, 2, 3]`, output: `[[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]`, explanation: `Generates all 2^3 = 8 subsets starting with the empty set, branching through every element inclusion.`, dryRunTable: [{ step: 1, state: `Root`, action: `Add [] to result`, variables: `result=[[]], path=[]` }, { step: 2, state: `Choose 1`, action: `Add [1] to result, recurse i=1`, variables: `result=[[], [1]], path=[1]` }, { step: 3, state: `Choose 2`, action: `Add [1, 2] to result, recurse i=2`, variables: `path=[1, 2]` }, { step: 4, state: `Choose 3`, action: `Add [1, 2, 3] to result`, variables: `path=[1, 2, 3]` }, { step: 5, state: `Backtrack 3`, action: `Pop 3, loop i=2 ends`, variables: `path=[1, 2]` }, { step: 6, state: `Backtrack 2`, action: `Pop 2, loop advances to 3`, variables: `path=[1]` }, { step: 7, state: `Choose 3`, action: `Add [1, 3] to result`, variables: `path=[1, 3]` }] }, complexity: { time: `O(n * 2^n)`, space: `O(n) auxiliary stack space`, explanation: `There are 2^n subsets. Copying each subset of average length n/2 into the result takes O(n) work per subset. Total time: O(n * 2^n).` }, related: { similar: [`Subsets II (with duplicates)`, `Combinations (n choose k)`, `Permutations`], confusedWith: [`Permutations (order matters)`, `Combinations (fixed length k)`], nextTopic: `N-Queens and Constraint Satisfaction` } }, { id: `backtracking-n-queens`, name: `N-Queens Problem`, category: `Recursion and Backtracking`, difficulty: `Advanced`, shortDesc: `Place N non-attacking chess queens on an N\xD7N board using row-by-row pruning and diagonal tracking.`, status: `completed`, learnVisualizationId: `backtracking-n-queens`, overview: { whatIsIt: `The classic puzzle of placing N chess queens on an N\xD7N chessboard so that no two queens threaten each other (no two queens share the same row, column, or diagonal).`, whyNeeded: `Exemplifies constraint satisfaction, state-space pruning, and pruning optimization with hash sets or bitmasks.`, whenToUse: `When solving layout, scheduling, assignment, or resource allocation problems where strict mutual exclusion constraints must be satisfied.`, prerequisites: [`Recursion and Backtracking`, `Matrix Coordinates`, `Diagonal math: row-col and row+col`] }, howItWorks: { steps: [`Place queens row by row. Since each row must have exactly one queen, iterating row by row eliminates row conflicts automatically.`, "Maintain three lookup sets: `cols` (occupied columns), `diag1` (row - col for major diagonals), and `diag2` (row + col for anti-diagonals).", `In the current row, try placing a queen in column c (0 to N-1).`, `If column c, (row - c), or (row + c) are occupied, prune immediately (do not recurse).`, `Otherwise, mark column and diagonals occupied, record position, and recurse to row + 1.`, `If row == N, record the valid board configuration.`, `Backtrack: remove column and diagonal markings before trying column c + 1.`], observations: [`All cells on the same positive diagonal have constant (row + col).`, `All cells on the same negative diagonal have constant (row - col).`, `Early pruning avoids exploring billions of futile branches.`], commonMistakes: [`Checking the entire board using nested loops instead of using O(1) set/array lookups.`, `Forgetting to remove diagonal markers during backtracking.`, `Not handling N=1 (valid: 1 queen) or N=2,3 (no solutions).`], edgeCases: [`N = 1 -> exactly 1 solution`, `N = 2, 3 -> 0 solutions`, `N >= 4 -> multiple solutions (e.g., N=4 has 2, N=8 has 92)`] }, pseudocode: [`function solveNQueens(row):`, `    if row == N: add board to solutions; return`, `    for col from 0 to N - 1:`, `        if col in cols or (row - col) in diag1 or (row + col) in diag2: continue`, `        add col, diag1, diag2`, `        place queen at (row, col)`, `        solveNQueens(row + 1)`, `        remove col, diag1, diag2 // backtrack`], code: { python: `from typing import List

def solve_n_queens(n: int) -> List[List[str]]:
    """Return all distinct board configurations for N-Queens."""
    solutions = []
    cols = set()
    pos_diag = set()  # (row + col)
    neg_diag = set()  # (row - col)
    board = [["."] * n for _ in range(n)]

    def backtrack(r: int):
        if r == n:
            solutions.append(["".join(row) for row in board])
            return

        for c in range(n):
            if c in cols or (r + c) in pos_diag or (r - c) in neg_diag:
                continue

            # Place queen
            cols.add(c)
            pos_diag.add(r + c)
            neg_diag.add(r - c)
            board[r][c] = "Q"

            # Recurse
            backtrack(r + 1)

            # Backtrack
            cols.remove(c)
            pos_diag.remove(r + c)
            neg_diag.remove(r - c)
            board[r][c] = "."

    backtrack(0)
    return solutions

if __name__ == "__main__":
    n = 4
    results = solve_n_queens(n)
    print(f"Found {len(results)} valid configurations for {n}-Queens:")
    for idx, board in enumerate(results, 1):
        print(f"\\nSolution #{idx}:")
        for row in board:
            print("  " + " ".join(row))
`, java: `import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class Main {
    public static List<List<String>> solveNQueens(int n) {
        List<List<String>> result = new ArrayList<>();
        char[][] board = new char[n][n];
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) board[i][j] = '.';
        }

        Set<Integer> cols = new HashSet<>();
        Set<Integer> posDiag = new HashSet<>(); // (r + c)
        Set<Integer> negDiag = new HashSet<>(); // (r - c)

        backtrack(0, n, board, cols, posDiag, negDiag, result);
        return result;
    }

    private static void backtrack(int r, int n, char[][] board, Set<Integer> cols,
                                  Set<Integer> posDiag, Set<Integer> negDiag,
                                  List<List<String>> result) {
        if (r == n) {
            List<String> validBoard = new ArrayList<>();
            for (char[] row : board) validBoard.add(new String(row));
            result.add(validBoard);
            return;
        }

        for (int c = 0; c < n; c++) {
            if (cols.contains(c) || posDiag.contains(r + c) || negDiag.contains(r - c)) {
                continue;
            }

            cols.add(c);
            posDiag.add(r + c);
            negDiag.add(r - c);
            board[r][c] = 'Q';

            backtrack(r + 1, n, board, cols, posDiag, negDiag, result);

            cols.remove(c);
            posDiag.remove(r + c);
            negDiag.remove(r - c);
            board[r][c] = '.';
        }
    }

    public static void main(String[] args) {
        int n = 4;
        List<List<String>> solutions = solveNQueens(n);
        System.out.println("Solutions for " + n + "-Queens: " + solutions.size());
        for (int i = 0; i < solutions.size(); i++) {
            System.out.println("Solution " + (i + 1) + ":");
            for (String row : solutions.get(i)) {
                System.out.println("  " + row);
            }
        }
    }
}` }, example: { input: `n = 4`, output: `2 valid solutions`, explanation: `Sol 1: [".Q..", "...Q", "Q...", "..Q."]; Sol 2: ["..Q.", "Q...", "...Q", ".Q.."]`, dryRunTable: [{ step: 1, state: `Row 0`, action: `Try col 0 -> Place Q(0,0)`, variables: `cols={0}, diag1={0}, diag2={0}` }, { step: 2, state: `Row 1`, action: `Col 0,1 attacked. Try col 2 -> Place Q(1,2)`, variables: `cols={0,2}` }, { step: 3, state: `Row 2`, action: `All cols [0,1,2,3] attacked -> Prune, backtrack Row 1`, variables: `dead end reached` }, { step: 4, state: `Row 1`, action: `Try col 3 -> Place Q(1,3)`, variables: `cols={0,3}` }, { step: 5, state: `Row 2`, action: `Try col 1 -> Place Q(2,1)`, variables: `cols={0,3,1}` }, { step: 6, state: `Row 3`, action: `All cols attacked -> dead end, backtrack Row 0 to col 1`, variables: `backtrack to root` }, { step: 7, state: `Row 0`, action: `Place Q(0,1) -> leads directly to Solution 1!`, variables: `Valid complete configuration` }] }, complexity: { time: `O(N!) upper bound`, space: `O(N) auxiliary space for sets and board`, explanation: `First row has N choices, second row at most N-2 choices, third row at most N-4 choices, bounded tightly by O(N!). Pruning cuts the vast majority of branches.` }, related: { similar: [`Sudoku Solver`, `Knight's Tour`, `Exact Cover Problem`], confusedWith: [`Rooks Problem (easier, no diagonals)`, `Dynamic Programming`], nextTopic: `Greedy and Dynamic Programming` } }], A = [{ id: `lib-tree-traversals`, name: `Binary Tree Traversals (Inorder, Preorder, Postorder)`, category: `Trees and Binary Search Trees`, difficulty: `Beginner`, shortDesc: `Depth-first hierarchical tree traversals visiting nodes in distinct semantic orders`, status: `completed`, learnVisualizationId: `tree-inorder`, overview: { whatIsIt: `Algorithms for visiting all nodes in a binary tree: Inorder (Left, Root, Right), Preorder (Root, Left, Right), and Postorder (Left, Right, Root).`, whyNeeded: `Hierarchical data cannot be linearly indexed; DFS traversals provide structured serialization and expression evaluation.`, whenToUse: `Inorder sorts BSTs; Preorder clones/serializes trees; Postorder calculates subtree sizes and deletes nodes bottom-up.`, prerequisites: [`Binary Tree structure`, `Recursion & Call Stack`] }, howItWorks: { steps: [`Inorder: Recursively visit left child, process current node, visit right child.`, `Preorder: Process current node, visit left child, visit right child.`, `Postorder: Visit left child, visit right child, process current node.`], observations: [`Inorder on a Binary Search Tree produces strictly ascending sorted order.`], commonMistakes: [`Forgetting base case (node == null), leading to StackOverflowError.`], edgeCases: [`Empty tree (root is null).`, `Skewed degenerate tree (linked list equivalent).`] }, pseudocode: [`def inorder(node):`, `  if not node: return`, `  inorder(node.left)`, `  visit(node.val)`, `  inorder(node.right)`], code: { python: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def inorder(root: TreeNode | None) -> list[int]:
    res = []
    def dfs(node):
        if not node: return
        dfs(node.left)
        res.append(node.val)
        dfs(node.right)
    dfs(root)
    return res

if __name__ == "__main__":
    # Tree:    40
    #        /    \\
    #       20     60
    #      /  \\   /  \\
    #     10  30 50  70
    root = TreeNode(40,
        TreeNode(20, TreeNode(10), TreeNode(30)),
        TreeNode(60, TreeNode(50), TreeNode(70))
    )
    print("Inorder Traversal:", inorder(root)) # [10, 20, 30, 40, 50, 60, 70]`, java: `import java.util.*;

public class Main {
    static class TreeNode {
        int val;
        TreeNode left, right;
        TreeNode(int val) { this.val = val; }
        TreeNode(int val, TreeNode left, TreeNode right) {
            this.val = val; this.left = left; this.right = right;
        }
    }

    public static List<Integer> inorderTraversal(TreeNode root) {
        List<Integer> res = new ArrayList<>();
        traverse(root, res);
        return res;
    }

    private static void traverse(TreeNode node, List<Integer> res) {
        if (node == null) return;
        traverse(node.left, res);
        res.add(node.val);
        traverse(node.right, res);
    }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(40,
            new TreeNode(20, new TreeNode(10), new TreeNode(30)),
            new TreeNode(60, new TreeNode(50), new TreeNode(70))
        );
        System.out.println("Inorder: " + inorderTraversal(root));
    }
}` }, example: { input: `Root 40, Left 20, Right 60`, output: `[10, 20, 30, 40, 50, 60, 70]`, explanation: `Inorder visits left subtree completely, then root 40, then right subtree.` }, complexity: { time: `O(n)`, space: `O(h) where h is tree height (O(log n) balanced, O(n) skewed)`, explanation: `Visits every node exactly once; call stack depth equals tree height.` }, related: { similar: [`Level Order Traversal (BFS)`, `Morris Traversal (O(1) space)`], confusedWith: [`Level Order (uses Queue instead of DFS stack)`], nextTopic: `Level Order Traversal` } }, { id: `lib-bst-search-insert`, name: `Binary Search Tree (BST) Operations`, category: `Trees and Binary Search Trees`, difficulty: `Intermediate`, shortDesc: `Search, insert, and delete keys using the BST ordering property`, status: `completed`, learnVisualizationId: `bst-search`, overview: { whatIsIt: `A Binary Search Tree enforces that all keys in a node's left subtree are strictly less than node.val, and all keys in the right subtree are strictly greater.`, whyNeeded: `Enables logarithmic search, insertion, and deletion while maintaining dynamic sorted order.`, whenToUse: `Dynamic sorted sets, range queries, symbol tables, priority lookups.`, prerequisites: [`Binary Trees`, `Recursion`] }, howItWorks: { steps: [`Search: compare target with curr.val. If equal: found. If target < curr.val: descend left; else descend right.`, `Insert: search until reaching null pointer position, then link new node.`, `Delete: if leaf, remove directly; if 1 child, replace with child; if 2 children, replace with inorder successor (min of right subtree).`], observations: [`Search time depends on tree balance; balanced BST (AVL/Red-Black) guarantees O(log n).`], commonMistakes: [`Failing to reconnect parent pointer during node deletion.`], edgeCases: [`Inserting duplicate keys.`, `Deleting the root node.`] }, pseudocode: [`def search(root, val):`, `  if not root or root.val == val: return root`, `  if val < root.val: return search(root.left, val)`, `  return search(root.right, val)`], code: { python: `class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def search_bst(root: TreeNode | None, val: int) -> TreeNode | None:
    curr = root
    while curr and curr.val != val:
        curr = curr.left if val < curr.val else curr.right
    return curr

def insert_bst(root: TreeNode | None, val: int) -> TreeNode:
    if not root: return TreeNode(val)
    if val < root.val: root.left = insert_bst(root.left, val)
    else: root.right = insert_bst(root.right, val)
    return root

if __name__ == "__main__":
    root = TreeNode(50, TreeNode(30, TreeNode(20), TreeNode(40)), TreeNode(70, TreeNode(60), TreeNode(80)))
    found = search_bst(root, 60)
    print("Search 60:", "Found" if found else "Not found")`, java: `public class Main {
    static class TreeNode {
        int val; TreeNode left, right;
        TreeNode(int v) { val = v; }
    }
    public static TreeNode searchBST(TreeNode root, int val) {
        TreeNode curr = root;
        while (curr != null && curr.val != val) {
            curr = (val < curr.val) ? curr.left : curr.right;
        }
        return curr;
    }
    public static TreeNode insertBST(TreeNode root, int val) {
        if (root == null) return new TreeNode(val);
        if (val < root.val) root.left = insertBST(root.left, val);
        else root.right = insertBST(root.right, val);
        return root;
    }
    public static void main(String[] args) {
        TreeNode root = new TreeNode(50);
        insertBST(root, 30);
        insertBST(root, 70);
        insertBST(root, 60);
        System.out.println("Search 60: " + (searchBST(root, 60) != null ? "Found" : "Not Found"));
    }
}` }, example: { input: `BST Root 50, Target 60`, output: `Found in 3 steps (50 -> 70 -> 60)`, explanation: `60 > 50 (go right to 70); 60 < 70 (go left to 60); match found.` }, complexity: { time: `O(log n) average, O(n) worst case if tree is skewed`, space: `O(1) iterative`, explanation: `Follows a single root-to-leaf path.` }, related: { similar: [`AVL Tree`, `Red-Black Tree`, `B-Tree`], confusedWith: [`Binary Heap (heaps do not enforce left < right ordering)`], nextTopic: `Validate Binary Search Tree` } }, { id: `lib-validate-bst`, name: `Validate Binary Search Tree`, category: `Trees and Binary Search Trees`, difficulty: `Intermediate`, shortDesc: `Verify if a binary tree strictly conforms to BST ordering invariants`, status: `completed`, learnVisualizationId: `bst-validate`, overview: { whatIsIt: `Validates that every node in a binary tree is strictly greater than all nodes in its left subtree and strictly less than all nodes in its right subtree.`, whyNeeded: `A common pitfall is only checking immediate children (left < node < right), which allows invalid global trees.`, whenToUse: `Data integrity checks, deserialization verification.`, prerequisites: [`Binary Search Tree invariants`, `Range bounds recursion`] }, howItWorks: { steps: [`Pass valid allowable range (min_val, max_val) to helper function.`, `At root, range is (-infinity, +infinity).`, `Check if min_val < node.val < max_val.`, `Recurse left with range (min_val, node.val).`, `Recurse right with range (node.val, max_val).`], observations: [`Alternatively, an inorder traversal must yield strictly increasing values.`], commonMistakes: [`Only checking node.left.val < node.val and node.right.val > node.val.`], edgeCases: [`Nodes with Integer.MIN_VALUE or Integer.MAX_VALUE.`] }, pseudocode: [`def isValid(node, minVal, maxVal):`, `  if not node: return true`, `  if not (minVal < node.val < maxVal): return false`, `  return isValid(node.left, minVal, node.val) and isValid(node.right, node.val, maxVal)`], code: { python: `def is_valid_bst(root) -> bool:
    def validate(node, low=float('-inf'), high=float('inf')):
        if not node: return True
        if not (low < node.val < high): return False
        return validate(node.left, low, node.val) and validate(node.right, node.val, high)
    return validate(root)`, java: `public class Main {
    public static boolean isValidBST(TreeNode root) {
        return validate(root, null, null);
    }
    private static boolean validate(TreeNode node, Integer low, Integer high) {
        if (node == null) return true;
        if ((low != null && node.val <= low) || (high != null && node.val >= high)) return false;
        return validate(node.left, low, node.val) && validate(node.right, node.val, high);
    }
}` }, example: { input: `Root 5, Left 1, Right 4 (L: 3, R: 6)`, output: `False`, explanation: `Node 3 is in the right subtree of 5, but 3 < 5, which violates BST property.` }, complexity: { time: `O(n)`, space: `O(h)`, explanation: `Visits each node once carrying allowable range.` }, related: { similar: [`Lowest Common Ancestor in BST`], confusedWith: [`Check Complete Binary Tree`], nextTopic: `Lowest Common Ancestor` } }], j = [{ id: `lib-heap-operations`, name: `Binary Heap Operations (Insert, Extract, Heapify)`, category: `Heaps and Priority Queues`, difficulty: `Intermediate`, shortDesc: `Complete binary tree maintaining parent >= child invariant for O(1) top access`, status: `completed`, learnVisualizationId: `heap-insert-max`, overview: { whatIsIt: `A Binary Heap is a complete binary tree stored compactly as an array where every parent satisfies the heap property (parent >= children in Max-Heap).`, whyNeeded: `Enables constant-time O(1) peak priority access and logarithmic O(log n) insertions and extractions.`, whenToUse: `Priority Queues, Dijkstra shortest paths, Prim MST, top-k element queries, median finding streams.`, prerequisites: [`Array representation of binary trees`, `Parent-child indexing: parent=(i-1)//2, left=2i+1, right=2i+2`] }, howItWorks: { steps: [`Insert: append to end of array; sift-up (bubble up) by swapping with parent while parent < current.`, `Extract Max: save root element; swap last element to root; sift-down (heapify) by swapping with largest child until heap invariant holds.`, `Build Heap (Heapify Array): sift-down from floor(n/2)-1 down to 0 in optimal O(n) time.`], observations: [`Stored in flat array without pointer overhead. Perfectly balanced with zero wasted memory.`], commonMistakes: [`Thinking building heap takes O(n log n) by doing n insertions (bottom-up heapify takes O(n)).`], edgeCases: [`Heap of size 0 or 1.`] }, pseudocode: [`// Sift Up`, `while i > 0 and arr[(i-1)//2] < arr[i]:`, `  swap(arr[(i-1)//2], arr[i])`, `  i = (i-1)//2`], code: { python: `class MaxHeap:
    def __init__(self):
        self.heap = []
        
    def push(self, val: int) -> None:
        self.heap.append(val)
        self._sift_up(len(self.heap) - 1)
        
    def pop(self) -> int | None:
        if not self.heap: return None
        if len(self.heap) == 1: return self.heap.pop()
        root = self.heap[0]
        self.heap[0] = self.heap.pop()
        self._sift_down(0)
        return root
        
    def _sift_up(self, i: int) -> None:
        while i > 0:
            p = (i - 1) // 2
            if self.heap[i] > self.heap[p]:
                self.heap[i], self.heap[p] = self.heap[p], self.heap[i]
                i = p
            else: break
            
    def _sift_down(self, i: int) -> None:
        n = len(self.heap)
        while 2 * i + 1 < n:
            largest = i
            l = 2 * i + 1
            r = 2 * i + 2
            if l < n and self.heap[l] > self.heap[largest]: largest = l
            if r < n and self.heap[r] > self.heap[largest]: largest = r
            if largest != i:
                self.heap[i], self.heap[largest] = self.heap[largest], self.heap[i]
                i = largest
            else: break

if __name__ == "__main__":
    h = MaxHeap()
    for x in [10, 30, 20, 5, 40]:
        h.push(x)
    print("Extracted max:", h.pop()) # 40
    print("Next max:", h.pop())      # 30`, java: `import java.util.ArrayList;

public class Main {
    static class MaxHeap {
        ArrayList<Integer> heap = new ArrayList<>();
        public void push(int val) {
            heap.add(val);
            int i = heap.size() - 1;
            while (i > 0) {
                int p = (i - 1) / 2;
                if (heap.get(i) > heap.get(p)) {
                    int temp = heap.get(i);
                    heap.set(i, heap.get(p));
                    heap.set(p, temp);
                    i = p;
                } else break;
            }
        }
        public int pop() {
            if (heap.isEmpty()) return -1;
            int root = heap.get(0);
            int last = heap.remove(heap.size() - 1);
            if (!heap.isEmpty()) {
                heap.set(0, last);
                siftDown(0);
            }
            return root;
        }
        private void siftDown(int i) {
            int n = heap.size();
            while (2 * i + 1 < n) {
                int largest = i, l = 2 * i + 1, r = 2 * i + 2;
                if (l < n && heap.get(l) > heap.get(largest)) largest = l;
                if (r < n && heap.get(r) > heap.get(largest)) largest = r;
                if (largest != i) {
                    int temp = heap.get(i);
                    heap.set(i, heap.get(largest));
                    heap.set(largest, temp);
                    i = largest;
                } else break;
            }
        }
    }
    public static void main(String[] args) {
        MaxHeap h = new MaxHeap();
        h.push(10); h.push(30); h.push(20); h.push(40);
        System.out.println("Max: " + h.pop()); // 40
        System.out.println("Max: " + h.pop()); // 30
    }
}` }, example: { input: `Insert [10, 30, 20, 5, 40], Pop()`, output: `Extracted: 40, New Root: 30`, explanation: `40 bubbles up to root; after pop, 30 becomes the new maximum.` }, complexity: { time: `Push: O(log n), Pop: O(log n), Peek: O(1)`, space: `O(n) array storage`, explanation: `Height of complete binary tree with n elements is exactly floor(log2(n)).` }, related: { similar: [`Min-Heap`, `Fibonacci Heap`, `Binomial Heap`], confusedWith: [`Binary Search Tree (BST maintains left < root < right; heap maintains parent >= children)`], nextTopic: `Top K Frequent Elements` } }, { id: `lib-kth-largest-element`, name: `Kth Largest Element in an Array`, category: `Heaps and Priority Queues`, difficulty: `Intermediate`, shortDesc: `Find the kth largest element using a Min-Heap of size k in O(n log k) time`, status: `completed`, learnVisualizationId: `heap-kth-largest`, overview: { whatIsIt: `Finds the kth largest element in an unsorted array without fully sorting the array.`, whyNeeded: `Sorting takes O(n log n). Min-heap of size k drops time to O(n log k), ideal when k << n.`, whenToUse: `Top-k leaderboards, streaming quantile estimation, search engine relevance cutoffs.`, prerequisites: [`Min-Heap / PriorityQueue`] }, howItWorks: { steps: [`Maintain a Min-Heap of maximum capacity k.`, `Iterate through the array.`, `Push each element into the min-heap.`, `If heap size exceeds k, pop the smallest element.`, `After visiting all elements, the heap contains the k largest elements, and heap.peek() is the kth largest.`], observations: [`The root of the size-k min-heap is always the smallest of the top-k elements.`], commonMistakes: [`Using a Max-Heap instead of Min-Heap (Max-Heap stores all n elements, taking O(n log n)).`], edgeCases: [`k == 1 (simple maximum).`, `k == n (minimum element).`] }, pseudocode: [`minHeap = []`, `for x in nums:`, `  heappush(minHeap, x)`, `  if len(minHeap) > k: heappop(minHeap)`, `return minHeap[0]`], code: { python: `import heapq

def find_kth_largest(nums: list[int], k: int) -> int:
    min_heap = []
    for x in nums:
        heapq.heappush(min_heap, x)
        if len(min_heap) > k:
            heapq.heappop(min_heap)
    return min_heap[0]

if __name__ == "__main__":
    arr = [3, 2, 1, 5, 6, 4]
    k = 2
    print(f"{k}th largest element:", find_kth_largest(arr, k)) # 5`, java: `import java.util.PriorityQueue;

public class Main {
    public static int findKthLargest(int[] nums, int k) {
        PriorityQueue<Integer> minHeap = new PriorityQueue<>();
        for (int x : nums) {
            minHeap.offer(x);
            if (minHeap.size() > k) {
                minHeap.poll();
            }
        }
        return minHeap.peek();
    }

    public static void main(String[] args) {
        int[] nums = {3, 2, 1, 5, 6, 4};
        int k = 2;
        System.out.println("2nd largest: " + findKthLargest(nums, k)); // 5
    }
}` }, example: { input: `nums = [3, 2, 1, 5, 6, 4], k = 2`, output: `5`, explanation: `The sorted order is [6, 5, 4, 3, 2, 1]. The 2nd largest element is 5.` }, complexity: { time: `O(n log k)`, space: `O(k)`, explanation: `Maintaining a heap of size k takes log k per insertion.` }, related: { similar: [`Quickselect (O(n) average)`, `Top K Frequent Elements`], confusedWith: [`Full sort O(n log n)`], nextTopic: `Top K Frequent Elements` } }], M = [{ id: `lib-graph-bfs`, name: `Breadth-First Search (BFS)`, category: `Graphs`, difficulty: `Beginner`, shortDesc: `Level-by-level graph and tree traversal using a FIFO queue to discover shortest unweighted paths`, status: `completed`, learnVisualizationId: `graph-bfs`, overview: { whatIsIt: `Breadth-First Search starts at a designated source vertex and explores all of its neighbor vertices at the present depth level before moving on to vertices at the next depth level.`, whyNeeded: `Guaranteed to find the shortest path in unweighted graphs, find connected components, and solve level-order exploration.`, whenToUse: `Shortest path in unweighted networks, web crawlers, social network connection distances (degrees of separation), peer-to-peer torrent discovery.`, prerequisites: [`Adjacency List representation`, `Queue data structure (FIFO)`, `Visited Set`] }, howItWorks: { steps: [`Initialize an empty queue and visited set.`, `Enqueue source vertex and add it to visited.`, `While queue is not empty:`, `  Dequeue current vertex u.`, `  For each adjacent neighbor v of u:`, `    If v has not been visited:`, `      Mark v as visited.`, `      Enqueue v.`, `Continues until all reachable vertices are visited.`], observations: [`Visiting vertices layer-by-layer guarantees that when a target node is first dequeued, it is reached via the minimum possible number of edges.`, `A visited set is essential to prevent infinite cycles in cyclic graphs.`], commonMistakes: [`Marking node as visited upon dequeue instead of upon enqueue (causes duplicate nodes in queue, inflating memory).`], edgeCases: [`Disconnected graph (requires outer loop over all vertices).`, `Graph with cycles.`] }, pseudocode: [`function bfs(graph, start):`, `    queue = [start], visited = {start}`, `    while queue is not empty:`, `        u = queue.pop(0)`, `        process(u)`, `        for v in graph[u]:`, `            if v not in visited:`, `                visited.add(v)`, `                queue.append(v)`], code: { python: `from collections import deque

def bfs(graph: dict[str, list[str]], start: str) -> list[str]:
    visited = {start}
    queue = deque([start])
    order = []
    
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in graph.get(u, []):
            if v not in visited:
                visited.add(v)
                queue.append(v)
                
    return order

if __name__ == "__main__":
    # Directed / Undirected adjacency list
    graph = {
        'A': ['B', 'C'],
        'B': ['A', 'D', 'E'],
        'C': ['A', 'F'],
        'D': ['B'],
        'E': ['B', 'F'],
        'F': ['C', 'E']
    }
    print("BFS Traversal from 'A':", bfs(graph, 'A'))`, java: `import java.util.*;

public class Main {
    public static List<String> bfs(Map<String, List<String>> graph, String start) {
        List<String> order = new ArrayList<>();
        Set<String> visited = new HashSet<>();
        Queue<String> queue = new LinkedList<>();

        visited.add(start);
        queue.offer(start);

        while (!queue.isEmpty()) {
            String u = queue.poll();
            order.add(u);
            for (String v : graph.getOrDefault(u, Collections.emptyList())) {
                if (!visited.contains(v)) {
                    visited.add(v);
                    queue.offer(v);
                }
            }
        }
        return order;
    }

    public static void main(String[] args) {
        Map<String, List<String>> graph = new HashMap<>();
        graph.put("A", Arrays.asList("B", "C"));
        graph.put("B", Arrays.asList("A", "D", "E"));
        graph.put("C", Arrays.asList("A", "F"));
        graph.put("D", Arrays.asList("B"));
        graph.put("E", Arrays.asList("B", "F"));
        graph.put("F", Arrays.asList("C", "E"));

        System.out.println("BFS: " + bfs(graph, "A"));
    }
}` }, example: { input: `Graph with vertices A, B, C, D, E, F starting at A`, output: `["A", "B", "C", "D", "E", "F"]`, explanation: `Level 0: A; Level 1: B, C; Level 2: D, E, F.` }, complexity: { time: `O(V + E)`, space: `O(V)`, explanation: `Every vertex is enqueued once O(V), and every edge is explored once O(E).` }, related: { similar: [`Depth-First Search (DFS)`, `Dijkstra's Algorithm`, `Bidirectional BFS`], confusedWith: [`DFS (uses Stack or recursion, goes deep first)`], nextTopic: `Depth-First Search (DFS)` } }, { id: `lib-graph-dfs`, name: `Depth-First Search (DFS)`, category: `Graphs`, difficulty: `Beginner`, shortDesc: `Explore branch paths as deeply as possible before backtracking`, status: `completed`, learnVisualizationId: `graph-dfs`, overview: { whatIsIt: `Depth-First Search starts at the root or arbitrary node and explores as far as possible along each branch before backtracking.`, whyNeeded: `Ideal for topological sorting, cycle detection, strongly connected components, maze solving, and game state trees.`, whenToUse: `Detecting cycles, finding connected components, topological ordering, backtracking puzzles (Sudoku, N-Queens).`, prerequisites: [`Recursion / Stack`, `Adjacency List`, `Visited tracking`] }, howItWorks: { steps: [`Mark current vertex as visited.`, `Process/record current vertex.`, `For each unvisited neighbor v: recursively invoke dfs(v).`, `Backtrack when all neighbors of current vertex are visited.`], observations: [`Naturally maps to the call stack.`], commonMistakes: [`StackOverflowError on deep graphs (use iterative stack for deep graphs).`], edgeCases: [`Graph with multiple disconnected components.`] }, pseudocode: [`def dfs(u, visited):`, `  visited.add(u)`, `  visit(u)`, `  for v in graph[u]:`, `    if v not in visited: dfs(v, visited)`], code: { python: `def dfs(graph: dict[str, list[str]], start: str) -> list[str]:
    visited = set()
    order = []
    
    def explore(u: str):
        visited.add(u)
        order.append(u)
        for v in graph.get(u, []):
            if v not in visited:
                explore(v)
                
    explore(start)
    return order

if __name__ == "__main__":
    g = {'A': ['B', 'C'], 'B': ['D', 'E'], 'C': ['F'], 'D': [], 'E': [], 'F': []}
    print("DFS:", dfs(g, 'A'))`, java: `import java.util.*;

public class Main {
    public static List<String> dfs(Map<String, List<String>> graph, String start) {
        List<String> order = new ArrayList<>();
        Set<String> visited = new HashSet<>();
        explore(graph, start, visited, order);
        return order;
    }

    private static void explore(Map<String, List<String>> graph, String u, Set<String> visited, List<String> order) {
        visited.add(u);
        order.add(u);
        for (String v : graph.getOrDefault(u, Collections.emptyList())) {
            if (!visited.contains(v)) {
                explore(graph, v, visited, order);
            }
        }
    }

    public static void main(String[] args) {
        Map<String, List<String>> g = new HashMap<>();
        g.put("A", Arrays.asList("B", "C"));
        g.put("B", Arrays.asList("D", "E"));
        g.put("C", Collections.singletonList("F"));
        System.out.println("DFS: " + dfs(g, "A"));
    }
}` }, example: { input: `Graph A -> (B, C), B -> (D, E), C -> F`, output: `["A", "B", "D", "E", "C", "F"]`, explanation: `Dives down branch A -> B -> D before backtracking to E and then C -> F.` }, complexity: { time: `O(V + E)`, space: `O(V)`, explanation: `Traverses each vertex and edge once; recursion stack bounded by V.` }, related: { similar: [`Breadth-First Search`, `Tarjan's Algorithm`, `Kosaraju's Algorithm`], confusedWith: [`BFS (uses Queue, level order)`], nextTopic: `Dijkstra's Shortest Path` } }, { id: `lib-dijkstra`, name: `Dijkstra's Shortest Path Algorithm`, category: `Graphs`, difficulty: `Intermediate`, shortDesc: `Find single-source shortest path in non-negative weighted graphs using a Priority Queue`, status: `completed`, learnVisualizationId: `graph-dijkstra`, overview: { whatIsIt: `Dijkstra's algorithm computes the shortest path from a single source vertex to all other vertices in a weighted graph with non-negative edge weights.`, whyNeeded: `BFS only works on unweighted graphs. Dijkstra guarantees optimal route distance on weighted transportation and communication networks.`, whenToUse: `GPS mapping (Google Maps, routing), OSPF internet network routing protocols, flight travel cost optimization.`, prerequisites: [`Graph Adjacency List with edge weights`, `Min-Priority Queue / Heap`, `Greedy edge relaxation`] }, howItWorks: { steps: [`Initialize dist table: dist[source] = 0; dist[v] = infinity for all other vertices.`, `Insert (0, source) into Min-Priority Queue.`, `While priority queue is not empty:`, `  Extract node u with minimum tentative distance d.`, `  If d > dist[u]: continue (stale entry).`, `  For each neighbor v with edge weight w:`, `    If dist[u] + w < dist[v]:`, `      dist[v] = dist[u] + w (Relaxation)`, `      Push (dist[v], v) into priority queue.`, `Return dist map containing shortest distances.`], observations: [`CRITICAL: Requires non-negative edge weights (weights >= 0). For negative weights, use Bellman-Ford.`, `Greedy property: once a vertex is finalized with min distance, its shortest path cannot be improved.`], commonMistakes: [`Using Dijkstra on graphs with negative edge weights (can cycle infinitely or produce incorrect distances).`, `Not discarding stale elements from the priority queue in languages without decrease-key.`], edgeCases: [`Unreachable vertices (remain at infinity).`, `Graph with multiple equal shortest paths.`] }, pseudocode: [`dist = {v: inf for v in vertices}; dist[source] = 0`, `pq = [(0, source)]`, `while pq is not empty:`, `  (d, u) = pq.pop_min()`, `  if d > dist[u]: continue`, `  for (v, weight) in graph[u]:`, `    if dist[u] + weight < dist[v]:`, `      dist[v] = dist[u] + weight`, `      pq.push((dist[v], v))`], code: { python: `import heapq

def dijkstra(graph: dict[str, list[tuple[str, int]]], source: str) -> dict[str, float]:
    dist = {node: float('inf') for node in graph}
    dist[source] = 0
    pq = [(0, source)]
    
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, weight in graph.get(u, []):
            new_dist = dist[u] + weight
            if new_dist < dist[v]:
                dist[v] = new_dist
                heapq.heappush(pq, (new_dist, v))
                
    return dist

if __name__ == "__main__":
    graph = {
        'A': [('B', 4), ('C', 2)],
        'B': [('D', 5)],
        'C': [('B', 1), ('E', 3)],
        'D': [],
        'E': [('D', 2)]
    }
    print("Shortest distances from 'A':", dijkstra(graph, 'A'))`, java: `import java.util.*;

public class Main {
    static class Edge {
        String to; int weight;
        Edge(String t, int w) { to = t; weight = w; }
    }

    static class NodeDist implements Comparable<NodeDist> {
        String node; int dist;
        NodeDist(String n, int d) { node = n; dist = d; }
        public int compareTo(NodeDist o) { return Integer.compare(this.dist, o.dist); }
    }

    public static Map<String, Integer> dijkstra(Map<String, List<Edge>> graph, String source) {
        Map<String, Integer> dist = new HashMap<>();
        for (String node : graph.keySet()) dist.put(node, Integer.MAX_VALUE);
        dist.put(source, 0);

        PriorityQueue<NodeDist> pq = new PriorityQueue<>();
        pq.offer(new NodeDist(source, 0));

        while (!pq.isEmpty()) {
            NodeDist curr = pq.poll();
            if (curr.dist > dist.get(curr.node)) continue;

            for (Edge e : graph.getOrDefault(curr.node, Collections.emptyList())) {
                int newDist = curr.dist + e.weight;
                if (newDist < dist.get(e.to)) {
                    dist.put(e.to, newDist);
                    pq.offer(new NodeDist(e.to, newDist));
                }
            }
        }
        return dist;
    }

    public static void main(String[] args) {
        Map<String, List<Edge>> g = new HashMap<>();
        g.put("A", Arrays.asList(new Edge("B", 4), new Edge("C", 2)));
        g.put("B", Collections.singletonList(new Edge("D", 5)));
        g.put("C", Arrays.asList(new Edge("B", 1), new Edge("E", 3)));
        g.put("D", Collections.emptyList());
        g.put("E", Collections.singletonList(new Edge("D", 2)));

        System.out.println("Distances from A: " + dijkstra(g, "A"));
    }
}` }, example: { input: `Weighted graph starting at A: A->B (4), A->C (2), C->B (1), C->E (3), E->D (2), B->D (5)`, output: `{A: 0, B: 3, C: 2, D: 7, E: 5}`, explanation: `Shortest path to B is A -> C -> B with cost 2 + 1 = 3 (better than direct A -> B cost 4). Shortest path to D is A -> C -> E -> D with cost 2 + 3 + 2 = 7.` }, complexity: { time: `O((V + E) log V)`, space: `O(V)`, bestCase: `O(E + V log V)`, averageCase: `O((V + E) log V)`, worstCase: `O((V + E) log V)`, explanation: `Every vertex extracted from Min-Heap (V log V); every edge relaxed and pushed into Min-Heap (E log V).` }, related: { similar: [`Bellman-Ford (supports negative weights)`, `Floyd-Warshall (all-pairs shortest paths)`, `A* Search (heuristic)`], confusedWith: [`BFS (only for unweighted graphs)`, `Prim's Algorithm (finds MST, not single-source shortest path)`], nextTopic: `Bellman-Ford Algorithm` } }, { id: `lib-topological-sort`, name: `Topological Sort (Kahn's Algorithm)`, category: `Graphs`, difficulty: `Intermediate`, shortDesc: `Linear ordering of vertices in a Directed Acyclic Graph (DAG) such that every directed edge u -> v has u before v`, status: `completed`, learnVisualizationId: `graph-topological-sort`, overview: { whatIsIt: `Topological sorting orders vertices in a DAG so that for every directed edge u -> v, vertex u appears before vertex v in the ordering.`, whyNeeded: `Essential for task scheduling with prerequisites, compiler build dependency resolution (Makefile), package managers (npm, pip).`, whenToUse: `Course schedule prerequisites, task dependency ordering, detecting cycles in directed graphs.`, prerequisites: [`Directed Acyclic Graph (DAG)`, `In-degree calculation`, `Queue`] }, howItWorks: { steps: [`Calculate in-degree (number of incoming edges) for every vertex.`, `Enqueue all vertices with in-degree == 0 (no prerequisites).`, `While queue is not empty:`, `  Dequeue u and append to topological order list.`, `  For each neighbor v of u: decrement in-degree[v] by 1.`, `  If in-degree[v] reaches 0: enqueue v.`, `If order length == V: return topological order. Else: graph has a cycle!`], observations: [`If the resulting order contains fewer than V vertices, a directed cycle exists.`], commonMistakes: [`Applying to undirected graphs or graphs containing cycles.`], edgeCases: [`Graph with multiple valid topological sort orders.`] }, pseudocode: [`inDegree = {v: 0 for v in vertices}`, `for u in graph: for v in graph[u]: inDegree[v]++`, `queue = [v for v in vertices if inDegree[v] == 0]`, `order = []`, `while queue: u = queue.pop(0); order.append(u); decrement neighbors; if 0: enqueue`, `return order if len(order) == V else CYCLE`], code: { python: `from collections import deque

def topological_sort_kahn(num_courses: int, prerequisites: list[list[int]]) -> list[int]:
    adj = {i: [] for i in range(num_courses)}
    in_degree = [0] * num_courses
    
    for dest, src in prerequisites:
        adj[src].append(dest)
        in_degree[dest] += 1
        
    queue = deque([i for i in range(num_courses) if in_degree[i] == 0])
    order = []
    
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in adj[u]:
            in_degree[v] -= 1
            if in_degree[v] == 0:
                queue.append(v)
                
    return order if len(order) == num_courses else []

if __name__ == "__main__":
    courses = 4
    prereqs = [[1, 0], [2, 0], [3, 1], [3, 2]]
    print("Course Order:", topological_sort_kahn(courses, prereqs))`, java: `import java.util.*;

public class Main {
    public static int[] findOrder(int numCourses, int[][] prerequisites) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < numCourses; i++) adj.add(new ArrayList<>());
        int[] inDegree = new int[numCourses];

        for (int[] p : prerequisites) {
            adj.get(p[1]).add(p[0]);
            inDegree[p[0]]++;
        }

        Queue<Integer> queue = new LinkedList<>();
        for (int i = 0; i < numCourses; i++) if (inDegree[i] == 0) queue.offer(i);

        int[] order = new int[numCourses];
        int idx = 0;
        while (!queue.isEmpty()) {
            int u = queue.poll();
            order[idx++] = u;
            for (int v : adj.get(u)) {
                if (--inDegree[v] == 0) queue.offer(v);
            }
        }
        return idx == numCourses ? order : new int[0];
    }

    public static void main(String[] args) {
        int courses = 4;
        int[][] prereqs = {{1, 0}, {2, 0}, {3, 1}, {3, 2}};
        int[] res = findOrder(courses, prereqs);
        System.out.println("Order: " + Arrays.toString(res));
    }
}` }, example: { input: `4 courses, prerequisites: [1, 0], [2, 0], [3, 1], [3, 2]`, output: `[0, 1, 2, 3]`, explanation: `Course 0 has 0 prerequisites. Finishing 0 unlocks 1 and 2, which then unlocks course 3.` }, complexity: { time: `O(V + E)`, space: `O(V + E)`, explanation: `Calculates in-degrees and processes each vertex and edge once.` }, related: { similar: [`DFS-based Topological Sort (using Postorder stack)`, `Alien Dictionary`], confusedWith: [`Dijkstra's algorithm`], nextTopic: `Disjoint Set Union (Union-Find)` } }], N = [{ id: `dp-knapsack-01`, name: `0/1 Knapsack Problem`, category: `Greedy and Dynamic Programming`, difficulty: `Intermediate`, shortDesc: `Maximize the total value of packed items without exceeding weight capacity W, picking each item at most once.`, status: `completed`, learnVisualizationId: `dp-knapsack-01`, overview: { whatIsIt: `Given weights and values of N items, determine the maximum value subset of items that can be placed in a knapsack of capacity W. Each item cannot be divided and can only be chosen 0 or 1 time.`, whyNeeded: `Serves as the quintessential blueprint for 2D dynamic programming, subset sum, partition problems, and resource budget optimization.`, whenToUse: `When optimizing value under a strict scalar constraint where greedy selection fails due to item indivisibility.`, prerequisites: [`Recursion and Decision Trees`, `Memoization & 2D Tabulation`, `Optimal Substructure`] }, howItWorks: { steps: [`Define state DP[i][w]: the maximum value achievable considering the first i items with remaining capacity w.`, `Initialize a DP table of dimensions (N+1) x (W+1) with 0s.`, `For each item i from 1 to N:`, `  If weight[i-1] > w: cannot pick item i, so DP[i][w] = DP[i-1][w].`, `  Else: choose max between excluding item i (DP[i-1][w]) and including item i (value[i-1] + DP[i-1][w - weight[i-1]]).`, `Return DP[N][W] as the optimal value.`], observations: [`Greedy approach (picking highest value/weight ratio) fails for 0/1 Knapsack because items cannot be split.`, `Can be space-optimized to 1D array of size W+1 by iterating capacity backward from W down to weight[i-1].`, `Time complexity is pseudo-polynomial because it depends on capacity W, not just number of items N.`], commonMistakes: [`1D space optimization: iterating capacity forwards instead of backwards, which erroneously allows the same item to be picked multiple times (Unbounded Knapsack).`, `Off-by-one errors mapping between 0-indexed items and 1-indexed DP tables.`, `Using float capacities directly in index-based arrays without scaling.`], edgeCases: [`Capacity W = 0 -> value 0`, `Empty items list -> value 0`, `All items heavier than W -> value 0`, `Exact capacity fit`] }, pseudocode: [`function knapsack01(weights, values, W):`, `    dp = array of size (W + 1) filled with 0`, `    for i from 0 to N - 1:`, `        for w from W down to weights[i]:`, `            dp[w] = max(dp[w], values[i] + dp[w - weights[i]])`, `    return dp[W]`], code: { python: `from typing import List

def knapsack_01(weights: List[int], values: List[int], capacity: int) -> int:
    """Solve 0/1 Knapsack using 1D space-optimized DP."""
    dp = [0] * (capacity + 1)
    
    for w_i, v_i in zip(weights, values):
        # Iterate backwards to ensure each item is used at most once
        for cap in range(capacity, w_i - 1, -1):
            dp[cap] = max(dp[cap], v_i + dp[cap - w_i])
            
    return dp[capacity]

if __name__ == "__main__":
    weights = [2, 3, 4, 5]
    values = [3, 4, 5, 8]
    capacity = 8
    
    max_val = knapsack_01(weights, values, capacity)
    print(f"Weights:  {weights}")
    print(f"Values:   {values}")
    print(f"Capacity: {capacity}")
    print(f"Max Knapsack Value: {max_val}")  # Expected: 12 (items weights 3 + 5 -> values 4 + 8 = 12)
`, java: `public class Main {
    public static int knapsack01(int[] weights, int[] values, int capacity) {
        int[] dp = new int[capacity + 1];

        for (int i = 0; i < weights.length; i++) {
            int w = weights[i];
            int v = values[i];
            // Iterate backwards from capacity to weight
            for (int cap = capacity; cap >= w; cap--) {
                dp[cap] = Math.max(dp[cap], v + dp[cap - w]);
            }
        }

        return dp[capacity];
    }

    public static void main(String[] args) {
        int[] weights = {2, 3, 4, 5};
        int[] values = {3, 4, 5, 8};
        int capacity = 8;

        int result = knapsack01(weights, values, capacity);
        System.out.println("Max Knapsack Value: " + result);
    }
}` }, example: { input: `weights = [2, 3, 4, 5], values = [3, 4, 5, 8], W = 8`, output: `12`, explanation: `Optimal combination is item 2 (wt 3, val 4) and item 4 (wt 5, val 8): total weight 8 <= 8, total value 12.`, dryRunTable: [{ step: 1, state: `Item 1 (w=2, v=3)`, action: `Update dp[8..2]: dp[2]=3, dp[3]=3.. dp[8]=3`, variables: `cap 8: val 3` }, { step: 2, state: `Item 2 (w=3, v=4)`, action: `Update dp[8..3]: dp[5]=max(3, 4+dp[2])=7, dp[3]=4`, variables: `cap 5: val 7` }, { step: 3, state: `Item 3 (w=4, v=5)`, action: `Update dp[8..4]: dp[7]=max(7, 5+dp[3])=9, dp[6]=8`, variables: `cap 7: val 9` }, { step: 4, state: `Item 4 (w=5, v=8)`, action: `Update dp[8..5]: dp[8]=max(9, 8+dp[3])=12`, variables: `cap 8: val 12 (Optimal)` }] }, complexity: { time: `O(N * W)`, space: `O(W) auxiliary space`, bestCase: `O(N * W)`, averageCase: `O(N * W)`, worstCase: `O(N * W)`, explanation: `Iterates through each of the N items and checks capacities from W down to weight. Space is optimized to a single 1D array of size W + 1.` }, related: { similar: [`Unbounded Knapsack`, `Subset Sum Problem`, `Partition Equal Subset`], confusedWith: [`Fractional Knapsack (Greedy is optimal)`, `Coin Change`], nextTopic: `Coin Change and Longest Common Subsequence` } }, { id: `dp-coin-change`, name: `Coin Change Problem (Fewest Coins)`, category: `Greedy and Dynamic Programming`, difficulty: `Intermediate`, shortDesc: `Compute the fewest number of coins needed to make up a given target amount using unlimited coin denominations.`, status: `completed`, learnVisualizationId: `dp-coin-change`, overview: { whatIsIt: `Find the minimum number of coins from a given list of denominations that sum up exactly to a target amount. Each denomination can be used infinitely many times.`, whyNeeded: `Standard example of unbounded knapsack and bottom-up dynamic programming. Shows why greedy fails for general currency systems.`, whenToUse: `When finding optimal combinations with unbounded repetitions (e.g., change-making, minimal step problems).`, prerequisites: [`1D DP Arrays`, `Subproblem Overlap`, `Infinity Sentinels`] }, howItWorks: { steps: [`Create a DP array of size (amount + 1) filled with infinity (or amount + 1) to represent unreachable amounts.`, `Set base case: dp[0] = 0 (zero coins are needed to make amount 0).`, "For each value `i` from 1 to `amount`:", "  For each coin `c` in coins:", `    If i - c >= 0: dp[i] = min(dp[i], dp[i - c] + 1)`, `If dp[amount] is still infinity, return -1 (impossible), else return dp[amount].`], observations: [`Greedy choice (picking the largest coin first) works for canonical denominations (like US coins: 1, 5, 10, 25), but fails for arbitrary systems (e.g., coins [1, 3, 4] for amount 6: greedy gives 4+1+1=3 coins, optimal is 3+3=2 coins).`, `State depends only on previous amounts, leading to straightforward O(amount * len(coins)) complexity.`], commonMistakes: [`Using integer MAX_VALUE in Java without checking for overflow when adding +1.`, `Returning 0 when amount cannot be formed instead of -1.`, `Failing to handle amount = 0 base case.`], edgeCases: [`amount = 0 -> returns 0`, `Impossible amount (e.g., coins [2], amount 3) -> returns -1`, `Single coin matches amount -> returns 1`] }, pseudocode: [`function coinChange(coins, amount):`, `    dp = array of size (amount + 1) filled with infinity`, `    dp[0] = 0`, `    for i from 1 to amount:`, `        for coin in coins:`, `            if i - coin >= 0:`, `                dp[i] = min(dp[i], dp[i - coin] + 1)`, `    return dp[amount] if dp[amount] != infinity else -1`], code: { python: `from typing import List

def coin_change(coins: List[int], amount: int) -> int:
    """Return fewest coins needed to make amount, or -1 if impossible."""
    if amount == 0:
        return 0
        
    # Sentinel value larger than any possible answer
    inf = amount + 1
    dp = [inf] * (amount + 1)
    dp[0] = 0
    
    for i in range(1, amount + 1):
        for coin in coins:
            if i - coin >= 0:
                dp[i] = min(dp[i], dp[i - coin] + 1)
                
    return dp[amount] if dp[amount] != inf else -1

if __name__ == "__main__":
    coins = [1, 3, 4]
    amount = 6
    ans = coin_change(coins, amount)
    print(f"Coins: {coins}, Target: {amount}")
    print(f"Fewest coins: {ans}")  # Output: 2 (3 + 3)
`, java: `import java.util.Arrays;

public class Main {
    public static int coinChange(int[] coins, int amount) {
        if (amount == 0) return 0;

        int max = amount + 1;
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, max);
        dp[0] = 0;

        for (int i = 1; i <= amount; i++) {
            for (int coin : coins) {
                if (i - coin >= 0) {
                    dp[i] = Math.min(dp[i], dp[i - coin] + 1);
                }
            }
        }

        return dp[amount] > amount ? -1 : dp[amount];
    }

    public static void main(String[] args) {
        int[] coins = {1, 3, 4};
        int amount = 6;
        int result = coinChange(coins, amount);
        System.out.println("Fewest coins needed for " + amount + ": " + result);
    }
}` }, example: { input: `coins = [1, 3, 4], amount = 6`, output: `2`, explanation: `3 + 3 = 6 using 2 coins. A greedy choice of 4 leaves 2, needing two 1s (3 coins total), which is suboptimal.`, dryRunTable: [{ step: 1, state: `dp[0]=0`, action: `Initialize base case`, variables: `amount 0 -> 0` }, { step: 2, state: `i=1`, action: `min(dp[0]+1) with coin 1`, variables: `dp[1] = 1` }, { step: 3, state: `i=2`, action: `min(dp[1]+1) with coin 1`, variables: `dp[2] = 2` }, { step: 4, state: `i=3`, action: `min(dp[2]+1, dp[0]+1) -> coin 3 is 1 coin`, variables: `dp[3] = 1` }, { step: 5, state: `i=4`, action: `min(dp[3]+1, dp[1]+1, dp[0]+1) -> coin 4 is 1 coin`, variables: `dp[4] = 1` }, { step: 6, state: `i=5`, action: `min(dp[4]+1, dp[2]+1, dp[1]+1)`, variables: `dp[5] = 2 (4+1 or 1+4)` }, { step: 7, state: `i=6`, action: `min(dp[5]+1, dp[3]+1 with coin 3)=2`, variables: `dp[6] = 2 (3+3)` }] }, complexity: { time: `O(amount * len(coins))`, space: `O(amount) space`, explanation: `Computes optimal solution for every sub-amount from 1 to target by checking each available coin.` }, related: { similar: [`Coin Change II (total number of ways)`, `Climbing Stairs`, `Minimum Path Sum`], confusedWith: [`Greedy Coin Change (only works on canonical coin sets)`], nextTopic: `Greedy Interval Scheduling` } }, { id: `greedy-activity-selection`, name: `Activity Selection / Interval Scheduling`, category: `Greedy and Dynamic Programming`, difficulty: `Beginner`, shortDesc: `Schedule maximum non-overlapping intervals by greedily picking events that finish earliest.`, status: `completed`, learnVisualizationId: `greedy-activity-selection`, overview: { whatIsIt: `Select the maximum number of mutually compatible activities that can be performed by a single resource, where each activity has a start time and a finish time.`, whyNeeded: `Canonical proof of greedy choice property: selecting the earliest finishing compatible activity always leaves maximum room for remaining activities.`, whenToUse: `Meeting room bookings, task scheduling, CPU burst planning, and interval conflict resolution.`, prerequisites: [`Sorting by Custom Key`, `Interval Overlap Logic`, `Greedy Choice Proof`] }, howItWorks: { steps: [`Sort all activities in ascending order of their finish times.`, `Always pick the first activity (it finishes earliest).`, `For each subsequent activity:`, `  If its start time >= finish time of the last chosen activity, select it and update the last finish time.`, `  Otherwise, skip it (conflict).`, `Return the list or count of scheduled activities.`], observations: [`Sorting by finish time is provably optimal; sorting by start time or shortest duration can produce suboptimal results.`, `Once sorted, the scan requires only a single pass O(n).`], commonMistakes: [`Sorting by start time instead of finish time.`, "Using strict greater than (`>`) when equal start and finish times are allowed.", `Failing to keep track of the previously accepted activity's finish time.`], edgeCases: [`All activities overlap -> returns 1`, `No activities overlap -> returns all N`, `Multiple activities with identical finish times`] }, pseudocode: [`function activitySelection(activities):`, `    sort activities by finish_time ascending`, `    selected = [activities[0]]`, `    last_finish = activities[0].finish`, `    for i from 1 to length(activities) - 1:`, `        if activities[i].start >= last_finish:`, `            selected.append(activities[i])`, `            last_finish = activities[i].finish`, `    return selected`], code: { python: `from typing import List, Tuple

def max_activities(activities: List[Tuple[int, int]]) -> List[Tuple[int, int]]:
    """Return the maximal set of non-overlapping activities (start, end)."""
    if not activities:
        return []

    # Sort strictly by end/finish time
    sorted_acts = sorted(activities, key=lambda x: x[1])
    
    selected = [sorted_acts[0]]
    last_finish = sorted_acts[0][1]

    for start, end in sorted_acts[1:]:
        if start >= last_finish:
            selected.append((start, end))
            last_finish = end

    return selected

if __name__ == "__main__":
    # (start, end)
    events = [(1, 4), (3, 5), (0, 6), (5, 7), (3, 9), (5, 9), (6, 10), (8, 11), (8, 12), (2, 14), (12, 16)]
    scheduled = max_activities(events)
    print(f"Total events available: {len(events)}")
    print(f"Max non-overlapping scheduled ({len(scheduled)} events):")
    for start, end in scheduled:
        print(f"  Activity [{start} -> {end}]")
`, java: `import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

public class Main {
    static class Activity {
        int start, finish;
        Activity(int s, int f) { this.start = s; this.finish = f; }
        @Override
        public String toString() { return "[" + start + " -> " + finish + "]"; }
    }

    public static List<Activity> maxActivities(Activity[] acts) {
        List<Activity> selected = new ArrayList<>();
        if (acts.length == 0) return selected;

        // Sort by finish time
        Arrays.sort(acts, Comparator.comparingInt(a -> a.finish));

        selected.add(acts[0]);
        int lastFinish = acts[0].finish;

        for (int i = 1; i < acts.length; i++) {
            if (acts[i].start >= lastFinish) {
                selected.add(acts[i]);
                lastFinish = acts[i].finish;
            }
        }

        return selected;
    }

    public static void main(String[] args) {
        Activity[] events = {
            new Activity(1, 4), new Activity(3, 5), new Activity(0, 6),
            new Activity(5, 7), new Activity(3, 9), new Activity(5, 9),
            new Activity(6, 10), new Activity(8, 11), new Activity(8, 12),
            new Activity(2, 14), new Activity(12, 16)
        };

        List<Activity> result = maxActivities(events);
        System.out.println("Maximum scheduled activities: " + result.size());
        for (Activity a : result) {
            System.out.println("  " + a);
        }
    }
}` }, example: { input: `events = [(1,4), (3,5), (0,6), (5,7), (3,9), (5,9), (6,10), (8,11), (8,12), (2,14), (12,16)]`, output: `4 events: [(1,4), (5,7), (8,11), (12,16)]`, explanation: `Picking earliest finishers guarantees maximal non-overlapping intervals without conflicting.`, dryRunTable: [{ step: 1, state: `Pick (1,4)`, action: `Earliest finish: select (1,4)`, variables: `last_finish = 4` }, { step: 2, state: `Check (3,5)`, action: `3 < 4 (conflict) -> Reject`, variables: `last_finish = 4` }, { step: 3, state: `Check (0,6)`, action: `0 < 4 (conflict) -> Reject`, variables: `last_finish = 4` }, { step: 4, state: `Check (5,7)`, action: `5 >= 4 (compatible) -> Accept`, variables: `last_finish = 7` }, { step: 5, state: `Check (6,10)`, action: `6 < 7 (conflict) -> Reject`, variables: `last_finish = 7` }, { step: 6, state: `Check (8,11)`, action: `8 >= 7 (compatible) -> Accept`, variables: `last_finish = 11` }, { step: 7, state: `Check (12,16)`, action: `12 >= 11 (compatible) -> Accept`, variables: `last_finish = 16` }] }, complexity: { time: `O(N log N) due to sorting`, space: `O(1) auxiliary space (or O(N) to store result)`, bestCase: `O(N log N)`, averageCase: `O(N log N)`, worstCase: `O(N log N)`, explanation: `Sorting the N activities takes O(N log N). The greedy linear pass takes O(N).` }, related: { similar: [`Merge Intervals`, `Non-overlapping Intervals`, `Meeting Rooms II`], confusedWith: [`Interval Coloring / Minimum Rooms (requires min-heap)`], nextTopic: `Tries and Bit Manipulation` } }], P = [{ id: `trie-prefix-tree`, name: `Trie (Prefix Tree) Insert & Search`, category: `Tries and Bit Manipulation`, difficulty: `Intermediate`, shortDesc: `Tree data structure for high-performance string retrieval, autocomplete, and prefix matching.`, status: `completed`, learnVisualizationId: `trie-insert`, overview: { whatIsIt: `A Trie (pronounced "try" or "tree") is an ordered tree data structure used to store a dynamic set of strings where keys are usually strings. Unlike a binary search tree, no node in the tree stores the key associated with that node; instead, its position in the tree defines the key with which it is associated.`, whyNeeded: `Enables O(L) search, prefix matching, and insertion where L is the key length, completely independent of the total number of words N in the dataset.`, whenToUse: `Autocomplete, spell checkers, IP routing (longest prefix match), predictive text engines, and word game solvers (Boggle/Scrabble).`, prerequisites: [`Tree Fundamentals`, `Hash Maps / Fixed 26-element Arrays`, `String Character Indexing`] }, howItWorks: { steps: ["Each TrieNode contains a mapping from character to child TrieNode, plus a boolean flag `isEndOfWord`.", "Insert(word): Start at root. For each character c in word, check if root.children has c. If not, create a new child TrieNode. Move pointer to child. At the last character, set `isEndOfWord = true`.", "Search(word): Traverse from root character by character. If any character is missing in children, return false. At end of word, return `isEndOfWord`.", "StartsWith(prefix): Same traversal as search, but return true if the entire prefix exists, regardless of `isEndOfWord`."], observations: [`Common prefixes share ancestor nodes, drastically compressing memory for large natural language dictionaries.`, `Prefix matching requires zero string scanning\u2014just direct pointer walks down the tree.`], commonMistakes: ["Returning `true` in `search()` just because the prefix exists, forgetting to check `isEndOfWord`.", `Memory overhead with naive 26-child array when alphabet is large (Unicode/UTF-8); use a Hash Map per node instead.`, `Not handling empty strings gracefully.`], edgeCases: [`Empty string "" inserted or searched`, `Searching a prefix that is not a complete word`, `Word is substring of another word`] }, pseudocode: [`class TrieNode:`, `    children = map of char -> TrieNode`, `    isEndOfWord = false`, ``, `function insert(word):`, `    curr = root`, `    for char in word:`, `        if char not in curr.children: curr.children[char] = TrieNode()`, `        curr = curr.children[char]`, `    curr.isEndOfWord = true`], code: { python: `from typing import Dict

class TrieNode:
    def __init__(self):
        self.children: Dict[str, TrieNode] = {}
        self.is_end_of_word: bool = False

class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word: str) -> None:
        """Inserts a word into the trie."""
        curr = self.root
        for ch in word:
            if ch not in curr.children:
                curr.children[ch] = TrieNode()
            curr = curr.children[ch]
        curr.is_end_of_word = True

    def search(self, word: str) -> bool:
        """Returns True if the word is in the trie."""
        curr = self.root
        for ch in word:
            if ch not in curr.children:
                return False
            curr = curr.children[ch]
        return curr.is_end_of_word

    def starts_with(self, prefix: str) -> bool:
        """Returns True if there is any word in the trie starting with the given prefix."""
        curr = self.root
        for ch in prefix:
            if ch not in curr.children:
                return False
            curr = curr.children[ch]
        return True

if __name__ == "__main__":
    trie = Trie()
    words = ["apple", "app", "application", "bat", "batch"]
    for w in words:
        trie.insert(w)
        
    print(f"Inserted: {words}")
    print(f"Search 'app': {trie.search('app')}")           # True
    print(f"Search 'appl': {trie.search('appl')}")         # False
    print(f"StartsWith 'app': {trie.starts_with('app')}")   # True
    print(f"StartsWith 'cat': {trie.starts_with('cat')}")   # False
`, java: `import java.util.HashMap;
import java.util.Map;

public class Main {
    static class TrieNode {
        Map<Character, TrieNode> children = new HashMap<>();
        boolean isEndOfWord = false;
    }

    static class Trie {
        private final TrieNode root = new TrieNode();

        public void insert(String word) {
            TrieNode curr = root;
            for (char ch : word.toCharArray()) {
                curr.children.putIfAbsent(ch, new TrieNode());
                curr = curr.children.get(ch);
            }
            curr.isEndOfWord = true;
        }

        public boolean search(String word) {
            TrieNode curr = root;
            for (char ch : word.toCharArray()) {
                if (!curr.children.containsKey(ch)) return false;
                curr = curr.children.get(ch);
            }
            return curr.isEndOfWord;
        }

        public boolean startsWith(String prefix) {
            TrieNode curr = root;
            for (char ch : prefix.toCharArray()) {
                if (!curr.children.containsKey(ch)) return false;
                curr = curr.children.get(ch);
            }
            return true;
        }
    }

    public static void main(String[] args) {
        Trie trie = new Trie();
        String[] words = {"apple", "app", "application", "bat", "batch"};
        for (String w : words) trie.insert(w);

        System.out.println("Search 'app': " + trie.search("app"));          // true
        System.out.println("Search 'appl': " + trie.search("appl"));        // false
        System.out.println("StartsWith 'app': " + trie.startsWith("app"));  // true
        System.out.println("StartsWith 'bat': " + trie.startsWith("bat"));  // true
        System.out.println("StartsWith 'zoo': " + trie.startsWith("zoo"));  // false
    }
}` }, example: { input: `Words: ["apple", "app"], Search: "app", StartsWith: "app"`, output: `search("app") -> True, startsWith("app") -> True`, explanation: `The node at "p" has isEndOfWord=true, so search is True, and it also branches to "l"->"e".`, dryRunTable: [{ step: 1, state: `Insert "apple"`, action: `Create nodes a->p->p->l->e. Mark e as end.`, variables: `5 nodes created` }, { step: 2, state: `Insert "app"`, action: `Walk a->p->p. Node exists. Mark 2nd p as end.`, variables: `isEndOfWord=True on p` }, { step: 3, state: `Search "app"`, action: `Walk a->p->p. End reached. Check isEndOfWord.`, variables: `returns True` }, { step: 4, state: `Search "appl"`, action: `Walk a->p->p->l. Node exists but isEndOfWord=False.`, variables: `returns False` }] }, complexity: { time: `O(L) for insert, search, and startsWith where L is key length`, space: `O(N * L * AlphabetSize) worst case`, explanation: `Operations traverse down the tree exactly one level per character of the query string. Search time does not depend on the dictionary size.` }, related: { similar: [`Radix Tree / Patricia Trie`, `Suffix Tree`, `Aho-Corasick Automaton`], confusedWith: [`Binary Search Tree (O(log N) comparisons vs O(L) direct character lookup)`], nextTopic: `Bit Manipulation Algorithms` } }, { id: `bit-manipulation-fundamentals`, name: `Bit Manipulation: Count Set Bits & Single Number`, category: `Tries and Bit Manipulation`, difficulty: `Beginner`, shortDesc: `Bitwise tricks using AND, OR, XOR, shifts, and Brian Kernighan\u2019s algorithm to achieve O(1) space operations.`, status: `completed`, learnVisualizationId: `bit-manipulation`, overview: { whatIsIt: "Manipulating individual binary digits (bits) using low-level bitwise operations (`&`, `|`, `^`, `~`, `<<`, `>>`). Key techniques include Brian Kernighan\u2019s algorithm for counting set bits (`n & (n - 1)`) and XOR reduction for finding non-duplicated items.", whyNeeded: `Operates directly at hardware level with zero allocation overhead and microsecond execution. Solves subset generation, parity, cryptography, and flags.`, whenToUse: "State masks, checking power of two (`(n & (n - 1)) == 0`), identifying odd-frequency elements, and compact sets.", prerequisites: [`Binary Representation (Two's Complement)`, `Logical Truth Tables`] }, howItWorks: { steps: ["Brian Kernighan\u2019s trick: `n = n & (n - 1)` clears the lowest set bit of n in one CPU cycle.", "To count set bits: loop while n > 0, do `n = n & (n - 1)`, increment count.", "Power of two check: a positive number has exactly one set bit, so `n > 0 and (n & (n - 1)) == 0`.", "Single Number via XOR: `x ^ x = 0` and `x ^ 0 = x`. XOR-ing an entire array where every element appears twice except one cancels out duplicates, leaving the unique element."], observations: [`XOR is commutative and associative: order does not matter.`, "Bit shifts: `x << 1` multiplies by 2, `x >> 1` divides by 2.", "To check if k-th bit is set: `(n & (1 << k)) != 0`."], commonMistakes: ["Operator precedence in Python and Java: bitwise operators have lower precedence than comparison operators (e.g. `n & n - 1 == 0` evaluates as `n & (n - 1 == 0)`). Always use parentheses!", "Negative numbers in Python: Python integers have arbitrary precision, so `~n` keeps negative sign rather than wrapping at 32/64 bits without masking (`& 0xFFFFFFFF`)."], edgeCases: [`n = 0 -> 0 set bits, not power of two`, `Negative numbers in two's complement`, `Single element array`] }, pseudocode: [`function countSetBits(n):`, `    count = 0`, `    while n > 0:`, `        n = n & (n - 1) // drops lowest set bit`, `        count += 1`, `    return count`, ``, `function singleNumber(nums):`, `    xor_sum = 0`, `    for num in nums: xor_sum ^= num`, `    return xor_sum`], code: { python: `from typing import List

def count_set_bits(n: int) -> int:
    """Count number of 1-bits using Brian Kernighan's Algorithm."""
    count = 0
    # Mask to 32-bit unsigned if negative
    n = n & 0xFFFFFFFF
    while n > 0:
        n &= (n - 1)
        count += 1
    return count

def is_power_of_two(n: int) -> bool:
    """Check if n is a power of 2 in O(1)."""
    return n > 0 and (n & (n - 1)) == 0

def single_number(nums: List[int]) -> int:
    """Find the single number among duplicates using XOR."""
    result = 0
    for num in nums:
        result ^= num
    return result

if __name__ == "__main__":
    test_n = 29  # 29 in binary is 11101 (four 1s)
    print(f"Number {test_n} ({bin(test_n)}): set bits = {count_set_bits(test_n)}")
    print(f"Is 16 power of 2? {is_power_of_two(16)}")
    print(f"Is 18 power of 2? {is_power_of_two(18)}")
    
    arr = [4, 1, 2, 1, 2]
    print(f"Array {arr} -> Single number: {single_number(arr)}")  # 4
`, java: `public class Main {
    public static int countSetBits(int n) {
        int count = 0;
        while (n != 0) {
            n &= (n - 1); // clears lowest set bit
            count++;
        }
        return count;
    }

    public static boolean isPowerOfTwo(int n) {
        return n > 0 && (n & (n - 1)) == 0;
    }

    public static int singleNumber(int[] nums) {
        int result = 0;
        for (int num : nums) {
            result ^= num;
        }
        return result;
    }

    public static void main(String[] args) {
        int testN = 29; // 11101 in binary
        System.out.println("Set bits in " + testN + ": " + countSetBits(testN));
        System.out.println("Is 16 power of 2? " + isPowerOfTwo(16));
        System.out.println("Is 18 power of 2? " + isPowerOfTwo(18));

        int[] arr = {4, 1, 2, 1, 2};
        System.out.println("Single number: " + singleNumber(arr));
    }
}` }, example: { input: `n = 29 (11101_2), nums = [4, 1, 2, 1, 2]`, output: `Set bits = 4, Single number = 4`, explanation: `29 has four 1s in binary. In nums, 1^1=0 and 2^2=0, leaving 4.`, dryRunTable: [{ step: 1, state: `n = 29 (11101)`, action: `n & 28 -> 11100 (28)`, variables: `count = 1` }, { step: 2, state: `n = 28 (11100)`, action: `n & 27 -> 11000 (24)`, variables: `count = 2` }, { step: 3, state: `n = 24 (11000)`, action: `n & 23 -> 10000 (16)`, variables: `count = 3` }, { step: 4, state: `n = 16 (10000)`, action: `n & 15 -> 00000 (0)`, variables: `count = 4` }, { step: 5, state: `n = 0`, action: `Loop terminates, return 4`, variables: `final count = 4` }] }, complexity: { time: `countSetBits: O(k) where k is number of set bits (<= 32 or 64). singleNumber: O(n).`, space: `O(1) auxiliary space`, explanation: `Brian Kernighan runs only as many iterations as there are 1s in binary representation.` }, related: { similar: [`Counting Bits for [0..n]`, `Single Number II (elements repeat 3 times)`, `Bitmasking Subsets`], confusedWith: [`Logical operators (&&, ||) vs Bitwise operators (&, |)`], nextTopic: `Advanced Competitive Programming & Bitmask DP` } }], F = [...C, ...w, ...T, ...E, ...D, ...O, ...k, ...A, ...j, ...M, ...N, ...P], I = [`Arrays`, `Strings`, `Sorting`, `Linked Lists`, `Stack and Queue`, `Hashing`, `Recursion and Backtracking`, `Trees and Binary Search Trees`, `Heaps and Priority Queues`, `Graphs`, `Greedy and Dynamic Programming`, `Tries and Bit Manipulation`];

export const ALL_ALGORITHMS = F;
export const CATEGORIES_LIST = I;

export function getCategoryCounts() {
  const counts = {};
  for (const cat of CATEGORIES_LIST) {
    counts[cat] = 0;
  }
  for (const algo of ALL_ALGORITHMS) {
    if (counts[algo.category] !== undefined) {
      counts[algo.category]++;
    }
  }
  return counts;
}
