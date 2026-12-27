<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { signIn, signInWithGoogle } from '../services/auth'
import { getGoogleCredentialEmail } from '../services/googleIdentity'
import { useDarkModeStore } from '../stores/darkMode'
import { mdiAccount, mdiAsterisk } from '@mdi/js'
import SectionFullScreen from '../components/SectionFullScreen.vue'
import CardBox from '../components/CardBox.vue'
import CardBoxModalHeader from '../components/CardBoxModalHeader.vue'
import CardBoxModalBody from '../components/CardBoxModalBody.vue'
import CardBoxComponentFooter from '../components/CardBoxComponentFooter.vue'
import FormField from '../components/FormField.vue'
import FormControl from '../components/FormControl.vue'
import BaseButton from '../components/BaseButton.vue'
import BaseButtons from '../components/BaseButtons.vue'
import NotificationBar from '../components/NotificationBar.vue'
import OverlayLayer from '../components/OverlayLayer.vue'
import EhsBrand from '../components/EhsBrand.vue'
import LayoutGuest from '../layouts/LayoutGuest.vue'

const form = reactive({
  email: '',
  password: '',
})

const fieldErrors = reactive({
  email: '',
  password: '',
})

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(value) {
  const trimmed = (value ?? '').trim()
  if (!trimmed) return 'Informe seu e-mail.'
  if (!EMAIL_PATTERN.test(trimmed)) return 'Informe um e-mail válido.'
  return ''
}

function validatePassword(value) {
  if (!(value ?? '')) return 'Informe sua senha.'
  return ''
}

function onFieldBlur(field) {
  if (field === 'email') fieldErrors.email = validateEmail(form.email)
  if (field === 'password') fieldErrors.password = validatePassword(form.password)
}

watch(
  () => form.email,
  (value) => {
    if (fieldErrors.email) fieldErrors.email = validateEmail(value)
  },
)

watch(
  () => form.password,
  (value) => {
    if (fieldErrors.password) fieldErrors.password = validatePassword(value)
  },
)

const router = useRouter()
const config = useRuntimeConfig()
const darkMode = useDarkModeStore()
const errorMessage = ref('')
const isSubmitting = ref(false)

const googleSlot = ref(null)
const googleEnabled = computed(() => Boolean(config.public.googleClientId))
const googleFailed = ref(false)

let googleRenderId = null
let googleRenderedWidth = 0
let googleRenderedTheme = ''
let googleResizeObserver = null

function renderGoogleButton() {
  const slot = googleSlot.value
  if (!slot || !googleRenderId) return

  // O GSI não aceita largura percentual nem troca de tema sem novo render:
  // medida e tema precisam ser passados a cada redesenho.
  const width = Math.max(200, Math.min(400, Math.floor(slot.getBoundingClientRect().width) || 320))
  const theme = darkMode.isEnabled ? 'filled_black' : 'outline'
  if (width === googleRenderedWidth && theme === googleRenderedTheme) return
  googleRenderedWidth = width
  googleRenderedTheme = theme
  slot.replaceChildren()

  googleRenderId.renderButton(slot, {
    type: 'standard',
    theme,
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    logo_alignment: 'left',
    width,
  })
}

async function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google)
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => (window.google ? resolve(window.google) : reject(new Error('Google indisponível')))
    script.onerror = () => reject(new Error('Falha ao carregar o Google'))
    document.head.appendChild(script)
  })
}

const UNLINKED_GOOGLE_MESSAGE =
  'Conta Google não vinculada. Entre com e-mail e senha e vincule o Google no seu perfil.'

function googleErrorMessage(error) {
  const status = error?.response?.status
  const backendMessage = error?.response?.data?.message

  if (backendMessage) return backendMessage
  if (status === 401) return UNLINKED_GOOGLE_MESSAGE
  if (status === 400) return 'Não foi possível validar a conta Google. Tente novamente.'

  return 'Não foi possível entrar com o Google. Tente novamente.'
}

function isGoogleLinkRequired(error) {
  return (
    error?.response?.status === 409 &&
    error?.response?.data?.data?.code === 'GOOGLE_LINK_REQUIRED'
  )
}

const pendingGoogle = ref(null)
const googleLinkRequired = computed(() => Boolean(pendingGoogle.value))
const googleLinkPassword = ref('')
const googleLinkFieldError = ref('')
const googleLinkFormError = ref('')
const googleLinkBusy = ref(false)
let googlePasswordEl = null

function setGooglePasswordRef(el) {
  googlePasswordEl = el
}

function clearGoogleLinkFeedback() {
  googleLinkPassword.value = ''
  googleLinkFieldError.value = ''
  googleLinkFormError.value = ''
}

function openGoogleLinkModal(token) {
  pendingGoogle.value = { token, email: getGoogleCredentialEmail(token) ?? '' }
  clearGoogleLinkFeedback()
  errorMessage.value = ''
  void nextTick(() => googlePasswordEl?.focus())
}

function closeGoogleLinkModal() {
  if (googleLinkBusy.value) return
  pendingGoogle.value = null
  clearGoogleLinkFeedback()
}

function validateGoogleLinkPassword() {
  googleLinkFieldError.value = googleLinkPassword.value
    ? ''
    : 'Informe sua senha para vincular o Google.'
  return !googleLinkFieldError.value
}

watch(googleLinkPassword, (value) => {
  if (googleLinkFieldError.value && value) googleLinkFieldError.value = ''
})

async function signInGoogle(idToken) {
  errorMessage.value = ''
  isSubmitting.value = true

  try {
    await signInWithGoogle(idToken)
    await router.replace('/dashboard')
  } catch (error) {
    if (isGoogleLinkRequired(error)) {
      openGoogleLinkModal(idToken)
    } else {
      errorMessage.value = googleErrorMessage(error)
    }
  } finally {
    isSubmitting.value = false
  }
}

async function confirmGoogleLink() {
  googleLinkFormError.value = ''
  if (!validateGoogleLinkPassword()) return
  if (!pendingGoogle.value || googleLinkBusy.value) return

  googleLinkBusy.value = true

  try {
    await signInWithGoogle(pendingGoogle.value.token, googleLinkPassword.value)
    pendingGoogle.value = null
    clearGoogleLinkFeedback()
    await router.replace('/dashboard')
  } catch (error) {
    const backendMessage = error?.response?.data?.message
    const status = error?.response?.status

    if (status === 400) {
      googleLinkFormError.value = backendMessage || 'Senha incorreta. Tente novamente.'
    } else if (status === 409) {
      googleLinkFormError.value =
        backendMessage || 'Não foi possível vincular a conta Google. Tente novamente.'
    } else {
      googleLinkFormError.value =
        backendMessage || 'Não foi possível entrar com o Google. Tente novamente.'
    }
  } finally {
    googleLinkBusy.value = false
  }
}

function onKeydown(event) {
  if (event.key === 'Escape' && googleLinkRequired.value) {
    closeGoogleLinkModal()
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)

  if (!googleEnabled.value || !googleSlot.value) return

  try {
    const google = await loadGoogleIdentity()
    google.accounts.id.initialize({
      client_id: config.public.googleClientId,
      callback: (response) => {
        if (response.credential) void signInGoogle(response.credential)
      },
    })
    googleRenderId = google.accounts.id
    renderGoogleButton()
    googleResizeObserver = new ResizeObserver(renderGoogleButton)
    googleResizeObserver.observe(googleSlot.value)
  } catch {
    googleFailed.value = true
  }
})

// O tema é aplicado pelo store depois da montagem (app.vue), então o botão
// precisa ser redesenhado quando ele muda.
watch(() => darkMode.isEnabled, renderGoogleButton)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  googleResizeObserver?.disconnect()
})

function loginErrorMessage(error) {
  const status = error?.response?.status
  const backendMessage = error?.response?.data?.message

  if (status === 401) return 'E-mail ou senha inválidos.'
  return backendMessage || 'Não foi possível entrar. Tente novamente.'
}

const submit = async () => {
  errorMessage.value = ''
  fieldErrors.email = validateEmail(form.email)
  fieldErrors.password = validatePassword(form.password)
  if (fieldErrors.email || fieldErrors.password) return

  isSubmitting.value = true

  try {
    await signIn({ email: form.email.trim(), password: form.password })
    await router.replace('/dashboard')
  } catch (error) {
    errorMessage.value = loginErrorMessage(error)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <LayoutGuest>
    <SectionFullScreen v-slot="{ cardClass }" bg="slateBlue">
      <CardBox
        :class="[cardClass, 'max-w-md border-line-strong']"
        is-form
        @submit.prevent="submit"
      >
        <div class="mb-8 text-center">
          <div class="mb-4 flex justify-center">
            <EhsBrand />
          </div>
          <h1 class="font-display text-[1.65rem] leading-tight font-semibold tracking-[-0.025em]">
            Acesse o painel
          </h1>
          <p class="mt-2 text-sm text-ink-soft">
            Administração da plataforma EHS Solutions
          </p>
        </div>

        <p v-if="errorMessage" class="mb-6 rounded-sm border border-bad/25 bg-bad-soft p-3 text-sm text-bad">
          {{ errorMessage }}
        </p>

        <FormField
          label="E-mail"
          help="Use o e-mail cadastrado na plataforma"
          :error="fieldErrors.email"
        >
          <FormControl
            v-model="form.email"
            :icon="mdiAccount"
            :invalid="Boolean(fieldErrors.email)"
            type="email"
            name="email"
            autocomplete="email"
            @focusout="onFieldBlur('email')"
          />
        </FormField>

        <FormField label="Senha" :error="fieldErrors.password">
          <FormControl
            v-model="form.password"
            :icon="mdiAsterisk"
            :invalid="Boolean(fieldErrors.password)"
            type="password"
            name="password"
            autocomplete="current-password"
            @focusout="onFieldBlur('password')"
          />
        </FormField>

        <p class="mb-4 text-right text-sm">
          <a href="/user/reset-password" class="font-semibold text-accent hover:underline">
            Esqueci minha senha
          </a>
        </p>

        <template #footer>
          <div class="space-y-4">
            <BaseButton
              type="submit"
              color="info"
              class="w-full"
              :label="isSubmitting ? 'Entrando...' : 'Entrar'"
              :disabled="isSubmitting"
            />
            <template v-if="googleEnabled">
              <div v-if="!googleFailed" class="flex items-center gap-3 text-xs font-semibold tracking-[0.08em] text-ink-faint uppercase">
                <span class="h-px flex-1 bg-line" />
                <span>ou</span>
                <span class="h-px flex-1 bg-line" />
              </div>
              <div v-if="!googleFailed" ref="googleSlot" class="flex min-h-11 w-full justify-center" />
              <p v-else class="text-center text-sm text-ink-soft">
                Não foi possível carregar o login com Google.
              </p>
            </template>
          </div>
        </template>
      </CardBox>
    </SectionFullScreen>

    <OverlayLayer v-if="googleLinkRequired" @overlay-click="closeGoogleLinkModal">
      <CardBox
        class="z-50 max-h-[calc(100dvh-(--spacing(40)))] w-11/12 max-w-md animate-fade-in shadow-(--shadow-pop)"
        is-modal
        has-component-layout
        is-form
        @submit.prevent="confirmGoogleLink"
      >
        <CardBoxModalHeader title="Vincular conta Google" has-cancel @cancel="closeGoogleLinkModal" />

        <CardBoxModalBody>
          <p class="mb-4 text-sm text-ink-soft">
            Encontramos uma conta no painel com o e-mail
            <b v-if="pendingGoogle?.email" class="text-ink">{{ pendingGoogle.email }}</b>
            <span v-else>desta conta Google</span>.
            Confirme sua senha para vincular o Google e entrar.
          </p>

          <NotificationBar v-if="googleLinkFormError" color="danger" class="mb-4">
            {{ googleLinkFormError }}
          </NotificationBar>

          <FormField label="Senha da conta" :error="googleLinkFieldError">
            <FormControl
              v-model="googleLinkPassword"
              :icon="mdiAsterisk"
              :invalid="Boolean(googleLinkFieldError)"
              type="password"
              name="googleLinkPassword"
              autocomplete="current-password"
              @set-ref="setGooglePasswordRef"
              @focusout="validateGoogleLinkPassword"
            />
          </FormField>
        </CardBoxModalBody>

        <CardBoxComponentFooter>
          <BaseButtons>
            <BaseButton
              type="submit"
              color="info"
              :label="googleLinkBusy ? 'Vinculando...' : 'Vincular e entrar'"
              :disabled="googleLinkBusy || isSubmitting"
            />
            <BaseButton
              color="whiteDark"
              label="Cancelar"
              :disabled="googleLinkBusy"
              @click="closeGoogleLinkModal"
            />
          </BaseButtons>
        </CardBoxComponentFooter>
      </CardBox>
    </OverlayLayer>
  </LayoutGuest>
</template>
