# React Router v6 Reference

## Installation

```bash
npm install react-router-dom@6
```

## Basic Setup

```typescript
import { BrowserRouter, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/users/:userId" element={<User />} />
      </Routes>
    </BrowserRouter>
  );
}
```

## Future Flags (v7 Preparation)

```typescript
<BrowserRouter
  future={{
    v7_startTransition: true,          // Wrap state updates in React.startTransition
    v7_relativeSplatPath: true,        // Relative path resolution in splat routes
  }}
>
  {/* routes */}
</BrowserRouter>
```

## Hooks

### useParams

```typescript
import { useParams } from 'react-router-dom';

function User() {
  const { userId } = useParams<{ userId: string }>();
  return <div>User ID: {userId}</div>;
}
```

### useNavigate

```typescript
import { useNavigate } from 'react-router-dom';

function Login() {
  const navigate = useNavigate();

  const handleLogin = () => {
    // Do login
    navigate('/dashboard');

    // With state
    navigate('/dashboard', { state: { from: 'login' } });

    // Relative navigation
    navigate('../profile');

    // Replace instead of push
    navigate('/dashboard', { replace: true });

    // Go back
    navigate(-1);
  };

  return <button onClick={handleLogin}>Login</button>;
}
```

### useLocation

```typescript
import { useLocation } from 'react-router-dom';

function CurrentPath() {
  const location = useLocation();

  return (
    <div>
      <p>Current pathname: {location.pathname}</p>
      <p>Search params: {location.search}</p>
      <p>Hash: {location.hash}</p>
      <p>State: {JSON.stringify(location.state)}</p>
    </div>
  );
}
```

### useSearchParams

```typescript
import { useSearchParams } from 'react-router-dom';

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q');
  const filter = searchParams.get('filter');

  const updateSearch = () => {
    setSearchParams({ q: 'new query', filter: 'active' });
  };

  return (
    <div>
      <p>Query: {query}</p>
      <button onClick={updateSearch}>Update</button>
    </div>
  );
}
```

## Route Configuration

### Nested Routes

```typescript
<Routes>
  <Route path="/" element={<Layout />}>
    <Route index element={<Home />} />
    <Route path="about" element={<About />} />
    <Route path="users" element={<Users />}>
      <Route index element={<UsersList />} />
      <Route path=":userId" element={<UserDetail />} />
    </Route>
  </Route>
</Routes>

// Layout.tsx
import { Outlet } from 'react-router-dom';

function Layout() {
  return (
    <div>
      <nav>{/* navigation */}</nav>
      <Outlet /> {/* Child routes render here */}
    </div>
  );
}
```

### Index Routes

```typescript
<Routes>
  <Route path="/" element={<Layout />}>
    {/* Index route renders at parent path */}
    <Route index element={<Home />} />
    <Route path="dashboard" element={<Dashboard />} />
  </Route>
</Routes>
```

### Catch-all Routes

```typescript
<Routes>
  <Route path="/" element={<Home />} />
  <Route path="/about" element={<About />} />
  {/* Catch all unmatched routes */}
  <Route path="*" element={<NotFound />} />
</Routes>
```

### Splat Routes

```typescript
<Routes>
  {/* Match /files/one/two/three.pdf */}
  <Route path="/files/*" element={<FileBrowser />} />
</Routes>

function FileBrowser() {
  const params = useParams();
  const filePath = params['*']; // "one/two/three.pdf"
  return <div>File: {filePath}</div>;
}
```

## Navigation Components

### Link

```typescript
import { Link } from 'react-router-dom';

<Link to="/about">About</Link>
<Link to="/users/123">User 123</Link>
<Link to="../profile">Profile</Link>
<Link to="/" replace>Home</Link>
<Link to="/page" state={{ from: 'here' }}>Page</Link>
```

### NavLink

```typescript
import { NavLink } from 'react-router-dom';

<NavLink
  to="/messages"
  className={({ isActive }) =>
    isActive ? 'active' : 'inactive'
  }
>
  Messages
</NavLink>

// With style
<NavLink
  to="/messages"
  style={({ isActive }) => ({
    color: isActive ? 'red' : 'black'
  })}
>
  Messages
</NavLink>
```

## Programmatic Navigation

```typescript
import { useNavigate } from 'react-router-dom';

function Component() {
  const navigate = useNavigate();

  // Navigate to path
  navigate('/home');

  // Navigate with state
  navigate('/profile', { state: { userId: 123 } });

  // Replace current entry
  navigate('/login', { replace: true });

  // Go back/forward
  navigate(-1); // back
  navigate(1);  // forward

  // Relative navigation
  navigate('../parent');
  navigate('./sibling');
}
```

## Protected Routes Pattern

```typescript
import { Navigate, Outlet } from 'react-router-dom';

function ProtectedRoute({ isAuthenticated }: { isAuthenticated: boolean }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

// Usage
<Routes>
  <Route element={<ProtectedRoute isAuthenticated={!!user} />}>
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/profile" element={<Profile />} />
  </Route>
</Routes>
```

## Layout Pattern

```typescript
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />

        {/* Protected routes with layout */}
        <Route element={<ProtectedLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function ProtectedLayout() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" />;
  }

  return (
    <div>
      <Header />
      <Sidebar />
      <main>
        <Outlet />
      </main>
    </div>
  );
}
```

## Error Boundaries

```typescript
import { useRouteError } from 'react-router-dom';

function ErrorBoundary() {
  const error = useRouteError();

  return (
    <div>
      <h1>Oops!</h1>
      <p>{error.statusText || error.message}</p>
    </div>
  );
}

// Usage
<Route
  path="/users/:userId"
  element={<User />}
  errorElement={<ErrorBoundary />}
/>
```

## Data Loading (v6.4+)

```typescript
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    errorElement: <ErrorPage />,
    loader: rootLoader,
    children: [
      {
        path: "team",
        element: <Team />,
        loader: teamLoader,
      },
    ],
  },
]);

function Root() {
  const data = useLoaderData();
  return <div>{data.message}</div>;
}

async function rootLoader() {
  const data = await fetchData();
  return { message: data };
}
```

## Best Practices

1. **Use relative paths**: `../parent` instead of absolute paths when possible
2. **Type your params**: `useParams<{ userId: string }>()`
3. **Use index routes**: For default child routes
4. **Navigate with state**: Pass data between routes using state
5. **Implement error boundaries**: For better error handling
6. **Use future flags**: Prepare for v7 migration
7. **Lazy load routes**: Use React.lazy for code splitting

## Common Patterns

### Breadcrumbs

```typescript
import { useMatches } from 'react-router-dom';

function Breadcrumbs() {
  const matches = useMatches();

  return (
    <nav>
      {matches
        .filter(match => match.handle?.crumb)
        .map(match => (
          <Link key={match.pathname} to={match.pathname}>
            {match.handle.crumb}
          </Link>
        ))}
    </nav>
  );
}
```

### Modal Routes

```typescript
function App() {
  const location = useLocation();
  const state = location.state as { backgroundLocation?: Location };

  return (
    <>
      <Routes location={state?.backgroundLocation || location}>
        <Route path="/" element={<Home />} />
        <Route path="/gallery" element={<Gallery />} />
      </Routes>

      {state?.backgroundLocation && (
        <Routes>
          <Route path="/img/:id" element={<Modal />} />
        </Routes>
      )}
    </>
  );
}
```

### Scroll Restoration

```typescript
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

// Use in App
<BrowserRouter>
  <ScrollToTop />
  <Routes>
    {/* routes */}
  </Routes>
</BrowserRouter>
```

## Migration from v5

Key changes:
- `<Switch>` → `<Routes>`
- `<Route component={}>` → `<Route element={<Component />}>`
- `exact` prop removed (default behavior)
- useHistory → useNavigate
- Route children must be elements, not components
- Nested routes must use `<Outlet />`







