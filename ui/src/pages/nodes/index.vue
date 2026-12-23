<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { HardDrive, Trash2 } from '@lucide/vue'
import { RouterLink } from 'vue-router'
import type { NodeSchema } from 'core/schemas/node.ts'
import { $try } from 'core/utils/try.ts'
import PageHeader from '@/components/PageHeader.vue'
import PageSubtitle from '@/components/PageSubtitle.vue'
import PageTitle from '@/components/PageTitle.vue'
import { toast } from 'vue-sonner'

const nodes = ref<NodeSchema[]>([])
const loading = ref(false)
const activeVersion = ref<string | null>(null)

async function loadNodes() {
  loading.value = true

  const [error, response] = await $try(() => window.platform.nodes.list())

  loading.value = false

  if (error) {
    console.error(error)
    toast.error(error instanceof Error ? error.message : 'Failed to load Node.js versions.')
    return
  }

  nodes.value = response
}

async function remove(version: string) {
  activeVersion.value = version

  const [error] = await $try(() => window.platform.nodes.remove(version))

  activeVersion.value = null

  if (error) {
    console.error(error)
    toast.error(error instanceof Error ? error.message : `Failed to delete Node.js ${version}.`)
    return
  }

  await loadNodes()
}

onMounted(loadNodes)
</script>

<template>
  <div class="w-full px-8 py-4">
    <PageHeader>
      <div>
        <PageTitle>Node.js versions</PageTitle>
        <PageSubtitle>Download the Node.js runtimes used by your profiles.</PageSubtitle>
      </div>
      <zd-btn
        variant="outline"
        as-child
      >
        <RouterLink to="/nodes/releases">
          Browse releases
        </RouterLink>
      </zd-btn>
    </PageHeader>

    <div
      v-if="loading && nodes.length === 0"
      class="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground"
    >
      Loading Node.js versions...
    </div>

    <div
      v-else-if="nodes.length === 0"
      class="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground"
    >
      No installed Node.js versions found.
    </div>

    <div
      v-else
      class="overflow-hidden rounded-xl border"
    >
      <div
        v-for="node in nodes"
        :key="node.version"
        class="flex items-center gap-4 border-b p-4 last:border-b-0"
      >
        <div class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <HardDrive :size="19" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-col">
            <p class="text-sm font-semibold">
              {{ node.version }}
            </p>
            <span
              class="text-xs text-muted-foreground"
            >
              {{ node.folder_path }}
            </span>
          </div>
        </div>

        <zd-btn-alert
          variant="destructive"
          size="icon"
          title="Delete Node.js version"
          :description="`Delete the downloaded Node.js ${node.version}?`"
          :loading="activeVersion === node.version"
          :handle="() => remove(node.version)"
        >
          <Trash2 :size="16" />
        </zd-btn-alert>
      </div>
    </div>
  </div>
</template>
