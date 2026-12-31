<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Play, Trash2, MoreHorizontal, Server, AppWindow, Globe } from '@lucide/vue'
import { useRoute } from 'vue-router'
import type { ProfileSchema } from 'core/schemas/profile.ts'
import ProfileFormApplication from '@/components/ProfileFormApplication.vue'
import ProfileFormEnviroment from '@/components/ProfileFormEnviroment.vue'
import ProfileFormRuntime from '@/components/ProfileFormRuntime.vue'
import ProfileLogs from '@/components/ProfileLogs.vue'
import PageHeader from '@/components/PageHeader.vue'
import PageSubtitle from '@/components/PageSubtitle.vue'
import PageTitle from '@/components/PageTitle.vue'
import { toast } from 'vue-sonner'
import { $try } from 'core/utils/try.ts'
import { useLocalStorage } from '@vueuse/core'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const route = useRoute()
const platform = window.platform

const profile = ref<ProfileSchema>()
const loading = ref(false)
const launching = ref(false)
const activeTab = useLocalStorage(`profile-tab-${route.params.id}`, 'application')

async function load() {
  loading.value = true

  const response = await window.platform.profiles.findByIdOrFail(route.params.id as string)

  profile.value = response

  loading.value = false

}

async function launch(openStrategy?: 'window' | 'browser' | 'browser-app') {
  const strategy = openStrategy || profile.value?.open_strategy || 'window'

  launching.value = true

  const [error] = await $try(() => platform.zenith.launch(profile.value!.id, {
    openStrategy:
      strategy
  }))

  if (error) {
    toast.error(error instanceof Error ? error.message : 'Failed to launch profile.')
    launching.value = false
    return
  }

  toast.success('Launched successfully!')

  await new Promise((resolve) => setTimeout(resolve, 800)) // simulate launch delay

  launching.value = false
}

async function startServer() {
  launching.value = true

  const [error] = await $try(() => platform.zenith.startServer(profile.value!.id))

  launching.value = false

  if (error) {
    toast.error(error instanceof Error ? error.message : 'Failed to start profile server.')
    return
  }

  toast.success('Server started successfully!')
}

onMounted(load)
</script>

<template>
  <div
    v-if="profile && !loading"
    class="w-full px-8 py-4"
  >
    <PageHeader>
      <div>
        <PageTitle>{{ profile.name }}</PageTitle>
        <PageSubtitle>
          Configure how this Express application runs.
        </PageSubtitle>
      </div>
      <div class="flex items-center gap-2">
        <zd-btn-alert
          variant="destructive"
          :handle="() => platform.profiles.deleteById(profile!.id)"
          @success="() => $router.push('/profiles')"
        >
          <Trash2 :size="15" /> Delete profile
        </zd-btn-alert>

        <zd-btn
          type="button"
          :loading="launching"
          @click="launch(profile.open_strategy)"
        >
          <Play :size="16" /> Lauch
        </zd-btn>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <zd-btn
              type="button"
              variant="outline"
              size="icon"
              aria-label="More profile actions"
            >
              <MoreHorizontal :size="16" />
            </zd-btn>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem @select="startServer">
              <Server :size="16" />
              Start server
            </DropdownMenuItem>
            <DropdownMenuItem @select="() => launch('window')">
              <AppWindow :size="16" />
              Open window
            </DropdownMenuItem>
            <DropdownMenuItem @select="() => launch('browser')">
              <Globe :size="16" />
              Open browser
            </DropdownMenuItem>
            <DropdownMenuItem @select="() => launch('browser-app')">
              <Globe :size="16" />
              Open browser app
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </PageHeader>

    <Tabs v-model="activeTab" class="space-y-6">
      <TabsList class="grid w-full grid-cols-4">
        <TabsTrigger value="application">Application</TabsTrigger>
        <TabsTrigger value="environment">Environment</TabsTrigger>
        <TabsTrigger value="runtime">Runtime</TabsTrigger>
        <TabsTrigger value="logs">Logs</TabsTrigger>
      </TabsList>
      <TabsContent value="application">
        <ProfileFormApplication v-model:profile="profile" />
      </TabsContent>
      <TabsContent value="environment">
        <ProfileFormEnviroment :profile="profile" @updated="profile = $event" />
      </TabsContent>
      <TabsContent value="runtime">
        <ProfileFormRuntime :profile="profile" @updated="profile = $event" />
      </TabsContent>
      <TabsContent value="logs">
        <ProfileLogs :profile="profile" />
      </TabsContent>
    </Tabs>
  </div>
  <div
    v-else
    class="w-full px-8 py-4"
  >
    <PageHeader>
      <div>
        <PageTitle>Profile not found</PageTitle>
        <PageSubtitle>This profile is no longer available.</PageSubtitle>
      </div>
    </PageHeader>
  </div>
</template>
