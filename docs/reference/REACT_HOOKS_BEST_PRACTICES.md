# React 18 Hooks Best Practices

## useEffect

### Dependency Array Rules

```typescript
// ✅ CORRECT: Include all dependencies
useEffect(() => {
  fetchData(userId, filter);
}, [userId, filter]);

// ❌ WRONG: Missing dependencies
useEffect(() => {
  fetchData(userId, filter);
}, [userId]); // ESLint will warn about missing 'filter'

// ✅ CORRECT: Empty array for mount-only effects
useEffect(() => {
  initializeApp();
}, []);

// ✅ CORRECT: No array for every render (rarely needed)
useEffect(() => {
  logRender();
});
```

### Cleanup Functions

```typescript
// ✅ CORRECT: Cleanup for subscriptions
useEffect(() => {
  const subscription = api.subscribe(data => {
    setData(data);
  });

  return () => {
    subscription.unsubscribe();
  };
}, []);

// ✅ CORRECT: Cleanup for timers
useEffect(() => {
  const timer = setInterval(() => {
    setCount(c => c + 1);
  }, 1000);

  return () => {
    clearInterval(timer);
  };
}, []);

// ✅ CORRECT: Cleanup for async operations
useEffect(() => {
  let cancelled = false;

  async function fetchData() {
    const result = await api.getData();
    if (!cancelled) {
      setData(result);
    }
  }

  fetchData();

  return () => {
    cancelled = true;
  };
}, []);
```

### Common Pitfalls

```typescript
// ❌ WRONG: Infinite loop
useEffect(() => {
  setData({ ...data, updated: true });
}, [data]); // data changes → effect runs → data changes → ...

// ✅ CORRECT: Use functional update
useEffect(() => {
  setData(prev => ({ ...prev, updated: true }));
}, []); // Or only depend on specific properties

// ❌ WRONG: Async function directly
useEffect(async () => {
  const data = await fetchData();
  setData(data);
}, []); // useEffect should not return a Promise

// ✅ CORRECT: Async inside effect
useEffect(() => {
  async function loadData() {
    const data = await fetchData();
    setData(data);
  }
  loadData();
}, []);
```

## useState

### Functional Updates

```typescript
// ✅ CORRECT: Use functional update when new state depends on old
setCount(prevCount => prevCount + 1);

// ❌ WRONG: Direct reference can be stale
setCount(count + 1);

// ✅ CORRECT: For objects
setUser(prevUser => ({ ...prevUser, name: 'John' }));

// ✅ CORRECT: For arrays
setItems(prevItems => [...prevItems, newItem]);
```

### Lazy Initialization

```typescript
// ✅ CORRECT: Expensive computation only once
const [data, setData] = useState(() => {
  return expensiveComputation();
});

// ❌ WRONG: Runs on every render
const [data, setData] = useState(expensiveComputation());
```

### State Batching

```typescript
// React 18: Automatic batching in all contexts
function handleClick() {
  setCount(c => c + 1);
  setFlag(f => !f);
  // Both updates batched into single re-render
}

// Even in async contexts (React 18+)
setTimeout(() => {
  setCount(c => c + 1);
  setFlag(f => !f);
  // Still batched in React 18
}, 1000);
```

## useRef

### DOM References

```typescript
const inputRef = useRef<HTMLInputElement>(null);

useEffect(() => {
  inputRef.current?.focus();
}, []);

return <input ref={inputRef} />;
```

### Mutable Values

```typescript
// ✅ CORRECT: For values that don't trigger re-renders
const countRef = useRef(0);

function handleClick() {
  countRef.current += 1;
  console.log(countRef.current); // No re-render
}

// ✅ CORRECT: For previous values
const prevValue = useRef(value);

useEffect(() => {
  if (prevValue.current !== value) {
    // Value changed
  }
  prevValue.current = value;
}, [value]);
```

## Custom Hooks

### Naming Convention

```typescript
// ✅ CORRECT: Start with 'use'
function useWindowSize() {
  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight
  });

  useEffect(() => {
    function handleResize() {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    }

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return size;
}
```

### Return Values

```typescript
// ✅ CORRECT: Return array for positional destructuring
function useToggle(initialValue: boolean) {
  const [value, setValue] = useState(initialValue);
  const toggle = () => setValue(v => !v);
  return [value, toggle] as const;
}
// Usage: const [isOpen, toggleOpen] = useToggle(false);

// ✅ CORRECT: Return object for named destructuring
function useUser(userId: string) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ... fetch logic

  return { user, loading, error };
}
// Usage: const { user, loading, error } = useUser('123');
```

## Performance Optimization

### useMemo

```typescript
// ✅ CORRECT: Expensive computation
const expensiveValue = useMemo(() => {
  return computeExpensiveValue(a, b);
}, [a, b]);

// ❌ WRONG: Premature optimization
const simpleValue = useMemo(() => a + b, [a, b]);
```

### useCallback

```typescript
// ✅ CORRECT: Prevent child re-renders
const handleClick = useCallback(() => {
  doSomething(a, b);
}, [a, b]);

return <ChildComponent onClick={handleClick} />;

// ❌ WRONG: Unnecessary for primitive values
const value = useCallback(() => 42, []); // Just use a constant
```

## React 18 Specific Features

### useId

```typescript
// ✅ CORRECT: Stable IDs for accessibility
function FormField() {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>Name</label>
      <input id={id} type="text" />
    </>
  );
}
```

### useTransition

```typescript
// ✅ CORRECT: Mark non-urgent updates
const [isPending, startTransition] = useTransition();

function handleTabChange(tab) {
  startTransition(() => {
    setTab(tab); // Non-urgent update
  });
}
```

## Common Patterns

### Fetch on Mount

```typescript
useEffect(() => {
  let cancelled = false;

  async function fetchData() {
    try {
      const response = await fetch(url);
      const data = await response.json();
      if (!cancelled) {
        setData(data);
        setLoading(false);
      }
    } catch (error) {
      if (!cancelled) {
        setError(error);
        setLoading(false);
      }
    }
  }

  fetchData();

  return () => {
    cancelled = true;
  };
}, [url]);
```

### Debounce Input

```typescript
const [searchTerm, setSearchTerm] = useState('');
const [debouncedTerm, setDebouncedTerm] = useState('');

useEffect(() => {
  const timer = setTimeout(() => {
    setDebouncedTerm(searchTerm);
  }, 500);

  return () => {
    clearTimeout(timer);
  };
}, [searchTerm]);

useEffect(() => {
  if (debouncedTerm) {
    performSearch(debouncedTerm);
  }
}, [debouncedTerm]);
```

### Interval

```typescript
useEffect(() => {
  const interval = setInterval(() => {
    setCount(c => c + 1);
  }, 1000);

  return () => clearInterval(interval);
}, []); // Empty deps: interval never recreated
```

## Rules of Hooks

1. **Only call hooks at the top level**
   - ❌ Don't call in loops, conditions, or nested functions
   - ✅ Call at component top level

2. **Only call hooks from React functions**
   - ✅ Call from functional components
   - ✅ Call from custom hooks
   - ❌ Don't call from regular JavaScript functions

3. **Custom hooks must start with 'use'**
   - ✅ `useFetch`, `useAuth`, `useLocalStorage`
   - ❌ `fetchData`, `auth`, `localStorage`







