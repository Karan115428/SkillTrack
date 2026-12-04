/**
 * SkillTrack - Curated Technical Assessment Question Banks
 * 10 rigorous, industry-aligned questions for each technical job profile.
 * Categorized by topic to enable granular percentage breakdown and gap analysis.
 */

const QUESTION_BANKS = {
    'java-developer': {
        title: 'Java Developer',
        timeLimitMinutes: 15,
        questions: [
            {
                id: 'java-1',
                topic: 'Java Core & OOP',
                question: 'Which of the following statements regarding the difference between method overloading and method overriding in Java is TRUE?',
                codeSnippet: null,
                options: [
                    'Overloading occurs at runtime (dynamic binding), whereas overriding occurs at compile time (static binding).',
                    'Overloaded methods must have different method signatures and can have different return types, whereas overridden methods must have identical signatures and covariant return types.',
                    'Private, static, and final methods can all be overridden in a subclass.',
                    'Overriding requires changing the number or type of parameters in the subclass method.'
                ],
                correct: 1,
                explanation: 'Method overloading is resolved at compile time with different parameter lists; overridden methods retain the same name and parameter list, allowing covariant return types.'
            },
            {
                id: 'java-2',
                topic: 'Java Core & OOP',
                question: 'What is the consequence of declaring a class as `final` and its member fields as `private final` in Java?',
                codeSnippet: null,
                options: [
                    'The class automatically implements the Serializable interface.',
                    'The class cannot be extended, and instances become immutable if fields are primitive or reference immutable objects.',
                    'All methods in the class are executed concurrently on the JVM thread pool.',
                    'The fields can be reassigned once per method invocation.'
                ],
                correct: 1,
                explanation: 'Declaring a class final prevents inheritance, and private final fields ensure that references cannot be mutated once initialized, creating an immutable class.'
            },
            {
                id: 'java-3',
                topic: 'Collections Framework',
                question: 'What is the time complexity of lookup in a standard `HashMap` in Java 8+ when hash collisions degrade a bucket to a balanced Red-Black tree?',
                codeSnippet: null,
                options: [
                    'O(1)',
                    'O(log N)',
                    'O(N)',
                    'O(N log N)'
                ],
                correct: 1,
                explanation: 'In Java 8, when the number of elements in a bucket exceeds TREEIFY_THRESHOLD (8), the linked list transforms into a TreeNode (Red-Black tree), reducing worst-case lookup from O(N) to O(log N).'
            },
            {
                id: 'java-4',
                topic: 'Collections Framework',
                question: 'Which `Collection` interface implementation should be selected if you require thread safety without synchronizing the entire collection on every read operation?',
                codeSnippet: null,
                options: [
                    'Collections.synchronizedMap(new HashMap<>())',
                    'Hashtable',
                    'ConcurrentHashMap',
                    'TreeMap'
                ],
                correct: 2,
                explanation: 'ConcurrentHashMap provides thread safety using lock-free CAS reads and synchronized segment/bucket node writes, offering superior throughput over synchronized collections.'
            },
            {
                id: 'java-5',
                topic: 'Exception Handling',
                question: 'What happens when both the `try` block and the `finally` block execute return statements in Java?',
                codeSnippet: 'int calculate() {\n    try {\n        return 10;\n    } finally {\n        return 20;\n    }\n}',
                options: [
                    'A compile-time syntax error is thrown.',
                    'The method returns 10.',
                    'The method returns 20, discarding the try block return value.',
                    'A RuntimeException is thrown at execution time.'
                ],
                correct: 2,
                explanation: 'The finally block always executes before control leaves the method. A return statement in the finally block supersedes and overrides any previous return or thrown exception.'
            },
            {
                id: 'java-6',
                topic: 'Exception Handling',
                question: 'Which of the following exceptions is an unchecked (Runtime) exception in Java?',
                codeSnippet: null,
                options: [
                    'java.io.IOException',
                    'java.sql.SQLException',
                    'java.lang.IllegalArgumentException',
                    'java.lang.ClassNotFoundException'
                ],
                correct: 2,
                explanation: 'IllegalArgumentException extends RuntimeException, making it an unchecked exception that does not require mandatory try-catch or throws declarations.'
            },
            {
                id: 'java-7',
                topic: 'Multithreading & Concurrency',
                question: 'What is the primary guarantee provided by the `volatile` keyword on a variable in Java?',
                codeSnippet: null,
                options: [
                    'It ensures atomic increment operations like i++ without synchronization.',
                    'It guarantees visibility of writes across all threads by bypassing CPU CPU caches (happens-before relationship).',
                    'It creates an exclusive lock on the object containing the volatile variable.',
                    'It causes the garbage collector to never reclaim the variable memory.'
                ],
                correct: 1,
                explanation: 'Volatile guarantees memory visibility so changes written by one thread are immediately visible to all other reader threads, but it does NOT guarantee atomicity for composite operations like i++.'
            },
            {
                id: 'java-8',
                topic: 'Multithreading & Concurrency',
                question: 'Which method should be invoked to transition a Java Thread from RUNNABLE to WAITING without releasing its CPU quantum immediately?',
                codeSnippet: null,
                options: [
                    'Thread.sleep()',
                    'Object.wait()',
                    'Thread.yield()',
                    'Thread.join()'
                ],
                correct: 1,
                explanation: 'Object.wait() transitions the thread to the WAITING/TIMED_WAITING state and releases the monitor lock on the target object until notify() or notifyAll() is invoked.'
            },
            {
                id: 'java-9',
                topic: 'Algorithms & Data Structures',
                question: 'Which data structure internally powers the Java `PriorityQueue`?',
                codeSnippet: null,
                options: [
                    'Doubly Linked List',
                    'Binary Search Tree',
                    'Binary Min-Heap represented as an array',
                    'Circular Bounded Buffer'
                ],
                correct: 2,
                explanation: 'PriorityQueue is implemented as a balanced binary min-heap stored in an array where peek() is O(1) and offer()/poll() are O(log N).'
            },
            {
                id: 'java-10',
                topic: 'Algorithms & Data Structures',
                question: 'What is the optimal algorithmic time complexity to detect a cycle in a singly linked list in Java?',
                codeSnippet: null,
                options: [
                    'O(N) time and O(N) space using a HashSet',
                    'O(N) time and O(1) auxiliary space using Floyd’s Tortoise and Hare two-pointer algorithm',
                    'O(N^2) time and O(1) space with nested loops',
                    'O(log N) time with binary divide and conquer'
                ],
                correct: 1,
                explanation: 'Floyd\'s Cycle-Finding algorithm uses slow and fast pointers to identify cycles in linear O(N) time with zero extra heap space O(1).'
            }
        ]
    },

    'python-developer': {
        title: 'Python Developer',
        timeLimitMinutes: 15,
        questions: [
            {
                id: 'py-1',
                topic: 'Python Fundamentals & Data Types',
                question: 'What is the output of the following Python slice operation on a list?',
                codeSnippet: 'nums = [10, 20, 30, 40, 50]\nprint(nums[::-2])',
                options: [
                    '[50, 30, 10]',
                    '[10, 30, 50]',
                    '[50, 40, 30]',
                    'IndexError: slice step out of bounds'
                ],
                correct: 0,
                explanation: 'A step of -2 traverses the sequence backwards starting from index -1 (50), taking every second element: [50, 30, 10].'
            },
            {
                id: 'py-2',
                topic: 'Python Fundamentals & Data Types',
                question: 'Why are lists prohibited as dictionary keys in standard Python, whereas tuples are permitted?',
                codeSnippet: null,
                options: [
                    'Lists consume more memory than tuples.',
                    'Lists are mutable and do not implement a stable `__hash__` method, violating hash table invariants.',
                    'Tuples are compiled to C structures, whereas lists are Python objects.',
                    'Dictionaries only accept string keys in Python 3.'
                ],
                correct: 1,
                explanation: 'Dictionary keys must be hashable and immutable. Because lists are mutable, their internal contents and would-be hash values can change, breaking hash table lookups.'
            },
            {
                id: 'py-3',
                topic: 'OOP & Magic Methods',
                question: 'What is the difference between `__str__` and `__repr__` in Python object-oriented programming?',
                codeSnippet: null,
                options: [
                    '`__str__` is for developers and debugging, while `__repr__` is for end-user readable formatting.',
                    '`__repr__` aims to be unambiguous and recreate the object where possible (eval), whereas `__str__` aims to be human-readable.',
                    '`__repr__` is only called inside Jupyter notebooks, while `__str__` is used in standard terminal scripts.',
                    'There is no difference; `__repr__` is deprecated in Python 3.10+.'
                ],
                correct: 1,
                explanation: '`__repr__` is intended to provide an unambiguous string representation (often valid Python code), while `__str__` provides a clean user-friendly presentation.'
            },
            {
                id: 'py-4',
                topic: 'OOP & Magic Methods',
                question: 'Which method resolution order (MRO) algorithm does Python 3 use for multiple inheritance hierarchy?',
                codeSnippet: null,
                options: [
                    'Depth-First Search (DFS) order',
                    'Breadth-First Search (BFS) order',
                    'C3 Linearization algorithm',
                    'Dijkstra\'s shortest topological path'
                ],
                correct: 2,
                explanation: 'Python utilizes the C3 Linearization algorithm to determine Method Resolution Order, guaranteeing monotonicity and preserving local precedence order.'
            },
            {
                id: 'py-5',
                topic: 'Iterators, Generators & Decorators',
                question: 'What happens when a generator function containing `yield` finishes execution or runs out of items to produce?',
                codeSnippet: null,
                options: [
                    'It returns None and exits silently.',
                    'It raises a `StopIteration` exception.',
                    'It resets its internal instruction pointer to zero.',
                    'It raises a `GeneratorExit` exception.'
                ],
                correct: 1,
                explanation: 'When a generator terminates, Python standard iterator protocol raises `StopIteration`, signaling `for` loops and consumers that iteration is complete.'
            },
            {
                id: 'py-6',
                topic: 'Iterators, Generators & Decorators',
                question: 'What does `@functools.wraps(fn)` achieve when writing a custom function decorator?',
                codeSnippet: null,
                options: [
                    'It compiles the decorated function into native C bytecode.',
                    'It preserves the original function\'s name, docstring, and signature metadata on the wrapper function.',
                    'It makes the function asynchronous and non-blocking.',
                    'It caches the function return values based on input arguments.'
                ],
                correct: 1,
                explanation: '`@functools.wraps` copies metadata attributes (`__name__`, `__doc__`, annotations) from the decorated function onto the wrapper, preventing introspection breakdown.'
            },
            {
                id: 'py-7',
                topic: 'Exception Handling & File I/O',
                question: 'What is the purpose of using Python\'s `with open(...) as f:` context manager?',
                codeSnippet: null,
                options: [
                    'It automatically encrypts the file on disk.',
                    'It ensures file descriptors are promptly closed via `__exit__`, even if an unhandled exception occurs inside the block.',
                    'It executes file I/O on a background OS thread.',
                    'It prevents other system processes from reading the file simultaneously.'
                ],
                correct: 1,
                explanation: 'The context manager invokes `__enter__` on entry and guarantees `__exit__` is called on termination, safely releasing OS file handles even during exceptions.'
            },
            {
                id: 'py-8',
                topic: 'Exception Handling & File I/O',
                question: 'In a `try ... except ... else ... finally` construct, when is the `else` block executed?',
                codeSnippet: null,
                options: [
                    'Whenever an exception occurs and is successfully caught.',
                    'Only when the `try` block completes successfully without raising any exception.',
                    'Always, right before the `finally` block executes.',
                    'Only when the `finally` block encounters an error.'
                ],
                correct: 1,
                explanation: 'The `else` clause in Python exception handling executes only if the code in the `try` block completed without raising any exceptions.'
            },
            {
                id: 'py-9',
                topic: 'Data Structures & Algorithms',
                question: 'What is the average time complexity of membership testing (`item in container`) for Python `set` versus `list` of size N?',
                codeSnippet: null,
                options: [
                    'O(1) for list, O(N) for set',
                    'O(log N) for both list and set',
                    'O(1) for set, O(N) for list',
                    'O(N) for set, O(N log N) for list'
                ],
                correct: 2,
                explanation: 'Python `set` is implemented via an internal hash table providing O(1) average lookup, whereas a `list` must perform a linear scan resulting in O(N) complexity.'
            },
            {
                id: 'py-10',
                topic: 'Data Structures & Algorithms',
                question: 'Which sorting algorithm powers Python’s built-in `list.sort()` and `sorted()` functions?',
                codeSnippet: null,
                options: [
                    'Quicksort',
                    'Timsort (hybrid of Merge Sort and Insertion Sort)',
                    'Heapsort',
                    'Radix Sort'
                ],
                correct: 1,
                explanation: 'Python utilizes Timsort, an adaptive hybrid of merge sort and insertion sort designed to exploit pre-existing ordered sequences in real-world data with O(N log N) worst-case time.'
            }
        ]
    },

    'react-developer': {
        title: 'React Developer',
        timeLimitMinutes: 15,
        questions: [
            {
                id: 'react-1',
                topic: 'JSX & Component Architecture',
                question: 'Why must JSX elements inside an array or loop contain a unique, stable `key` prop?',
                codeSnippet: null,
                options: [
                    'To enable CSS selectors to style each list element separately.',
                    'To help React’s reconciliation algorithm identify which items were modified, added, or deleted across re-renders.',
                    'To automatically bind Redux state to child component props.',
                    'To prevent memory leaks when unmounting the parent window.'
                ],
                correct: 1,
                explanation: 'Keys allow React\'s diffing algorithm to match elements between render passes, preventing expensive DOM destructions and state bugs when items reorder.'
            },
            {
                id: 'react-2',
                topic: 'JSX & Component Architecture',
                question: 'What is the fundamental difference between controlled and uncontrolled form inputs in React?',
                codeSnippet: null,
                options: [
                    'Controlled components store state in browser cookies; uncontrolled store it in localStorage.',
                    'In controlled components, form data is handled by React state; in uncontrolled components, form data is handled directly by the DOM via refs.',
                    'Controlled components cannot have validation logic, whereas uncontrolled components can.',
                    'Controlled components are deprecated in React 18 in favor of Server Components.'
                ],
                correct: 1,
                explanation: 'Controlled inputs derive their current value from React component state via props and event handlers, whereas uncontrolled inputs access the underlying DOM element directly using useRef.'
            },
            {
                id: 'react-3',
                topic: 'React Hooks',
                question: 'In a React component, what happens if you call `setState(prevState => prevState + 1)` three times in the same synchronous event handler?',
                codeSnippet: 'const handleClick = () => {\n  setCount(c => c + 1);\n  setCount(c => c + 1);\n  setCount(c => c + 1);\n};',
                options: [
                    'The count increases by 1 because React batches and merges values.',
                    'The count increases by 3 because each updater function receives the up-to-date intermediate state from the pending queue.',
                    'React throws an infinite render loop error.',
                    'Only the last setState call takes effect.'
                ],
                correct: 1,
                explanation: 'When passing updater functions, React chains them in its update queue. Each updater receives the previous updater\'s returned state, incrementing the value by 3.'
            },
            {
                id: 'react-4',
                topic: 'React Hooks',
                question: 'What is the correct purpose of returning a function from within a `useEffect` callback?',
                codeSnippet: 'useEffect(() => {\n  const id = setInterval(tick, 1000);\n  return () => clearInterval(id);\n}, []);',
                options: [
                    'It defines the initial state of the component on mount.',
                    'It acts as a cleanup function executed before the component unmounts and before re-running the effect on subsequent renders.',
                    'It memoizes the effect results across re-renders.',
                    'It triggers a mandatory DOM reflow.'
                ],
                correct: 1,
                explanation: 'The return function cleans up side effects (such as intervals, subscriptions, and event listeners) prior to unmounting or re-running the effect.'
            },
            {
                id: 'react-5',
                topic: 'State Management & Context API',
                question: 'What is a recognized architectural disadvantage of using standard React Context API for frequently updated high-frequency state (e.g. cursor positions or animated counters)?',
                codeSnippet: null,
                options: [
                    'Context values cannot be accessed inside functional components.',
                    'Every component that calls `useContext(MyContext)` will re-render whenever the context value changes, potentially causing unnecessary re-renders in large trees.',
                    'Context does not work with TypeScript types.',
                    'Context can only store primitive boolean and string values.'
                ],
                correct: 1,
                explanation: 'React Context does not support fine-grained selector subscriptions out of the box; any update to the provided value forces all subscribed consumer components to re-render.'
            },
            {
                id: 'react-6',
                topic: 'State Management & Context API',
                question: 'In Redux or `useReducer`, why must state reducers be pure functions without side effects?',
                codeSnippet: null,
                options: [
                    'Pure functions allow predictable state transitions, time-travel debugging, and fast reference-equality checks (===).',
                    'JavaScript requires pure functions to compile code into WebAssembly.',
                    'Pure functions prevent memory allocation on the JavaScript V8 heap.',
                    'Impure reducers trigger immediate network abort errors.'
                ],
                correct: 0,
                explanation: 'Pure reducers take (state, action) and return a new state object immutably, ensuring predictable state transitions and enabling reference checks to determine re-renders.'
            },
            {
                id: 'react-7',
                topic: 'Component Lifecycle & Performance',
                question: 'When should you use `useMemo` versus `useCallback` in React?',
                codeSnippet: null,
                options: [
                    '`useMemo` caches a computed value; `useCallback` caches a function definition between renders.',
                    '`useCallback` is for class components; `useMemo` is for functional components.',
                    '`useMemo` is used for asynchronous fetch requests; `useCallback` is for local storage.',
                    '`useMemo` re-renders child components; `useCallback` prevents all child re-renders.'
                ],
                correct: 0,
                explanation: '`useMemo(() => computeExpensive(a), [a])` memoizes the resulting calculated value, whereas `useCallback(fn, [deps])` memoizes the function reference itself.'
            },
            {
                id: 'react-8',
                topic: 'Component Lifecycle & Performance',
                question: 'What is the purpose of `React.memo` higher-order component?',
                codeSnippet: null,
                options: [
                    'To automatically handle asynchronous error boundaries.',
                    'To skip re-rendering a component if its incoming props have not changed (shallow comparison).',
                    'To convert a client component into a server component.',
                    'To force an immediate re-render when the parent renders.'
                ],
                correct: 1,
                explanation: '`React.memo` wraps a component and skips re-rendering if its props are shallowly equal to its previous render props, optimizing performance.'
            },
            {
                id: 'react-9',
                topic: 'Routing & Asynchronous Data Fetching',
                question: 'Why should data fetching effects include an `AbortController` or cancellation flag in cleanup?',
                codeSnippet: null,
                options: [
                    'To prevent race conditions where a slower stale network response overwrites the latest state after parameter changes.',
                    'To force the server to refund bandwidth usage.',
                    'To bypass CORS preflight OPTIONS requests.',
                    'To encrypt the payload over HTTP 1.1.'
                ],
                correct: 0,
                explanation: 'Cancelling pending requests via `AbortController` in cleanup prevents race conditions where an earlier slow query resolves after a newer query, corrupting UI state.'
            },
            {
                id: 'react-10',
                topic: 'Routing & Asynchronous Data Fetching',
                question: 'What is the advantage of using React 18 `Suspense` for asynchronous component boundaries?',
                codeSnippet: null,
                options: [
                    'It eliminates the need for any CSS styling in child components.',
                    'It allows components to declaratively specify a fallback UI (like a skeleton) while their asynchronous code or data is loading.',
                    'It removes the JavaScript single-threaded event loop limitation.',
                    'It disables client-side caching completely.'
                ],
                correct: 1,
                explanation: '`Suspense` lets you coordinate loading states declaratively across component subtrees, showing a fallback while asynchronous resources are resolving.'
            }
        ]
    },

    'full-stack-developer': {
        title: 'Full Stack Developer',
        timeLimitMinutes: 15,
        questions: [
            {
                id: 'fs-1',
                topic: 'Frontend Architecture & State',
                question: 'What is the primary benefit of Server-Side Rendering (SSR) over pure Client-Side Single Page Applications (SPA)?',
                codeSnippet: null,
                options: [
                    'SSR completely eliminates the need for backend databases.',
                    'SSR delivers fully rendered HTML on initial request, improving SEO and First Contentful Paint (FCP).',
                    'SSR stores all user sessions indefinitely inside the client browser cache.',
                    'SSR prevents users from inspecting DOM elements via Developer Tools.'
                ],
                correct: 1,
                explanation: 'SSR sends pre-rendered HTML to the client, providing faster initial page paint, instant content visibility, and optimal crawlability for search engine bots.'
            },
            {
                id: 'fs-2',
                topic: 'Frontend Architecture & State',
                question: 'How should sensitive authentication tokens (like refresh tokens) be stored in a modern web application to minimize XSS and CSRF risks?',
                codeSnippet: null,
                options: [
                    'Inside browser `localStorage` or `sessionStorage` accessible by JavaScript.',
                    'In an `httpOnly`, `Secure`, and `SameSite=Strict` HTTP cookie.',
                    'As a global `window` variable in the HTML head.',
                    'In the URL query parameter of every API request.'
                ],
                correct: 1,
                explanation: 'HttpOnly cookies cannot be read by malicious JavaScript (preventing XSS token theft), while Secure and SameSite flags protect against transport sniffing and CSRF.'
            },
            {
                id: 'fs-3',
                topic: 'REST API & Express Middleware',
                question: 'In Express.js, what must you do inside custom middleware to ensure request processing continues to the next handler?',
                codeSnippet: 'app.use((req, res, next) => {\n  console.log(req.method, req.url);\n  // What belongs here?\n});',
                options: [
                    'Invoke `next()` to pass control to the next middleware or route handler.',
                    'Return `true`.',
                    'Call `res.continue()`.',
                    'Emit a custom `finish` event on the process object.'
                ],
                correct: 0,
                explanation: 'Calling `next()` passes execution to the next matching middleware function in the stack. If omitted without ending the response, the client request hangs.'
            },
            {
                id: 'fs-4',
                topic: 'REST API & Express Middleware',
                question: 'Which HTTP status code is most appropriate when a client request lacks valid authentication credentials?',
                codeSnippet: null,
                options: [
                    '400 Bad Request',
                    '401 Unauthorized',
                    '403 Forbidden',
                    '404 Not Found'
                ],
                correct: 1,
                explanation: '401 Unauthorized indicates that the request requires user authentication credentials. 403 Forbidden indicates the server understands the identity but refuses authorization.'
            },
            {
                id: 'fs-5',
                topic: 'SQL & Relational Database Design',
                question: 'What is the purpose of database normalization up to Third Normal Form (3NF)?',
                codeSnippet: null,
                options: [
                    'To denormalize data so all queries avoid JOIN operations.',
                    'To reduce data redundancy and eliminate transitive dependencies where non-key columns depend on other non-key columns.',
                    'To ensure tables never exceed 1,000 rows.',
                    'To automatically generate foreign key indexes on all text fields.'
                ],
                correct: 1,
                explanation: '3NF requires that all attributes are functionally dependent only on the primary key, eliminating data anomalies and redundant duplicate records.'
            },
            {
                id: 'fs-6',
                topic: 'SQL & Relational Database Design',
                question: 'Why should parameterized queries (prepared statements) ALWAYS be used instead of string concatenation when executing SQL queries with user input?',
                codeSnippet: 'const sql = `SELECT * FROM users WHERE email = \'${req.body.email}\'`; // DANGEROUS!',
                options: [
                    'Parameterized queries execute faster because MySQL compresses the SQL string.',
                    'Prepared statements treat user input strictly as literal values rather than executable SQL commands, preventing SQL Injection attacks.',
                    'String concatenation is not valid JavaScript syntax in Node.js.',
                    'Parameterized queries bypass database transaction locks.'
                ],
                correct: 1,
                explanation: 'Prepared statements compile the query blueprint ahead of time and bind inputs separately as data parameters, neutralizing SQL injection vulnerabilities.'
            },
            {
                id: 'fs-7',
                topic: 'Authentication & Web Security',
                question: 'What is Cross-Origin Resource Sharing (CORS) primarily designed to achieve?',
                codeSnippet: null,
                options: [
                    'To allow backend servers to restrict which front-end origins (domains, ports) can access their API resources from the browser.',
                    'To encrypt passwords stored in database tables.',
                    'To route DNS traffic to the nearest content delivery network (CDN).',
                    'To automatically renew expired SSL/TLS certificates.'
                ],
                correct: 0,
                explanation: 'CORS is a browser security mechanism that uses HTTP headers to tell browsers whether a web application running at one origin has permission to access resources from a different origin.'
            },
            {
                id: 'fs-8',
                topic: 'Authentication & Web Security',
                question: 'Why is bcrypt preferred over fast hashing algorithms like MD5 or SHA-256 for storing user passwords?',
                codeSnippet: null,
                options: [
                    'Bcrypt generates shorter hashes that take less database storage.',
                    'Bcrypt is intentionally computationally expensive with a configurable work factor (salt rounds), resisting GPU brute-force and rainbow table attacks.',
                    'Bcrypt can be decrypted back to plain text by server administrators.',
                    'Bcrypt is the only hashing algorithm supported by Node.js.'
                ],
                correct: 1,
                explanation: 'Bcrypt incorporates a slow key-derivation function and automatic salt generation, making brute-force dictionary attacks computationally prohibitive.'
            },
            {
                id: 'fs-9',
                topic: 'System Design & Scalability',
                question: 'What is the role of an in-memory caching layer like Redis in a high-traffic web application architecture?',
                codeSnippet: null,
                options: [
                    'To permanently replace MySQL/PostgreSQL as the primary source of truth.',
                    'To store frequently accessed queries and session data in RAM, reducing database load and sub-millisecond response latency.',
                    'To compile frontend React bundles on the fly.',
                    'To manage SSL handshakes between client browsers and load balancers.'
                ],
                correct: 1,
                explanation: 'Redis keeps hot, read-heavy data in high-speed RAM, offloading repetitive query computation from relational databases and dramatically speeding up API response times.'
            },
            {
                id: 'fs-10',
                topic: 'System Design & Scalability',
                question: 'Which HTTP method should be used for an endpoint that is idempotent and replaces an entire existing resource with new representation?',
                codeSnippet: null,
                options: [
                    'POST',
                    'PUT',
                    'PATCH',
                    'OPTIONS'
                ],
                correct: 1,
                explanation: 'PUT is designed to be idempotent and replace the full entity state. Repeated identical PUT requests yield the same server state as a single request.'
            }
        ]
    }
};

/**
 * Returns question list for a profile with answers stripped (safe for client test delivery)
 */
function getClientQuestions(profileSlug) {
    const profileBank = QUESTION_BANKS[profileSlug];
    if (!profileBank) return null;

    return sanitizeQuestionsForClient(
        profileSlug,
        profileBank.title,
        profileBank.timeLimitMinutes,
        profileBank.questions
    );
}
/**
 * Sanitize a list of questions for client delivery (strips correct & explanation)
 */
function sanitizeQuestionsForClient(profileSlug, title, timeLimitMinutes, questions) {
    return {
        profileSlug,
        title,
        timeLimitMinutes,
        totalQuestions: questions.length,
        questions: questions.map((q, idx) => ({
            id: q.id,
            index: idx + 1,
            topic: q.topic,
            question: q.question,
            codeSnippet: q.codeSnippet || null,
            options: q.options
        }))
    };
}

/**
 * Evaluate submitted answers against a specific question array
 */
function evaluateAssessmentFromQuestions(profileSlug, profileTitle, questions, submittedAnswers = {}) {
    let correctCount = 0;
    const topicStats = {};
    const questionReview = [];

    questions.forEach((q, idx) => {
        const userChoice = submittedAnswers[q.id] !== undefined ? parseInt(submittedAnswers[q.id], 10) : null;
        const isCorrect = userChoice === q.correct;

        if (isCorrect) {
            correctCount++;
        }

        // Initialize topic stats if not existing
        if (!topicStats[q.topic]) {
            topicStats[q.topic] = {
                topic: q.topic,
                total: 0,
                correct: 0
            };
        }
        topicStats[q.topic].total += 1;
        if (isCorrect) {
            topicStats[q.topic].correct += 1;
        }

        // Add to review list
        questionReview.push({
            id: q.id,
            number: idx + 1,
            topic: q.topic,
            question: q.question,
            codeSnippet: q.codeSnippet || null,
            options: q.options,
            userChoice,
            correctChoice: q.correct,
            isCorrect,
            explanation: q.explanation
        });
    });

    const totalQuestions = questions.length;
    const scorePercentage = parseFloat(((correctCount / totalQuestions) * 100).toFixed(1));

    // Calculate percentage and status for each topic
    const topicBreakdown = Object.values(topicStats).map(t => {
        const percentage = parseFloat(((t.correct / t.total) * 100).toFixed(1));
        let status = 'Moderate';
        if (percentage >= 75) {
            status = 'Strong';
        } else if (percentage < 60) {
            status = 'Needs Improvement';
        }
        return {
            topic: t.topic,
            total: t.total,
            correct: t.correct,
            scorePercentage: percentage,
            status
        };
    });

    // Determine overall student readiness level
    let readinessStatus = 'Developing';
    if (scorePercentage >= 80) {
        readinessStatus = 'Industry Ready (Distinction)';
    } else if (scorePercentage >= 65) {
        readinessStatus = 'Proficient Candidate';
    } else if (scorePercentage >= 50) {
        readinessStatus = 'Foundational Stage';
    } else {
        readinessStatus = 'Needs Comprehensive Practice';
    }

    // Generate actionable recommendations based on weak or moderate topics
    const recommendations = [];
    topicBreakdown.forEach(t => {
        if (t.status === 'Needs Improvement' || t.status === 'Moderate') {
            recommendations.push(generateRecommendation(profileSlug, t.topic, t.scorePercentage));
        }
    });

    // If student did great on all topics, add an advanced recommendation
    if (recommendations.length === 0) {
        recommendations.push({
            topic: `${profileTitle} Mastery`,
            action: `Exceptional performance across all ${profileTitle} core topics! Proceed to building production capstone projects and practicing system design interviews.`
        });
    }

    return {
        profileTitle,
        profileSlug,
        totalQuestions,
        correctAnswers: correctCount,
        scorePercentage,
        readinessStatus,
        topicBreakdown,
        recommendations,
        questionReview
    };
}

/**
 * Generate tailored recommendations per topic
 */
function generateRecommendation(profileSlug, topic, score) {
    const recMap = {
        'Java Core & OOP': 'Compare abstract classes vs interfaces and when to use each.\nPractice method overloading vs overriding with covariant return types.\nImplement immutable classes using final fields and defensive copies.',
        'Collections Framework': 'Compare ArrayList, LinkedList, HashSet, and TreeSet time complexities.\nStudy HashMap internal bucketing, equals/hashCode contract, and collisions.\nPractice thread-safe collections like ConcurrentHashMap.',
        'Exception Handling': 'Differentiate checked vs unchecked exceptions and exception hierarchy.\nUse try-with-resources for AutoCloseable resource management.\nDesign custom domain exceptions with meaningful error messages.',
        'Multithreading & Concurrency': 'Review Java Memory Model (JMM), volatile visibility, and synchronized blocks.\nPractice thread lifecycle states and deadlock prevention.\nBuild worker pools using ExecutorService and CompletableFuture.',
        'Algorithms & Data Structures': 'Practice two-pointer and fast-slow pointer patterns.\nMaster binary search variations on sorted/rotated arrays.\nSolve priority queue (Heap) and sliding window problems.',

        'Python Fundamentals & Data Types': 'Master list/string slicing, shallow vs deep copy, and mutability.\nUnderstand hashable dictionary keys and set operations.\nReview reference counting and garbage collection basics.',
        'OOP & Magic Methods': 'Implement dunder methods (__str__, __repr__, __eq__, __hash__).\nPractice multiple inheritance and C3 Linearization (MRO).\nUse @property decorators for clean encapsulation.',
        'Iterators, Generators & Decorators': 'Build memory-efficient generators using yield for large streams.\nWrite reusable decorators preserving metadata with @functools.wraps.\nUnderstand iterator protocol (__iter__ and __next__).',
        'Exception Handling & File I/O': 'Create custom exception hierarchies for clean error handling.\nUse context managers (with statement) and __enter__/__exit__.\nPractice safe file reading/writing with encoding and error handling.',
        'Data Structures & Algorithms': 'Analyze time/space complexity of Timsort and built-in operations.\nImplement linked lists, stacks, queues, and hash tables from scratch.\nPractice recursion and memoization techniques.',

        'JSX & Component Architecture': 'Separate presentational and container components cleanly.\nUse stable, unique keys in lists instead of array indices.\nAvoid prop drilling by composing components effectively.',
        'React Hooks': 'Master useEffect dependency arrays and cleanup functions.\nUse functional state updates (prev => ...) for async/batched updates.\nExtract reusable logic into custom hooks.',
        'State Management & Context API': 'Split React Contexts to prevent unnecessary cascading re-renders.\nUse useReducer for complex, predictable state transitions.\nKeep state as local as possible before lifting it up.',
        'Component Lifecycle & Performance': 'Profile renders using React DevTools Profiler.\nApply React.memo, useCallback, and useMemo only where measured.\nLazy-load heavy routes/components with React.lazy and Suspense.',
        'Routing & Asynchronous Data Fetching': 'Cancel stale fetch requests using AbortController in useEffect cleanup.\nHandle loading, error, and empty states consistently.\nUse React Suspense boundaries for async UI fallbacks.',

        'Frontend Architecture & State': 'Compare SSR vs CSR/SPA trade-offs for SEO and First Contentful Paint.\nStructure modular frontend state and reusable API client helpers.\nOptimize asset loading and browser caching headers.',
        'REST API & Express Middleware': 'Design RESTful endpoints with proper HTTP methods (GET/POST/PUT/DELETE).\nImplement centralized Express error-handling and validation middleware.\nReturn consistent JSON status codes (200, 201, 400, 401, 404, 500).',
        'SQL & Relational Database Design': 'Normalize tables (1NF, 2NF, 3NF) and define foreign key constraints.\nAlways use parameterized queries (?) to prevent SQL injection.\nAdd indexes on frequently queried/joined columns.',
        'Authentication & Web Security': 'Hash passwords with bcrypt and store sessions in HttpOnly cookies.\nConfigure strict CORS policies and validate all user inputs.\nProtect against XSS (escaping) and CSRF attacks.',
        'System Design & Scalability': 'Design idempotent APIs and use Redis caching for hot reads.\nOffload heavy tasks to asynchronous background worker queues.\nPlan horizontal scaling with stateless services and load balancing.'
    };

    const action = recMap[topic] || `Review core documentation and practical exercises for ${topic} to bridge this skill gap (current score: ${score}%).`;
    return {
        topic,
        action
    };
}

/**
 * Evaluate submitted answers against static QUESTION_BANKS
 */
function evaluateAssessment(profileSlug, submittedAnswers = {}) {
    const profileBank = QUESTION_BANKS[profileSlug];
    if (!profileBank) {
        throw new Error(`Profile ${profileSlug} not found in question bank`);
    }
    return evaluateAssessmentFromQuestions(profileSlug, profileBank.title, profileBank.questions, submittedAnswers);
}

module.exports = {
    QUESTION_BANKS,
    getClientQuestions,
    sanitizeQuestionsForClient,
    evaluateAssessment,
    evaluateAssessmentFromQuestions
};
