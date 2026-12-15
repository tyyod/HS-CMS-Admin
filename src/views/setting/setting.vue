<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">图片存储设置</h2>
      <p class="text-gray-600 dark:text-gray-400 text-sm">
        配置文章图片的存储方式与访问域名。敏感字段（AccessKey Secret）加密存储，留空表示不修改。保存后立即生效。
      </p>
    </div>

    <n-form
      :model="form"
      label-placement="left"
      :label-width="160"
      :show-feedback="false"
    >
      <!-- 基础配置 -->
      <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">基础配置</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <n-form-item label="存储类型" path="type" class="md:col-span-2">
            <n-select
              v-model:value="form.type"
              :options="typeOptions"
              placeholder="请选择存储类型"
              clearable
              style="width: 160px"
            />
          </n-form-item>
          <n-form-item label="图片访问域名（CDN）">
            <n-input v-model:value="form.static_domain" placeholder="https://img.example.com" />
          </n-form-item>
        </div>
      </div>

      <!-- 七牛 Kodo -->
      <div v-if="form.type === 'qiniu'" class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">七牛 Kodo</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Access Key</span></template>
            <n-input v-model:value="form.qiniu.access_key_id" placeholder="AccessKey ID" />
          </n-form-item>
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Secret Key</span></template>
            <n-input
              v-model:value="form.qiniu.access_key_secret"
              type="password"
              show-password-on="click"
              :placeholder="secretPlaceholder('qiniu.access_key_secret')"
            />
          </n-form-item>
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Bucket 名称</span></template>
            <n-input v-model:value="form.qiniu.bucket_name" placeholder="bucket_name" />
          </n-form-item>
          <n-form-item label="区域 Region">
            <n-input v-model:value="form.qiniu.region" placeholder="如 cn-east-1（可留空）" />
          </n-form-item>
          <n-form-item label="上传地址">
            <n-input v-model:value="form.qiniu.upload_url" placeholder="https://upload.qiniup.com" />
          </n-form-item>
          <n-form-item label="回调地址">
            <n-input v-model:value="form.qiniu.callback_host" placeholder="https://cms-api.jygf.site（仅域名，路径由系统拼接）" />
          </n-form-item>
          <n-form-item label="上传凭证有效期（秒）">
            <n-input-number v-model:value="form.qiniu.deadline" :min="0" class="w-full" placeholder="900" />
          </n-form-item>
          <n-form-item label="文件大小上限（M）">
            <n-input-number v-model:value="form.qiniu.max_size" :min="1" class="w-full" placeholder="10" />
          </n-form-item>
        </div>
      </div>

      <!-- 阿里云 OSS -->
      <div v-if="form.type === 'oss'" class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">阿里云 OSS</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Endpoint</span></template>
            <n-input v-model:value="form.oss.endpoint" placeholder="oss-cn-hangzhou.aliyuncs.com" />
          </n-form-item>
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Access Key ID</span></template>
            <n-input v-model:value="form.oss.access_key_id" placeholder="AccessKey ID" />
          </n-form-item>
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Access Key Secret</span></template>
            <n-input
              v-model:value="form.oss.access_key_secret"
              type="password"
              show-password-on="click"
              :placeholder="secretPlaceholder('oss.access_key_secret')"
            />
          </n-form-item>
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Bucket 名称</span></template>
            <n-input v-model:value="form.oss.bucket_name" placeholder="bucket_name" />
          </n-form-item>
          <n-form-item label="区域 Region">
            <n-input v-model:value="form.oss.region" placeholder="oss-cn-hangzhou" />
          </n-form-item>
        </div>
      </div>

      <!-- Cloudflare R2 -->
      <div v-if="form.type === 'r2'" class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Cloudflare R2</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Endpoint</span></template>
            <n-input v-model:value="form.r2.endpoint" placeholder="https://<accountid>.r2.cloudflarestorage.com" />
          </n-form-item>
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Access Key ID</span></template>
            <n-input v-model:value="form.r2.access_key_id" placeholder="AccessKey ID" />
          </n-form-item>
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Access Key Secret</span></template>
            <n-input
              v-model:value="form.r2.access_key_secret"
              type="password"
              show-password-on="click"
              :placeholder="secretPlaceholder('r2.access_key_secret')"
            />
          </n-form-item>
          <n-form-item>
            <template #label><span><span class="text-red-500">*</span> Bucket 名称</span></template>
            <n-input v-model:value="form.r2.bucket_name" placeholder="bucket_name" />
          </n-form-item>
          <n-form-item label="区域 Region">
            <n-input v-model:value="form.r2.region" placeholder="auto" />
          </n-form-item>
        </div>
      </div>
    </n-form>

    <!-- 底部操作 -->
    <div class="flex justify-end gap-3 sticky bottom-0 py-3 px-5 rounded-lg shadow-sm border bg-white dark:bg-gray-900" style="border-color: var(--app-border);">
      <n-button @click="load" :loading="loading">重置</n-button>
      <n-button type="primary" @click="handleSave" :loading="saving">保存设置</n-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import {
  NForm,
  NFormItem,
  NInput,
  NInputNumber,
  NSelect,
  NButton,
  useMessage
} from 'naive-ui'
import type { SelectOption } from 'naive-ui'
import {
  getImageStorage,
  updateImageStorage,
  type ImageStorageUpdate,
  type ImageStorageSetting
} from '../../api/setting'

const message = useMessage()

const loading = ref(false)
const saving = ref(false)

const typeOptions: SelectOption[] = [
  { label: '未配置', value: '' },
  { label: '阿里云 OSS', value: 'oss' },
  { label: 'Cloudflare R2', value: 'r2' },
  { label: '七牛 Kodo', value: 'qiniu' }
]

const emptyForm = (): ImageStorageUpdate => ({
  type: '',
  static_domain: '',
  oss: {
    endpoint: '',
    access_key_id: '',
    access_key_secret: '',
    bucket_name: '',
    region: ''
  },
  r2: {
    endpoint: '',
    access_key_id: '',
    access_key_secret: '',
    bucket_name: '',
    region: ''
  },
  qiniu: {
    access_key_id: '',
    access_key_secret: '',
    bucket_name: '',
    region: '',
    upload_url: 'https://upload.qiniup.com',
    callback_host: '',
    deadline: 900,
    max_size: 10 // 单位 M，提交时换算为字节
  },
  watermark: {
    enabled: false,
    text: '',
    font_size: 16,
    opacity: 50,
    color: '#FFFFFF'
  }
})

const form = reactive<ImageStorageUpdate>(emptyForm())
const secretConfigured = ref<Record<string, boolean>>({})

const secretPlaceholder = (key: string) =>
  secretConfigured.value[key] ? '已配置，留空表示不修改' : '请输入'

const load = async () => {
  loading.value = true
  try {
    const res = await getImageStorage()
    const data = res.data as ImageStorageSetting
    Object.assign(form, emptyForm(), {
      type: data.type ?? '',
      static_domain: data.static_domain ?? '',
      oss: { ...emptyForm().oss, ...(data.oss || {}) },
      r2: { ...emptyForm().r2, ...(data.r2 || {}) },
      qiniu: {
        ...emptyForm().qiniu,
        ...(data.qiniu || {}),
        upload_url: data.qiniu?.upload_url || 'https://upload.qiniup.com',
        deadline: data.qiniu?.deadline || 900,
        max_size: data.qiniu?.max_size ? Math.round(data.qiniu.max_size / 1048576) : 10
      },
      watermark: {
        enabled: !!data.watermark?.enabled,
        text: data.watermark?.text ?? '',
        font_size: data.watermark?.font_size || 16,
        opacity: data.watermark?.opacity || 50,
        color: data.watermark?.color || '#FFFFFF'
      }
    })
    secretConfigured.value = data.secret_configured || {}
  } catch (error) {
    message.error('加载图片存储设置失败')
    console.error('加载图片存储设置失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  const callbackHost = (form.qiniu.callback_host || '').trim().replace(/\/+$/, '')
  if (
    form.type === 'qiniu' &&
    /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(callbackHost)
  ) {
    message.error('回调地址需为公网可访问地址（七牛服务器无法访问 localhost/127.0.0.1）；本地开发可留空')
    return
  }

  saving.value = true
  try {
    const payload: ImageStorageUpdate = {
      ...form,
      qiniu: {
        ...form.qiniu,
        callback_host: callbackHost,
        max_size: (form.qiniu.max_size || 10) * 1048576
      }
    }
    await updateImageStorage(payload)
    message.success('保存成功')
    await load()
  } catch (error: any) {
    const msg = error?.data?.msg || '保存失败'
    message.error(msg)
    console.error('保存图片存储设置失败:', error)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
