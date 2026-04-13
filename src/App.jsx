import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

const fetchTodos = async () => {
  const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5')
  if (!response.ok) throw new Error('Failed to fetch tasks')
  return response.json()
}

// 1. A function to POST our new task to the server
const addTodo = async (newTask) => {
  const response = await fetch('https://jsonplaceholder.typicode.com/todos', {
    method: 'POST',
    body: JSON.stringify(newTask),
    headers: { 'Content-type': 'application/json; charset=UTF-8' },
  })
  return response.json() // Returns the new task with a generated ID
}

function App() {
  const [taskTitle, setTaskTitle] = useState('')
  
  // 2. Get access to the QueryClient so we can update our cache later
  const queryClient = useQueryClient()

  const { data: todos, isLoading, isError, error } = useQuery({
    queryKey: ['todos'],
    queryFn: fetchTodos,
  })

  // 3. Set up the Mutation
  const mutation = useMutation({
    mutationFn: addTodo,
    // When the server successfully returns the new task...
    onSuccess: (newlyCreatedTask) => {
      // ...we manually inject it into the 'todos' cache!
      queryClient.setQueryData(['todos'], (oldTodos) => [...oldTodos, newlyCreatedTask])
      setTaskTitle('') // Clear the input field
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!taskTitle.trim()) return

    // Trigger the mutation
    mutation.mutate({
      title: taskTitle,
      completed: false,
      userId: 1,
    })
  }

  const containerStyle = { maxWidth: '600px', margin: '0 auto', padding: '2rem' }

  if (isLoading) return <div style={containerStyle}><h2>Loading tasks... ⏳</h2></div>
  if (isError) return <div style={containerStyle}><h2>Error: {error.message} ❌</h2></div>

  return (
    <div style={containerStyle}>
      <h1>TanStack To-Do List</h1>
      
      {/* 4. The Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <input
          type="text"
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          placeholder="Add a new task..."
          style={{ flexGrow: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <button 
          type="submit" 
          disabled={mutation.isPending} // Disable button while saving
          style={{ padding: '8px 16px', cursor: 'pointer' }}
        >
          {mutation.isPending ? 'Adding...' : 'Add Task'}
        </button>
      </form>

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {todos.map(todo => (
          <li 
            key={todo.id} 
            style={{ 
              padding: '10px', 
              border: '1px solid #ddd', 
              marginBottom: '8px', 
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <input type="checkbox" checked={todo.completed} readOnly style={{ marginRight: '10px' }} />
            <span style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}>
              {todo.title}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default App