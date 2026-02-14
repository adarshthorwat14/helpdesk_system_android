import React, { useState } from 'react'
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Props {
  onLoginSuccess?: (token: string) => void
}

const API_URL = 'http://10.0.2.2:3000/api/v1/login'

const Login: React.FC<Props> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const onLogin = async () => {
    if (!emailRegex.test(email)) {
      Alert.alert('Invalid email', 'Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      Alert.alert('Invalid password', 'Password must be at least 6 characters.')
      return
    }

    try {
      setLoading(true)
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: { email, password } })
      })
      const json = await res.json()

      if (!res.ok) {
        const msg = json.message || 'Login failed'
        Alert.alert('Login failed', msg)
        return
      }

      const token = json.token
      if (!token) {
        Alert.alert('Login failed', 'No token returned from server')
        return
      }

      await AsyncStorage.setItem('authToken', token)
      onLoginSuccess && onLoginSuccess(token)
    } catch (err: any) {
      Alert.alert('Network error', err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Helpdesk Login</Text>

        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />

        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
          style={styles.input}
        />

        <TouchableOpacity style={styles.button} onPress={onLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Login</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', justifyContent: 'center', padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 20, elevation: 3 },
  title: { fontSize: 20, fontWeight: '600', marginBottom: 12, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#e5e7eb', padding: 10, borderRadius: 6, marginBottom: 12 },
  button: { backgroundColor: '#2563eb', padding: 12, borderRadius: 6, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' }
})

export default Login
