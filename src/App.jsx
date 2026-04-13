import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

const fetchTodos = async () => {
  const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5')
  if (!response.ok) throw new Error('Failed to fetch tasks')
  return response.json()
}

const addTodo = async (newTask) => {
  const response = await fetch('https://jsonplaceholder.typicode.com/todos', {
    method: 'POST',
    body: JSON.stringify(newTask),
    headers: { 'Content-type': 'application/json; charset=UTF-8' },
  })
  return response.json()
}

// 1. The Delete API call
const deleteTodo = async (id) => {
  const response = await fetch(`https://jsonplaceholder.typicode.com/todos/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Failed to delete task')
  return id 
}

function App() {
  const [taskTitle, setTaskTitle] = useState('')
  const queryClient = useQueryClient()

  const { data: todos, isLoading, isError, error } = useQuery({
    queryKey: ['todos'],
    queryFn: fetchTodos,
  })

  const addMutation = useMutation({
    mutationFn: addTodo,
    onSuccess: (newlyCreatedTask) => {
      queryClient.setQueryData(['todos'], (oldTodos) => [...oldTodos, newlyCreatedTask])
      setTaskTitle('')
    },
  })

  // 2. The Optimistic Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: deleteTodo,
    
    // Fire this IMMEDIATELY when the delete button is clicked
    onMutate: async (deletedId) => {
      // Cancel any outgoing fetches so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: ['todos'] })

      // Snapshot the previous value just in case the server fails
      const previousTodos = queryClient.getQueryData(['todos'])

      // Optimistically remove the task from the UI cache right now
      queryClient.setQueryData(['todos'], (oldTodos) => 
        oldTodos.filter(todo => todo.id !== deletedId)
      )

      // Return the snapshot so we can use it if there's an error
      return { previousTodos }
    },
    
    // If the server request fails, roll back to the snapshot
    onError: (err, deletedId, context) => {
      queryClient.setQueryData(['todos'], context.previousTodos)
      alert("Failed to delete the task on the server. Rolling back.")
    }
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!taskTitle.trim()) return
    addMutation.mutate({ title: taskTitle, completed: false, userId: 1 })
  }

  const containerStyle = { maxWidth: '600px', margin: '0 auto', padding: '2rem' }

  if (isLoading) return <div style={containerStyle}><h2>Loading tasks... ⏳</h2></div>
  if (isError) return <div style={containerStyle}><h2>Error: {error.message} ❌</h2></div>

  return (
    <div style={containerStyle}>
      <h1>TanStack To-Do List</h1>
      
      <form onSubmit={handleSubmit} style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <input
          type="text"
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          placeholder="Add a new task..."
          style={{ flexGrow: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <button type="submit" disabled={addMutation.isPending} style={{ padding: '8px 16px' }}>
          {addMutation.isPending ? 'Adding...' : 'Add Task'}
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
              alignItems: 'center',
              justifyContent: 'space-between' // Spreads out the text and button
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <input type="checkbox" checked={todo.completed} readOnly style={{ marginRight: '10px' }} />
              <span style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}>
                {todo.title}
              </span>
            </div>
            
            {/* 3. The Delete Button */}
            <button 
              onClick={() => deleteMutation.mutate(todo.id)}
              style={{ 
                background: '#ff4444', 
                color: 'white', 
                border: 'none', 
                padding: '4px 8px', 
                borderRadius: '4px', 
                cursor: 'pointer' 
              }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default App