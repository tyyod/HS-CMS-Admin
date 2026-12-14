<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">文章分类管理</h2>
      <p class="text-gray-600 dark:text-gray-400 text-sm">管理文章分类，支持新增、编辑、删除等操作</p>
    </div>

    <!-- 搜索和操作区域 -->
    <div class="mb-5 p-4 rounded-lg shadow-sm border flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4" style="border-color: var(--app-border);">
      <div class="flex flex-col sm:flex-row gap-3">
        <n-input
          v-model:value="searchForm.keyword"
          placeholder="搜索分类名称"
          clearable
          @update:value="handleSearch"
          class="w-full sm:w-80"
        >
          <template #prefix>
            <n-icon><Search /></n-icon>
          </template>
        </n-input>

        <n-select
          v-model:value="searchForm.status"
          placeholder="分类状态"
          clearable
          :options="statusOptions"
          @update:value="handleSearch"
          class="w-full sm:w-32"
        />

      </div>

      <div class="flex gap-2">
        <n-button type="primary" @click="handleAdd">
          <template #icon><n-icon><Plus /></n-icon></template>
          新增分类
        </n-button>
        <n-button @click="handleRefresh" :loading="loading">
          <template #icon><n-icon><Refresh /></n-icon></template>
          刷新
        </n-button>
      </div>
    </div>

    <!-- 分类列表 -->
    <div class="rounded-lg shadow-sm border overflow-hidden" style="border-color: var(--app-border);">
      <n-data-table
        :columns="columns"
        :data="categoryList"
        :loading="loading"
        :row-key="rowKey"
        :pagination="false"
        :checked-row-keys="checkedRowKeys"
        :scroll-x="1000"
        :bordered="true"
        :striped="true"
        :row-props="rowProps"
        @update:checked-row-keys="handleCheckedRowKeysChange"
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
    <div v-if="selectedCategories.length > 0" class="fixed bottom-5 left-1/2 transform -translate-x-1/2 flex items-center gap-3 px-5 py-3 text-white rounded-lg shadow-lg z-50">
      <span class="text-sm">已选择 {{ selectedCategories.length }} 个分类</span>
      <n-button type="error" @click="handleBatchDelete" size="small">
        <template #icon><n-icon><Delete /></n-icon></template>
        批量删除
      </n-button>
      <n-button type="success" @click="handleBatchToggleStatus" size="small">
        <template #icon><n-icon><Check /></n-icon></template>
        批量启用
      </n-button>
    </div>

    <!-- 新增分类弹窗 -->
    <n-modal
      v-model:show="addDialogVisible"
      preset="card"
      title="新增分类"
      style="width: 500px; max-width: calc(100vw - 32px);"
      :mask-closable="false"
      :close-on-esc="false"
    >
      <n-form
        ref="addFormRef"
        :model="addForm"
        :rules="addFormRules"
        label-placement="left"
        label-width="80px"
        @submit.prevent
      >
        <n-form-item label="分类名称" path="name">
          <n-input
            v-model:value="addForm.name"
            placeholder="请输入分类名称"
            :maxlength="32"
            show-count
          />
        </n-form-item>
      </n-form>

      <!-- 错误信息显示 -->
      <div v-if="addFormError" class="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
        <div class="flex items-center">
          <n-icon class="text-red-500 mr-2"><Warning /></n-icon>
          <span class="text-red-700 text-sm">{{ addFormError }}</span>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-end gap-2">
          <n-button @click="handleCancelAdd">取消</n-button>
          <n-button type="primary" @click="handleSaveAdd" :loading="addFormSaving">
            保存
          </n-button>
        </div>
      </template>
    </n-modal>

    <!-- 编辑分类弹窗 -->
    <n-modal
      v-model:show="editDialogVisible"
      preset="card"
      title="编辑分类"
      style="width: 500px; max-width: calc(100vw - 32px);"
      :mask-closable="false"
      :close-on-esc="false"
    >
      <n-form
        ref="editFormRef"
        :model="editForm"
        :rules="editFormRules"
        label-placement="left"
        label-width="80px"
        @submit.prevent
      >
        <n-form-item label="分类名称" path="name">
          <n-input
            v-model:value="editForm.name"
            placeholder="请输入分类名称"
            :maxlength="32"
            show-count
          />
        </n-form-item>
      </n-form>

      <!-- 错误信息显示 -->
      <div v-if="editFormError" class="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
        <div class="flex items-center">
          <n-icon class="text-red-500 mr-2"><Warning /></n-icon>
          <span class="text-red-700 text-sm">{{ editFormError }}</span>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-end gap-2">
          <n-button @click="handleCancelEdit">取消</n-button>
          <n-button type="primary" @click="handleSaveEdit" :loading="editFormSaving">
            保存
          </n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { h, ref, reactive, computed, onMounted } from 'vue'
import {
  NButton,
  NInput,
  NSelect,
  NDataTable,
  NModal,
  NForm,
  NFormItem,
  NPagination,
  NTag,
  NIcon,
  useMessage,
  useDialog,
  useNotification
} from 'naive-ui'
import type { DataTableColumns, DataTableRowKey, FormInst, FormRules } from 'naive-ui'
import {
  Search,
  Plus,
  Refresh,
  Edit,
  Delete,
  Check,
  View,
  Hide,
  Warning
} from '@element-plus/icons-vue'
import {
  getCategoryList,
  createCategory,
  updateCategory,
  deleteCategory,
  batchDeleteCategories,
  batchUpdateCategoryStatus,
  updateCategorySort,
  type ArticleCategory,
  type CategoryListParams,
  type CreateCategoryParams,
  type UpdateCategoryParams
} from '../../api/article'

const message = useMessage()
const dialog = useDialog()
const notification = useNotification()

// 接口定义
interface SearchForm {
  keyword: string
  status: string
}

interface Pagination {
  currentPage: number
  pageSize: number
  total: number
}

// 响应式数据
const loading = ref(false)
const categoryList = ref<ArticleCategory[]>([])
const selectedCategories = ref<ArticleCategory[]>([])
const checkedRowKeys = ref<DataTableRowKey[]>([])

const searchForm = reactive<SearchForm>({
  keyword: '',
  status: ''
})

// 分类状态下拉选项
const statusOptions = [
  { label: '全部', value: '' },
  { label: '正常', value: '1' },
  { label: '禁用', value: '0' }
]

const pagination = reactive<Pagination>({
  currentPage: 1,
  pageSize: 20,
  total: 0
})

// 新增分类弹窗相关
const addDialogVisible = ref(false)
const addFormSaving = ref(false)
const addFormError = ref('')
const addFormRef = ref<FormInst | null>(null)

const addForm = reactive<CreateCategoryParams>({
  name: '',
  sort: 0,
  status: 1
})

const addFormRules: FormRules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { min: 1, max: 32, message: '分类名称长度在1到32个字符', trigger: 'blur' }
  ]
}

// 编辑分类弹窗相关
const editDialogVisible = ref(false)
const editFormSaving = ref(false)
const editFormError = ref('')
const editFormRef = ref<FormInst | null>(null)
const editingId = ref<number | null>(null)

const editForm = reactive<UpdateCategoryParams>({
  name: '',
  sort: 0,
  status: 1
})

const editFormRules: FormRules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { min: 1, max: 32, message: '分类名称长度在1到32个字符', trigger: 'blur' }
  ]
}

// 计算属性
const getStatusType = (status: number): 'success' | 'error' => {
  return status === 1 ? 'success' : 'error'
}

const getStatusName = (status: number) => {
  return status === 1 ? '正常' : '禁用'
}

// 方法
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

const loadCategoryList = async () => {
  loading.value = true
  try {
    const params: CategoryListParams = {
      page: pagination.currentPage,
      page_size: pagination.pageSize,
      name: searchForm.keyword || undefined,
      status: searchForm.status ? Number(searchForm.status) : undefined
    }

    const response = await getCategoryList(params)
    categoryList.value = response.data.list ?? []
    pagination.total = response.data.total ?? 0
  } catch (error) {
    message.error('加载分类列表失败')
    console.error('加载分类列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.currentPage = 1
  loadCategoryList()
}

const handleRefresh = () => {
  loadCategoryList()
}

const handleAdd = () => {
  // 重置表单
  addForm.name = ''
  addForm.sort = 0
  addForm.status = 1
  addFormError.value = ''

  // 打开弹窗
  addDialogVisible.value = true
}

const handleEdit = (row: ArticleCategory) => {
  editingId.value = row.id
  editForm.name = row.name
  editForm.sort = row.sort
  editForm.status = row.status
  editFormError.value = ''

  editDialogVisible.value = true
}

const handleToggleStatus = (row: ArticleCategory) => {
  const action = row.status === 1 ? '禁用' : '启用'
  dialog.info({
    title: `${action}确认`,
    content: `确定要${action}分类"${row.name}"吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const newStatus = row.status === 1 ? 0 : 1
        await updateCategory(row.id, {
          name: row.name,
          sort: row.sort,
          status: newStatus
        })

        message.success(`${action}成功`)
        loadCategoryList()
      } catch (error) {
        message.error(`${action}失败`)
        console.error(`${action}失败:`, error)
      }
    }
  })
}

const handleDelete = (row: ArticleCategory) => {
  dialog.warning({
    title: '删除确认',
    content: `确定要删除分类"${row.name}"吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteCategory(row.id)
        message.success('删除成功')
        loadCategoryList()
      } catch (error: any) {
        message.error(error?.data?.msg || '删除失败')
        console.error('删除失败:', error)
      }
    }
  })
}

const handleCheckedRowKeysChange = (keys: DataTableRowKey[]) => {
  checkedRowKeys.value = keys
  selectedCategories.value = categoryList.value.filter(item => keys.includes(item.id))
}

const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  loadCategoryList()
}

const handleCurrentChange = (page: number) => {
  pagination.currentPage = page
  loadCategoryList()
}

// 拖动排序（仅当前页内）
const dragIndex = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)
const dragSaving = ref(false)

const rowProps = (_row: ArticleCategory, index: number) => ({
  onDragover: (e: DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
    dragOverIndex.value = index
  },
  onDragleave: () => {
    if (dragOverIndex.value === index) dragOverIndex.value = null
  },
  onDrop: (e: DragEvent) => {
    e.preventDefault()
    handleDragDrop(index)
  },
  class: dragOverIndex.value === index ? 'category-row--dragover' : ''
})

const handleDragStart = (index: number, e: DragEvent) => {
  dragIndex.value = index
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(index))
  }
}

const handleDragEnd = () => {
  dragIndex.value = null
  dragOverIndex.value = null
}

const handleDragDrop = (targetIndex: number) => {
  const from = dragIndex.value
  dragIndex.value = null
  dragOverIndex.value = null
  if (from === null || from === targetIndex || dragSaving.value) return

  const list = categoryList.value.slice()
  const [moved] = list.splice(from, 1)
  list.splice(targetIndex, 0, moved)
  categoryList.value = list

  saveCategoryOrder(list)
}

const saveCategoryOrder = async (list: ArticleCategory[]) => {
  // 以当前页起始位置作为全局排序基准，避免与相邻页的排序值冲突
  const startSort = (pagination.currentPage - 1) * pagination.pageSize
  const items = list.map((item, index) => {
    item.sort = startSort + index
    return { id: item.id, sort: item.sort }
  })
  dragSaving.value = true
  try {
    await updateCategorySort(items)
  } catch (error) {
    message.error('排序保存失败')
    console.error('排序保存失败:', error)
    loadCategoryList()
  } finally {
    dragSaving.value = false
  }
}

const handleBatchDelete = () => {
  dialog.warning({
    title: '批量删除确认',
    content: `确定要删除选中的 ${selectedCategories.value.length} 个分类吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const ids = selectedCategories.value.map(item => item.id)
        await batchDeleteCategories(ids)
        message.success('批量删除成功')
        selectedCategories.value = []
        checkedRowKeys.value = []
        loadCategoryList()
      } catch (error: any) {
        message.error(error?.data?.msg || '批量删除失败')
        console.error('批量删除失败:', error)
      }
    }
  })
}

const handleBatchToggleStatus = () => {
  dialog.info({
    title: '批量启用确认',
    content: `确定要启用选中的 ${selectedCategories.value.length} 个分类吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const ids = selectedCategories.value.map(item => item.id)
        await batchUpdateCategoryStatus(ids, 1)
        message.success('批量启用成功')
        selectedCategories.value = []
        checkedRowKeys.value = []
        loadCategoryList()
      } catch (error) {
        message.error('批量启用失败')
        console.error('批量启用失败:', error)
      }
    }
  })
}

// 新增分类相关处理函数
const handleSaveAdd = async () => {
  try {
    // 清除之前的错误信息
    addFormError.value = ''

    // 表单验证
    await addFormRef.value?.validate()

    // 开始保存
    addFormSaving.value = true

    // 调用API创建分类
    await createCategory(addForm)

    // 保存成功 - 先关闭弹窗
    addDialogVisible.value = false

    // 显示成功通知
    notification.success({
      title: '创建成功',
      content: `分类"${addForm.name}"创建成功`,
      duration: 3000
    })

    // 刷新列表
    loadCategoryList()

  } catch (error: any) {
    // 处理错误
    if (error?.data?.msg) {
      addFormError.value = error.data.msg
    } else if (error?.message) {
      addFormError.value = error.message
    } else {
      addFormError.value = '保存失败，请重试'
    }
    console.error('创建分类失败:', error)
  } finally {
    addFormSaving.value = false
  }
}

const handleCancelAdd = () => {
  addDialogVisible.value = false
  addFormError.value = ''
}

// 编辑分类相关处理函数
const handleSaveEdit = async () => {
  if (editingId.value === null) return

  try {
    editFormError.value = ''

    await editFormRef.value?.validate()

    editFormSaving.value = true

    await updateCategory(editingId.value, {
      name: editForm.name,
      sort: editForm.sort,
      status: editForm.status
    })

    editDialogVisible.value = false

    notification.success({
      title: '更新成功',
      content: `分类"${editForm.name}"更新成功`,
      duration: 3000
    })

    loadCategoryList()
  } catch (error: any) {
    if (error?.data?.msg) {
      editFormError.value = error.data.msg
    } else if (error?.message) {
      editFormError.value = error.message
    } else {
      editFormError.value = '保存失败，请重试'
    }
    console.error('更新分类失败:', error)
  } finally {
    editFormSaving.value = false
  }
}

const handleCancelEdit = () => {
  editDialogVisible.value = false
  editFormError.value = ''
  editingId.value = null
}

// 表格列定义
const rowKey = (row: ArticleCategory) => row.id

const columns = computed<DataTableColumns<ArticleCategory>>(() => [
  { type: 'selection' },
  {
    title: '',
    key: 'drag',
    width: 50,
    align: 'center',
    render: (_row, index) =>
      h(
        'div',
        {
          class:
            'category-drag-handle inline-flex p-1 rounded cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:text-gray-500 dark:hover:text-gray-300 dark:hover:bg-gray-700',
          title: '拖动排序',
          draggable: true,
          onDragstart: (e: DragEvent) => handleDragStart(index, e),
          onDragend: handleDragEnd
        },
        [
          h('svg', { width: '16', height: '16', viewBox: '0 0 24 24', fill: 'currentColor' }, [
            h('circle', { cx: '9', cy: '6', r: '1.6' }),
            h('circle', { cx: '15', cy: '6', r: '1.6' }),
            h('circle', { cx: '9', cy: '12', r: '1.6' }),
            h('circle', { cx: '15', cy: '12', r: '1.6' }),
            h('circle', { cx: '9', cy: '18', r: '1.6' }),
            h('circle', { cx: '15', cy: '18', r: '1.6' })
          ])
        ]
      )
  },
  { title: '分类ID', key: 'id', width: 80 },
  {
    title: '分类名称',
    key: 'name',
    minWidth: 200,
    render: (row) => h('span', { class: 'font-medium' }, row.name)
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    align: 'center',
    render: (row) =>
      h(NTag, { type: getStatusType(row.status) }, { default: () => getStatusName(row.status) })
  },
  {
    title: '创建时间',
    key: 'created_at',
    width: 160,
    render: (row) => formatDate(row.created_at)
  },
  {
    title: '操作',
    key: 'actions',
    width: 280,
    fixed: 'right',
    align: 'center',
    render: (row) =>
      h('div', { class: 'flex flex-wrap justify-center gap-1' }, [
        h(
          NButton,
          { type: 'primary', size: 'small', onClick: () => handleEdit(row) },
          { icon: () => h(Edit), default: () => '编辑' }
        ),
        h(
          NButton,
          { type: 'success', size: 'small', onClick: () => handleToggleStatus(row) },
          {
            icon: () => h(row.status === 1 ? Hide : View),
            default: () => (row.status === 1 ? '禁用' : '启用')
          }
        ),
        h(
          NButton,
          { type: 'error', size: 'small', onClick: () => handleDelete(row) },
          { icon: () => h(Delete), default: () => '删除' }
        )
      ])
  }
])

// 生命周期
onMounted(() => {
  loadCategoryList()
})
</script>

<style scoped>
:deep(.category-row--dragover > td) {
  background-color: #f0f9eb !important;
}
</style>
