import type { SeedCourse } from "../types";

const course: SeedCourse = {
  key: "cs",
  name: "Data Structures & Algorithms",
  code: "CS 2114",
  subject: "cs",
  color: "#059669",
  emoji: "💻",
  description:
    "How to organize data and analyze algorithms: complexity, recursion, lists, stacks, queues, hash tables, trees, and sorting.",
  topics: [
    { key: "big-o", name: "Big-O & Complexity", description: "Describing how an algorithm's time and space grow as the input size grows." },
    { key: "recursion", name: "Recursion", description: "Solving problems by reducing them to smaller instances of the same problem." },
    { key: "linked-structures", name: "Arrays & Linked Lists", description: "Contiguous arrays versus node-based linked lists and their trade-offs." },
    { key: "stacks-queues", name: "Stacks & Queues", description: "LIFO and FIFO collections and the problems they model naturally." },
    { key: "hash-tables", name: "Hash Tables", description: "Hashing keys into buckets for expected constant-time insert, search, and delete." },
    { key: "trees", name: "Trees & BSTs", description: "Hierarchical structures, binary search trees, traversals, and balance." },
    { key: "sorting", name: "Sorting Algorithms", description: "Comparison sorts, their running times, stability, and lower bounds." },
  ],
  documents: [
    {
      key: "lec5",
      title: "Lecture 5 — Hash Tables",
      filename: "Lecture 5 - Hash Tables.pptx",
      kind: "lecture",
      sections: [
        {
          locator: "Slide 1",
          heading: "Why Hash Tables?",
          text: "A hash table stores key-value pairs and supports insert, search, and delete in expected O(1) time. Compare that with a sorted array, where search is O(log n) but insertion is O(n), or a balanced BST, where every operation is O(log n). Hash tables trade ordering for speed: they do not keep keys in sorted order, so finding the minimum key or iterating in order is not efficient. Java's HashMap and HashSet, Python's dict and set, and C++'s unordered_map are all hash tables. Today we look at how they work, why collisions happen, and how the load factor controls performance.",
        },
        {
          locator: "Slide 2",
          heading: "Hash Functions",
          text: "A hash function maps a key to an integer called its hash code. The table then converts the hash code into a bucket index, usually with index = hash mod m, where m is the number of buckets. A good hash function is deterministic, fast to compute, and spreads keys uniformly across the buckets. Deterministic means equal keys must always produce the same hash code. Uniform spreading matters because if many keys land in the same bucket, operations on that bucket slow down. In Java, Math.floorMod(key.hashCode(), m) avoids negative indices, because hashCode() can return a negative int.",
        },
        {
          locator: "Slide 3",
          heading: "Buckets and Collisions",
          text: "The table is an array of m buckets. A collision happens when two different keys map to the same bucket index. Collisions are unavoidable: by the pigeonhole principle, if there are more possible keys than buckets, some keys must share a bucket. Even with few keys, collisions are common: with 23 keys and 365 buckets there is already about a 50% chance of at least one collision, which is the birthday paradox. So every hash table needs a collision resolution strategy. The two main families are separate chaining and open addressing.",
        },
        {
          locator: "Slide 4",
          heading: "Separate Chaining",
          text: "In separate chaining, each bucket holds a linked list (or another small collection) of all entries that hash to that index. To insert, compute the index and add the entry to that bucket's list, after checking whether the key is already present. To search, compute the index and scan only that one list. With a good hash function, the expected length of each list equals the load factor, so a search takes expected O(1 + α) time. Chaining degrades gracefully: the table still works when α is greater than 1, it just gets slower.",
        },
        {
          locator: "Slide 5",
          heading: "Open Addressing",
          text: "In open addressing, all entries live directly in the array, one entry per slot. When the home slot is occupied, the table probes a sequence of other slots until it finds an empty one. Linear probing checks index h, h+1, h+2, and so on, wrapping around with mod m. Quadratic probing checks h+1, h+4, h+9, and so on. Double hashing uses a second hash function to choose the step size. Because every entry needs its own slot, an open addressing table can never have a load factor above 1, and performance drops sharply as it approaches 1.",
        },
        {
          locator: "Slide 6",
          heading: "Linear Probing and Clustering",
          text: "Linear probing is simple and cache-friendly, but it suffers from primary clustering. Once a run of occupied slots forms, any key that hashes anywhere into the run lands at its end, making the run even longer. Long clusters mean long probe sequences for both insertions and unsuccessful searches. Quadratic probing reduces primary clustering but can suffer from secondary clustering, where keys with the same home slot follow the same probe sequence. Double hashing avoids both because the step size depends on the key.",
        },
        {
          locator: "Slide 7",
          heading: "Deleting in Open Addressing",
          text: "You cannot simply empty a slot when deleting from an open addressing table. A search stops when it reaches an empty slot, so emptying a slot in the middle of a probe sequence would make later keys in that sequence unreachable. Instead, mark the slot with a tombstone, a special marker meaning deleted. Searches skip over tombstones and keep probing, while insertions may reuse a tombstone slot. Too many tombstones slow searches down, so tables periodically rebuild to clear them.",
        },
        {
          locator: "Slide 8",
          heading: "Load Factor",
          text: "The load factor α is the number of stored entries n divided by the number of buckets m, so α = n/m. It is the single most important number for hash table performance. For separate chaining, α is the average chain length. For linear probing, an unsuccessful search takes about 1/2 (1 + 1/(1 - α)^2) probes on average, so at α = 0.5 that is 2.5 probes but at α = 0.9 it is 50.5 probes. Java's HashMap resizes when α exceeds 0.75, a common compromise between memory use and speed.",
        },
        {
          locator: "Slide 9",
          heading: "Resizing and Rehashing",
          text: "When the load factor passes a threshold, the table allocates a new array, typically about twice as large, and reinserts every entry. This is called rehashing because each key's index must be recomputed with the new m; entries do not stay at the same index. A single resize costs O(n). However, because the capacity doubles each time, resizes become rarer as the table grows. Some implementations choose a prime number near double the size so that hash mod m spreads keys more evenly.",
        },
        {
          locator: "Slide 10",
          heading: "Amortized O(1) Insertion",
          text: "Doubling makes the average cost per insert constant. Starting from capacity 1 and doubling, inserting n items triggers copies of 1, 2, 4, and so on up to n/2 elements. That geometric series sums to less than n, so total copying work is O(n) across n inserts. Adding the n ordinary inserts, total work is O(n), which is O(1) amortized per insert. Amortized does not mean every insert is fast: the one insert that triggers a resize still costs O(n).",
        },
        {
          locator: "Slide 11",
          heading: "Worst-Case Behavior",
          text: "Expected O(1) assumes keys spread evenly. In the worst case, every key hashes to the same bucket, and the table degenerates into one long list, so search, insert, and delete become O(n). This can happen with a poor hash function, such as one that only looks at the first character of a string, or with adversarial input chosen to collide. Since Java 8, HashMap converts a bucket into a balanced tree once it holds more than 8 entries (if the table has at least 64 buckets), which caps that bucket's search at O(log n).",
        },
        {
          locator: "Slide 12",
          heading: "The hashCode and equals Contract",
          text: "In Java, hash-based collections rely on two methods working together. If a.equals(b) is true, then a.hashCode() must equal b.hashCode(). The reverse is not required: two unequal objects may share a hash code, which is just a collision. If you override equals but not hashCode, two equal objects will usually land in different buckets, and HashMap.get will fail to find a key you just put in. Also avoid mutating fields used in hashCode while an object is stored as a key, or its entry becomes lost in the wrong bucket.",
        },
        {
          locator: "Slide 13",
          heading: "Worked Example: Linear Probing",
          text: "Take a table with m = 10 slots and hash function h(k) = k mod 10. Insert the keys 23, 43, 13, 27 in that order. Key 23 goes to slot 3. Key 43 also hashes to 3, which is taken, so it probes slot 4 and lands there. Key 13 hashes to 3, finds slots 3 and 4 occupied, and lands in slot 5. Key 27 hashes to 7, which is empty, so it goes straight to slot 7. Searching for 33 probes slots 3, 4, 5, and 6, stopping at the empty slot 6 to report that 33 is absent.",
        },
        {
          locator: "Slide 14",
          heading: "Summary and Trade-offs",
          text: "Hash tables give expected O(1) insert, search, and delete when the load factor is kept bounded and the hash function spreads keys well. Separate chaining is simple and tolerates high load factors. Open addressing uses memory more compactly and has better cache behavior, but needs tombstones for deletion and must keep α well below 1. Resizing by doubling keeps insertion amortized O(1). Choose a balanced BST instead when you need keys in sorted order, range queries, or guaranteed O(log n) worst-case time.",
        },
      ],
    },
  ],
  posts: [
    // ───────────────────────── Concepts ─────────────────────────
    {
      type: "concept",
      title: "What a hash table buys you",
      topic: "hash-tables",
      difficulty: 1,
      caption: "Expected O(1) everything — the reason HashMap is everywhere. 🗂️ #hashtables",
      tags: ["hashing", "complexity"],
      payload: {
        headline: "Hash tables: expected O(1) insert, search, and delete",
        points: [
          "A hash function maps each key straight to an array index",
          "Sorted array: O(log n) search, but O(n) insert",
          "Balanced BST: O(log n) for everything, and keeps keys ordered",
          "Trade-off: no sorted order, so min and range queries are slow",
        ],
        explanation:
          "A hash table stores key–value pairs in an array of buckets. A hash function turns each key into an index, so instead of searching you jump almost directly to where the key belongs. With a good hash function and a bounded load factor, insert, search, and delete all run in **expected** $O(1)$ time. The price: keys are not kept in order, so finding the minimum or iterating in sorted order isn't efficient.",
        example: "Java's `HashMap`/`HashSet`, Python's `dict`/`set`, and C++'s `unordered_map` are all hash tables.",
        realWorld:
          "Caches, compiler symbol tables, database indexes for equality lookups, and de-duplicating data streams all rely on hashing.",
        check: {
          question: "Which operation is NOT efficient on a plain hash table?",
          options: ["Checking whether a key is present", "Finding the smallest key", "Inserting a new key", "Deleting a key"],
          correctIndex: 1,
          explanation:
            "Hash tables don't keep keys in order, so finding the minimum requires scanning every entry — $O(n)$.",
        },
      },
      source: {
        doc: "lec5",
        locator: "Slide 1",
        excerpt: "Hash tables trade ordering for speed: they do not keep keys in sorted order",
      },
    },
    {
      type: "concept",
      title: "Load factor is the speed dial",
      topic: "hash-tables",
      difficulty: 2,
      caption: "One ratio decides whether your hash table flies or crawls. 📈 #hashtables",
      tags: ["load factor", "performance"],
      payload: {
        headline: "Load factor α = n/m is the dial that sets hash table speed",
        points: [
          "n = entries stored, m = buckets",
          "Chaining: α is the average chain length",
          "Linear probing slows sharply as α approaches 1",
          "Java's HashMap resizes once α exceeds 0.75",
        ],
        explanation:
          "The load factor $\\alpha = n/m$ measures how full the table is. For separate chaining, a search scans one chain whose expected length is $\\alpha$, so the cost is $O(1+\\alpha)$. For open addressing, probe counts explode near $\\alpha = 1$: with linear probing an unsuccessful search averages about 2.5 probes at $\\alpha = 0.5$ but 50.5 probes at $\\alpha = 0.9$. That's why tables resize before they get too full.",
        check: {
          question: "A chained table holds 300 entries in 100 buckets. What is the expected chain length?",
          options: ["0.33", "3", "100", "300"],
          correctIndex: 1,
          explanation: "$\\alpha = n/m = 300/100 = 3$, and for chaining the expected chain length equals $\\alpha$.",
        },
      },
      source: {
        doc: "lec5",
        locator: "Slide 8",
        excerpt: "It is the single most important number for hash table performance.",
      },
    },
    {
      type: "concept",
      title: "Big-O describes growth, not speed",
      topic: "big-o",
      difficulty: 1,
      caption: "Big-O isn't a stopwatch — it's a growth curve. ⏱️ #bigO",
      tags: ["asymptotics"],
      payload: {
        headline: "Big-O describes how cost grows with n, not raw speed",
        points: [
          "Drop constants: 3n + 5 is O(n)",
          "Keep the dominant term: n² + 100n is O(n²)",
          "It bounds growth from above for large n",
          "On tiny inputs a 'slower' algorithm can win",
        ],
        explanation:
          "Big-O notation says $f(n) = O(g(n))$ if there are constants $c > 0$ and $n_0$ such that $f(n) \\le c\\,g(n)$ for all $n \\ge n_0$. It captures the *shape* of growth as the input gets large, ignoring constant factors and lower-order terms. That's why an $O(n^2)$ insertion sort can beat an $O(n \\log n)$ merge sort on 10 elements — but never on 10 million.",
        example:
          "Doubling $n$ roughly doubles an $O(n)$ loop's work, but quadruples an $O(n^2)$ nested loop's work.",
        check: {
          question: "What is the tightest simplified Big-O bound for $5n^3 + 2n^2 \\log n + 40$?",
          options: ["$O(n^2 \\log n)$", "$O(n^3)$", "$O(n^3 \\log n)$", "$O(1)$"],
          correctIndex: 1,
          explanation:
            "Keep the dominant term and drop its constant: $n^3$ grows faster than $n^2 \\log n$. $O(n^3 \\log n)$ is a true upper bound but not the tightest.",
        },
      },
    },
    {
      type: "concept",
      title: "Base cases: how recursion stops",
      topic: "recursion",
      difficulty: 1,
      caption: "No base case, no mercy. 🔁 #recursion",
      tags: ["recursion", "call stack"],
      payload: {
        headline: "Every recursive method needs a base case and progress toward it",
        points: [
          "Base case: answered directly, with no recursive call",
          "Recursive case: calls itself on a strictly smaller input",
          "Each pending call holds its own stack frame",
          "Missing or unreachable base case → StackOverflowError",
        ],
        explanation:
          "Recursion solves a problem by reducing it to a smaller instance of the same problem. A correct recursive method has (1) one or more **base cases** that return without recursing and (2) a **recursive case** that moves strictly closer to a base case. Each pending call occupies a frame on the call stack until it returns, so recursion depth costs memory: $O(\\text{depth})$ extra space.",
        example:
          "```java\nint sum(int[] a, int i) {\n  if (i == a.length) return 0;   // base case\n  return a[i] + sum(a, i + 1);   // progress: i grows\n}\n```",
        check: {
          question: "How much call-stack space does `sum(a, 0)` use on an array of length n?",
          options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
          correctIndex: 2,
          explanation:
            "There are n + 1 nested calls before the base case returns, so the stack holds O(n) frames at its deepest.",
        },
      },
    },
    {
      type: "concept",
      title: "Arrays vs. linked lists",
      topic: "linked-structures",
      difficulty: 2,
      caption: "Random access or cheap splicing — pick your fighter. ⚔️ #datastructures",
      tags: ["arrays", "linked lists"],
      payload: {
        headline: "Arrays give O(1) indexing; linked lists give O(1) splicing",
        points: [
          "Array get(i): O(1) via address arithmetic",
          "Linked list get(i): O(n), you must walk from the head",
          "Insert at front: O(n) array shift vs. O(1) list",
          "Arrays are contiguous, so they're cache-friendly",
        ],
        explanation:
          "An array stores elements contiguously, so element $i$ lives at `base + i * size` — constant-time random access. Inserting or deleting in the middle requires shifting elements: $O(n)$. A singly linked list stores each element in a node with a `next` reference; you can insert or remove after a known node in $O(1)$, but reaching position $i$ means following $i$ links. In practice arrays (and `ArrayList`) often win thanks to CPU caching.",
        check: {
          question: "Which operation is O(1) for a singly linked list that only has a head pointer?",
          options: ["get(n/2)", "Remove the last node", "Insert at the front", "Search for a value"],
          correctIndex: 2,
          explanation:
            "Inserting at the front just creates a node pointing at the old head. Removing the last node requires walking to the second-to-last node: O(n).",
        },
      },
    },
    {
      type: "concept",
      title: "The BST ordering property",
      topic: "trees",
      difficulty: 2,
      caption: "Smaller to the left, bigger to the right — at EVERY node. 🌳 #trees",
      tags: ["BST", "tree height"],
      payload: {
        headline: "BST rule: left subtree < node < right subtree, at every node",
        points: [
          "Search follows a single root-to-leaf path",
          "Cost is O(h), where h is the tree's height",
          "Balanced: h ≈ log₂ n; degenerate: h = n − 1",
          "In-order traversal visits keys in sorted order",
        ],
        explanation:
          "In a binary search tree, every key in a node's left subtree is smaller than the node's key and every key in its right subtree is larger. Search, insert, and delete each walk a single path down the tree, so they cost $O(h)$. If the tree is balanced (AVL, red-black), $h = O(\\log n)$. Insert keys in sorted order into a plain BST, though, and you get a linked list with $h = n - 1$.",
        check: {
          question:
            "Keys 10, 20, 30, 40, 50 are inserted in that order into an empty plain BST. What is its height (edges on the longest path)?",
          options: ["2", "3", "4", "5"],
          correctIndex: 2,
          explanation: "Each key becomes the right child of the previous one, forming a chain of 5 nodes with 4 edges.",
        },
      },
    },

    // ───────────────────────── Equations ─────────────────────────
    {
      type: "equation",
      title: "Load factor α = n/m",
      topic: "hash-tables",
      difficulty: 1,
      caption: "The one formula every hash table question starts with. #hashtables",
      payload: {
        name: "Load factor",
        latex: "\\alpha = \\frac{n}{m}",
        variables: [
          { symbol: "\\alpha", meaning: "Load factor (how full the table is)", units: "dimensionless" },
          { symbol: "n", meaning: "Number of entries stored" },
          { symbol: "m", meaning: "Number of buckets (array slots)" },
        ],
        explanation:
          "The load factor is the average number of entries per bucket. For separate chaining it equals the expected chain length, so a search costs $O(1 + \\alpha)$. Keeping $\\alpha$ bounded by a constant (by resizing) keeps operations expected $O(1)$.",
        whenToUse: "Any time you reason about hash table performance or decide when to resize.",
        pitfalls:
          "Open addressing requires $\\alpha \\le 1$ (one entry per slot); chaining allows $\\alpha > 1$ but gets slower.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 8",
        excerpt: "The load factor α is the number of stored entries n divided by the number of buckets m, so α = n/m.",
      },
    },
    {
      type: "equation",
      title: "Expected probes with linear probing",
      topic: "hash-tables",
      difficulty: 4,
      caption: "Why open addressing hates being full, in one fraction. 📉",
      payload: {
        name: "Linear probing: expected probes (unsuccessful search)",
        latex: "E[\\text{probes}] \\approx \\frac{1}{2}\\left(1 + \\frac{1}{(1-\\alpha)^2}\\right)",
        variables: [
          {
            symbol: "E[\\text{probes}]",
            meaning: "Average number of slots examined by an unsuccessful search (or an insertion)",
          },
          { symbol: "\\alpha", meaning: "Load factor n/m (must be less than 1)" },
        ],
        explanation:
          "This classic result from Knuth's analysis of linear probing shows why open addressing must stay well below full. The $(1-\\alpha)^2$ in the denominator makes probe counts blow up as $\\alpha \\to 1$: about 2.5 probes at $\\alpha = 0.5$, 8.5 at $0.75$, and 50.5 at $0.9$. Successful searches are cheaper: about $\\frac{1}{2}\\left(1 + \\frac{1}{1-\\alpha}\\right)$.",
        whenToUse: "Choosing a resize threshold for an open-addressing table or estimating lookup cost.",
        pitfalls:
          "It assumes the hash function spreads home slots uniformly. Primary clustering is already accounted for in the formula, but a poor hash function makes things far worse.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 8",
        excerpt: "an unsuccessful search takes about 1/2 (1 + 1/(1 - α)^2) probes on average",
      },
    },
    {
      type: "equation",
      title: "Merge sort's recurrence",
      topic: "sorting",
      difficulty: 3,
      caption: "Split, recurse, merge → n log n. 🌲 #sorting",
      payload: {
        name: "Merge sort recurrence",
        latex: "T(n) = 2\\,T\\!\\left(\\frac{n}{2}\\right) + cn \\;\\Rightarrow\\; T(n) = \\Theta(n \\log n)",
        variables: [
          { symbol: "T(n)", meaning: "Time to sort n elements" },
          { symbol: "2\\,T(n/2)", meaning: "Two recursive sorts of the halves" },
          { symbol: "cn", meaning: "Linear-time merge of the two sorted halves" },
        ],
        explanation:
          "Draw the recursion tree: level $k$ has $2^k$ subproblems of size $n/2^k$, and each level does about $cn$ total merging work. There are $\\log_2 n$ levels before the subproblems reach size 1, so the total is $cn \\log_2 n = \\Theta(n \\log n)$. This matches case 2 of the Master Theorem with $a = 2$, $b = 2$, $f(n) = \\Theta(n)$.",
        whenToUse:
          "Analyzing divide-and-conquer algorithms that split in half and do linear extra work (merge sort, quicksort with balanced partitions).",
        pitfalls:
          "Don't confuse it with $T(n) = T(n/2) + c$ (binary search), which solves to $\\Theta(\\log n)$.",
      },
    },
    {
      type: "equation",
      title: "The geometric series behind resizing",
      topic: "hash-tables",
      difficulty: 3,
      caption: "1 + 2 + 4 + … < n. That's the whole amortized proof. ✨",
      payload: {
        name: "Geometric series behind array doubling",
        latex: "\\sum_{i=0}^{k-1} 2^i = 1 + 2 + 4 + \\cdots + 2^{k-1} = 2^k - 1",
        variables: [
          { symbol: "2^i", meaning: "Elements copied during the i-th resize" },
          { symbol: "k", meaning: "Number of resizes performed" },
          { symbol: "2^k", meaning: "Capacity after k doublings (about n)" },
        ],
        explanation:
          "When a table doubles its capacity each time it fills, the copy costs form a geometric series. With final capacity $2^k \\approx n$, total copying is $2^k - 1 < n$. Add the $n$ ordinary inserts and the total work is under $2n = O(n)$, i.e. **amortized** $O(1)$ per insert.",
        whenToUse:
          "Justifying amortized O(1) appends for ArrayList, hash table resizing, and dynamic arrays in general.",
        pitfalls:
          "Growing by a constant amount (e.g. +10 slots) instead of a constant factor makes total copying $\\Theta(n^2)$ — that's $O(n)$ amortized per insert.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 10",
        excerpt: "That geometric series sums to less than n, so total copying work is O(n) across n inserts.",
      },
    },

    // ───────────────────────── Multiple choice ─────────────────────────
    {
      type: "mcq",
      title: "Deleting from a linear-probing table",
      topic: "hash-tables",
      difficulty: 3,
      caption: "The deletion bug that looks totally innocent. 👻",
      payload: {
        question:
          "You delete key K from a linear-probing hash table by setting its slot back to `null`. What can go wrong?",
        options: [
          "Nothing — the slot is simply free for future inserts",
          "Later searches may stop at the emptied slot and miss keys that probed past it",
          "The load factor becomes negative",
          "The table must immediately rehash every key",
        ],
        correctIndex: 1,
        explanation:
          "Searches stop at the first empty slot. If K sat in the middle of another key's probe sequence, emptying it breaks the chain and that key becomes unreachable. The fix is a **tombstone**: a 'deleted' marker that searches skip over but inserts may reuse.",
        optionExplanations: [
          "Free for inserts, yes — but searches treat an empty slot as 'stop here', which breaks probe sequences.",
          "Correct. Keys inserted after K that probed past its slot can no longer be found.",
          "The load factor is n/m and only drops by 1/m; it can't go negative.",
          "Rebuilding is one way to clean up tombstones, but a single deletion doesn't force it.",
        ],
        hint: "How does a search decide that a key is NOT in the table?",
      },
      source: {
        doc: "lec5",
        locator: "Slide 7",
        excerpt: "emptying a slot in the middle of a probe sequence would make later keys in that sequence unreachable",
      },
    },
    {
      type: "mcq",
      title: "Which strategy clusters?",
      topic: "hash-tables",
      difficulty: 2,
      caption: "Rich-get-richer, but for occupied slots. 🧱",
      payload: {
        question:
          "Which collision strategy is most prone to **primary clustering** — long runs of consecutive occupied slots that keep growing?",
        options: ["Separate chaining", "Double hashing", "Linear probing", "Quadratic probing"],
        correctIndex: 2,
        explanation:
          "With linear probing, any key that hashes anywhere into an existing run lands at the run's end, making the run longer — a rich-get-richer effect called primary clustering.",
        optionExplanations: [
          "Chaining stores collisions in per-bucket lists, so there are no runs of slots.",
          "Double hashing uses a key-dependent step size, which avoids both primary and secondary clustering.",
          "Correct — it probes h, h+1, h+2, … so runs merge and grow.",
          "Quadratic probing jumps h+1, h+4, h+9, …, which breaks up primary clusters (though it still has secondary clustering).",
        ],
      },
      source: {
        doc: "lec5",
        locator: "Slide 6",
        excerpt: "any key that hashes anywhere into the run lands at its end, making the run even longer",
      },
    },
    {
      type: "mcq",
      title: "equals() without hashCode()",
      topic: "hash-tables",
      difficulty: 3,
      caption: "The Java bug that passes every compile. ☕ #java",
      payload: {
        question:
          "A `Point` class overrides `equals` (comparing x and y) but **not** `hashCode`. You run `map.put(new Point(1, 2), \"A\")` and then `map.get(new Point(1, 2))`. What usually happens?",
        options: [
          "It returns null, because the two equal points usually land in different buckets",
          "It returns \"A\" because equals() says the points match",
          "It throws a ClassCastException",
          "It fails to compile",
        ],
        correctIndex: 0,
        explanation:
          "`HashMap` first uses `hashCode()` to pick a bucket and only then calls `equals()` within it. The default `Object.hashCode()` is identity-based, so two separately constructed equal points almost always get different hash codes and the lookup searches the wrong bucket. Rule: if `a.equals(b)`, then `a.hashCode() == b.hashCode()`.",
        optionExplanations: [
          "Correct — equals() is never consulted for the stored entry because get() looks in a different bucket.",
          "equals() only runs on entries inside the bucket chosen by hashCode().",
          "No casting is involved; HashMap compares keys via hashCode() and equals().",
          "It compiles fine — the bug only shows up at runtime, which is what makes it nasty.",
        ],
      },
      source: {
        doc: "lec5",
        locator: "Slide 12",
        excerpt: "If you override equals but not hashCode, two equal objects will usually land in different buckets",
      },
    },
    {
      type: "mcq",
      title: "Nested loop complexity",
      topic: "big-o",
      difficulty: 2,
      caption: "Half a square is still a square. 📐 #bigO",
      payload: {
        question:
          "What is the time complexity of this code?\n\n```java\nint count = 0;\nfor (int i = 0; i < n; i++)\n  for (int j = 0; j < i; j++)\n    count++;\n```",
        options: ["$O(n)$", "$O(n \\log n)$", "$O(2^n)$", "$O(n^2)$"],
        correctIndex: 3,
        explanation:
          "The inner loop runs $0 + 1 + 2 + \\cdots + (n-1) = \\frac{n(n-1)}{2}$ times in total. Dropping constants and lower-order terms gives $O(n^2)$ — the triangle shape halves the work but doesn't change the growth rate.",
        optionExplanations: [
          "That would require the inner loop to do constant work per outer iteration.",
          "$n \\log n$ arises when the inner loop shrinks geometrically (e.g. j doubles), not linearly.",
          "Exponential time comes from branching recursion, not two nested loops.",
          "Correct: $n(n-1)/2$ increments is $\\Theta(n^2)$.",
        ],
      },
    },
    {
      type: "mcq",
      title: "Balanced brackets",
      topic: "stacks-queues",
      difficulty: 1,
      caption: "{[( )]} — which structure checks this? 🧩",
      payload: {
        question:
          "You're checking whether a string of brackets like `{[()]}` is balanced. Which data structure fits best?",
        options: ["Queue", "Stack", "Hash set", "Binary search tree"],
        correctIndex: 1,
        explanation:
          "Push each opening bracket; on a closing bracket, pop and check that it matches. The most recently opened bracket must close first — exactly last-in, first-out (LIFO) behavior. The string is balanced if every pop matches and the stack is empty at the end.",
        optionExplanations: [
          "A queue is FIFO: it would compare a closing bracket with the *oldest* opener, which is wrong for nesting.",
          "Correct — LIFO matches the nesting structure of brackets.",
          "A set loses order and duplicates, and both matter here.",
          "A BST orders items by value, not by the order the brackets appeared.",
        ],
      },
    },
    {
      type: "mcq",
      title: "Stable and guaranteed n log n",
      topic: "sorting",
      difficulty: 3,
      caption: "Only one of these checks both boxes. ✅✅",
      payload: {
        question: "Which algorithm is **both** stable and guaranteed $O(n \\log n)$ in the worst case?",
        options: ["Quicksort", "Heapsort", "Merge sort", "Insertion sort"],
        correctIndex: 2,
        explanation:
          "Merge sort always splits in half and merges in linear time, giving $\\Theta(n \\log n)$ in every case, and a careful merge (take from the left half on ties) keeps equal elements in their original order — that's stability. Java sorts objects with TimSort, a merge-sort hybrid, for exactly this reason.",
        optionExplanations: [
          "Quicksort is $O(n^2)$ in the worst case, and the usual in-place version isn't stable.",
          "Heapsort is guaranteed $O(n \\log n)$ but not stable — heap operations reorder equal keys.",
          "Correct — worst-case $\\Theta(n \\log n)$ and stable.",
          "Insertion sort is stable but $O(n^2)$ in the worst case.",
        ],
      },
    },
    {
      type: "mcq",
      title: "Sorted inserts into a BST",
      topic: "trees",
      difficulty: 3,
      caption: "When a tree is secretly a linked list. 🥲",
      payload: {
        question:
          "You insert 1, 2, 3, …, n in order into an empty **unbalanced** BST, then search for n. How does the search cost grow?",
        options: ["$O(n)$", "$O(\\log n)$", "$O(1)$", "$O(n \\log n)$"],
        correctIndex: 0,
        explanation:
          "Sorted insertions make every new key the right child of the previous one, so the 'tree' is really a chain of height $n - 1$. Searching for the last key walks all of it: $O(n)$. Self-balancing trees (AVL, red-black) prevent this by keeping $h = O(\\log n)$.",
        optionExplanations: [
          "Correct — the tree degenerates into a chain.",
          "Only if the tree is balanced; sorted input produces the worst possible shape.",
          "Even balanced BST search isn't constant time.",
          "A single search follows one path, so it can't cost more than $O(n)$ here.",
        ],
      },
    },

    // ───────────────────────── True / false ─────────────────────────
    {
      type: "truefalse",
      title: "Open addressing and α > 1",
      topic: "hash-tables",
      difficulty: 2,
      caption: "Swipe right for true, left for false. 👉👈",
      payload: {
        statement:
          "An open-addressing hash table can store more entries than it has slots, giving a load factor above 1.",
        answer: false,
        explanation:
          "In open addressing every entry occupies its own array slot, so $n \\le m$ and $\\alpha \\le 1$. In practice it must stay well below 1 because probe counts explode near full. Separate chaining is the strategy that tolerates $\\alpha > 1$.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 5",
        excerpt: "an open addressing table can never have a load factor above 1",
      },
    },
    {
      type: "truefalse",
      title: "Same hash code, same object?",
      topic: "hash-tables",
      difficulty: 2,
      caption: "The contract only goes one way. ↔️❌",
      payload: {
        statement: "If two objects have the same hashCode(), they must be equal according to equals().",
        answer: false,
        explanation:
          "The contract only goes one way: equal objects must have equal hash codes. Unequal objects may share a hash code — that's simply a collision, and the table resolves it by calling `equals()` within the bucket.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 12",
        excerpt: "two unequal objects may share a hash code, which is just a collision",
      },
    },
    {
      type: "truefalse",
      title: "Is n log n always faster?",
      topic: "big-o",
      difficulty: 2,
      payload: {
        statement: "An $O(n \\log n)$ algorithm is faster than an $O(n^2)$ algorithm on every input.",
        answer: false,
        explanation:
          "Big-O hides constant factors and only describes growth for large $n$. On small inputs an $O(n^2)$ algorithm with tiny constants (like insertion sort) often wins — which is why TimSort and many quicksort implementations switch to insertion sort for small subarrays.",
      },
    },

    // ───────────────────────── Fill in the blank ─────────────────────────
    {
      type: "fillblank",
      title: "HashMap's resize threshold",
      topic: "hash-tables",
      difficulty: 1,
      payload: {
        text: "Java's `HashMap` resizes (roughly doubling its capacity) when its load factor exceeds ____.",
        answers: ["0.75", ".75", "3/4", "75%"],
        explanation:
          "The default load factor threshold is 0.75 — a compromise between memory use and chain length. You can pass a different value to the `HashMap(int, float)` constructor.",
        hint: "It's a number between 0.5 and 1.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 8",
        excerpt: "Java's HashMap resizes when α exceeds 0.75",
      },
    },
    {
      type: "fillblank",
      title: "When keys share a bucket",
      topic: "hash-tables",
      difficulty: 1,
      payload: {
        text: "When two different keys map to the same bucket index, that event is called a ____.",
        answers: ["collision", "hash collision"],
        explanation:
          "Collisions are unavoidable by the pigeonhole principle whenever there are more possible keys than buckets, so every hash table needs a collision resolution strategy (separate chaining or open addressing).",
      },
      source: {
        doc: "lec5",
        locator: "Slide 3",
        excerpt: "A collision happens when two different keys map to the same bucket index.",
      },
    },
    {
      type: "fillblank",
      title: "Queue order",
      topic: "stacks-queues",
      difficulty: 1,
      payload: {
        text: "A queue removes elements in ____ order: the element that has waited longest leaves first.",
        answers: ["FIFO", "first-in first-out", "first in first out", "first-in, first-out", "first-in-first-out"],
        explanation:
          "Queues are FIFO (first-in, first-out): `enqueue` adds at the back and `dequeue` removes from the front. Stacks are the opposite: LIFO.",
        hint: "It's a four-letter acronym.",
      },
    },

    // ───────────────────────── Numeric ─────────────────────────
    {
      type: "numeric",
      title: "Compute the load factor",
      topic: "hash-tables",
      difficulty: 1,
      payload: {
        question:
          "A hash table using separate chaining has **800 buckets** and currently stores **600 entries**. What is its load factor $\\alpha$?",
        answer: 0.75,
        tolerance: 0.01,
        steps: [
          "Recall the definition: $\\alpha = \\dfrac{n}{m}$ — entries divided by buckets.",
          "Here $n = 600$ entries and $m = 800$ buckets.",
          "$\\alpha = \\dfrac{600}{800} = 0.75$",
          "Interpretation: chains hold 0.75 entries on average — right at Java's default resize threshold.",
        ],
        commonMistakes: [
          { answer: 1.3333, explanation: "You computed $m/n = 800/600$. The load factor is entries per bucket: $n/m$." },
          { answer: 75, explanation: "The load factor is a ratio, not a percentage: 0.75, not 75." },
        ],
        hint: "Entries per bucket.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 8",
        excerpt: "the number of stored entries n divided by the number of buckets m",
      },
    },
    {
      type: "numeric",
      title: "Where does 26 land?",
      topic: "hash-tables",
      difficulty: 3,
      caption: "Trace it by hand — this exact style shows up on exams. ✍️",
      payload: {
        question:
          "A linear-probing table has $m = 7$ slots (indices 0–6) and $h(k) = k \\bmod 7$. Starting empty, insert **12, 5, 19, 26** in that order. At which slot index does **26** end up?",
        answer: 1,
        steps: [
          "$12 \\bmod 7 = 5$ → slot 5 is empty, so 12 goes in slot 5.",
          "$5 \\bmod 7 = 5$ → taken; probe slot 6 → empty, so 5 goes in slot 6.",
          "$19 \\bmod 7 = 5$ → slots 5 and 6 are taken; wrap around: $(5+2) \\bmod 7 = 0$ → empty, so 19 goes in slot 0.",
          "$26 \\bmod 7 = 5$ → slots 5, 6, and 0 are taken; next is $(5+3) \\bmod 7 = 1$ → empty.",
          "**26 lands in slot 1.**",
        ],
        commonMistakes: [
          {
            answer: 8,
            explanation:
              "Slot 8 doesn't exist in a 7-slot table — probing wraps around with mod 7, so after slot 6 comes slot 0.",
          },
          { answer: 5, explanation: "5 is 26's home slot, but 12 already occupies it; linear probing keeps moving forward." },
          { answer: 0, explanation: "Slot 0 was already taken by 19, which wrapped around first. Probe one more slot." },
        ],
        hint: "Every key here has the same home slot. Don't forget that probing wraps around.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 5",
        excerpt: "Linear probing checks index h, h+1, h+2, and so on, wrapping around with mod m.",
      },
    },
    {
      type: "numeric",
      title: "Probes at 75% full",
      topic: "hash-tables",
      difficulty: 4,
      payload: {
        question:
          "Using the linear-probing estimate $\\frac{1}{2}\\left(1 + \\frac{1}{(1-\\alpha)^2}\\right)$, how many probes does an **unsuccessful** search take on average when $\\alpha = 0.75$?",
        answer: 8.5,
        units: "probes",
        steps: [
          "Compute $1 - \\alpha = 1 - 0.75 = 0.25$.",
          "Square it: $(0.25)^2 = 0.0625$, so $\\frac{1}{(1-\\alpha)^2} = \\frac{1}{0.0625} = 16$.",
          "Add 1: $1 + 16 = 17$.",
          "Halve: $\\frac{17}{2} = 8.5$ probes.",
          "Compare: at $\\alpha = 0.5$ it's only 2.5 probes — going from half full to three-quarters full more than triples the cost.",
        ],
        commonMistakes: [
          {
            answer: 2.5,
            explanation:
              "2.5 is the *successful*-search estimate $\\frac{1}{2}\\left(1 + \\frac{1}{1-\\alpha}\\right)$ at $\\alpha = 0.75$. For unsuccessful searches, square the $(1-\\alpha)$ term.",
          },
          { answer: 16, explanation: "That's just $1/(1-\\alpha)^2$ — remember to add 1 and then divide by 2." },
          { answer: 17, explanation: "Almost! You forgot the factor of $\\frac{1}{2}$ in front." },
        ],
      },
      source: {
        doc: "lec5",
        locator: "Slide 8",
        excerpt: "so at α = 0.5 that is 2.5 probes but at α = 0.9 it is 50.5 probes",
      },
    },
    {
      type: "numeric",
      title: "Binary search worst case",
      topic: "big-o",
      difficulty: 3,
      payload: {
        question:
          "What is the maximum number of comparisons binary search makes on a sorted array of **1000** elements? (Each comparison checks the middle element and either finds the key or discards half of the remaining range.)",
        answer: 10,
        units: "comparisons",
        steps: [
          "Each comparison leaves at most half of the remaining range: after $k$ comparisons at most $\\lfloor n/2^k \\rfloor$ candidates remain.",
          "So the worst case uses $\\lfloor \\log_2 n \\rfloor + 1$ comparisons.",
          "$\\log_2 1000 \\approx 9.97$, so $\\lfloor \\log_2 1000 \\rfloor = 9$.",
          "$9 + 1 = 10$ comparisons. Check: $2^{10} = 1024 \\ge 1000$, while $2^9 = 512 < 1000$.",
        ],
        commonMistakes: [
          {
            answer: 9,
            explanation:
              "Off by one: $\\lfloor\\log_2 1000\\rfloor = 9$, but you need one more comparison to examine the last remaining element.",
          },
          {
            answer: 500,
            explanation: "That's the average cost of *linear* search. Binary search halves the range at every step.",
          },
          { answer: 1000, explanation: "That's the worst case for linear search, not binary search." },
        ],
        hint: "How many times can you halve 1000 before nothing is left?",
      },
    },
    {
      type: "numeric",
      title: "How many calls does fib(6) make?",
      topic: "recursion",
      difficulty: 4,
      author: "theo.w",
      caption:
        "ok this blew my mind in lab 🤯 fib(6) is only 8 but the CALL COUNT is way bigger. try it before peeking #recursion",
      payload: {
        question:
          "Naive recursive Fibonacci:\n\n```java\nint fib(int n) {\n  if (n <= 1) return n;\n  return fib(n - 1) + fib(n - 2);\n}\n```\n\nHow many total calls to `fib` (including the first one) does `fib(6)` make?",
        answer: 25,
        units: "calls",
        steps: [
          "Let $C(n)$ be the number of calls made by `fib(n)`. Base cases: $C(0) = C(1) = 1$.",
          "Every non-base call counts itself plus its two subtrees: $C(n) = 1 + C(n-1) + C(n-2)$.",
          "$C(2) = 1 + 1 + 1 = 3$, $C(3) = 1 + 3 + 1 = 5$, $C(4) = 1 + 5 + 3 = 9$.",
          "$C(5) = 1 + 9 + 5 = 15$, $C(6) = 1 + 15 + 9 = 25$.",
          "Pattern: $C(n) = 2F(n+1) - 1$, which grows exponentially (about $1.618^n$). Memoization drops it to $O(n)$.",
        ],
        commonMistakes: [
          { answer: 8, explanation: "8 is the *value* of fib(6), not the number of calls." },
          { answer: 13, explanation: "13 is fib(7). The call count is $2 \\cdot F(7) - 1 = 25$." },
          {
            answer: 7,
            explanation:
              "That counts one call per value 0–6, which is what memoization would give. The naive version recomputes the same subproblems over and over.",
          },
        ],
        hint: "Write a recurrence for the number of calls, not the return value.",
      },
    },

    // ───────────────────────── Flashcards ─────────────────────────
    {
      type: "flashcard",
      title: "Separate chaining",
      topic: "hash-tables",
      difficulty: 1,
      payload: {
        front: "What is **separate chaining**?",
        back: "A collision strategy where each bucket holds a list of every entry that hashes to it. Insert and search compute the index and touch only that one list, so the expected cost is $O(1 + \\alpha)$. It still works when $\\alpha > 1$ — it just gets slower.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 4",
        excerpt: "each bucket holds a linked list (or another small collection) of all entries that hash to that index",
      },
    },
    {
      type: "flashcard",
      title: "Tombstones",
      topic: "hash-tables",
      difficulty: 2,
      payload: {
        front: "In open addressing, what is a **tombstone** and why is it needed?",
        back: "A marker left in a slot after deletion meaning 'deleted — keep probing'. Searches skip over it, so later keys in the probe sequence stay reachable; inserts may reuse it. Simply emptying the slot would cut probe sequences short.",
        hint: "Think about where a search stops.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 7",
        excerpt: "Searches skip over tombstones and keep probing, while insertions may reuse a tombstone slot.",
      },
    },
    {
      type: "flashcard",
      title: "Why rehash on resize?",
      topic: "hash-tables",
      difficulty: 2,
      payload: {
        front: "Why must every key be **reinserted** (rehashed) when a hash table grows?",
        back: "Bucket indices depend on $m$: index $= h(k) \\bmod m$. When $m$ changes (e.g. doubles), most keys map to different indices, so each entry must be recomputed and moved. One resize is $O(n)$, but doubling keeps insertion amortized $O(1)$.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 9",
        excerpt: "each key's index must be recomputed with the new m; entries do not stay at the same index",
      },
    },
    {
      type: "flashcard",
      title: "O vs Ω vs Θ",
      topic: "big-o",
      difficulty: 2,
      payload: {
        front: "Big-O vs. Big-Ω vs. Big-Θ — what does each one mean?",
        back: "**O(g)**: upper bound — grows no faster than $g$.\n\n**Ω(g)**: lower bound — grows at least as fast as $g$.\n\n**Θ(g)**: tight bound — both $O(g)$ and $\\Omega(g)$.\n\nExample: merge sort is $\\Theta(n \\log n)$; insertion sort is $O(n^2)$ and $\\Omega(n)$.",
      },
    },
    {
      type: "flashcard",
      title: "Front insertion cost",
      topic: "linked-structures",
      difficulty: 1,
      payload: {
        front: "Cost of inserting at the **front** of a singly linked list vs. an `ArrayList`?",
        back: "Linked list: $O(1)$ — create a node pointing at the old head, then update `head`.\n\n`ArrayList`: $O(n)$ — every existing element shifts one position to the right.",
      },
    },
    {
      type: "flashcard",
      title: "In-order traversal of a BST",
      topic: "trees",
      difficulty: 1,
      payload: {
        front: "In what order does an **in-order traversal** of a BST visit the keys?",
        back: "Sorted (ascending) order: left subtree, then the node, then the right subtree. This follows directly from the BST property — and it's an easy way to check whether a tree is a valid BST.",
        hint: "Left, node, right…",
      },
    },

    // ───────────────────────── Common mistakes ─────────────────────────
    {
      type: "mistake",
      title: "\"Amortized O(1)\" doesn't mean every insert is O(1)",
      topic: "hash-tables",
      difficulty: 3,
      author: "theo.w",
      caption: "got burned by this on the quiz lol. amortized = the average, not every single call 😅 #bigO",
      payload: {
        wrong: "\"HashMap.put is O(1), so no single insert can ever be slow.\"",
        right:
          "Amortized $O(1)$ means the **average** cost over a long sequence of inserts is constant. The one insert that triggers a resize copies every entry and costs $O(n)$.",
        why: "Doubling makes resizes rare: copying $1 + 2 + 4 + \\cdots + n/2 < n$ elements across $n$ inserts is $O(n)$ total. Spread over $n$ operations that's $O(1)$ each — but the work arrives in lumps, not evenly.",
        tip: "If latency spikes matter (games, real-time systems), presize the table with the expected capacity to avoid resizes.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 10",
        excerpt: "Amortized does not mean every insert is fast: the one insert that triggers a resize still costs O(n).",
      },
    },
    {
      type: "mistake",
      title: "Recursion that skips its base case",
      topic: "recursion",
      difficulty: 2,
      author: "maya.codes",
      caption: "hit a StackOverflowError at 2am so you don't have to 🙃 #recursion #java",
      payload: {
        wrong:
          "```java\nint countdown(int n) {\n  if (n == 0) return 0;\n  return countdown(n - 2);\n}\n```\nLooks fine… until you call `countdown(5)`.",
        right: "Make sure **every** input reaches a base case. Here, use `if (n <= 0) return 0;` so odd inputs stop too.",
        why: "`countdown(5)` goes 5 → 3 → 1 → −1 → −3 → … and skips right past 0. Each call adds a stack frame until Java throws a `StackOverflowError`. Base cases that test equality are fragile when the step size isn't 1.",
        tip: "Before running, trace the smallest few inputs (0, 1, 2, and a negative) by hand.",
      },
    },

    // ───────────────────────── Carousels ─────────────────────────
    {
      type: "carousel",
      title: "Hash tables in 5 slides",
      topic: "hash-tables",
      difficulty: 2,
      caption: "Save this for the exam 📌 #hashtables",
      payload: {
        slides: [
          {
            title: "1. Hash → index",
            body: "A hash function turns a key into an integer; the table maps it to a bucket with `index = hash mod m`. Equal keys must always hash the same.",
          },
          {
            title: "2. Collisions happen",
            body: "Different keys can share a bucket — unavoidable by the pigeonhole principle, and likelier than you think (birthday paradox).",
          },
          {
            title: "3. Two fixes",
            body: "**Separate chaining:** a list per bucket.\n\n**Open addressing:** probe for another empty slot (linear, quadratic, or double hashing).",
          },
          {
            title: "4. Watch the load factor",
            body: "$\\alpha = n/m$. Chaining costs $O(1+\\alpha)$; open addressing needs $\\alpha$ well below 1. Resize (≈ double) past a threshold like 0.75.",
          },
          {
            title: "5. When NOT to hash",
            body: "Need sorted order, range queries, or guaranteed worst-case $O(\\log n)$? Use a balanced BST such as `TreeMap` instead.",
          },
        ],
      },
      source: {
        doc: "lec5",
        locator: "Slide 14",
        excerpt: "Separate chaining is simple and tolerates high load factors.",
      },
    },
    {
      type: "carousel",
      title: "Sorting algorithms cheat sheet",
      topic: "sorting",
      difficulty: 3,
      author: "maya.codes",
      caption: "made this for my study group, figured I'd share 🙌 #sorting #cs2114",
      payload: {
        slides: [
          {
            title: "Insertion sort",
            body: "Best $O(n)$ (already sorted), worst $O(n^2)$. Stable and in place. Great for small or nearly sorted arrays.",
          },
          {
            title: "Selection sort",
            body: "Always $\\Theta(n^2)$ comparisons, but only $O(n)$ swaps. In place; not stable in its usual form.",
          },
          {
            title: "Merge sort",
            body: "Always $\\Theta(n \\log n)$. Stable. Needs $O(n)$ extra space for merging.",
          },
          {
            title: "Quicksort",
            body: "Average $O(n \\log n)$, worst $O(n^2)$ (bad pivots, e.g. always the first element on sorted input). In place, not stable, usually fastest in practice.",
          },
          {
            title: "Heapsort",
            body: "Always $O(n \\log n)$, in place, not stable. Builds a max-heap in $O(n)$, then extracts the max $n$ times.",
          },
          {
            title: "The lower bound",
            body: "Any comparison-based sort needs $\\Omega(n \\log n)$ comparisons in the worst case — so merge sort and heapsort are asymptotically optimal.",
          },
        ],
      },
    },

    // ───────────────────────── Reels ─────────────────────────
    {
      type: "reel",
      title: "Collisions in 30 seconds",
      topic: "hash-tables",
      difficulty: 2,
      caption: "The birthday paradox, but make it hash tables 🎂",
      payload: {
        scenes: [
          { text: "You have 365 buckets and only 23 keys.", emoji: "🗂️" },
          { text: "What are the odds two keys collide?", emoji: "🤔" },
          { text: "About 50%. It's the birthday paradox.", emoji: "🎂" },
          { text: "Pairs grow like n²/2: 23 keys make 253 pairs.", latex: "\\binom{23}{2} = 253" },
          { text: "So collisions aren't a bug — they're guaranteed.", emoji: "⚠️" },
          { text: "Every hash table needs a plan: chaining or open addressing.", emoji: "✅" },
        ],
        summary:
          "Collisions are unavoidable (pigeonhole principle) and common even in sparse tables (birthday paradox), so every hash table needs a collision resolution strategy.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 3",
        excerpt: "with 23 keys and 365 buckets there is already about a 50% chance of at least one collision",
      },
    },
    {
      type: "reel",
      title: "Why O(log n) is basically free",
      topic: "big-o",
      difficulty: 2,
      author: "maya.codes",
      caption: "this is why we sort things 😤 #bigO #binarysearch",
      payload: {
        scenes: [
          { text: "Binary search on 1,000 items: at most 10 comparisons.", emoji: "🔍" },
          { text: "1 million items? 20.", emoji: "😮" },
          { text: "1 billion items? 30.", emoji: "🤯" },
          { text: "Each step halves what's left.", latex: "\\log_2(10^9) \\approx 30" },
          { text: "Linear search on a billion: up to a billion checks.", emoji: "🐢" },
          { text: "Moral: halving beats scanning. Sort once, search fast.", emoji: "⚡" },
        ],
        summary: "Logarithmic algorithms grow incredibly slowly: doubling the input adds only one more step.",
      },
    },

    // ───────────────────────── Diagrams ─────────────────────────
    {
      type: "diagram",
      title: "Inserting into a chained hash table",
      topic: "hash-tables",
      difficulty: 2,
      caption: "put(key, value), step by step 🧭",
      payload: {
        kind: "flow",
        steps: [
          { title: "Hash the key", detail: "Call key.hashCode() to get an int." },
          { title: "Map to a bucket", detail: "index = Math.floorMod(hash, m), which is never negative." },
          {
            title: "Scan that bucket's list",
            detail: "Compare keys with equals(); if the key exists, replace its value and stop.",
          },
          { title: "Append a new entry", detail: "Key not found: add (key, value) to the list and increment n." },
          {
            title: "Check the load factor",
            detail: "If n/m exceeds the threshold (e.g. 0.75), double m and rehash every entry.",
          },
        ],
        explanation:
          "Insertion only ever touches one bucket, which is why it's expected $O(1 + \\alpha)$. The duplicate check in step 3 is what makes a map store each key at most once; the resize in step 5 keeps $\\alpha$ bounded so chains stay short.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 4",
        excerpt:
          "compute the index and add the entry to that bucket's list, after checking whether the key is already present",
      },
    },
    {
      type: "diagram",
      title: "Chaining vs. open addressing",
      topic: "hash-tables",
      difficulty: 3,
      caption: "Two ways to survive a collision. Which one does your language use? 🤔",
      payload: {
        kind: "compare",
        left: {
          title: "Separate chaining",
          points: [
            "Each bucket holds a list of entries",
            "Works even when α > 1",
            "Deletion is simple: remove from the list",
            "Extra memory for list nodes and pointers",
            "Degrades gracefully as the table fills",
          ],
        },
        right: {
          title: "Open addressing",
          points: [
            "All entries live in the array itself",
            "Requires α ≤ 1 — keep it well below",
            "Deletion needs tombstones",
            "Compact and cache-friendly",
            "Probe counts explode near full",
          ],
        },
        explanation:
          "Both give expected $O(1)$ operations with a good hash function and a bounded load factor. Chaining is more forgiving; open addressing is leaner and faster in memory-bound code when kept sparse. Java's `HashMap` uses chaining; Python's `dict` uses open addressing.",
      },
      source: {
        doc: "lec5",
        locator: "Slide 14",
        excerpt:
          "Open addressing uses memory more compactly and has better cache behavior, but needs tombstones for deletion",
      },
    },

    // ───────────────────────── Challenges ─────────────────────────
    {
      type: "challenge",
      title: "The hash function that ruined everything",
      topic: "hash-tables",
      difficulty: 4,
      caption: "Spot the performance bug before it ships. 🐛",
      payload: {
        prompt:
          "A teammate writes a custom hash for usernames:\n\n```java\nint hash(String s) { return s.length(); }\n```\n\nTheir hand-rolled table uses separate chaining with $m = 1024$ buckets and stores 100,000 usernames that are 4–16 characters long. What happens to the cost of `get()`?",
        hints: [
          "How many *distinct* hash values can this function produce for these usernames?",
          "If 100,000 keys share only a handful of buckets, how long is a typical chain?",
        ],
        options: [
          "Still expected O(1) — 1024 buckets is plenty for 100,000 keys",
          "Lookups degrade toward O(n): only 13 buckets are ever used, so chains average about 7,700 entries",
          "Lookups become O(log n) because every chain is automatically turned into a tree",
          "Inserts start failing once the 13 used buckets are full",
        ],
        correctIndex: 1,
        modelAnswer:
          "The hash only produces 13 distinct values (lengths 4 through 16), so at most 13 of the 1024 buckets are ever used. Each used chain holds about $100{,}000 / 13 \\approx 7{,}700$ entries, so `get()` scans thousands of entries — effectively $O(n)$ behavior instead of expected $O(1)$.",
        explanation:
          "Expected $O(1)$ performance assumes the hash spreads keys uniformly across buckets. A good string hash (like Java's `String.hashCode()`, which combines every character) gives very different values for similar strings. Java's own `HashMap` would soften this by converting huge buckets into balanced trees ($O(\\log n)$ per bucket), but a hand-rolled chained table gets no such rescue — and either way 99% of the buckets sit empty. Chained tables never 'fill up', so inserts don't fail; they just get slow.",
        followUp: {
          question: "Which change fixes the problem best?",
          options: [
            "Increase m to 1,000,000 buckets",
            "Use a hash that combines all characters, e.g. `h = 31*h + c` for each char",
            "Lower the resize threshold to 0.25",
            "Switch from chaining to linear probing",
          ],
          correctIndex: 1,
          explanation:
            "The bottleneck is the hash function's tiny range of outputs. More buckets, a lower threshold, or a different collision strategy can't help when only 13 distinct hash values exist. Combining every character (as `String.hashCode()` does) spreads keys across the full int range.",
        },
      },
      source: {
        doc: "lec5",
        locator: "Slide 11",
        excerpt:
          "such as one that only looks at the first character of a string, or with adversarial input chosen to collide",
      },
    },
    {
      type: "challenge",
      title: "A queue built from two stacks",
      topic: "stacks-queues",
      difficulty: 5,
      caption: "Classic interview question. Can you prove the bound? 🧠",
      payload: {
        prompt:
          "Implement a queue using two stacks, `in` and `out`: `enqueue(x)` pushes onto `in`; `dequeue()` pops from `out`, but if `out` is empty it first pops **everything** from `in` and pushes it onto `out`.\n\nA single `dequeue` can cost $O(n)$. What is the **amortized** cost per operation over any sequence of $n$ operations, and why?",
        hints: [
          "Follow one element's life: how many times can it be pushed and popped in total?",
          "Each element moves from `in` to `out` at most once.",
        ],
        modelAnswer:
          "Amortized $O(1)$. Each element is pushed onto `in` once, popped from `in` at most once, pushed onto `out` at most once, and popped from `out` at most once — at most 4 stack operations over its lifetime. So any sequence of $n$ operations does $O(n)$ total work, i.e. $O(1)$ amortized per operation, even though an individual `dequeue` that triggers the transfer costs $O(n)$.",
        explanation:
          "This is the aggregate method of amortized analysis: bound the total work of a sequence, then divide by its length. The transfer reverses the order of `in`, turning LIFO into FIFO: the oldest element ends up on top of `out`. Crucially, you only transfer when `out` is empty — transferring on every dequeue would break both correctness and the bound.",
        followUp: {
          question:
            "After `enqueue(1)`, `enqueue(2)`, `dequeue()`, `enqueue(3)`, what does the next `dequeue()` return?",
          options: ["1", "2", "3", "The queue is empty"],
          correctIndex: 1,
          explanation:
            "The first dequeue transfers [1, 2] so `out` has 1 on top; it returns 1 and leaves 2 in `out`. `enqueue(3)` goes onto `in`. The next dequeue pops 2 from `out` — no transfer is needed because `out` isn't empty.",
        },
      },
    },
  ],
};

export default course;
