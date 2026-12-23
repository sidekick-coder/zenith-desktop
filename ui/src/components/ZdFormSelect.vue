<script setup lang="ts">
import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

defineProps<{
  name: string
  label: string
  options: Array<{ label: string; value: string }>
  hint?: string
  placeholder?: string
  disabled?: boolean
}>()
</script>

<template>
  <FormField
    v-slot="{ componentField }"
    :name
    :disabled
  >
    <FormItem>
      <FormLabel class="font-medium">
        {{ label }} model:{{ componentField.modelValue }}
      </FormLabel>
      <Select
        :model-value="componentField.modelValue"
        @update:model-value="componentField['onUpdate:modelValue']"
      >
        <SelectTrigger>
          <SelectValue :placeholder />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="option in options"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </SelectItem>
        </SelectContent>
      </Select>
      <FormDescription v-if="hint">
        {{ hint }}
      </FormDescription>
      <FormMessage />
    </FormItem>
  </FormField>
</template>
