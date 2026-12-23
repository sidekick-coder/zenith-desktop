<script setup lang="ts">
import { Menu, Moon } from '@lucide/vue'
import { onMounted, ref, watch } from 'vue'
import type { SettingsSchema } from 'core/schemas/settings.ts'
import PageHeader from '@/components/PageHeader.vue'
import PageSubtitle from '@/components/PageSubtitle.vue'
import PageTitle from '@/components/PageTitle.vue'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

const settings = ref<SettingsSchema>({
  showMenuBar: true,
  darkMode: false,
  browser_bin: '',
})

function applyDarkMode(value: boolean) {
  document.documentElement.classList.toggle('dark', value)
}

async function loadSettings() {
  settings.value = await window.platform.settings.getAll()
  applyDarkMode(settings.value.darkMode)
}

async function save() {
  const json = JSON.parse(JSON.stringify(settings.value)) as SettingsSchema

  await window.platform.settings.set(json)

  applyDarkMode(settings.value.darkMode)
}

watch(settings, save, { deep: true })

onMounted(loadSettings)
</script>

<template>
  <div class="p-4">
    <PageHeader>
      <div>
        <PageTitle>Settings</PageTitle>
        <PageSubtitle>Configure how Zenith behaves on your device.</PageSubtitle>
      </div>
    </PageHeader>

    <div class="flex flex-col gap-3">
      <div class="flex items-center gap-4 rounded-xl border p-4">
        <div class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Menu :size="19" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium">
            Application menubar
          </p>
          <p class="text-sm text-muted-foreground">
            Show the File, Edit, View, and other window menus.
          </p>
        </div>
        <Switch
          v-model="settings.showMenuBar"
          aria-label="Show application menubar"
        />
      </div>
      <div class="flex items-center gap-4 rounded-xl border p-4">
        <div class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Moon :size="19" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium">
            Dark mode
          </p>
          <p class="text-sm text-muted-foreground">
            Use the dark color theme throughout the app.
          </p>
        </div>
        <Switch
          v-model="settings.darkMode"
          aria-label="Enable dark mode"
        />
      </div>
      <div class="rounded-xl border p-4">
        <label
          class="mb-2 block text-sm font-medium"
          for="browser-bin"
        >
          Browser binary
        </label>
        <p class="mb-3 text-sm text-muted-foreground">
          Executable used for browser profile shortcuts, such as <code>google-chrome</code>.
        </p>
        <Input
          id="browser-bin"
          v-model="settings.browser_bin"
          placeholder="google-chrome"
          aria-label="Browser binary"
        />
      </div>
    </div>
  </div>
</template>
