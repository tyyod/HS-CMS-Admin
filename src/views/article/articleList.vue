<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold mb-2">文章管理</h2>
      <p class="text-sm">管理网站文章内容，支持发布、编辑、删除等操作</p>
    </div>

    <!-- 搜索和操作区域 -->
    <div class="mb-5 p-4 rounded-lg shadow-sm border flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4" style="border-color: var(--app-border);">
      <div class="flex flex-col sm:flex-row gap-3">
        <n-input
          v-model:value="searchForm.keyword"
          placeholder="搜索文章标题或内容"
          clearable
          @input="handleSearch"
          @clear="handleSearch"
          class="w-full sm:w-80"
        >
          <template #prefix>
            <n-icon><Search /></n-icon>
          </template>
        </n-input>

        <n-select
          v-model:value="searchForm.status"
          :options="[{ label: '全部', value: '' }, { label: '已发布', value: 'published' }, { label: '草稿', value: 'draft' }, { label: '已下线', value: 'offline' }]"
          placeholder="文章状态"
          clearable
          @update:value="handleSearch"
          class="w-full sm:w-32"
        />

        <n-select
          v-model:value="searchForm.category"
          :options="[{ label: '全部', value: '' }, { label: '技术文章', value: 'tech' }, { label: '产品动态', value: 'product' }, { label: '公司新闻', value: 'news' }]"
          placeholder="文章分类"
          clearable
          @update:value="handleSearch"
          class="w-full sm:w-32"
        />
      </div>

      <div class="flex gap-2">
        <n-button type="primary" @click="handleAdd">
          <template #icon>
            <n-icon><Plus /></n-icon>
          </template>
          新增文章
        </n-button>
        <n-button @click="handleRefresh">
          <template #icon>
            <n-icon><Refresh /></n-icon>
          </template>
          刷新
        </n-button>
      </div>
    </div>

    <!-- 文章列表 -->
    <div class="rounded-lg shadow-sm border overflow-hidden" style="border-color: var(--app-border);">
      <n-data-table
        :columns="columns"
        :data="articleList"
        :loading="loading"
        :row-key="(r: Article) => r.id"
        :pagination="false"
        :bordered="true"
        :striped="true"
        :checked-row-keys="checkedRowKeys"
        @update:checked-row-keys="handleCheckedRowKeysChange"
        style="width: 100%"
      />

      <!-- 分页 -->
      <div class="flex justify-center p-4 border-t" style="border-color: var(--app-border);">
        <n-pagination
          :page="pagination.currentPage"
          :page-size="pagination.pageSize"
          :item-count="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          show-size-picker
          show-quick-jumper
          @update:page="handleCurrentChange"
          @update:page-size="handleSizeChange"
        />
      </div>
    </div>

    <!-- 批量操作 -->
    <div v-if="selectedArticles.length > 0" class="fixed bottom-5 left-1/2 transform -translate-x-1/2 flex items-center gap-3 px-5 py-3 text-white rounded-lg shadow-lg z-50">
      <span class="text-sm">已选择 {{ selectedArticles.length }} 篇文章</span>
      <n-button type="error" size="small" @click="handleBatchDelete">
        <template #icon>
          <n-icon><Delete /></n-icon>
        </template>
        批量删除
      </n-button>
      <n-button type="success" size="small" @click="handleBatchPublish">
        <template #icon>
          <n-icon><Check /></n-icon>
        </template>
        批量发布
      </n-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, h } from 'vue'
import { useRouter } from 'vue-router'
import {
  NButton,
  NInput,
  NSelect,
  NDataTable,
  NPagination,
  NTag,
  NIcon,
  useMessage,
  useDialog
} from 'naive-ui'
import type { DataTableColumns, DataTableRowKey } from 'naive-ui'
import {
  Search,
  Plus,
  Refresh,
  View,
  Edit,
  Delete,
  Check,
  Hide
} from '@element-plus/icons-vue'

// 接口定义
interface Article {
  id: number
  title: string
  content: string
  category: string
  author: string
  status: string
  viewCount: number
  publishTime: string
  isTop: boolean
  isHot: boolean
}

interface SearchForm {
  keyword: string
  status: string
  category: string
}

interface Pagination {
  currentPage: number
  pageSize: number
  total: number
}

type TagType = 'default' | 'primary' | 'info' | 'success' | 'warning' | 'error'

// 路由
const router = useRouter()

// 消息与弹窗
const message = useMessage()
const dialog = useDialog()

// 响应式数据
const loading = ref(false)
const articleList = ref<Article[]>([])
const checkedRowKeys = ref<DataTableRowKey[]>([])

const searchForm = reactive<SearchForm>({
  keyword: '',
  status: '',
  category: ''
})

const pagination = reactive<Pagination>({
  currentPage: 1,
  pageSize: 20,
  total: 0
})

// 计算属性
const selectedArticles = computed(() =>
  articleList.value.filter((item) => checkedRowKeys.value.includes(item.id))
)

const getCategoryType = (category: string): TagType => {
  const typeMap: Record<string, TagType> = {
    tech: 'info',
    product: 'success',
    news: 'info'
  }
  return typeMap[category] || 'default'
}

const getCategoryName = (category: string) => {
  const nameMap: Record<string, string> = {
    tech: '技术文章',
    product: '产品动态',
    news: '公司新闻'
  }
  return nameMap[category] || category
}

const getStatusType = (status: string): TagType => {
  const typeMap: Record<string, TagType> = {
    published: 'success',
    draft: 'warning',
    offline: 'error'
  }
  return typeMap[status] || 'default'
}

const getStatusName = (status: string) => {
  const nameMap: Record<string, string> = {
    published: '已发布',
    draft: '草稿',
    offline: '已下线'
  }
  return nameMap[status] || status
}

// 方法
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

const loadArticleList = async () => {
  loading.value = true
  try {
    // 模拟API调用
    await new Promise(resolve => setTimeout(resolve, 1000))

    // 模拟数据
    const mockData: Article[] = [
      {
        id: 1,
        title: 'Vue 3 组合式API最佳实践',
        content: '详细介绍Vue 3组合式API的使用方法和最佳实践...',
        category: 'tech',
        author: '张三',
        status: 'published',
        viewCount: 1250,
        publishTime: '2024-01-15 10:30:00',
        isTop: true,
        isHot: true
      },
      {
        id: 2,
        title: '产品更新：新增用户权限管理功能',
        content: '本次更新新增了用户权限管理功能，支持细粒度权限控制...',
        category: 'product',
        author: '李四',
        status: 'published',
        viewCount: 890,
        publishTime: '2024-01-14 14:20:00',
        isTop: false,
        isHot: false
      },
      {
        id: 3,
        title: '公司获得ISO27001信息安全认证',
        content: '经过严格的审核流程，公司成功获得ISO27001信息安全认证...',
        category: 'news',
        author: '王五',
        status: 'draft',
        viewCount: 0,
        publishTime: '',
        isTop: false,
        isHot: false
      }
    ]

    articleList.value = mockData
    pagination.total = mockData.length
    checkedRowKeys.value = []
  } catch (error) {
    message.error('加载文章列表失败')
    console.error('加载文章列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.currentPage = 1
  loadArticleList()
}

const handleRefresh = () => {
  loadArticleList()
}

const handleAdd = () => {
  // 在新标签页打开新增文章页面
  const url = router.resolve('/article/edit').href
  window.open(url, '_blank')
}

const handleView = (row: Article) => {
  message.info(`查看文章: ${row.title}`)
  // TODO: 路由跳转到文章详情页面
}

const handleEdit = (row: Article) => {
  // 在新标签页打开文章编辑页面
  const url = router.resolve(`/article/edit/${row.id}`).href
  window.open(url, '_blank')
}

const handleDelete = (row: Article) => {
  dialog.warning({
    title: '删除确认',
    content: `确定要删除文章"${row.title}"吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      // TODO: 调用删除API
      message.success('删除成功')
      loadArticleList()
    }
  })
}

const handleHide = (row: Article) => {
  dialog.warning({
    title: '隐藏确认',
    content: `确定要隐藏文章"${row.title}"吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      // TODO: 调用隐藏API
      message.success('隐藏成功')
      loadArticleList()
    }
  })
}

const handleCheckedRowKeysChange = (keys: DataTableRowKey[]) => {
  checkedRowKeys.value = keys
}

const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  loadArticleList()
}

const handleCurrentChange = (page: number) => {
  pagination.currentPage = page
  loadArticleList()
}

const handleBatchDelete = () => {
  dialog.warning({
    title: '批量删除确认',
    content: `确定要删除选中的 ${selectedArticles.value.length} 篇文章吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      // TODO: 调用批量删除API
      message.success('批量删除成功')
      checkedRowKeys.value = []
      loadArticleList()
    }
  })
}

const handleBatchPublish = () => {
  dialog.warning({
    title: '批量发布确认',
    content: `确定要发布选中的 ${selectedArticles.value.length} 篇文章吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      // TODO: 调用批量发布API
      message.success('批量发布成功')
      checkedRowKeys.value = []
      loadArticleList()
    }
  })
}

// 表格列
const columns = computed<DataTableColumns<Article>>(() => [
  { type: 'selection' },
  { title: 'ID', key: 'id', width: 80 },
  {
    title: '文章标题',
    key: 'title',
    minWidth: 200,
    render(row) {
      return h('div', { class: 'flex flex-col gap-1' }, [
        h('span', { class: 'font-medium' }, row.title),
        h('div', { class: 'flex gap-1' }, [
          row.isTop
            ? h(NTag, { type: 'warning', size: 'small' }, { default: () => '置顶' })
            : null,
          row.isHot
            ? h(NTag, { type: 'error', size: 'small' }, { default: () => '热门' })
            : null
        ])
      ])
    }
  },
  {
    title: '分类',
    key: 'category',
    width: 120,
    render(row) {
      return h(
        NTag,
        { type: getCategoryType(row.category) },
        { default: () => getCategoryName(row.category) }
      )
    }
  },
  { title: '作者', key: 'author', width: 100 },
  {
    title: '状态',
    key: 'status',
    width: 100,
    render(row) {
      return h(
        NTag,
        { type: getStatusType(row.status) },
        { default: () => getStatusName(row.status) }
      )
    }
  },
  { title: '浏览量', key: 'viewCount', width: 100 },
  {
    title: '发布时间',
    key: 'publishTime',
    width: 160,
    render: (row) => formatDate(row.publishTime)
  },
  {
    title: '操作',
    key: 'actions',
    width: 240,
    fixed: 'right',
    align: 'center',
    render(row) {
      return h('div', { class: 'flex flex-wrap justify-center gap-1' }, [
        h(
          NButton,
          {
            type: 'primary',
            size: 'small',
            onClick: () => handleView(row)
          },
          {
            icon: () => h(NIcon, null, { default: () => h(View) }),
            default: () => '查看'
          }
        ),
        h(
          NButton,
          {
            type: 'success',
            size: 'small',
            onClick: () => handleEdit(row)
          },
          {
            icon: () => h(NIcon, null, { default: () => h(Edit) }),
            default: () => '编辑'
          }
        ),
        h(
          NButton,
          {
            type: 'error',
            size: 'small',
            onClick: () => handleDelete(row)
          },
          {
            icon: () => h(NIcon, null, { default: () => h(Delete) }),
            default: () => '删除'
          }
        ),
        h(
          NButton,
          {
            type: 'info',
            size: 'small',
            onClick: () => handleHide(row)
          },
          {
            icon: () => h(NIcon, null, { default: () => h(Hide) }),
            default: () => '隐藏'
          }
        )
      ])
    }
  }
])

// 生命周期
onMounted(() => {
  loadArticleList()
})
</script>

<style scoped>
/* 使用Tailwind CSS，无需自定义样式 */
</style>
