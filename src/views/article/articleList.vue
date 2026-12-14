<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold mb-2">文章管理</h2>
      <p class="text-sm">管理网站文章内容，支持编辑、删除等操作</p>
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
          :options="statusOptions"
          placeholder="文章状态"
          clearable
          @update:value="handleSearch"
          class="w-full sm:w-32"
        />

        <n-select
          v-model:value="searchForm.category"
          :options="categoryOptions"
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
import type { DataTableColumns } from 'naive-ui'
import {
  Search,
  Plus,
  Refresh,
  View,
  Edit,
  Delete
} from '@element-plus/icons-vue'
import {
  getArticleList,
  deleteArticle,
  getCategoryList,
  type Article
} from '../../api/article'

// 接口定义
interface SearchForm {
  keyword: string
  status: string
  category: number | ''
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

const searchForm = reactive<SearchForm>({
  keyword: '',
  status: '',
  category: ''
})

// 状态下拉选项（对齐后端 status：0草稿 1正常 2审核中 3审核失败 4限制访问 5禁止访问）
const statusOptions = [
  { label: '全部', value: '' },
  { label: '草稿', value: '0' },
  { label: '正常', value: '1' },
  { label: '审核中', value: '2' },
  { label: '审核失败', value: '3' },
  { label: '限制访问', value: '4' },
  { label: '禁止访问', value: '5' }
]

// 分类下拉选项（动态获取）
const categoryOptions = ref<{ label: string; value: number | '' }[]>([])

const pagination = reactive<Pagination>({
  currentPage: 1,
  pageSize: 20,
  total: 0
})

// 状态映射（对齐后端 status：0草稿 1正常 2审核中 3审核失败 4限制访问 5禁止访问）
const getStatusType = (status: number): TagType => {
  const typeMap: Record<number, TagType> = {
    0: 'warning',
    1: 'success',
    2: 'info',
    3: 'error',
    4: 'warning',
    5: 'error'
  }
  return typeMap[status] || 'default'
}

const getStatusName = (status: number) => {
  const nameMap: Record<number, string> = {
    0: '草稿',
    1: '正常',
    2: '审核中',
    3: '审核失败',
    4: '限制访问',
    5: '禁止访问'
  }
  return nameMap[status] || String(status)
}

// 方法
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

const loadArticleList = async () => {
  loading.value = true
  try {
    const response = await getArticleList({
      page: pagination.currentPage,
      page_size: pagination.pageSize,
      keyword: searchForm.keyword || undefined,
      category_id: searchForm.category || undefined,
      status: searchForm.status ? Number(searchForm.status) : undefined
    })

    articleList.value = response.data.list ?? []
    pagination.total = response.data.total ?? 0
  } catch (error) {
    message.error('加载文章列表失败')
    console.error('加载文章列表失败:', error)
  } finally {
    loading.value = false
  }
}

const loadCategories = async () => {
  try {
    const response = await getCategoryList({ page_size: 100 })
    categoryOptions.value = [
      { label: '全部', value: '' },
      ...(response.data.list ?? []).map(item => ({ label: item.name, value: item.id }))
    ]
  } catch (error) {
    console.error('加载文章分类失败:', error)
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
      try {
        await deleteArticle(row.id)
        message.success('删除成功')
        loadArticleList()
      } catch (error: any) {
        message.error(error?.data?.msg || '删除失败')
        console.error('删除文章失败:', error)
      }
    }
  })
}

const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  loadArticleList()
}

const handleCurrentChange = (page: number) => {
  pagination.currentPage = page
  loadArticleList()
}

// 表格列
const columns = computed<DataTableColumns<Article>>(() => [
  { title: 'ID', key: 'id', width: 120 },
  {
    title: '文章标题',
    key: 'title',
    minWidth: 200,
    render: (row) => h('span', { class: 'font-medium' }, row.title)
  },
  {
    title: '分类',
    key: 'category',
    width: 120,
    render: (row) => h(NTag, { type: 'info' }, { default: () => row.category?.name ?? '-' })
  },
  {
    title: '作者',
    key: 'author',
    width: 100,
    render: (row) => row.author?.name ?? '-'
  },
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
  { title: '浏览量', key: 'view_count', width: 100 },
  {
    title: '发布时间',
    key: 'published_at',
    width: 160,
    render: (row) => (row.published_at ? formatDate(row.published_at) : '-')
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
        )
      ])
    }
  }
])

// 生命周期
onMounted(() => {
  loadCategories()
  loadArticleList()
})
</script>

<style scoped>
/* 使用Tailwind CSS，无需自定义样式 */
</style>
