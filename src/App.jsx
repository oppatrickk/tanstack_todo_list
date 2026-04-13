import { useQuery } from '@tanstack/react-query'

// 1. A standard async function to fetch our data
const fetchTodos = async () => {
  // We'll limit it to 5 items to keep our screen tidy
  const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5')
  if (!response.ok) {
    throw new Error('Failed to fetch tasks')
  }
  return response.json()
}

function App() {
  // 2. The magic of TanStack Query
  const { data: todos, isLoading, isError, error } = useQuery({
    queryKey: ['todos'], // A unique identifier for this specific data
    queryFn: fetchTodos, // The function that actually gets the data
  })

  const containerStyle = { maxWidth: '600px', margin: '0 auto', padding: '2rem' }

  // 3. Gracefully handle loading and error states
  if (isLoading) return <div style={containerStyle}><h2>Loading tasks... ⏳</h2></div>
  if (isError) return <div style={containerStyle}><h2>Error: {error.message} ❌</h2></div>

  // 4. Render the data once we have it!
  return (
    <div style={containerStyle}>
      <h1>TanStack To-Do List</h1>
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
            <input 
              type="checkbox" 
              checked={todo.completed} 
              readOnly 
              style={{ marginRight: '10px' }} 
            />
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