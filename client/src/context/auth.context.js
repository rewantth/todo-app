import React, { useCallback, useEffect, useState } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import { readStorage, removeStorage, writeStorage } from "../utils/storage"

const API_URL = process.env.REACT_APP_API_URL
const TOKEN_KEY = "authToken"
const AuthContext = React.createContext()

function AuthProviderWrapper(props) {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  // Only wait on the server when there is a token to check.
  const [isLoading, setIsLoading] = useState(() => Boolean(readStorage(TOKEN_KEY)))
  const [user, setUser] = useState(null)

  const navigate = useNavigate()

  const storeToken = useCallback((token) => writeStorage(TOKEN_KEY, token), [])

  // Resolves to true when the stored token belongs to a valid session.
  const authenticateUser = useCallback(async () => {
    const storedToken = readStorage(TOKEN_KEY)
    if (!storedToken) {
      setIsLoading(false)
      return false
    }
    try {
      const response = await axios.get(`${API_URL}/auth/verify`, {
        headers: { Authorization: `Bearer ${storedToken}` },
        timeout: 15000,
      })
      setUser(response.data)
      setIsLoggedIn(true)
      return true
    } catch (error) {
      // Keep the token if the server is down; drop it only if it was rejected.
      if (error.response && error.response.status < 500) removeStorage(TOKEN_KEY)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  const endSession = useCallback(
    (message) => {
      removeStorage(TOKEN_KEY)
      setIsLoggedIn(false)
      setUser(null)
      navigate("/login", { state: message ? { message } : null })
    },
    [navigate]
  )

  const logoutUser = useCallback(() => endSession(), [endSession])
  const expireSession = useCallback(
    () => endSession("Your session expired. Log in again to continue."),
    [endSession]
  )

  useEffect(() => {
    authenticateUser()
  }, [authenticateUser])

  return (
    <AuthContext.Provider
      value={{ isLoggedIn, isLoading, user, storeToken, logoutUser, expireSession, authenticateUser }}
    >
      {props.children}
    </AuthContext.Provider>
  )
}

export { AuthProviderWrapper, AuthContext, TOKEN_KEY }
