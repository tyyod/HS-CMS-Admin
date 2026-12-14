<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">API Keys 管理</h2>
      <p class="text-gray-600 dark:text-gray-400 text-sm">管理供爬虫/外部系统调用开放接口的 API Token，支持新增、改名、删除</p>
    </div>

    <!-- 搜索和操作区域 -->
    <div class="mb-5 p-4 rounded-lg shadow-sm border flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4" style="border-color: var(--app-border);">
      <div class="flex flex-col sm:flex-row gap-3">
        <n-input
          v-model:value="searchForm.name"
          placeholder="搜索名称"
          clearable
          @input="handleSearch"
          class="w-full sm:w-80"
        >
          <template #prefix>
            <n-icon><Search /></n-icon>
          </template>
        </n-input>
      </div>

      <div class="flex gap-2">
        <n-button type="primary" @click="handleAdd">
          <template #icon>
            <n-icon><Plus /></n-icon>
          </template>
          新增 API Key
        </n-button>
        <n-button @click="handleRefresh" :loading="loading">
          <template #icon>
            <n-icon><Refresh /></n-icon>
          </template>
          刷新
        </n-button>
      </div>
    </div>

    <!-- 列表 -->
    <div class="rounded-lg shadow-sm border overflow-hidden" style="border-color: var(--app-border);">
      <n-data-table
        :columns="columns"
        :data="tokenList"
        :loading="loading"
        :row-key="(r) => r.id"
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
          show-quick-jumper
          @update:page="handleCurrentChange"
          @update:page-size="handleSizeChange"
        />
      </div>
    </div>

    <!-- 新增 / 编辑弹窗 -->
    <n-modal
      v-model:show="formDialogVisible"
      preset="card"
      :title="isEdit ? '编辑 API Key' : '新增 API Key'"
      :mask-closable="false"
      :close-on-esc="false"
      :bordered="false"
      style="width: 480px; max-width: 92vw;"
    >
      <n-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        :label-width="80"
        @submit.prevent
      >
        <n-form-item label="名称" path="name">
          <n-input
            v-model:value="form.name"
            placeholder="请输入用途备注，如「掘金爬虫」"
            :maxlength="64"
            show-count
          />
        </n-form-item>
      </n-form>

      <div v-if="formError" class="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
        <div class="flex items-center">
          <n-icon class="text-red-500 mr-2"><Warning /></n-icon>
          <span class="text-red-700 text-sm">{{ formError }}</span>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer flex justify-end gap-2">
          <n-button @click="handleCancelForm">取消</n-button>
          <n-button type="primary" @click="handleSaveForm" :loading="formSaving">
            保存
          </n-button>
        </div>
      </template>
    </n-modal>

    <!-- 明文 Token 展示弹窗（仅创建成功后展示一次） -->
    <n-modal
      v-model:show="tokenDialogVisible"
      preset="card"
      title="API Key 创建成功"
      :mask-closable="false"
      :close-on-esc="false"
      :bordered="false"
      style="width: 560px; max-width: 92vw;"
    >
      <n-alert
        title="请立即复制并妥善保存，该密钥仅显示这一次，关闭后将无法再次查看。"
        type="warning"
        :bordered="false"
        :closable="false"
        show-icon
        class="mb-4"
      />
      <div class="flex items-center gap-2">
        <n-input :value="createdToken" readonly class="font-mono flex-1" />
        <n-button type="primary" @click="handleCopyToken">
          <template #icon>
            <n-icon><CopyDocument /></n-icon>
          </template>
          复制
        </n-button>
      </div>

      <template #footer>
        <div class="flex justify-end">
          <n-button type="primary" @click="tokenDialogVisible = false">我已保存</n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, h, onMounted } from 'vue'
import {
  NButton,
  NInput,
  NDataTable,
  NModal,
  NForm,
  NFormItem,
  NAlert,
  NPagination,
  NIcon,
  NTooltip,
  useMessage,
  useDialog
} from 'naive-ui'
import type { DataTableColumns, FormInst, FormRules } from 'naive-ui'
import { Search, Plus, Refresh, Warning, CopyDocument } from '@element-plus/icons-vue'
import {
  getApiTokenList,
  createApiToken,
  updateApiToken,
  deleteApiToken,
  type ApiToken
} from '../../api/apiKey'

// 与 longcat.chat/platform/api_keys 一致的图标（mtdicon 字体glyph 转 SVG）
const EDIT_ICON_PATH =
  'M874.667 128H597.333A32 32 0 1 0 597.333 192H874.667A32 32 0 1 0 874.667 128zM850.752 592.171L411.584 153.003A85.333 85.333 0 0 0 351.253 128H181.333A53.333 53.333 0 0 0 128 181.333V351.253A85.333 85.333 0 0 0 153.003 411.584L592.149 850.773A128 128 0 0 0 773.184 850.773L850.752 773.205A128 128 0 0 0 850.752 592.192zM563.52 731.605L198.251 366.336A21.332999999999995 21.332999999999995 0 0 1 192 351.253L192.021 192H351.253A21.332999999999995 21.332999999999995 0 0 1 364.203 196.395L366.336 198.251L728.213 560.128L563.52 731.605zM773.461 605.397L805.483 637.397A64 64 0 0 1 805.483 727.936L727.915 805.504A64 64 0 0 1 637.419 805.504L608.768 776.853L773.461 605.397z'
const DELETE_ICON_PATH =
  'M590.443 949.333A128 128 0 0 0 712.768 858.987L734.208 789.333H906.667A32 32 0 0 0 906.667 725.333H861.909L827.307 215.339A128 128 0 0 0 699.605 96H324.352A128 128 0 0 0 196.651 215.339L162.112 725.333H117.333A32 32 0 0 0 117.333 789.333H289.792L311.232 858.987A128 128 0 0 0 433.579 949.333H590.421zM356.757 789.333H667.243L651.605 840.149A64 64 0 0 1 590.443 885.333H433.579A64 64 0 0 1 372.395 840.149L356.757 789.333zM226.24 725.333L260.523 219.669A64 64 0 0 1 324.373 160H699.627A64 64 0 0 1 763.477 219.669L797.76 725.333H226.24zM426.667 597.333A32 32 0 0 0 458.667 565.333V352A32 32 0 0 0 394.667 352V565.333A32 32 0 0 0 426.667 597.333zM597.333 597.333A32 32 0 0 0 629.333 565.333V352A32 32 0 0 0 565.333 352V565.333A32 32 0 0 0 597.333 597.333z'

// mtdicon 字形是字体坐标系（y 轴向上），直接放进 SVG（y 轴向下）会上下颠倒，
// 需按字体 em 高 1024 做垂直翻转；不能用 rotate(180)，否则会左右镜像。
const renderIcon = (d: string) =>
  h('svg', { width: 16, height: 16, viewBox: '0 0 1024 1024', fill: 'currentColor' }, [
    h('g', { transform: 'translate(0,1024) scale(1,-1)' }, [h('path', { d })])
  ])

interface SearchForm {
  name: string
}

interface Pagination {
  currentPage: number
  pageSize: number
  total: number
}

const message = useMessage()
const dialog = useDialog()

const loading = ref(false)
const tokenList = ref<ApiToken[]>([])

const searchForm = reactive<SearchForm>({
  name: ''
})

const pagination = reactive<Pagination>({
  currentPage: 1,
  pageSize: 20,
  total: 0
})

// 新增/编辑弹窗
const formDialogVisible = ref(false)
const formSaving = ref(false)
const formError = ref('')
const formRef = ref<FormInst | null>(null)
const isEdit = ref(false)
const editingId = ref<number | null>(null)

const form = reactive({ name: '' })

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入名称', trigger: 'blur' },
    { min: 1, max: 64, message: '名称长度在1到64个字符', trigger: 'blur' }
  ]
}

// 明文 token 展示
const tokenDialogVisible = ref(false)
const createdToken = ref('')

const formatDate = (dateString: string | null) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleString('zh-CN')
}

const loadTokenList = async () => {
  loading.value = true
  try {
    const response = await getApiTokenList({
      page: pagination.currentPage,
      page_size: pagination.pageSize,
      name: searchForm.name || undefined
    })
    tokenList.value = response.data.list ?? []
    pagination.total = response.data.total ?? 0
  } catch (error) {
    message.error('加载 API Key 列表失败')
    console.error('加载 API Key 列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.currentPage = 1
  loadTokenList()
}

const handleRefresh = () => {
  loadTokenList()
}

const handleAdd = () => {
  isEdit.value = false
  editingId.value = null
  form.name = ''
  formError.value = ''
  formDialogVisible.value = true
}

const handleEdit = (row: ApiToken) => {
  isEdit.value = true
  editingId.value = row.id
  form.name = row.name
  formError.value = ''
  formDialogVisible.value = true
}

const handleSaveForm = async () => {
  formError.value = ''
  try {
    await formRef.value?.validate()
  } catch {
    // 表单校验失败，保留弹窗
    return
  }

  formSaving.value = true
  try {
    if (isEdit.value && editingId.value !== null) {
      await updateApiToken(editingId.value, { name: form.name })
      message.success('修改成功')
    } else {
      const res = await createApiToken({ name: form.name })
      message.success('创建成功')
      createdToken.value = res.data.token
      tokenDialogVisible.value = true
    }

    formDialogVisible.value = false
    loadTokenList()
  } catch (error: any) {
    if (error?.data?.msg) {
      formError.value = error.data.msg
    } else if (error?.message) {
      formError.value = error.message
    } else {
      formError.value = '保存失败，请重试'
    }
    console.error('保存 API Key 失败:', error)
  } finally {
    formSaving.value = false
  }
}

const handleCancelForm = () => {
  formDialogVisible.value = false
  formError.value = ''
}

const handleCopyToken = async () => {
  try {
    await navigator.clipboard.writeText(createdToken.value)
    message.success('已复制到剪贴板')
  } catch (error) {
    message.error('复制失败，请手动选择复制')
    console.error('复制失败:', error)
  }
}

const handleDelete = (row: ApiToken) => {
  dialog.warning({
    title: '删除确认',
    content: `确定要删除 API Key「${row.name}」吗？删除后使用该 Key 的调用将立即失效。`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteApiToken(row.id)
        message.success('删除成功')
        loadTokenList()
      } catch (error) {
        message.error('删除失败')
        console.error('删除失败:', error)
      }
    }
  })
}

const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  loadTokenList()
}

const handleCurrentChange = (page: number) => {
  pagination.currentPage = page
  loadTokenList()
}

// 表格列配置
const columns: DataTableColumns<ApiToken> = [
  {
    title: '名称',
    key: 'name',
    minWidth: 180,
    render: (row) => h('span', { class: 'font-medium' }, row.name)
  },
  {
    title: 'Key',
    key: 'token_hint',
    minWidth: 340,
    render: (row) => h('span', { class: 'font-mono text-sm' }, row.token_hint)
  },
  {
    title: '创建时间',
    key: 'created_at',
    minWidth: 140,
    render: (row) => formatDate(row.created_at)
  },
  {
    title: '最后使用时间',
    key: 'last_used_at',
    minWidth: 140,
    render: (row) =>
      row.last_used_at
        ? formatDate(row.last_used_at)
        : h('span', { class: 'text-gray-400' }, '未使用')
  },
  {
    title: '操作',
    key: 'actions',
    width: 140,
    align: 'left',
    fixed: 'right',
    render: (row) =>
      h('div', { class: 'operate-buttons' }, [
        h(
          NTooltip,
          { trigger: 'hover', placement: 'top' },
          {
            trigger: () =>
              h(
                'button',
                { type: 'button', class: 'icon-button', onClick: () => handleEdit(row) },
                [renderIcon(EDIT_ICON_PATH)]
              ),
            default: () => '编辑'
          }
        ),
        h(
          NTooltip,
          { trigger: 'hover', placement: 'top' },
          {
            trigger: () =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'icon-button delete-icon',
                  onClick: () => handleDelete(row)
                },
                [renderIcon(DELETE_ICON_PATH)]
              ),
            default: () => '删除'
          }
        )
      ])
  }
]

onMounted(() => {
  loadTokenList()
})
</script>

<style>
/* 操作区与图标按钮由 h() 渲染函数生成，拿不到 scoped 的 data-v 属性，
   因此这里不能用 <style scoped>，否则样式不会生效。 */
/* 操作区对齐 longcat.chat/platform/api_keys：按钮左对齐，间距 gap 4px + 相邻按钮 margin-left 10px = 14px */
.operate-buttons {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 4px;
}

/* 图标按钮：尺寸/圆角对齐 longcat.chat/platform/api_keys */
.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--app-text-primary);
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.icon-button:hover {
  background-color: var(--app-fill-light);
}

/* longcat 的 mtd 组件库对相邻图标按钮有 10px 左边距，这里同样处理 */
.icon-button + .icon-button {
  margin-left: 10px;
}

.icon-button.delete-icon {
  color: #ff1f1f;
}
</style>
