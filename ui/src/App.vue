<script setup lang="ts">
import 'vue-sonner/style.css'
import { Toaster } from '@/components/ui/sonner'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { Command, Download, LayoutGrid, Monitor, Package, Server, Settings } from '@lucide/vue'
import { onMounted } from 'vue'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

const route = useRoute()

onMounted(async () => {
  const settings = await window.platform.settings.getAll()
  document.documentElement.classList.toggle('dark', settings.darkMode)
})

const links = [
  {
    icon: LayoutGrid,
    label: 'Profiles',
    to: '/profiles',
  },
  {
    icon: Server,
    label: 'Servers',
    to: '/servers',
  },
  {
    icon: Download,
    label: 'Node.js',
    to: '/nodes',
  },
  {
    icon: Package,
    label: 'Zenith',
    to: '/downloads',
  },
  {
    icon: Monitor,
    label: 'Shortcuts',
    to: '/desktop-entries',
  },
  {
    icon: Settings,
    label: 'Settings',
    to: '/settings',
  },
]
</script>

<template>
  <SidebarProvider>
    <Sidebar variant="sidebar">
      <SidebarHeader>
        <div class="flex items-center gap-2.5 px-2 text-lg font-bold tracking-tight">
          <div class="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Command :size="17" />
          </div>
          zenith
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  v-for="link in links"
                  :key="link.label"
                  as-child
                  :is-active="route.path === link.to"
                  :tooltip="link.label"
                >
                  <RouterLink :to="link.to">
                    <component
                      :is="link.icon"
                      :size="18"
                    /><span>{{ link.label }}</span>
                  </RouterLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
    <SidebarInset>
      <header class="flex h-[70px] items-center border-b px-4">
        <div class="flex items-center gap-3">
          <SidebarTrigger />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbPage class="text-muted-foreground">
                  Workspace
                </BreadcrumbPage>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>
                  {{ route.name === 'settings' ? 'Settings' : route.name === 'nodes' ? 'Node.js' :
                    route.name === 'downloads' ? 'Zenith' :
                    route.name === 'desktop-entries' ? 'Desktop entries' :
                    route.name === 'servers' ? 'Servers' : route.name === 'profile' ? 'Edit profile' : 'Profiles' }}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </header>
      <main>
        <RouterView />
      </main>
    </SidebarInset>
  </SidebarProvider>
  <Toaster position="top-right" />
</template>
