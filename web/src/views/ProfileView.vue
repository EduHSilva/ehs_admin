<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { mdiAccount, mdiGoogle, mdiLinkOff, mdiLock, mdiLogoutVariant, mdiMail } from '@mdi/js'
import SectionMain from '../components/SectionMain.vue'
import CardBox from '../components/CardBox.vue'
import FormField from '../components/FormField.vue'
import FormControl from '../components/FormControl.vue'
import NotificationBar from '../components/NotificationBar.vue'
import BaseButton from '../components/BaseButton.vue'
import BaseButtons from '../components/BaseButtons.vue'
import PillTag from '../components/PillTag.vue'
import UserCard from '../components/UserCard.vue'
import LayoutAuthenticated from '../layouts/LayoutAuthenticated.vue'
import SectionTitleLineWithButton from '../components/SectionTitleLineWithButton.vue'
import { clientsStore } from '../stores/clientsStore'
import {
  changePassword,
  getUser,
  linkGoogle,
  logoutAllSessions,
  refreshSessionUser,
  unlinkGoogle,
  updateStoredUser,
} from '../services/auth'
import { getGoogleCredentialEmail, promptGoogleCredential } from '../services/googleIdentity'
import { formatCpf } from '../utils/cpf'

const router = useRouter()
const config = useRuntimeConfig()
const sessionUser = ref(getUser())
const store = clientsStore()

if (sessionUser.value?.id) {
  await store.fetchUser(sessionUser.value.id)
}

const user = computed(
  () =>
    store.users.find((item) => String(item.id) === String(sessionUser.value?.id)) ??
    sessionUser.value,
)

const cpfDisplay = computed(() => formatCpf(user.value?.cpf || sessionUser.value?.cpf))

const form = reactive({ username: '', email: '' })
const saving = ref(false)
const successMessage = ref('')
const validationError = ref('')

watch(
  user,
  (value) => {
    if (!value) return
    form.username = value.username ?? ''
    form.email = value.email ?? ''
  },
  { immediate: true },
)

async function submit() {
  validationError.value = ''
  successMessage.value = ''

  if (!sessionUser.value?.id) {
    validationError.value = 'Sessão inválida. Faça login novamente.'
    return
  }

  const username = form.username.trim()
  const email = form.email.trim()

  if (!username || !email) {
    validationError.value = 'Nome de usuário e e-mail são obrigatórios.'
    return
  }

  saving.value = true
  const saved = await store.saveUser(sessionUser.value.id, { username, email })
  saving.value = false

  if (saved) {
    updateStoredUser({ username, email })
    sessionUser.value = { ...sessionUser.value, username, email }
    successMessage.value = 'Dados atualizados com sucesso.'
  }
}

const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const changingPassword = ref(false)
const passwordError = ref('')
const passwordSuccess = ref('')

async function submitPassword() {
  passwordError.value = ''
  passwordSuccess.value = ''

  const { currentPassword, newPassword, confirmPassword } = passwordForm

  if (!currentPassword || !newPassword || !confirmPassword) {
    passwordError.value = 'Preencha a senha atual, a nova senha e a confirmação.'
    return
  }

  if (newPassword.length < 8) {
    passwordError.value = 'A nova senha deve ter ao menos 8 caracteres.'
    return
  }

  if (newPassword !== confirmPassword) {
    passwordError.value = 'A confirmação não confere com a nova senha.'
    return
  }

  if (newPassword === currentPassword) {
    passwordError.value = 'A nova senha deve ser diferente da atual.'
    return
  }

  changingPassword.value = true

  try {
    const updated = await changePassword({ currentPassword, newPassword })
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    if (updated) {
      const profile = { ...updated }
      delete profile.token
      sessionUser.value = { ...sessionUser.value, ...profile }
    }
    passwordSuccess.value = 'Senha alterada com sucesso. As demais sessões foram encerradas.'
  } catch (error) {
    passwordError.value =
      error?.response?.data?.message || error?.message || 'Não foi possível alterar a senha.'
  } finally {
    changingPassword.value = false
  }
}

const googleConfigured = computed(() => Boolean(config.public.googleClientId))
const googleLinked = computed(() => Boolean(sessionUser.value?.googleLinked))
const googleEmail = computed(() => sessionUser.value?.googleEmail || null)
const googleBusy = ref(false)
const googleError = ref('')
const googleSuccess = ref('')

function applySessionUser(next) {
  if (!next) return

  const profile = { ...next }
  delete profile.token

  sessionUser.value = { ...sessionUser.value, ...profile }
  updateStoredUser(profile)
}

function applyGoogleFallback(partial) {
  sessionUser.value = { ...sessionUser.value, ...partial }
  updateStoredUser(partial)
}

function onGooglePromptError(error) {
  console.error(error)
  googleError.value = 'Não foi possível abrir o seletor de contas do Google. Tente novamente.'
}

function linkGoogleAccount() {
  googleError.value = ''
  googleSuccess.value = ''

  const clientId = config.public.googleClientId

  if (!clientId) {
    googleError.value = 'Login com Google não configurado neste ambiente.'
    return
  }

  if (googleBusy.value) return

  void promptGoogleCredential(
    clientId,
    async (token) => {
      googleError.value = ''
      googleSuccess.value = ''

      const googleAccountEmail = getGoogleCredentialEmail(token)
      const accountEmail = (user.value?.email || sessionUser.value?.email || '').trim()

      if (
        googleAccountEmail &&
        accountEmail &&
        googleAccountEmail.trim().toLowerCase() !== accountEmail.toLowerCase()
      ) {
        googleError.value = `Use uma conta Google com o mesmo e-mail da sua conta EHS (${accountEmail}).`
        return
      }

      googleBusy.value = true

      try {
        const message = await linkGoogle(token)

        try {
          applySessionUser(await refreshSessionUser())
        } catch {
          applyGoogleFallback({
            googleLinked: true,
            googleEmail: getGoogleCredentialEmail(token),
          })
        }

        googleSuccess.value = message || 'Conta Google vinculada com sucesso.'
      } catch (error) {
        googleError.value =
          error?.response?.data?.message ||
          error?.message ||
          'Não foi possível vincular a conta Google.'
      } finally {
        googleBusy.value = false
      }
    },
    onGooglePromptError,
  )
}

async function unlinkGoogleAccount() {
  googleError.value = ''
  googleSuccess.value = ''

  if (
    !window.confirm(
      'Desvincular a conta Google? O acesso pelo Google deixará de funcionar neste painel.',
    )
  ) {
    return
  }

  googleBusy.value = true

  try {
    const message = await unlinkGoogle()

    try {
      applySessionUser(await refreshSessionUser())
    } catch {
      applyGoogleFallback({ googleLinked: false, googleEmail: null })
    }

    googleSuccess.value = message || 'Conta Google desvinculada com sucesso.'
  } catch (error) {
    googleError.value =
      error?.response?.data?.message ||
      (error?.response?.status === 409
        ? 'Defina uma senha antes de desvincular o Google: a conta ficaria sem método de acesso.'
        : 'Não foi possível desvincular a conta Google.')
  } finally {
    googleBusy.value = false
  }
}

const endingSessions = ref(false)

async function endSessions() {
  if (!window.confirm('Encerrar todas as sessões? Você precisará entrar novamente.')) {
    return
  }

  validationError.value = ''
  successMessage.value = ''
  endingSessions.value = true

  try {
    await logoutAllSessions()
    await router.push('/login')
  } catch {
    validationError.value = 'Não foi possível encerrar as sessões.'
  } finally {
    endingSessions.value = false
  }
}
</script>

<template>
  <LayoutAuthenticated>
    <SectionMain>
      <SectionTitleLineWithButton :icon="mdiAccount" title="Perfil" main />

      <UserCard v-if="user" :user="user" :last-login="sessionUser?.lastLogin" class="mb-6" />
      <CardBox v-else class="mb-6"><p>Não foi possível carregar seus dados.</p></CardBox>

      <CardBox is-form @submit.prevent="submit">
        <NotificationBar v-if="store.error" color="danger" class="mb-5">
          Não foi possível salvar as alterações. {{ store.error }}
        </NotificationBar>
        <NotificationBar v-if="validationError" color="danger" class="mb-5">
          {{ validationError }}
        </NotificationBar>
        <NotificationBar v-if="successMessage" color="success" class="mb-5">
          {{ successMessage }}
        </NotificationBar>

        <FormField label="Nome de usuário" help="Exibido no painel e nos registros.">
          <FormControl
            v-model="form.username"
            :icon="mdiAccount"
            name="username"
            required
            maxlength="150"
            autocomplete="username"
          />
        </FormField>
        <FormField label="E-mail" help="Também usado para entrar no painel.">
          <FormControl
            v-model="form.email"
            :icon="mdiMail"
            type="email"
            name="email"
            required
            maxlength="150"
            autocomplete="email"
          />
        </FormField>
        <FormField v-if="cpfDisplay" label="CPF" help="Somente leitura.">
          <div
            class="flex h-10 items-center rounded-sm border border-line bg-paper-2 px-3 text-ink-soft"
          >
            {{ cpfDisplay }}
          </div>
        </FormField>

        <template #footer>
          <BaseButtons>
            <BaseButton
              type="submit"
              color="info"
              label="Salvar alterações"
              :disabled="saving || store.isLoading"
            />
          </BaseButtons>
        </template>
      </CardBox>

      <CardBox class="mt-6" is-form @submit.prevent="submitPassword">
        <h3 class="mb-2 font-display text-base font-semibold tracking-[-0.02em]">Senha</h3>
        <p class="mb-5 text-sm text-ink-soft">
          A troca de senha encerra as sessões abertas nos outros dispositivos. Esta continua ativa.
        </p>

        <NotificationBar v-if="passwordError" color="danger" class="mb-5">
          {{ passwordError }}
        </NotificationBar>
        <NotificationBar v-if="passwordSuccess" color="success" class="mb-5">
          {{ passwordSuccess }}
        </NotificationBar>

        <FormField label="Senha atual">
          <FormControl
            v-model="passwordForm.currentPassword"
            :icon="mdiLock"
            type="password"
            name="currentPassword"
            required
            autocomplete="current-password"
          />
        </FormField>
        <FormField label="Nova senha" help="Mínimo de 8 caracteres.">
          <FormControl
            v-model="passwordForm.newPassword"
            :icon="mdiLock"
            type="password"
            name="newPassword"
            required
            autocomplete="new-password"
          />
        </FormField>
        <FormField label="Confirmar nova senha">
          <FormControl
            v-model="passwordForm.confirmPassword"
            :icon="mdiLock"
            type="password"
            name="confirmPassword"
            required
            autocomplete="new-password"
          />
        </FormField>

        <template #footer>
          <BaseButtons>
            <BaseButton
              type="submit"
              color="info"
              label="Alterar senha"
              :disabled="changingPassword"
            />
          </BaseButtons>
        </template>
      </CardBox>

      <CardBox class="mt-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <h3 class="font-display text-base font-semibold tracking-[-0.02em]">Conta Google</h3>
              <PillTag
                :label="googleLinked ? 'Vinculada' : 'Não vinculada'"
                :color="googleLinked ? 'success' : 'info'"
              />
            </div>
            <p class="text-sm text-ink-soft">
              O login com Google só funciona depois de vincular a conta aqui. A senha local continua
              valendo.
            </p>
            <p v-if="googleLinked" class="mt-3 text-sm text-ink">
              Google vinculado: <b>{{ googleEmail || 'e-mail não informado' }}</b>
            </p>
            <p v-else class="mt-3 text-sm text-ink-soft">
              Nenhuma conta Google vinculada. Entre com e-mail e senha e vincule para habilitar o
              acesso pelo Google.
            </p>
          </div>
          <BaseButtons no-wrap>
            <BaseButton
              v-if="!googleLinked"
              color="info"
              :icon="mdiGoogle"
              label="Vincular Google"
              :disabled="googleBusy || !googleConfigured"
              @click="linkGoogleAccount"
            />
            <BaseButton
              v-else
              color="danger"
              outline
              :icon="mdiLinkOff"
              label="Desvincular"
              :disabled="googleBusy"
              @click="unlinkGoogleAccount"
            />
          </BaseButtons>
        </div>

        <p v-if="!googleConfigured" class="mt-4 text-xs text-ink-soft">
          Login com Google não configurado neste ambiente (NUXT_PUBLIC_GOOGLE_CLIENT_ID ausente).
        </p>

        <div v-if="googleError || googleSuccess" class="mt-5">
          <NotificationBar v-if="googleError" color="danger">
            {{ googleError }}
          </NotificationBar>
          <NotificationBar v-if="googleSuccess" color="success">
            {{ googleSuccess }}
          </NotificationBar>
        </div>
      </CardBox>

      <CardBox class="mt-6">
        <h3 class="mb-2 font-display text-base font-semibold tracking-[-0.02em]">Sessões</h3>
        <p class="mb-4 text-sm text-ink-soft">
          Encerra o acesso de todos os dispositivos que usam a sua conta, incluindo este.
        </p>
        <BaseButton
          color="danger"
          :icon="mdiLogoutVariant"
          label="Encerrar todas as sessões"
          :disabled="endingSessions"
          @click="endSessions"
        />
      </CardBox>
    </SectionMain>
  </LayoutAuthenticated>
</template>
