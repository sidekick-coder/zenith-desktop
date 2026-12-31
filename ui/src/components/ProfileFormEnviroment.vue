<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Check, Plus, Trash2 } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ProfileSchema } from 'core/schemas/profile.ts'
import { $try } from 'core/utils/try.ts'
import { toast } from 'vue-sonner'

const props = defineProps<{ profile: ProfileSchema }>()
const emit = defineEmits<{ updated: [profile: ProfileSchema] }>()

const variables = ref<Array<{ key: string, value: string }>>([])
const saving = ref(false)

function loadVariables() {
  variables.value = Object.entries(props.profile.env ?? {}).map(([key, value]) => ({ key, value }))
}

function addVariable() {
  const current = variables.value
  let key = 'NEW_VARIABLE'
  let suffix = 2
  while (current.some(variable => variable.key === key)) key = `NEW_VARIABLE_${suffix++}`
  variables.value = [...current, { key, value: '' }]
}

function updateKey(index: number, key: string) {
  const variable = variables.value[index]

  if (variable) variables.value[index] = { ...variable, key }
}

function updateValue(index: number, value: string) {
  const variable = variables.value[index]

  if (variable) variables.value[index] = { ...variable, value }
}

function removeVariable(index: number) {
  variables.value = variables.value.filter((_, variableIndex) => variableIndex !== index)
}

async function onSubmit() {
  saving.value = true
  const env = Object.fromEntries(
    variables.value
      .filter(variable => variable.key)
      .map(variable => [variable.key, variable.value]),
  )
  const [error, response] = await $try(() => window.platform.profiles.updateById(props.profile.id, { env }))
  saving.value = false

  if (error) {
    toast.error(error instanceof Error ? error.message : 'Failed to save environment variables.')
    return
  }

  emit('updated', response)
  toast.success('Environment variables saved.')
}

onMounted(loadVariables)
</script>

<template>
  <form @submit.prevent="onSubmit">
    <Card>
      <CardHeader>
        <div class="flex items-start justify-between gap-4">
          <div>
            <CardTitle>Environment variables</CardTitle>
            <CardDescription>
              Configure variables passed to this application.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            type="button"
            @click="addVariable"
          >
            <Plus :size="14" /> Add variable
          </Button>
        </div>
      </CardHeader>
      <CardContent class="space-y-3">
        <div
          v-for="({ key, value }, index) in variables"
          :key="index"
          class="flex items-end gap-2"
        >
          <div class="min-w-0 flex-1 space-y-2">
            <Label :for="`env-key-${key}`">Key</Label>
            <Input
              :id="`env-key-${key}`"
              :model-value="key"
              placeholder="KEY"
              @change="updateKey(index, String($event.target.value))"
            />
          </div>
          <div class="min-w-0 flex-1 space-y-2">
            <Label :for="`env-value-${key}`">Value</Label>
            <Input
              :id="`env-value-${key}`"
              :model-value="value"
              placeholder="Value"
              @change="updateValue(index, String($event.target.value))"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            type="button"
            :aria-label="`Remove ${key || 'environment variable'}`"
            @click="removeVariable(index)"
          >
            <Trash2 :size="16" />
          </Button>
        </div>
        <p
          v-if="variables.length === 0"
          class="text-sm text-muted-foreground"
        >
          No environment variables added.
        </p>
      </CardContent>
      <CardFooter class="justify-end">
        <Button
          type="submit"
          :disabled="saving"
        >
          <Check :size="16" /> Save
        </Button>
      </CardFooter>
    </Card>
  </form>
</template>
