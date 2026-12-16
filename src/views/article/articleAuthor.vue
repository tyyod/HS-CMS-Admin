<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold mb-2">文章作者管理</h2>
      <p class="text-sm">管理文章作者，支持新增、编辑、删除等操作</p>
    </div>

    <!-- 搜索和操作区域 -->
    <div class="mb-5 p-4 rounded-lg shadow-sm border flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4" style="border-color: var(--app-border);">
      <div class="flex flex-col sm:flex-row gap-3">
        <n-input
          :value="searchForm.name"
          placeholder="搜索作者名称"
          clearable
          class="w-full sm:w-80"
          @update:value="handleNameSearch"
        >
          <template #prefix>
            <n-icon><Search /></n-icon>
          </template>
        </n-input>

        <n-select
          :value="searchForm.author_type"
          :options="[{ label: '全部', value: '' }, { label: '站内用户', value: 1 }, { label: '站外作者', value: 2 }]"
          placeholder="作者类型"
          clearable
          class="w-full sm:w-40"
          @update:value="handleTypeSearch"
        />

        <n-select
          :value="searchForm.status"
          :options="[{ label: '全部', value: '' }, { label: '正常', value: 1 }, { label: '禁用', value: 0 }]"
          placeholder="状态"
          clearable
          class="w-full sm:w-32"
          @update:value="handleStatusSearch"
        />
      </div>

      <div class="flex gap-2">
        <n-button type="primary" @click="handleAdd">
          <template #icon>
            <n-icon><Plus /></n-icon>
          </template>
          新增作者
        </n-button>
        <n-button :loading="loading" @click="handleRefresh">
          <template #icon>
            <n-icon><Refresh /></n-icon>
          </template>
          刷新
        </n-button>
      </div>
    </div>

    <!-- 作者列表 -->
    <div class="rounded-lg shadow-sm border overflow-hidden" style="border-color: var(--app-border);">
      <n-data-table
        :columns="columns"
        :data="authorList"
        :loading="loading"
        :row-key="(r) => r.id"
        :pagination="false"
        :bordered="true"
        striped
        :checked-row-keys="checkedRowKeys"
        @update:checked-row-keys="handleCheckedRowKeys"
      />

      <!-- 分页 -->
      <div class="flex justify-center p-4 border-t" style="border-color: var(--app-border);">
        <n-pagination
          :page="pagination.currentPage"
          :page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :item-count="pagination.total"
          show-size-picker
          show-quick-jumper
          @update:page="handleCurrentChange"
          @update:page-size="handleSizeChange"
        >
          <template #prefix="{ itemCount }">共 {{ itemCount }} 条</template>
        </n-pagination>
      </div>
    </div>

    <!-- 新增/编辑作者弹窗 -->
    <n-modal
      v-model:show="dialogVisible"
      preset="card"
      :title="isEdit ? '编辑作者' : '新增作者'"
      style="width: 600px"
      :mask-closable="false"
      :close-on-esc="false"
      @close="handleDialogClose"
    >
      <n-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-placement="left"
        label-width="100"
        @submit.prevent
      >
        <n-form-item label="作者名称" path="name">
          <n-input
            v-model:value="formData.name"
            placeholder="请输入作者名称"
            maxlength="50"
            show-count
          />
        </n-form-item>

        <n-form-item label="头像URL" path="avatar">
          <n-input-group>
            <n-input
              v-model:value="formData.avatar"
              placeholder="请输入头像URL（可选，https://...）"
              clearable
            />
            <n-button :disabled="!formData.avatar" @click="previewAvatar">预览</n-button>
          </n-input-group>
        </n-form-item>

        <n-form-item v-if="formData.avatar" label="头像预览">
          <n-avatar :src="formData.avatar" :size="80" round>
            <n-icon><User /></n-icon>
          </n-avatar>
        </n-form-item>

        <n-form-item label="作者类型" path="author_type">
          <n-radio-group v-model:value="formData.author_type">
            <n-radio :value="1">站内用户</n-radio>
            <n-radio :value="2">站外作者</n-radio>
          </n-radio-group>
        </n-form-item>

        <n-form-item
          v-if="formData.author_type === 1"
          label="用户ID"
          path="user_id"
        >
          <n-input-number
            v-model:value="formData.user_id"
            :min="1"
            placeholder="请输入站内用户ID"
            style="width: 100%"
          />
        </n-form-item>

        <n-form-item label="状态" path="status">
          <n-radio-group v-model:value="formData.status">
            <n-radio :value="1">正常</n-radio>
            <n-radio :value="0">禁用</n-radio>
          </n-radio-group>
        </n-form-item>
      </n-form>

      <!-- 错误信息显示 -->
      <div v-if="formError" class="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
        <div class="flex items-center">
          <n-icon class="text-red-500 mr-2"><Warning /></n-icon>
          <span class="text-red-700 text-sm">{{ formError }}</span>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <n-button @click="handleDialogClose">取消</n-button>
          <n-button type="primary" :loading="submitLoading" @click="handleSubmit">
            {{ isEdit ? '更新' : '创建' }}
          </n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, h, onMounted } from 'vue'
import {
  NButton,
  NInput,
  NInputGroup,
  NSelect,
  NInputNumber,
  NRadioGroup,
  NRadio,
  NDataTable,
  NModal,
  NForm,
  NFormItem,
  NPagination,
  NTag,
  NAvatar,
  NIcon,
  useMessage,
  useDialog,
  useNotification
} from 'naive-ui'
import type { DataTableColumns, FormInst, FormRules, FormItemRule } from 'naive-ui'
import {
  Search,
  Plus,
  Refresh,
  Edit,
  Delete,
  View,
  Hide,
  Warning,
  User
} from '@element-plus/icons-vue'
import {
  getAuthorList,
  createAuthor,
  updateAuthor,
  deleteAuthor,
  type Author,
  type AuthorListParams,
  type CreateAuthorParams,
  type UpdateAuthorParams
} from '../../api/author'

const message = useMessage()
const dialog = useDialog()
const notification = useNotification()

// 接口定义
interface SearchForm {
  name: string
  author_type: string | number | null
  status: string | number | null
}

interface Pagination {
  currentPage: number
  pageSize: number
  total: number
}

// 响应式数据
const loading = ref(false)
const submitLoading = ref(false)
const authorList = ref<Author[]>([])
const checkedRowKeys = ref<Array<string | number>>([])

const searchForm = reactive<SearchForm>({
  name: '',
  author_type: '',
  status: ''
})

const pagination = reactive<Pagination>({
  currentPage: 1,
  pageSize: 20,
  total: 0
})

// 对话框相关
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInst | null>(null)
const formError = ref('')

const formData = reactive<CreateAuthorParams & { id?: number }>({
  name: '',
  avatar: '',
  user_id: undefined,
  author_type: 1,
  status: 1
})

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入作者名称', trigger: 'blur' },
    { min: 1, max: 50, message: '作者名称长度在1到50个字符', trigger: 'blur' }
  ],
  avatar: [
    {
      trigger: 'blur',
      validator: (_rule: FormItemRule, value: unknown) => {
        const val = typeof value === 'string' ? value : ''
        if (val && val.trim() !== '') {
          // 如果填写了头像URL，则验证是否为有效的URL
          const urlPattern = /^https?:\/\/.+/
          if (!urlPattern.test(val)) {
            return new Error('请输入有效的URL地址（以http://或https://开头）')
          }
        }
        // 头像为空或合法时，验证通过
        return true
      }
    }
  ],
  author_type: [
    { required: true, type: 'number', message: '请选择作者类型', trigger: 'change' }
  ],
  status: [
    { required: true, type: 'number', message: '请选择状态', trigger: 'change' }
  ],
  user_id: [
    {
      trigger: ['blur', 'change'],
      validator: (_rule: FormItemRule, value: unknown) => {
        if (formData.author_type === 1 && !value) {
          return new Error('站内用户类型必须填写用户ID')
        }
        return true
      }
    }
  ]
}

// 计算属性
const getStatusType = (status: number) => {
  return status === 1 ? 'success' : 'error'
}

const getStatusName = (status: number) => {
  return status === 1 ? '正常' : '禁用'
}

// 方法
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

const loadAuthorList = async () => {
  loading.value = true
  try {
    const params: AuthorListParams = {
      page: pagination.currentPage,
      page_size: pagination.pageSize,
      name: searchForm.name || undefined,
      author_type: searchForm.author_type ? Number(searchForm.author_type) : undefined,
      status: searchForm.status ? Number(searchForm.status) : undefined
    }

    const response = await getAuthorList(params)
    authorList.value = response.data.list ?? []
    pagination.total = response.data.total ?? 0
  } catch (error) {
    message.error('加载作者列表失败')
    console.error('加载作者列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.currentPage = 1
  loadAuthorList()
}

const handleNameSearch = (value: string) => {
  searchForm.name = value
  handleSearch()
}

const handleTypeSearch = (value: string | number | null) => {
  searchForm.author_type = value
  handleSearch()
}

const handleStatusSearch = (value: string | number | null) => {
  searchForm.status = value
  handleSearch()
}

const handleRefresh = () => {
  loadAuthorList()
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row: Author) => {
  isEdit.value = true
  formData.id = row.id
  formData.name = row.name
  formData.avatar = row.avatar
  formData.user_id = row.user_id
  formData.author_type = row.author_type
  formData.status = row.status
  formError.value = ''
  dialogVisible.value = true
}

const handleToggleStatus = (row: Author) => {
  const action = row.status === 1 ? '禁用' : '启用'
  dialog.info({
    title: `${action}确认`,
    content: `确定要${action}作者"${row.name}"吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const newStatus = row.status === 1 ? 0 : 1
        await updateAuthor(row.id, {
          name: row.name,
          avatar: row.avatar,
          user_id: row.user_id,
          author_type: row.author_type,
          status: newStatus
        })

        message.success(`${action}成功`)
        loadAuthorList()
      } catch (error) {
        message.error(`${action}失败`)
        console.error(`${action}失败:`, error)
      }
    }
  })
}

const handleDelete = (row: Author) => {
  dialog.warning({
    title: '删除确认',
    content: `确定要删除作者"${row.name}"吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteAuthor(row.id)
        message.success('删除成功')
        loadAuthorList()
      } catch (error) {
        message.error('删除失败')
        console.error('删除失败:', error)
      }
    }
  })
}

const handleCheckedRowKeys = (keys: Array<string | number>) => {
  checkedRowKeys.value = keys
  // 可以在这里实现批量操作功能
  const selection = authorList.value.filter((author) => keys.includes(author.id))
  console.log('选中的作者:', selection)
}

const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  loadAuthorList()
}

const handleCurrentChange = (page: number) => {
  pagination.currentPage = page
  loadAuthorList()
}

const handleDialogClose = () => {
  dialogVisible.value = false
  resetForm()
}

const resetForm = () => {
  formData.id = undefined
  formData.name = ''
  formData.avatar = ''
  formData.user_id = undefined
  formData.author_type = 1
  formData.status = 1
  formError.value = ''
  formRef.value?.restoreValidation()
}

const previewAvatar = () => {
  if (formData.avatar) {
    // 头像预览已经在模板中实现了，这里可以添加额外的预览逻辑
    console.log('预览头像:', formData.avatar)
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return

  try {
    // 清除之前的错误信息
    formError.value = ''

    // 表单验证
    await formRef.value.validate()

    // 开始保存
    submitLoading.value = true

    // 准备提交数据，站外作者时确保 user_id 为 undefined
    const submitData: CreateAuthorParams | UpdateAuthorParams = {
      name: formData.name,
      avatar: formData.avatar?.trim() || '',
      author_type: formData.author_type,
      status: formData.status,
      user_id: formData.author_type === 1 ? formData.user_id : undefined
    }

    if (isEdit.value) {
      // 更新作者
      await updateAuthor(formData.id!, submitData as UpdateAuthorParams)
      notification.success({
        title: '更新成功',
        content: `作者"${formData.name}"更新成功`,
        duration: 3000
      })
    } else {
      // 创建作者
      await createAuthor(submitData as CreateAuthorParams)
      notification.success({
        title: '创建成功',
        content: `作者"${formData.name}"创建成功`,
        duration: 3000
      })
    }

    // 关闭弹窗并刷新列表
    dialogVisible.value = false
    loadAuthorList()

  } catch (error: any) {
    // 表单校验未通过（Naive 以数组形式 reject），交由表单内联提示展示
    if (Array.isArray(error)) {
      return
    }
    // 处理错误
    if (error?.data?.msg) {
      formError.value = error.data.msg
    } else if (error?.message) {
      formError.value = error.message
    } else {
      formError.value = isEdit.value ? '更新失败，请重试' : '创建失败，请重试'
    }
    console.error(isEdit.value ? '更新作者失败:' : '创建作者失败:', error)
  } finally {
    submitLoading.value = false
  }
}

// 表格列定义
const columns = computed<DataTableColumns<Author>>(() => [
  { type: 'selection' },
  { title: '作者ID', key: 'id', width: 80 },
  {
    title: '头像',
    key: 'avatar',
    width: 80,
    align: 'center',
    render: (row) =>
      h(
        NAvatar,
        { src: row.avatar || '', size: 50, round: true },
        { default: () => h(NIcon, { size: 24 }, { default: () => h(User) }) }
      )
  },
  {
    title: '作者名称',
    key: 'name',
    minWidth: 150,
    render: (row) => h('span', { class: 'font-medium' }, row.name)
  },
  {
    title: '作者类型',
    key: 'author_type',
    width: 120,
    align: 'center',
    render: (row) =>
      h(
        NTag,
        { type: 'info' },
        { default: () => (row.author_type === 1 ? '站内用户' : '站外作者') }
      )
  },
  {
    title: '用户ID',
    key: 'user_id',
    width: 100,
    align: 'center',
    render: (row) =>
      row.user_id
        ? h('span', row.user_id)
        : h('span', { class: 'text-gray-400' }, '-')
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    align: 'center',
    render: (row) =>
      h(
        NTag,
        { type: getStatusType(row.status) as 'success' | 'error' },
        { default: () => getStatusName(row.status) }
      )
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
  loadAuthorList()
})
</script>

<style scoped>
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
