<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download, HardDrive, Search } from '@lucide/vue'
import type { NodeReleaseSchema } from 'core/schemas/nodeRelease.ts'
import { $try } from 'core/utils/try.ts'
import PageHeader from '@/components/PageHeader.vue'
import PageSubtitle from '@/components/PageSubtitle.vue'
import PageTitle from '@/components/PageTitle.vue'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { toast } from 'vue-sonner'

const releases = ref<NodeReleaseSchema[]>([])
const loading = ref(false)
const activeVersion = ref<string | null>(null)
const search = ref('')
const ltsOnly = ref(true)
const page = ref(1)
const pageSize = 10

const filteredReleases = computed(() => {
  const query = search.value.trim().toLowerCase()

  return releases.value.filter(release => {
    const matchesSearch = !query || release.version.toLowerCase().includes(query)
    const matchesLts = !ltsOnly.value || Boolean(release.lts)

    return matchesSearch && matchesLts
  })
})
const pageCount = computed(() => Math.max(1, Math.ceil(filteredReleases.value.length / pageSize)))
const paginatedReleases = computed(() => {
  const start = (page.value - 1) * pageSize

  return filteredReleases.value.slice(start, start + pageSize)
})

async function loadReleases() {
  loading.value = true
  const [error, response] = await $try(() => window.platform.nodeReleases.list())
  loading.value = false

  if (error) {
    console.error(error)
    toast.error(error instanceof Error ? error.message : 'Failed to load Node.js releases.')
    return
  }

  releases.value = response
  page.value = 1
}

function updateSearch(value: string) {
  search.value = value
  page.value = 1
}

function updateLtsOnly(value: boolean | 'indeterminate') {
  ltsOnly.value = value === true
  page.value = 1
}

function previousPage() {
  page.value = Math.max(1, page.value - 1)
}

function nextPage() {
  page.value = Math.min(pageCount.value, page.value + 1)
}

async function download(version: string) {
  activeVersion.value = version

  const [error] = await $try(() => window.platform.nodeReleases.download(version))

  activeVersion.value = null

  if (error) {
    console.error(error)
    toast.error(error instanceof Error ? error.message : `Failed to download Node.js ${version}.`)
  }
}

onMounted(loadReleases)
</script>

<template>
  <div class="w-full px-8 py-4">
    <PageHeader>
      <div>
        <PageTitle>Node.js releases</PageTitle>
        <PageSubtitle>Browse compatible Node.js versions available online.</PageSubtitle>
      </div>
    </PageHeader>

    <div
      v-if="loading && releases.length === 0"
      class="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground"
    >
      Loading Node.js releases...
    </div>
    <div
      v-else-if="releases.length === 0"
      class="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground"
    >
      No compatible Node.js releases found.
    </div>
    <div
      v-else
      class="space-y-3"
    >
      <div class="relative">
        <Search
          :size="16"
          class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          v-model="search"
          class="pl-9"
          placeholder="Search Node.js versions..."
        />
      </div>
      <div class="flex items-center justify-between rounded-xl border px-4 py-3">
        <span class="text-sm font-medium">LTS releases only</span>
        <Switch
          v-model="ltsOnly"
          aria-label="Show LTS releases only"
        />
      </div>

      <div
        v-for="release in paginatedReleases"
        :key="release.version"
        class="flex items-center gap-4 rounded-xl border p-4"
      >
        <div class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <HardDrive :size="19" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <p class="text-sm font-semibold">
              {{ release.version }}
            </p>
            <span
              v-if="release.lts"
              class="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary"
            >
              LTS
            </span>
          </div>
          <p class="text-xs text-muted-foreground">
            Released {{ new Date(release.date).toLocaleDateString() }}
          </p>
        </div>
        <zd-btn
          variant="outline"
          :aria-label="`Download ${release.version}`"
          :loading="activeVersion === release.version"
          @click="download(release.version)"
        >
          <Download :size="16" />
          <span class="hidden sm:inline">Download</span>
        </zd-btn>
      </div>

      <div
        v-if="paginatedReleases.length === 0"
        class="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground"
      >
        No matching Node.js releases found.
      </div>

      <div
        v-if="pageCount > 1"
        class="flex items-center justify-between"
      >
        <span class="text-sm text-muted-foreground">
          Page {{ page }} of {{ pageCount }}
        </span>
        <div class="flex gap-2">
          <zd-btn
            variant="outline"
            :disabled="page === 1"
            @click="previousPage"
          >
            Previous
          </zd-btn>
          <zd-btn
            variant="outline"
            :disabled="page === pageCount"
            @click="nextPage"
          >
            Next
          </zd-btn>
        </div>
      </div>
    </div>
  </div>
</template>
