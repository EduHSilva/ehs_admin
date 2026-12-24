import axios, { type AxiosInstance } from 'axios'
import { navigateTo } from '#imports'
import { clearSession } from './session'

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipAuthRedirect?: boolean
  }
}

/**
 * Cliente axios do painel: 401 encerra a sessão e volta para o login.
 * 403 é permissão negada (role/ação) e não deve derrubar a sessão.
 *
 * Requisições de login marcam `skipAuthRedirect`: um 401 nelas é credencial
 * inválida ou conta Google não vinculada, e a mensagem do backend precisa
 * continuar visível no formulário em vez de parecer sessão expirada.
 */
export function createApi(baseURL: string): AxiosInstance {
  const instance = axios.create({ baseURL })

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error?.response?.status === 401 && !error?.config?.skipAuthRedirect) {
        clearSession()
        await navigateTo('/login')
      }

      return Promise.reject(error)
    },
  )

  return instance
}
