<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">标签管理</h2>
      <p class="text-gray-600 dark:text-gray-400 text-sm">管理网站标签，支持创建、编辑、删除等操作</p>
    </div>

    <!-- 搜索和操作区域 -->
    <div class="mb-5 p-4 rounded-lg shadow-sm border flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4" style="border-color: var(--app-border);">
      <div class="flex flex-col sm:flex-row gap-3">
        <n-input
          v-model:value="searchForm.name"
          placeholder="搜索标签名称"
          clearable
          @input="handleSearch"
          class="w-full sm:w-80"
        >
          <template #prefix>
            <n-icon><Search /></n-icon>
          </template>
        </n-input>

        <n-select
          v-model:value="searchForm.module"
          :options="moduleOptions"
          placeholder="模块类型"
          clearable
          @update:value="handleSearch"
          class="w-full sm:w-32"
        />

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
        <n-button type="primary" @click="handleAdd">
          <template #icon>
            <n-icon><Plus /></n-icon>
          </template>
          新增标签
        </n-button>
        <n-button @click="handleRefresh">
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
        :row-key="(row: Tag) => row.id"
        :pagination="false"
        :checked-row-keys="checkedKeys"
        @update:checked-row-keys="handleSelectionChange"
        stripe
        style="width: 100%"
      />

      <!-- 分页 -->
      <div class="p-4 flex justify-between items-center">
        <div class="text-sm text-gray-500">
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

    <!-- 新增/编辑对话框 -->
    <n-modal
      v-model:show="dialogVisible"
      preset="card"
      :title="isEdit ? '编辑标签' : '新增标签'"
      style="width: 500px"
      @after-leave="resetForm"
    >
      <n-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80"
        label-placement="left"
      >
        <n-form-item label="标签名称" prop="name">
          <n-input
            v-model:value="formData.name"
            placeholder="请输入标签名称"
            :maxlength="50"
            show-count
          />
        </n-form-item>

        <n-form-item label="模块类型" prop="module">
          <n-select v-model:value="formData.module" :options="formModuleOptions" placeholder="请选择模块类型" style="width: 100%" />
        </n-form-item>

        <n-form-item label="状态" prop="status">
          <n-select v-model:value="formData.status" :options="formStatusOptions" placeholder="请选择状态" style="width: 100%" />
        </n-form-item>
      </n-form>

      <template #footer>
        <div class="dialog-footer">
          <n-button @click="handleDialogClose">取消</n-button>
          <n-button type="primary" @click="handleSubmit" :loading="submitLoading">
            {{ isEdit ? '更新' : '创建' }}
          </n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, h } from 'vue';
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
  useDialog
} from 'naive-ui';
import type { DataTableColumns, FormInst, FormRules } from 'naive-ui';
import { Search, Plus, Refresh, Edit, Delete } from '@element-plus/icons-vue';
import {
  getTagList,
  createTag,
  updateTag,
  deleteTag,
  type Tag,
  type TagListParams,
  type CreateTagParams,
  type UpdateTagParams
} from '../../api/tag';

const message = useMessage();
const dialog = useDialog();

// 响应式数据
const loading = ref(false);
const submitLoading = ref(false);
const tableData = ref<Tag[]>([]);
const total = ref(0);
const checkedKeys = ref<number[]>([]);
const selectedRows = ref<Tag[]>([]);

// 搜索表单
const searchForm = reactive<TagListParams>({
  name: '',
  module: undefined,
  status: undefined
});

// 下拉选项
const moduleOptions = [
  { label: '全部', value: '' as any },
  { label: '通用', value: 0 },
  { label: '文章', value: 1 }
];

const statusOptions = [
  { label: '全部', value: '' as any },
  { label: '正常', value: 1 },
  { label: '禁用', value: 0 }
];

// 表单下拉选项
const formModuleOptions = [
  { label: '通用', value: 0 },
  { label: '文章', value: 1 }
];

const formStatusOptions = [
  { label: '正常', value: 1 },
  { label: '禁用', value: 0 }
];

// 分页
const pagination = reactive({
  page: 1,
  page_size: 10
});

// 对话框相关
const dialogVisible = ref(false);
const isEdit = ref(false);
const formRef = ref<FormInst | null>(null);
const formData = reactive<CreateTagParams & { id?: number }>({
  name: '',
  module: 1,
  status: 1
});

// 表单验证规则
const formRules: FormRules = {
  name: [
    { required: true, message: '请输入标签名称', trigger: 'blur' },
    { min: 1, max: 50, message: '标签名称长度在 1 到 50 个字符', trigger: 'blur' }
  ],
  module: [
    { required: true, type: 'number', message: '请选择模块类型', trigger: 'change' }
  ],
  status: [
    { required: true, type: 'number', message: '请选择状态', trigger: 'change' }
  ]
};

// 表格列
const columns: DataTableColumns<Tag> = [
  { type: 'selection' },
  { title: 'ID', key: 'id', width: 80 },
  { title: '标签名称', key: 'name', minWidth: 150 },
  {
    title: '模块',
    key: 'module',
    width: 100,
    render(row) {
      return h(
        NTag,
        { type: row.module === 1 ? 'info' : 'default' },
        { default: () => (row.module === 1 ? '文章' : '通用') }
      );
    }
  },
  {
    title: '状态',
    key: 'status',
    width: 100,
    render(row) {
      return h(
        NTag,
        { type: row.status === 1 ? 'success' : 'error' },
        { default: () => (row.status === 1 ? '正常' : '禁用') }
      );
    }
  },
  { title: '创建时间', key: 'created_at', width: 180 },
  { title: '更新时间', key: 'updated_at', width: 180 },
  {
    title: '操作',
    key: 'actions',
    width: 200,
    fixed: 'right',
    render(row) {
      return h('div', { class: 'flex gap-2' }, [
        h(
          NButton,
          { size: 'small', onClick: () => handleEdit(row) },
          {
            icon: () => h(NIcon, null, { default: () => h(Edit) }),
            default: () => '编辑'
          }
        ),
        h(
          NButton,
          { size: 'small', type: 'error', onClick: () => handleDelete(row) },
          {
            icon: () => h(NIcon, null, { default: () => h(Delete) }),
            default: () => '删除'
          }
        )
      ]);
    }
  }
];

// 获取标签列表
const fetchTagList = async () => {
  try {
    loading.value = true;
    const params: TagListParams = {
      page: pagination.page,
      page_size: pagination.page_size,
      ...searchForm
    };

    const response = await getTagList(params);
    tableData.value = response.data.list ?? [];
    total.value = response.data.total ?? 0;
  } catch (error) {
    console.error('获取标签列表失败:', error);
    message.error('获取标签列表失败');
  } finally {
    loading.value = false;
  }
};

// 搜索处理
const handleSearch = () => {
  pagination.page = 1;
  fetchTagList();
};

// 刷新
const handleRefresh = () => {
  fetchTagList();
};

// 分页处理
const handleSizeChange = (size: number) => {
  pagination.page_size = size;
  pagination.page = 1;
  fetchTagList();
};

const handleCurrentChange = (page: number) => {
  pagination.page = page;
  fetchTagList();
};

// 选择处理
const handleSelectionChange = (keys: Array<string | number>) => {
  checkedKeys.value = keys as number[];
  const keySet = new Set(keys as number[]);
  selectedRows.value = tableData.value.filter((row) => keySet.has(row.id));
};

// 新增标签
const handleAdd = () => {
  isEdit.value = false;
  dialogVisible.value = true;
  resetForm();
};

// 编辑标签
const handleEdit = (row: Tag) => {
  isEdit.value = true;
  dialogVisible.value = true;
  formData.id = row.id;
  formData.name = row.name;
  formData.module = row.module;
  formData.status = row.status;
};

// 删除标签
const handleDelete = async (row: Tag) => {
  dialog.warning({
    title: '确认删除',
    content: `确定要删除标签 "${row.name}" 吗？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteTag(row.id);
        message.success('删除成功');
        fetchTagList();
      } catch (error) {
        console.error('删除标签失败:', error);
        message.error('删除失败');
      }
    }
  });
};

// 对话框关闭
const handleDialogClose = () => {
  dialogVisible.value = false;
  resetForm();
};

// 重置表单
const resetForm = () => {
  formData.id = undefined;
  formData.name = '';
  formData.module = 1;
  formData.status = 1;
  formRef.value?.restoreValidation();
};

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return;

  try {
    await formRef.value.validate();
    submitLoading.value = true;

    if (isEdit.value) {
      await updateTag(formData.id!, formData as UpdateTagParams);
      message.success('更新成功');
    } else {
      await createTag(formData as CreateTagParams);
      message.success('创建成功');
    }

    dialogVisible.value = false;
    fetchTagList();
  } catch (error) {
    console.error('提交失败:', error);
    message.error(isEdit.value ? '更新失败' : '创建失败');
  } finally {
    submitLoading.value = false;
  }
};

// 组件挂载时获取数据
onMounted(() => {
  fetchTagList();
});
</script>

<style scoped>
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
