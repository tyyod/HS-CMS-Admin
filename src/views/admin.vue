<template>
  <div class="admin-container">
    <!-- 顶部导航栏 -->
    <header class="navbar">
      <div class="navbar-row">
        <div class="navbar-left">
          <span class="logo-icon">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="18" cy="18" r="16" fill="#4f46e5"/>
              <text x="10" y="26" font-size="18" font-family="Arial, sans-serif" fill="#fff" font-weight="bold">H</text>
            </svg>
          </span>
          <span class="navbar-title">三角猫CMS</span>
        </div>
        <div class="navbar-right">
          <!-- 主题切换按钮 -->
          <n-button
            circle
            quaternary
            class="theme-toggle"
            :title="themeMode === 'dark' ? '切换到浅色模式' : '切换到暗黑模式'"
            @click="toggleTheme"
          >
            <template #icon>
              <n-icon :size="20">
                <component :is="themeMode === 'dark' ? Sunny : Moon" />
              </n-icon>
            </template>
          </n-button>

          <!-- 用户信息 -->
          <n-dropdown
            v-if="userInfo.nickName"
            trigger="click"
            :options="userMenuOptions"
            class="user-dropdown"
            @select="handleUserMenu"
          >
            <div class="user-button">
              <n-avatar :size="32" round class="user-avatar">
                <Icon size="32" color="#4f46e5"><UserAvatarFilledAlt /></Icon>
              </n-avatar>
              <span class="user-info">{{ userInfo.nickName }}</span>
            </div>
          </n-dropdown>
        </div>
      </div>
    </header>

    <!-- 主体布局 -->
    <div class="main-layout">
      <!-- 侧边栏 -->
      <aside class="sidebar" :style="{ width: sidebarWidth }">
        <n-menu
          :value="activeMenu"
          :options="menuOptions"
          :collapsed="isCollapsed"
          :collapsed-width="60"
          :collapsed-icon-size="22"
          @update:value="handleMenuSelect"
        />
      </aside>

      <!-- 主内容区 -->
      <main class="main-content" :style="{ marginLeft: sidebarWidth }">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { NButton, NIcon, NAvatar, NDropdown, NMenu, useLoadingBar } from 'naive-ui';
import type { MenuOption, DropdownOption } from 'naive-ui';
import { Icon } from '@vicons/utils';
import { UserAvatarFilledAlt, Moon, Sunny, Dashboard, Document, Book, User, Settings, Category, Tag, Password, Image, Upload, Notification } from '@vicons/carbon';
import { ref, onMounted, onUnmounted, computed, h } from 'vue';
import { useRouter } from 'vue-router';
import { userProfile, logout } from '../api/user';
import { themeMode, toggleTheme } from '../utils/theme';

const route = useRoute();
const router = useRouter();
const userInfo = ref<{ nickName?: string }>({});
const loadingBar = useLoadingBar();

// 菜单配置
interface MenuItem {
  index: string;
  title: string;
  icon: any;
  children?: { index: string; title: string; icon: any }[];
}

const menuItems: MenuItem[] = [
  {
    index: '/admin/dashboard',
    title: 'Dashboard',
    icon: Dashboard
  },
  {
    index: 'article-group',
    title: '文章管理',
    icon: Document,
    children: [
      { index: '/admin/article', title: '文章列表', icon: Document },
      { index: '/admin/article-category', title: '文章分类', icon: Category },
      { index: '/admin/article-author', title: '文章作者', icon: User }
    ]
  },
  {
    index: '/admin/ebook',
    title: '电子书',
    icon: Book
  },
  {
    index: '/admin/tag',
    title: '标签管理',
    icon: Tag
  },
  {
    index: 'image-group',
    title: '图片管理',
    icon: Image,
    children: [
      { index: '/admin/image/watermark', title: '水印设置', icon: Image },
      { index: '/admin/image/upload', title: '图片上传', icon: Upload }
    ]
  },
  {
    index: '/admin/user',
    title: '用户',
    icon: User
  },
  {
    index: 'setting-group',
    title: '设置',
    icon: Settings,
    children: [
      { index: '/admin/setting/image-storage', title: '图片存储', icon: Settings },
      { index: '/admin/setting/api-keys', title: 'API Keys', icon: Password },
      { index: '/admin/setting-alert', title: '告警设置', icon: Notification }
    ]
  }
];

// 转为 Naive NMenu 的 options
const menuOptions = computed<MenuOption[]>(() =>
  menuItems.map((item) => ({
    label: item.title,
    key: item.index,
    icon: () => h(item.icon),
    children: item.children?.map((child) => ({
      label: child.title,
      key: child.index,
      icon: () => h(child.icon)
    }))
  }))
);

// 用户下拉菜单
const userMenuOptions: DropdownOption[] = [
  { label: '用户信息', key: 'profile' },
  { label: '修改密码', key: 'changePwd' },
  { label: '退出登录', key: 'logout' }
];

// 计算当前激活的菜单
const activeMenu = computed(() => route.path);

// 窄屏折叠
const isCollapsed = ref(false);
const sidebarWidth = computed(() => (isCollapsed.value ? '60px' : '220px'));
function updateCollapsed() {
  isCollapsed.value = window.innerWidth <= 768;
}

function handleMenuSelect(key: string) {
  if (typeof key === 'string' && key.startsWith('/')) {
    router.push(key);
  }
}

onMounted(async () => {
  updateCollapsed();
  window.addEventListener('resize', updateCollapsed);
  try {
    const res = await userProfile();
    userInfo.value = res.data || {};
  } catch (e) {
    // 未登录，跳转到登录页，并带上当前路径，方便登录后跳回来
    router.replace({ path: '/login', query: { redirect: route.fullPath } });
  }
});

onUnmounted(() => {
  window.removeEventListener('resize', updateCollapsed);
});

function handleUserMenu(command: string) {
  if (command === 'logout') {
    loadingBar.start();
    logout()
      .catch(() => {})
      .finally(() => {
        loadingBar.finish();
        router.replace({ path: '/login', query: { redirect: route.fullPath } });
      });
  } else if (command === 'profile') {
    // TODO: 用户信息弹窗或跳转
  } else if (command === 'changePwd') {
    // TODO: 修改密码弹窗或跳转
  }
}
</script>

<style scoped>
/* 全局样式变量 */
:root {
  --bg-primary: #ffffff;
  --bg-secondary: #f5f6fa;
  --bg-gradient: linear-gradient(120deg, #e0e7ff 0%, #f5f6fa 100%);
  --text-primary: #333333;
  --text-secondary: #666666;
  --border-color: #e0e0e0;
  --shadow: rgba(60,60,120,0.07);
}

/* 暗黑模式样式 */
html.dark {
  --bg-primary: #2d2d2d;
  --bg-secondary: #2d2d2d;
  --bg-gradient: linear-gradient(120deg, #1a1a1a 0%, #2d2d2d 100%);
  --text-primary: #ffffff;
  --text-secondary: #393333;
  --border-color: #404040;
  --shadow: rgba(0,0,0,0.3);
}

.admin-container {
  width: 100%;
  height: 100vh;
  background: var(--bg-gradient);
  color: var(--text-primary);
  transition: background 0.3s ease, color 0.3s ease;
}

.navbar {
  background: var(--bg-primary);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03), 0 2px 6px rgba(0, 0, 0, 0.03);
  transition: background 0.3s ease, box-shadow 0.3s ease;
  border-bottom: 1px solid var(--border-color);
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  height: 60px;
}

.navbar-row {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.navbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.navbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: flex-end;
}

.navbar-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--app-primary);
  letter-spacing: 2px;
  font-family: 'Inter', 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
}

.logo-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.theme-toggle {
  margin-right: 8px;
}

.user-dropdown {
  margin-left: 8px;
}

.user-button {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--app-primary);
  padding: 4px 12px;
  border-radius: 6px;
  transition: background-color 0.2s;
  cursor: pointer;
}

.user-button:hover {
  background-color: var(--bg-secondary);
}

.user-info {
  font-size: 14px;
  color: var(--app-primary);
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.main-layout {
  height: calc(100vh - 60px);
  margin-top: 60px;
}

.sidebar {
  background: var(--bg-primary);
  box-shadow: 2px 0 12px var(--shadow);
  transition: background 0.3s ease, box-shadow 0.3s ease, width 0.3s ease;
  border-right: 1px solid var(--app-border);
  height: calc(100vh - 60px);
  overflow-y: auto;
  overflow-x: hidden;
  position: fixed;
  top: 60px;
  left: 0;
  z-index: 999;
  padding: 8px 0;
}

.sidebar::-webkit-scrollbar {
  width: 6px;
}

.sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.sidebar::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.main-content {
  background: transparent;
  padding: 0 !important;
  color: var(--text-primary);
  transition: color 0.3s ease, margin-left 0.3s ease;
}

html.dark .navbar {
  background: #2d2d2d !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
  box-shadow: 0 2px 4px rgba(255, 255, 255, 0.03), 0 4px 16px rgba(255, 255, 255, 0.02) !important;
}

html.dark .sidebar::-webkit-scrollbar-thumb {
  background: #606060 !important;
}

html.dark .sidebar::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}

@media (max-width: 768px) {
  .navbar-title {
    display: none;
  }
  .user-info {
    display: none;
  }
}
</style>
