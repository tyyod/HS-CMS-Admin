import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import Admin from '../views/admin.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/login/Login.vue')
  },
  {
    path: '/',
    redirect: '/admin/dashboard'
  },
  {
    // 文章编辑页面 - 独立页面，不显示菜单
    path: '/article/edit/:id?',
    name: 'ArticleEdit',
    component: () => import('../views/article/articleEdit.vue')
  },
  {
    path: '/admin',
    component: Admin,
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: { template: '<div class="welcome">欢迎来到后台管理系统<br>这里是Dashboard首页。</div>' }
      },
      {
        path: 'article',
        name: 'Article',
        component: () => import('../views/article/articleList.vue')
      },
      {
        path: 'article-category',
        name: 'ArticleCategory',
        component: () => import('../views/article/articleCategory.vue')
      },
      {
        path: 'article-author',
        name: 'ArticleAuthor',
        component: () => import('../views/article/articleAuthor.vue')
      },
      {
        path: 'tag',
        name: 'Tag',
        component: () => import('../views/tag/tagList.vue')
      },
      {
        path: 'ebook',
        name: 'Ebook',
        component: { template: '<div class="welcome">电子书管理<br>这里可以管理电子书。</div>' }
      },
      {
        path: 'user',
        name: 'User',
        component: { template: '<div class="welcome">用户管理<br>这里可以管理用户信息。</div>' }
      },
      {
        path: 'image',
        redirect: '/admin/image/watermark'
      },
      {
        path: 'image/watermark',
        name: 'ImageWatermark',
        component: () => import('../views/image/watermark.vue')
      },
      {
        path: 'image/upload',
        name: 'ImageUpload',
        component: () => import('../views/image/upload.vue')
      },
      {
        path: 'setting',
        redirect: '/admin/setting/image-storage'
      },
      {
        path: 'setting/image-storage',
        name: 'SettingImageStorage',
        component: () => import('../views/setting/setting.vue')
      },
      {
        path: 'setting/api-keys',
        name: 'SettingApiKeys',
        component: () => import('../views/setting/apiKeys.vue')
      },
      {
        path: 'setting-alert',
        name: 'AlertSetting',
        component: () => import('../views/setting/alertSetting.vue')
      }
    ]
  },
  // 其他路由可在此处继续添加
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router; 