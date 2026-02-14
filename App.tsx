import React, { useEffect, useState } from 'react'
import { View, ActivityIndicator } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Login from './src/screens/Login'
import Dashboard from './src/screens/Dashboard'
import CreateTicket from './src/screens/CreateTicket'
import ViewTickets from './src/screens/ViewTickets'
import Comments from './src/screens/Comments'

const App = () => {
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [route, setRoute] = useState<'dashboard' | 'create' | 'view' | 'comments'>('dashboard')
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null)

  useEffect(() => {
    const check = async () => {
      const t = await AsyncStorage.getItem('authToken')
      setToken(t)
      setLoading(false)
    }
    check()
  }, [])

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator />
    </View>
  )

  if (!token) {
    return <Login onLoginSuccess={(t) => setToken(t)} />
  }

  if (route === 'create') {
    return <CreateTicket token={token} onDone={() => setRoute('dashboard')} />
  }

  if (route === 'view') {
    return <ViewTickets token={token} onBack={() => setRoute('dashboard')} onNavigate={(s, ticketId) => {
      setRoute(s)
      if (ticketId) setSelectedTicketId(ticketId)
    }} />
  }

  if (route === 'comments' && selectedTicketId) {
    return <Comments token={token} ticketId={selectedTicketId} onBack={() => setRoute('dashboard')} />
  }

  return (
    <Dashboard 
      token={token} 
      onLogout={async () => { 
        await AsyncStorage.removeItem('authToken')
        setToken(null) 
      }} 
      onNavigate={(s, ticketId) => {
        setRoute(s)
        if (ticketId) setSelectedTicketId(ticketId)
      }} 
    />
  )
}

export default App
