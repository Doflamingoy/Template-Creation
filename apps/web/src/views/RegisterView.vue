<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { ApiError } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

const name = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const isSubmitting = ref(false)

const auth = useAuthStore()
const router = useRouter()

async function onSubmit(): Promise<void> {
  error.value = ''
  isSubmitting.value = true

  try {
    await auth.register(email.value, password.value, name.value)
    await router.push('/')
  } catch (err) {
    error.value =
      err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main class="auth-page">
    <form class="auth-card" @submit.prevent="onSubmit">
      <h1>Create an account</h1>
      <p class="subtitle">It only takes a moment.</p>

      <label for="name">Name (optional)</label>
      <input id="name" v-model="name" type="text" autocomplete="name" placeholder="Jane Doe" />

      <label for="email">Email</label>
      <input
        id="email"
        v-model="email"
        type="email"
        autocomplete="email"
        required
        placeholder="you@example.com"
      />

      <label for="password">Password</label>
      <input
        id="password"
        v-model="password"
        type="password"
        autocomplete="new-password"
        required
        minlength="8"
        placeholder="At least 8 characters"
      />

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <button type="submit" :disabled="isSubmitting">
        {{ isSubmitting ? 'Creating account…' : 'Create account' }}
      </button>

      <p class="footer-link">Already have an account? <RouterLink to="/login">Sign in</RouterLink></p>
    </form>
  </main>
</template>

<style scoped>
.auth-page {
  display: flex;
  justify-content: center;
  padding: 3rem 1rem;
}

.auth-card {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 2rem;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-background-soft);
}

h1 {
  color: var(--color-heading);
  font-size: 1.5rem;
  margin-bottom: 0.25rem;
}

.subtitle {
  color: var(--color-text);
  opacity: 0.7;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

label {
  font-size: 0.85rem;
  margin-top: 0.5rem;
}

input {
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-background);
  color: var(--color-text);
  font-size: 0.95rem;
}

input:focus {
  outline: 2px solid hsla(160, 100%, 37%, 0.5);
  outline-offset: 1px;
}

button {
  margin-top: 1rem;
  padding: 0.65rem;
  border: none;
  border-radius: 6px;
  background: hsla(160, 100%, 37%, 1);
  color: white;
  font-weight: 600;
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error {
  color: #e5484d;
  font-size: 0.85rem;
}

.footer-link {
  margin-top: 1rem;
  font-size: 0.85rem;
  text-align: center;
}
</style>
