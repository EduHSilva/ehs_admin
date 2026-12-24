<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { signIn, signInWithGoogle } from '../services/auth'
import { useDarkModeStore } from '../stores/darkMode'
import { mdiAccount, mdiAsterisk } from '@mdi/js'
import SectionFullScreen from '../components/SectionFullScreen.vue'
import CardBox from '../components/CardBox.vue'
import FormField from '../components/FormField.vue'
import FormControl from '../components/FormControl.vue'
import BaseButton from '../components/BaseButton.vue'
import EhsBrand from '../components/EhsBrand.vue'
import LayoutGuest from '../layouts/LayoutGuest.vue'

const form = reactive({
  email: '',
  password: '',
})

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

async function signInGoogle(idToken) {
  errorMessage.value = ''
  isSubmitting.value = true

  try {
    await signInWithGoogle(idToken)
    await router.replace('/dashboard')
  } catch (error) {
    errorMessage.value = googleErrorMessage(error)
  } finally {
    isSubmitting.value = false
  }
}

onMounted(async () => {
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
  googleResizeObserver?.disconnect()
})

const submit = async () => {
  errorMessage.value = ''
  isSubmitting.value = true

  try {
    await signIn(form)
    await router.replace('/dashboard')
  } catch (error) {
    errorMessage.value = error?.response?.data?.message || 'Não foi possível entrar. Tente novamente.'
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

        <FormField label="E-mail" help="Use o e-mail cadastrado na plataforma">
          <FormControl
            v-model="form.email"
            :icon="mdiAccount"
            type="email"
            name="email"
            autocomplete="email"
            required
          />
        </FormField>

        <FormField label="Senha">
          <FormControl
            v-model="form.password"
            :icon="mdiAsterisk"
            type="password"
            name="password"
            autocomplete="current-password"
            required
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
  </LayoutGuest>
</template>
