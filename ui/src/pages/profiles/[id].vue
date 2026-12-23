<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { toTypedSchema } from '@vee-validate/valibot'
import { useForm } from 'vee-validate'
import { Check, Play, Trash2, MoreHorizontal, Server, AppWindow, Globe } from '@lucide/vue'
import { useRoute } from 'vue-router'
import { profileSchema, type ProfileSchema } from 'core/schemas/profile.ts'
import ProfileFormApplication from '@/components/ProfileFormApplication.vue'
import ProfileFormEnviroment from '@/components/ProfileFormEnviroment.vue'
import ProfileFormRuntime from '@/components/ProfileFormRuntime.vue'
import PageHeader from '@/components/PageHeader.vue'
import PageSubtitle from '@/components/PageSubtitle.vue'
import PageTitle from '@/components/PageTitle.vue'
import { toast } from 'vue-sonner'
import { $try } from 'core/utils/try.ts'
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
const saving = ref(false)
const launching = ref(false)

const schema = profileSchema.create()

const profileId = route.params.id as string

const { handleSubmit, setValues, values } = useForm({
  validationSchema: toTypedSchema(schema),
})

async function load() {
  loading.value = true

  const response = await window.platform.profiles.findByIdOrFail(route.params.id as string)

  const json = JSON.parse(JSON.stringify(response)) as ProfileSchema

  setValues(json)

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

async function onSuccess() {
  saving.value = true

  const json = JSON.parse(JSON.stringify(values)) as ProfileSchema

  const [error] = await $try(() => window.platform.profiles.updateById(profileId, json))

  if (error) {
    toast.error(error instanceof Error ? error.message : 'Failed to save profile.')
    saving.value = false
    return
  }

  toast.success('Saved successfully!')

  await new Promise((resolve) => setTimeout(resolve, 800)) // simulate save delay

  saving.value = false
}

const onSubmit = handleSubmit(onSuccess)

onMounted(load)
</script>

<template>
  <form
    v-if="profile && !loading"
    class="w-full px-8 py-4"
    @submit="onSubmit"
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
          type="submit"
          :loading="saving"
        >
          <Check :size="16" /> Save
        </zd-btn>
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

    <div class="space-y-6">
      <ProfileFormApplication v-model:profile="profile" />
      <ProfileFormEnviroment />
      <ProfileFormRuntime />
    </div>
  </form>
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
