<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold mb-2">用户管理</h2>
      <p class="text-sm" style="color: var(--app-text-secondary);">
        查看系统用户信息，支持按用户名、昵称、邮箱搜索
      </p>
    </div>

    <!-- 搜索和操作区域 -->
    <div
      class="mb-5 p-4 rounded-lg shadow-sm border flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4"
      style="border-color: var(--app-border);"
    >
      <div class="flex flex-col sm:flex-row gap-3">
        <n-input
          v-model:value="searchForm.keyword"
          placeholder="搜索用户名/昵称/邮箱"
          clearable
          @input="handleSearch"
          class="w-full sm:w-80"
        >
          <template #prefix>
            <n-icon><Search /></n-icon>
          </template>
        </n-input>

        <n-select
          v-model:value="searchForm.status"
          :options="statusOptions"
          placeholder="状态"
          clearable
          @update:value="handleSearch"
          class="w-full sm:w-32"
        />
      </div>

      <div class="flex gap-2">
        <n-button @click="handleRefresh" :loading="loading">
          <template #icon>
            <n-icon><Refresh /></n-icon>
          </template>
          刷新
        </n-button>
      </div>
    </div>

    <!-- 表格区域 -->
    <div class="rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <n-data-table
        :columns="columns"
        :data="tableData"
        :loading="loading"
        :row-key="(row: AdminUser) => row.id"
        :pagination="false"
        stripe
        style="width: 100%"
      />

      <!-- 分页 -->
      <div class="p-4 flex justify-between items-center">
        <div class="text-sm" style="color: var(--app-text-secondary);">
          共 {{ total }} 条记录
        </div>
        <n-pagination
          :page="pagination.page"
          :page-size="pagination.page_size"
          :item-count="total"
          :page-sizes="[10, 20, 50, 100]"
          show-size-picker
          show-quick-jumper
          @update:page="handleCurrentChange"
          @update:page-size="handleSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, h } from 'vue';
import {
  NButton,
  NInput,
  NSelect,
  NDataTable,
  NPagination,
  NTag,
  NIcon,
  useMessage
} from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { Search, Refresh } from '@element-plus/icons-vue';
import { getAdminUserList, type AdminUser, type AdminUserListParams } from '../../api/user';

const message = useMessage();

const loading = ref(false);
const tableData = ref<AdminUser[]>([]);
const total = ref(0);

// 搜索表单
const searchForm = reactive<Pick<AdminUserListParams, 'keyword' | 'status'>>({
  keyword: '',
  status: undefined
});

const statusOptions = [
  { label: '全部', value: '' as any },
  { label: '正常', value: 1 },
  { label: '禁用', value: 0 }
];

// 分页
const pagination = reactive({
  page: 1,
  page_size: 10
});

// 表格列
const columns: DataTableColumns<AdminUser> = [
  { title: 'ID', key: 'id', width: 80 },
  { title: '用户名', key: 'username', minWidth: 120 },
  {
    title: '昵称',
    key: 'nickName',
    minWidth: 120,
    render: (row) => row.nickName || '-'
  },
  {
    title: '邮箱',
    key: 'email',
    minWidth: 180,
    render: (row) => row.email || '-'
  },
  {
    title: '手机号',
    key: 'mobile',
    minWidth: 130,
    render: (row) => row.mobile || '-'
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    render: (row) =>
      h(
        NTag,
        { type: row.status === 1 ? 'success' : 'error' },
        { default: () => (row.status === 1 ? '正常' : '禁用') }
      )
  },
  {
    title: '创建时间',
    key: 'created_at',
    width: 180,
    render: (row) => row.created_at || '-'
  }
];

// 获取用户列表
const fetchUserList = async () => {
  try {
    loading.value = true;
    const res = await getAdminUserList({
      page: pagination.page,
      page_size: pagination.page_size,
      keyword: searchForm.keyword || undefined,
      status: searchForm.status
    });
    tableData.value = res.data.list ?? [];
    total.value = res.data.total ?? 0;
  } catch (error) {
    console.error('获取用户列表失败:', error);
    message.error('获取用户列表失败');
  } finally {
    loading.value = false;
  }
};

// 搜索处理
const handleSearch = () => {
  pagination.page = 1;
  fetchUserList();
};

// 刷新
const handleRefresh = () => {
  fetchUserList();
};

// 分页处理
const handleSizeChange = (size: number) => {
  pagination.page_size = size;
  pagination.page = 1;
  fetchUserList();
};

const handleCurrentChange = (page: number) => {
  pagination.page = page;
  fetchUserList();
};

onMounted(() => {
  fetchUserList();
});
</script>
