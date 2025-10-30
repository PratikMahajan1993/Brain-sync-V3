# TypeScript Best Practices

## Type Definitions

### Interface vs Type

```typescript
// ✅ Use interface for object shapes
interface User {
  id: string;
  name: string;
  email: string;
}

// ✅ Use type for unions, tuples, primitives
type Status = 'pending' | 'approved' | 'rejected';
type Coordinate = [number, number];
type ID = string | number;

// ✅ Interfaces can be extended
interface Admin extends User {
  role: 'admin';
  permissions: string[];
}

// ✅ Types can use utility types
type PartialUser = Partial<User>;
type ReadonlyUser = Readonly<User>;
```

### Utility Types

```typescript
// Partial - all properties optional
type PartialUser = Partial<User>;

// Required - all properties required
type RequiredUser = Required<Partial<User>>;

// Readonly - all properties readonly
type ReadonlyUser = Readonly<User>;

// Pick - select specific properties
type UserPreview = Pick<User, 'id' | 'name'>;

// Omit - exclude specific properties
type UserWithoutEmail = Omit<User, 'email'>;

// Record - create object type with specific keys
type UserRoles = Record<string, 'admin' | 'user' | 'guest'>;

// ReturnType - extract function return type
type Result = ReturnType<typeof fetchUser>;

// Parameters - extract function parameters
type FetchParams = Parameters<typeof fetchUser>;
```

## Function Types

### Function Declarations

```typescript
// ✅ Explicit parameter and return types
function add(a: number, b: number): number {
  return a + b;
}

// ✅ Optional parameters
function greet(name: string, title?: string): string {
  return title ? `Hello, ${title} ${name}` : `Hello, ${name}`;
}

// ✅ Default parameters
function createUser(name: string, role: string = 'user'): User {
  return { name, role };
}

// ✅ Rest parameters
function sum(...numbers: number[]): number {
  return numbers.reduce((a, b) => a + b, 0);
}
```

### Async Functions

```typescript
// ✅ Explicitly type Promise return
async function fetchUser(id: string): Promise<User> {
  const response = await fetch(`/api/users/${id}`);
  return response.json();
}

// ✅ Handle errors with union types
async function getData(): Promise<Data | null> {
  try {
    return await fetchData();
  } catch {
    return null;
  }
}

// ✅ Type errors explicitly
async function loadData(): Promise<{ data: Data | null; error: Error | null }> {
  try {
    const data = await fetchData();
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error as Error };
  }
}
```

## Type Guards

### typeof Guards

```typescript
function processValue(value: string | number) {
  if (typeof value === 'string') {
    // value is string here
    return value.toUpperCase();
  } else {
    // value is number here
    return value.toFixed(2);
  }
}
```

### instanceof Guards

```typescript
function handleError(error: Error | string) {
  if (error instanceof Error) {
    console.error(error.message);
  } else {
    console.error(error);
  }
}
```

### Custom Type Guards

```typescript
interface User {
  type: 'user';
  name: string;
}

interface Admin {
  type: 'admin';
  name: string;
  permissions: string[];
}

// ✅ Custom type guard
function isAdmin(user: User | Admin): user is Admin {
  return user.type === 'admin';
}

function processUser(user: User | Admin) {
  if (isAdmin(user)) {
    // user is Admin here
    console.log(user.permissions);
  } else {
    // user is User here
    console.log(user.name);
  }
}
```

## Generics

### Basic Generics

```typescript
// ✅ Generic function
function identity<T>(value: T): T {
  return value;
}

const num = identity<number>(42);
const str = identity<string>('hello');

// ✅ Generic interface
interface Response<T> {
  data: T;
  status: number;
  message: string;
}

const userResponse: Response<User> = {
  data: { id: '1', name: 'John' },
  status: 200,
  message: 'Success'
};
```

### Constrained Generics

```typescript
// ✅ Constrain to have 'length' property
function getLength<T extends { length: number }>(item: T): number {
  return item.length;
}

getLength('hello'); // OK
getLength([1, 2, 3]); // OK
getLength(123); // Error: number doesn't have length

// ✅ Constrain to specific types
function merge<T extends object, U extends object>(obj1: T, obj2: U): T & U {
  return { ...obj1, ...obj2 };
}
```

## Null Safety

### Strict Null Checks

```typescript
// ✅ Enable in tsconfig.json
{
  "compilerOptions": {
    "strictNullChecks": true
  }
}

// ✅ Explicitly handle null/undefined
function getName(user: User | null): string {
  if (user === null) {
    return 'Guest';
  }
  return user.name;
}

// ✅ Optional chaining
const name = user?.profile?.name;

// ✅ Nullish coalescing
const displayName = user?.name ?? 'Anonymous';

// ✅ Non-null assertion (use sparingly)
const name = user!.name; // Assert user is not null
```

## Type Assertions

### as Keyword

```typescript
// ✅ Type assertion
const input = document.getElementById('input') as HTMLInputElement;
input.value = 'Hello';

// ✅ Const assertion
const config = {
  apiUrl: 'https://api.example.com',
  timeout: 5000
} as const;
// config is now { readonly apiUrl: "https://api.example.com"; readonly timeout: 5000 }

// ❌ Avoid double assertions (usually a code smell)
const value = input as unknown as string; // Bad practice
```

### Satisfies Operator (TypeScript 4.9+)

```typescript
// ✅ Ensure value satisfies type without widening
const config = {
  apiUrl: 'https://api.example.com',
  timeout: 5000
} satisfies Config;
// config retains literal types while ensuring it matches Config
```

## Enums

### String Enums (Preferred)

```typescript
// ✅ String enums are safer
enum Status {
  Pending = 'PENDING',
  Approved = 'APPROVED',
  Rejected = 'REJECTED'
}

const status: Status = Status.Pending;
```

### Union Types (Often Better)

```typescript
// ✅ Union types are often preferred over enums
type Status = 'pending' | 'approved' | 'rejected';

const status: Status = 'pending';
```

## React + TypeScript

### Component Props

```typescript
// ✅ Define props interface
interface ButtonProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
}

const Button: React.FC<ButtonProps> = ({ text, onClick, disabled = false, variant = 'primary' }) => {
  return (
    <button onClick={onClick} disabled={disabled} className={variant}>
      {text}
    </button>
  );
};
```

### Event Handlers

```typescript
// ✅ Type event handlers
const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  console.log(e.target.value);
};

const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
  console.log('Clicked');
};

const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
};
```

### Hooks

```typescript
// ✅ Type useState
const [count, setCount] = useState<number>(0);
const [user, setUser] = useState<User | null>(null);

// ✅ Type useRef
const inputRef = useRef<HTMLInputElement>(null);
const timerRef = useRef<number | null>(null);

// ✅ Type useContext
const UserContext = createContext<User | null>(null);
const user = useContext(UserContext);

// ✅ Type custom hooks
function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : initialValue;
  });

  const setValue = (value: T) => {
    setStoredValue(value);
    window.localStorage.setItem(key, JSON.stringify(value));
  };

  return [storedValue, setValue];
}
```

## Error Handling

### Typed Errors

```typescript
// ✅ Create custom error types
class ValidationError extends Error {
  constructor(
    message: string,
    public field: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// ✅ Type error handling
try {
  validateInput(data);
} catch (error) {
  if (error instanceof ValidationError) {
    console.error(`Validation failed for ${error.field}: ${error.message}`);
  } else if (error instanceof Error) {
    console.error(error.message);
  } else {
    console.error('Unknown error');
  }
}
```

## Best Practices Summary

1. **Enable strict mode**: Set `"strict": true` in tsconfig.json
2. **Avoid `any`**: Use `unknown` if you don't know the type
3. **Use type inference**: Let TypeScript infer when obvious
4. **Prefer interfaces for objects**: More extensible than types
5. **Use union types**: Instead of enums when possible
6. **Type function returns**: Explicitly type async function returns
7. **Use readonly**: For immutable data
8. **Leverage utility types**: Partial, Pick, Omit, etc.
9. **Write type guards**: For runtime type checking
10. **Use const assertions**: For literal types

## Common Pitfalls

### Avoid

```typescript
// ❌ any type
function process(data: any) {
  return data.value;
}

// ❌ Type assertions without checking
const user = data as User;

// ❌ Non-null assertion without checking
const name = user!.name;

// ❌ Overly complex types
type Complex = Pick<Omit<Partial<User>, 'id'>, 'name'> & { extra: string };
```

### Prefer

```typescript
// ✅ unknown type
function process(data: unknown) {
  if (typeof data === 'object' && data !== null && 'value' in data) {
    return (data as { value: string }).value;
  }
}

// ✅ Type guard before assertion
function isUser(data: unknown): data is User {
  return typeof data === 'object' && data !== null && 'id' in data;
}

if (isUser(data)) {
  const name = data.name;
}

// ✅ Simple, readable types
type UserName = Pick<User, 'name'>;
type UserWithExtra = User & { extra: string };
```







