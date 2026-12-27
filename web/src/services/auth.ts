import { createApi } from './http'
import { clearSession, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from './session'

export type AuthUser = {
  token?: string
  id?: string | number
  username?: string
  email?: string
  cpf?: string | null
  googleLinked?: boolean
  googleEmail?: string | null
  [key: string]: unknown
}

type SignInPayload = {
  email: string
  password: string
}

type MessageResponse = {
  message?: string
  data?: unknown
}

function authApi() {
  return createApi(useRuntimeConfig().public.usersApiUrl)
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export function getToken() {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function getUser() {
  if (typeof localStorage === 'undefined') return null
  const user = localStorage.getItem(USER_STORAGE_KEY)

  if (!user) {
    return null
  }

  try {
    return JSON.parse(user) as AuthUser
  } catch {
    signOut()
    return null
  }
}

export function isAuthenticated() {
  return Boolean(getToken())
}

function saveSession(user: AuthUser) {
  if (!user?.token) {
    throw new Error('A resposta de autenticacao nao retornou um token.')
  }

  localStorage.setItem(TOKEN_STORAGE_KEY, user.token)
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ ...user, token: undefined }))
}

export async function signIn({ email, password }: SignInPayload) {
  try {
    const response = await authApi().post(
      '/auth/login',
      { email, password, app: 'ADMIN' },
      { skipAuthRedirect: true },
    )
    const user = response.data?.data as AuthUser

    saveSession(user)
    return user
  } catch (error) {
    signOut()
    throw error
  }
}

export async function signInWithGoogle(idToken: string, password?: string) {
  try {
    const payload: { tokenGmail: string; password?: string; app: string } = {
      tokenGmail: idToken,
      app: 'ADMIN',
    }

    if (password) {
      payload.password = password
    }

    const response = await authApi().post('/auth/login', payload, { skipAuthRedirect: true })
    const user = response.data?.data as AuthUser

    saveSession(user)
    return user
  } catch (error) {
    signOut()
    throw error
  }
}

export function updateStoredUser(partial: AuthUser) {
  const current = getUser()

  if (!current) {
    return
  }

  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ ...current, ...partial, token: undefined }))
}

async function fetchCurrentUser() {
  const token = getToken()

  if (!token) {
    throw new Error('Sessão inválida. Faça login novamente.')
  }

  const response = await authApi().get('/auth/me', {
    headers: authHeaders(token),
  })
  const user = response.data?.data as AuthUser

  if (!user?.id) {
    throw new Error('A sessao retornou dados de usuario invalidos.')
  }

  // `/auth/me` renova o token (expiração deslizante) e devolve o usuário
  // completo (cpf, googleLinked, googleEmail), mantendo a sessão sincronizada.
  saveSession({ ...user, token: user.token || token })
  return user
}

export async function refreshSessionUser() {
  return fetchCurrentUser()
}

export async function linkGoogle(idToken: string) {
  const token = getToken()

  if (!token) {
    throw new Error('Sessão inválida. Faça login novamente.')
  }

  const response = await authApi().post(
    '/auth/google/link',
    { tokenGmail: idToken },
    { headers: authHeaders(token) },
  )

  return (response.data as MessageResponse | undefined)?.message ?? null
}

export async function unlinkGoogle() {
  const token = getToken()

  if (!token) {
    throw new Error('Sessão inválida. Faça login novamente.')
  }

  const response = await authApi().delete('/auth/google/unlink', {
    headers: authHeaders(token),
  })

  return (response.data as MessageResponse | undefined)?.message ?? null
}

export async function changePassword(payload: {
  currentPassword: string
  newPassword: string
}) {
  const token = getToken()

  if (!token) {
    throw new Error('Sessão inválida. Faça login novamente.')
  }

  const response = await authApi().put('/auth/password', payload, {
    headers: authHeaders(token),
  })
  const previous = getUser()
  const user = response.data?.data as AuthUser

  // Preserva cpf/googleLinked/googleEmail já conhecidos caso o DTO de troca
  // de senha não os traga de volta.
  saveSession({ ...(previous ?? {}), ...user })
  return user
}

export async function logoutAllSessions() {
  const token = getToken()

  if (!token) {
    throw new Error('Sessão inválida.')
  }

  await authApi().post('/auth/logout-all', null, {
    headers: authHeaders(token),
  })

  signOut()
}

export async function verifySession() {
  if (!getToken()) {
    return null
  }

  try {
    return await fetchCurrentUser()
  } catch {
    signOut()
    return null
  }
}

export function signOut() {
  clearSession()
}
