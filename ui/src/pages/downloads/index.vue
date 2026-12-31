<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { Download, Package, Trash2, RefreshCw } from '@lucide/vue'
import type { ReleaseSchema } from 'core/schemas/release.ts'
import { $try } from 'core/utils/try.ts'
import PageHeader from '@/components/PageHeader.vue'
import PageSubtitle from '@/components/PageSubtitle.vue'
import PageTitle from '@/components/PageTitle.vue'
import { toast } from 'vue-sonner'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const releases = ref<ReleaseSchema[]>([])
const loading = ref(false)
const activeTag = ref<string | null>(null)
const downloadTag = ref<string | null>(null)
const downloadDialogOpen = ref(false)
const downloadLogs = ref<string[]>([])
let unsubscribeDownloadLogs: (() => void) | undefined

async function loadReleases() {
  loading.value = true

  const [error, response] = await $try(() => window.platform.releases.list())


  if (error) {
    loading.value = false
    console.error(error)
    toast.error(error instanceof Error ? error.message : 'Failed to load Zenith releases.')
    return
  }

  await new Promise((resolve) => setTimeout(resolve, 500)) // Simulate loading delay

  loading.value = false

  releases.value = response
}

async function download(tagName: string) {
  activeTag.value = tagName
  downloadTag.value = tagName
  downloadLogs.value = []
  downloadDialogOpen.value = true

  const [error] = await $try(() => window.platform.releases.download(tagName))

  activeTag.value = null

  if (error) {
    console.error(error)
    toast.error(error instanceof Error ? error.message : `Failed to download Zenith ${tagName}.`)
    return
  }

  await loadReleases()
}

function onDownloadLog(payload: unknown) {
  if (!payload || typeof payload !== 'object' || !('tagName' in payload) || !('message' in payload)) {
    return
  }

  const log = payload as { tagName: string, message: string }

  if (log.tagName === downloadTag.value) {
    downloadLogs.value.push(log.message)
  }
}

async function remove(tagName: string) {
  activeTag.value = tagName

  const [error] = await $try(() => window.platform.releases.remove(tagName))

  activeTag.value = null

  if (error) {
    console.error(error)
    toast.error(error instanceof Error ? error.message : `Failed to delete Zenith ${tagName}.`)
    return
  }

  await loadReleases()
}

function publishedAt(release: ReleaseSchema) {
  return release.publishedAt ? new Date(release.publishedAt).toLocaleDateString() : 'Local release'
}

onMounted(async () => {
  unsubscribeDownloadLogs = window.platform.emitter.on('releases:download', onDownloadLog)
  await loadReleases()
})

onUnmounted(() => {
  unsubscribeDownloadLogs?.()
})
</script>

<template>
  <div class="w-full px-8 py-4">
    <PageHeader>
      <div>
        <PageTitle>Zenith releases</PageTitle>
        <PageSubtitle>Download the Zenith server versions used by your profiles.</PageSubtitle>
      </div>

      <Button
        variant="outline"
        :loading="loading"
        @click="loadReleases"
      >
        <RefreshCw
          :class="{ 'animate-spin': loading }"
        />
      </Button>
    </PageHeader>

    <div
      v-if="loading && releases.length === 0"
      class="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground"
    >
      Loading Zenith releases...
    </div>

    <div
      v-else-if="releases.length === 0"
      class="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground"
    >
      No Zenith releases found.
    </div>

    <div
      v-else
      class="overflow-hidden rounded-xl border"
    >
      <div
        v-for="release in releases"
        :key="release.tagName"
        class="flex items-center gap-4 border-b p-4 last:border-b-0"
      >
        <div class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Package :size="19" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <p class="truncate text-sm font-semibold">
              {{ release.name }}
            </p>
            <span
              v-if="release.downloaded"
              class="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              Downloaded
            </span>
          </div>
          <p class="text-xs text-muted-foreground">
            {{ release.tagName }} · Published {{ publishedAt(release) }}
          </p>
        </div>

        <zd-btn
          v-if="!release.downloaded"
          variant="outline"
          :loading="activeTag === release.tagName"
          :aria-label="`Download ${release.tagName}`"
          @click="download(release.tagName)"
        >
          <Download :size="16" />
          <span class="hidden sm:inline">Download</span>
        </zd-btn>
        <zd-btn-alert
          v-else
          variant="destructive"
          size="icon"
          title="Delete Zenith release"
          :description="`Delete the downloaded Zenith release ${release.tagName}?`"
          :loading="activeTag === release.tagName"
          :handle="() => remove(release.tagName)"
        >
          <Trash2 :size="16" />
        </zd-btn-alert>
      </div>
    </div>

    <Dialog v-model:open="downloadDialogOpen">
      <DialogContent class="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Downloading Zenith</DialogTitle>
          <DialogDescription>
            {{ downloadTag }}
          </DialogDescription>
        </DialogHeader>

        <div class="max-h-80 overflow-y-auto rounded-lg bg-muted p-4 font-mono text-xs">
          <p
            v-for="(log, index) in downloadLogs"
            :key="`${index}-${log}`"
            class="whitespace-pre-wrap"
          >
            {{ log }}
          </p>
          <p v-if="downloadLogs.length === 0" class="text-muted-foreground">
            Waiting for download feedback...
          </p>
        </div>

        <DialogFooter>
          <DialogClose as-child>
            <Button variant="outline" :disabled="activeTag !== null">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
