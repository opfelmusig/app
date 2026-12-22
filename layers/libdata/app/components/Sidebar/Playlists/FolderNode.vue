<template>
  <SidebarResourceMenu :resource="node.item">
    <SidebarItemIcon
      v-model="sidebarFolderOpen"
      :icon="sidebarFolderOpen ? 'lucide:folder-open' : 'lucide:folder'"
      :inset
    >
      {{ node.item.attributes.name }}
    </SidebarItemIcon>
  </SidebarResourceMenu>
  <Collapse :when="sidebarFolderOpen" class="transition-[height]">
    <div class="flex w-full flex-col gap-1">
      <SidebarItemIcon
        v-if="children.length === 0"
        :inset="nestedInset"
        icon="lucide:x"
        variant="disabled"
      >
        Empty folder
      </SidebarItemIcon>

      <template v-for="child in children" :key="child.item.id">
        <SidebarPlaylistsNode
          v-if="!('children' in child)"
          :node="child.item"
          :inset="nestedInset"
        />
        <SidebarPlaylistsFolderNode v-else :node="child" :inset="nestedInset" />
      </template>

      <SidebarItemIcon
        v-if="overflow"
        icon="lucide:ellipsis"
        :inset="nestedInset"
        :to="resourceLink(node.item)"
      >
        {{ overflow }} more
      </SidebarItemIcon>
    </div>
  </Collapse>
</template>

<script lang="ts" setup>
import { Collapse } from "vue-collapsed";

const props = defineProps<{
  node: AmLibraryTreePlaylistFolder;
  inset?: number;
}>();

const { sidebarFolders } = useSettingsStore();
const folderId = props.node.item.id;
const sidebarFolderOpen = ref(
  sidebarFolders.rememberOpen && sidebarFolders.openIds.includes(folderId),
);

watch([sidebarFolderOpen, () => sidebarFolders.rememberOpen], ([open, remember]) => {
  if (!remember) return;

  const ids = sidebarFolders.openIds;
  const index = ids.indexOf(folderId);
  if (open && index === -1) ids.push(folderId);
  if (!open && index !== -1) ids.splice(index, 1);
});

const nestedInset = computed(() => (props.inset ?? 0) + 1);

const children = computed(() => props.node.children.slice(0, 25));
const overflow = computed(() => Math.max(props.node.children.length - 25, 0));
</script>
