<script setup lang="ts">
import { ref, watch } from 'vue'
import * as v from 'valibot'
import { toTypedSchema } from '@vee-validate/valibot'
import { useForm } from 'vee-validate'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import ZdFormTextField from '@/components/ZdFormTextField.vue'
import ZdFormSelect from '@/components/ZdFormSelect.vue'
import { $try } from 'core/utils/try.ts'
import { toast } from 'vue-sonner'
import { Check } from '@lucide/vue'
import type { ProfileSchema } from 'core/schemas/profile.ts'

const profile = defineModel<ProfileSchema>('profile', { required: true })

const applicationSchema = v.object({
  id: v.string(),
  name: v.string(),
  description: v.optional(v.string()),
  directory: v.string(),
  data_directory: v.string(),
  icon_path: v.nullish(v.string()),
  open_strategy: v.optional(v.picklist(['window', 'browser', 'browser-app']), 'window'),
})

const { handleSubmit, setFieldValue, setValues } = useForm({
  validationSchema: toTypedSchema(applicationSchema),
})

const selectingIcon = ref(false)
const saving = ref(false)

watch(profile, (value) => setValues(value), { immediate: true })

async function selectIcon() {
  selectingIcon.value = true

  const [error, response] = await $try(() => window.platform.profiles.selectIcon(profile.value.id as string))

  selectingIcon.value = false

  if (error) {
    console.error(error)
    toast.error(error instanceof Error ? error.message : 'Failed to select profile icon.')
    return
  }

  if (response) {
    setFieldValue('icon_path', response.icon_path)
    profile.value = { ...profile.value, icon_path: response.icon_path }
  }
}

const onSubmit = handleSubmit(async (values) => {
  saving.value = true

  const [error, response] = await $try(() => window.platform.profiles.updateById(profile.value.id, values))

  saving.value = false

  if (error) {
    toast.error(error instanceof Error ? error.message : 'Failed to save application settings.')
    return
  }

  profile.value = response

  toast.success('Application settings saved.')
})
</script>

<template>
  <form @submit="onSubmit">
    <Card>
      <CardHeader>
        <CardTitle>Application</CardTitle>
        <CardDescription>
          General profile information, such as the profile's name and description.
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-5">
        <div class="grid gap-3">
          <div class="flex size-24 items-center justify-center overflow-hidden rounded-xl border bg-muted">
            <img
              v-if="profile?.icon_path"
              :src="`media://${profile?.icon_path}`"
              alt="Profile icon preview"
              class="size-full object-cover"
            >
            <span
              v-else
              class="text-xs text-muted-foreground"
            >
              No icon
            </span>
          </div>

          <zd-form-text-field
            name="icon_path"
            label="Icon"
            readonly
            placeholder="No icon"
          >
            <template #append>
              <zd-btn
                type="button"
                variant="outline"
                :loading="selectingIcon"
                @click="selectIcon"
              >
                Choose
              </zd-btn>
            </template>
          </zd-form-text-field>
        </div>

        <zd-form-text-field
          name="id"
          label="Profile ID"
          readonly
        />

        <zd-form-text-field
          name="directory"
          label="Directory"
          readonly
          hint="The directory where the profile's data is stored."
        />

        <zd-form-text-field
          name="name"
          label="Name"
        />

        <zd-form-text-field
          name="description"
          label="Description"
        />

        <zd-form-text-field
          name="data_directory"
          label="Data directory"
          hint="The directory where the zenith data is stored."
        />

        <ZdFormSelect
          name="open_strategy"
          label="Open strategy"
          placeholder="Select how the profile opens"
          :options="[
            { label: 'Window', value: 'window' },
            { label: 'Browser', value: 'browser' },
            { label: 'Browser app', value: 'browser-app' },
          ]"
        />
      </CardContent>
      <CardFooter class="justify-end">
        <zd-btn
          type="submit"
          :loading="saving"
        >
          <Check :size="16" /> Save
        </zd-btn>
      </CardFooter>
    </Card>
  </form>
</template>
