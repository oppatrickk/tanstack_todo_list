import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createRootRoute, createRoute, createRouter, Link, Outlet, RouterProvider } from '@tanstack/react-router'
import { useState } from 'react'

// ==========================================
// 1. QUERY SETUP & API FUNCTIONS
// ==========================================
const queryClient = new QueryClient()

const fetchTodos = async () => {
  const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5')
  if (!response.ok) throw new Error('Failed to fetch')
  return response.json()
}

const addTodo = async (newTask) => {
  const response = await fetch('https://jsonplaceholder.typicode.com/todos', {
    method: 'POST',
    body: JSON.stringify(newTask),
    headers: { 'Content-type': 'application/json' },
  })
  return response.json()
}

const deleteTodo = async (id) => {
  const response = await fetch(`https://jsonplaceholder.typicode.com/todos/${id}`, { method: 'DELETE' })
  if (!response.ok) throw new Error('Failed to delete')
  return id 
}

// ==========================================
// 2. OUR TO-DO LIST COMPONENT
// ==========================================
function TodoList() {
  const [taskTitle, setTaskTitle] = useState('')
  const queryClient = useQueryClient()

  const { data: todos, isLoading, isError, error } = useQuery({
    queryKey: ['todos'],
    queryFn: fetchTodos,
  })

  const addMutation = useMutation({
    mutationFn: addTodo,
    onSuccess: (newTask) => {
      queryClient.setQueryData(['todos'], (old) => [...old, newTask])
      setTaskTitle('')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteTodo,
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const previousTodos = queryClient.getQueryData(['todos'])
      queryClient.setQueryData(['todos'], (old) => old.filter(todo => todo.id !== deletedId))
      return { previousTodos }
    },
    onError: (err, id, context) => {
      queryClient.setQueryData(['todos'], context.previousTodos)
    }
  })

  if (isLoading) return <h2>Loading tasks... ⏳</h2>
  if (isError) return <h2>Error: {error.message} ❌</h2>

  return (
    <div>
      <h2>My Tasks</h2>
      <form onSubmit={(e) => { e.preventDefault(); if(taskTitle) addMutation.mutate({ title: taskTitle, completed: false, userId: 1 }) }} style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <input type="text" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="New task..." style={{ flexGrow: 1, padding: '8px' }} />
        <button type="submit" disabled={addMutation.isPending} style={{ padding: '8px' }}>Add</button>
      </form>

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {todos.map(todo => (
          <li key={todo.id} style={{ padding: '10px', border: '1px solid #ddd', marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}>{todo.title}</span>
            <button onClick={() => deleteMutation.mutate(todo.id)} style={{ background: '#ff4444', color: 'white', border: 'none', padding: '4px 8px', cursor: 'pointer' }}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ==========================================
// 3. ROUTER SETUP
// ==========================================
const rootRoute = createRootRoute({
  component: () => (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
      <h1>My TanStack App</h1>
      <nav style={{ display: 'flex', gap: '15px', marginBottom: '20px', borderBottom: '1px solid #ccc', paddingBottom: '10px' }}>
        <Link to="/" style={{ textDecoration: 'none', color: 'blue' }}>To-Do List</Link>
        <Link to="/about" style={{ textDecoration: 'none', color: 'blue' }}>About</Link>
      </nav>
      <Outlet />
    </div>
  ),
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: TodoList, // <--- We plugged the TodoList in here!
})

const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/about',
  component: () => (
    <div>
      <h2>About This App ℹ️</h2>
      <p>I successfully learned TanStack Query and Router in a single afternoon!</p>
    </div>
  ),
})

const routeTree = rootRoute.addChildren([indexRoute, aboutRoute])
const router = createRouter({ routeTree })

// ==========================================
// 4. THE APP WRAPPER
// ==========================================
function App() {
  return (
    // QueryClientProvider wraps everything so the Router can access cached data
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

export default App