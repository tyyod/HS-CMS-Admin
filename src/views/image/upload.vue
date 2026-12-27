<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">图片上传</h2>
      <p class="text-gray-600 dark:text-gray-400 text-sm">
        支持 jpg、png、gif、webp 格式，上传成功后展示图片访问链接与存储 URI。
      </p>
    </div>

    <!-- 上传区域 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <n-upload
        :show-file-list="false"
        :multiple="false"
        :disabled="uploading"
        accept="image/jpeg,image/png,image/gif,image/webp"
        :before-upload="beforeUpload"
        :custom-request="handleUpload"
      >
        <div class="upload-trigger">
          <n-icon size="32" class="mb-2"><UploadFilled /></n-icon>
          <div class="text-base font-medium">点击选择图片上传</div>
          <div class="text-sm text-gray-500 dark:text-gray-400 mt-1">
            仅支持图片文件，文件大小上限以图片存储配置为准
          </div>
        </div>
      </n-upload>
    </div>

    <!-- 上传结果 -->
    <div
      v-if="result"
      class="p-5 rounded-lg shadow-sm border"
      style="border-color: var(--app-border);"
    >
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">上传结果</h3>
      <div class="flex flex-col md:flex-row gap-5">
        <div
          class="w-full md:w-[240px] rounded-md overflow-hidden border shrink-0"
          style="border-color: var(--app-border);"
        >
          <img :src="result.image_url" alt="上传图片预览" class="block w-full" />
        </div>
        <div class="flex-1 flex flex-col gap-4">
          <div>
            <div class="text-sm text-gray-600 dark:text-gray-400 mb-2">图片访问链接</div>
            <div class="flex items-center gap-2">
              <n-input :value="result.image_url" readonly class="font-mono flex-1" />
              <n-button type="primary" @click="copy(result.image_url)">
                <template #icon>
                  <n-icon><CopyDocument /></n-icon>
                </template>
                复制
              </n-button>
            </div>
          </div>
          <div>
            <div class="text-sm text-gray-600 dark:text-gray-400 mb-2">图片存储 URI</div>
            <div class="flex items-center gap-2">
              <n-input :value="result.uri" readonly class="font-mono flex-1" />
              <n-button @click="copy(result.uri)">
                <template #icon>
                  <n-icon><CopyDocument /></n-icon>
                </template>
                复制
              </n-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { NButton, NIcon, NInput, NUpload, useMessage } from 'naive-ui'
import type { UploadCustomRequestOptions, UploadFileInfo } from 'naive-ui'
import { UploadFilled, CopyDocument } from '@element-plus/icons-vue'
import { uploadImage, type UploadedImage } from '../../utils/imageUpload'

const message = useMessage()

const uploading = ref(false)
const result = ref<UploadedImage | null>(null)

const beforeUpload = (data: { file: UploadFileInfo }) => {
  const file = data.file.file
  if (!file) return false
  if (!file.type.startsWith('image/')) {
    message.error('只能上传图片文件！')
    return false
  }
  return true
}

// 与 HS-CMS 图片上传一致：签发预签名 → 直传 COS → confirm 获取链接
const handleUpload = async (options: UploadCustomRequestOptions) => {
  const { file, onFinish, onError } = options
  const rawFile = file.file
  if (!rawFile) {
    onError()
    return
  }
  if (uploading.value) return

  uploading.value = true
  try {
    result.value = await uploadImage(rawFile)
    message.success('图片上传成功')
    onFinish()
  } catch (err: any) {
    message.error(err?.data?.msg || err?.message || '图片上传失败')
    console.error('图片上传失败:', err)
    onError()
  } finally {
    uploading.value = false
  }
}

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    message.success('已复制到剪贴板')
  } catch (error) {
    message.error('复制失败，请手动选择复制')
    console.error('复制失败:', error)
  }
}
</script>

<style scoped>
.upload-trigger {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 32px 16px;
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  color: var(--app-text-primary);
  cursor: pointer;
  transition: border-color 0.3s ease;
}

.upload-trigger:hover {
  border-color: var(--app-primary);
}

.dark .upload-trigger {
  border-color: #404040;
}
</style>
