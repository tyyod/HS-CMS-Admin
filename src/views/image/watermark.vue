<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">水印设置</h2>
      <p class="text-gray-600 dark:text-gray-400 text-sm">
        给新上传的图片在右下角叠加固定文字水印；原图保留，启用水印后仅对之后上传的图片生效。
      </p>
    </div>

    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <n-form
        :model="form"
        label-placement="left"
        :label-width="160"
        :show-feedback="false"
      >
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <n-form-item label="启用水印" class="md:col-span-2">
            <n-switch v-model:value="form.enabled" />
          </n-form-item>
          <n-form-item label="水印文字">
            <n-input
              v-model:value="form.text"
              :disabled="!form.enabled"
              placeholder="如 jygf.site"
            />
          </n-form-item>
          <n-form-item label="字号（px）">
            <n-input-number
              v-model:value="form.font_size"
              :min="8"
              :max="72"
              :disabled="!form.enabled"
              class="w-full"
              placeholder="16"
            />
          </n-form-item>
          <n-form-item label="透明度（1-100）">
            <n-input-number
              v-model:value="form.opacity"
              :min="1"
              :max="100"
              :disabled="!form.enabled"
              class="w-full"
              placeholder="50"
            />
          </n-form-item>
          <n-form-item label="颜色">
            <n-input
              v-model:value="form.color"
              :disabled="!form.enabled"
              placeholder="#FFFFFF"
            />
          </n-form-item>
        </div>
        <div class="mt-4">
          <div class="text-sm text-gray-600 dark:text-gray-400 mb-2">效果预览</div>
          <div
            class="w-full max-w-[360px] rounded-md overflow-hidden border"
            style="border-color: var(--app-border);"
          >
            <canvas ref="previewCanvas" class="block w-full" style="aspect-ratio: 4 / 3;"></canvas>
          </div>
        </div>
      </n-form>
    </div>

    <!-- 底部操作 -->
    <div class="flex justify-end gap-3 sticky bottom-0 py-3 px-5 rounded-lg shadow-sm border bg-white dark:bg-gray-900" style="border-color: var(--app-border);">
      <n-button @click="load" :loading="loading">重置</n-button>
      <n-button type="primary" @click="handleSave" :loading="saving">保存设置</n-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted, onBeforeUnmount } from 'vue'
import {
  NForm,
  NFormItem,
  NInput,
  NInputNumber,
  NSwitch,
  NButton,
  useMessage
} from 'naive-ui'
import {
  getImageStorage,
  updateImageStorage,
  type ImageStorageSetting,
  type ImageStorageUpdate,
  type WatermarkConfig
} from '../../api/setting'

const message = useMessage()

const loading = ref(false)
const saving = ref(false)

const form = reactive<WatermarkConfig>({
  enabled: false,
  text: '',
  font_size: 16,
  opacity: 50,
  color: '#FFFFFF'
})

// 保存时水印页需提交完整的图片存储配置（后端为全量更新），
// 这里缓存加载到的其他字段，敏感字段保持空串由后端保留原值。
const baseConfig = ref<ImageStorageUpdate | null>(null)

const buildBaseConfig = (data: ImageStorageSetting): ImageStorageUpdate => ({
  type: data.type ?? '',
  static_domain: data.static_domain ?? '',
  oss: {
    endpoint: data.oss?.endpoint ?? '',
    access_key_id: data.oss?.access_key_id ?? '',
    access_key_secret: '',
    bucket_name: data.oss?.bucket_name ?? '',
    region: data.oss?.region ?? ''
  },
  r2: {
    endpoint: data.r2?.endpoint ?? '',
    access_key_id: data.r2?.access_key_id ?? '',
    access_key_secret: '',
    bucket_name: data.r2?.bucket_name ?? '',
    region: data.r2?.region ?? ''
  },
  cos: {
    endpoint: data.cos?.endpoint ?? '',
    access_key_id: data.cos?.access_key_id ?? '',
    access_key_secret: '',
    bucket_name: data.cos?.bucket_name ?? '',
    region: data.cos?.region ?? '',
    upload_url: data.cos?.upload_url ?? '',
    deadline: data.cos?.deadline || 900,
    max_size: data.cos?.max_size || 10485760
  },
  watermark: {
    enabled: !!data.watermark?.enabled,
    text: data.watermark?.text ?? '',
    font_size: data.watermark?.font_size || 16,
    opacity: data.watermark?.opacity || 50,
    color: data.watermark?.color || '#FFFFFF'
  },
  cdn_auth: {
    enabled: !!data.cdn_auth?.enabled,
    type: data.cdn_auth?.type || 'a',
    algorithm: data.cdn_auth?.algorithm || 'md5',
    key: '',
    backup_key: '',
    sign_param: data.cdn_auth?.sign_param || 'sign',
    timestamp_param: data.cdn_auth?.timestamp_param || 't',
    expire: data.cdn_auth?.expire || 3600
  }
})

const load = async () => {
  loading.value = true
  try {
    const res = await getImageStorage()
    const data = res.data as ImageStorageSetting
    baseConfig.value = buildBaseConfig(data)
    Object.assign(form, baseConfig.value.watermark)
  } catch (error) {
    message.error('加载水印设置失败')
    console.error('加载水印设置失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  if (!baseConfig.value) {
    message.warning('配置尚未加载完成，请稍后重试')
    return
  }
  saving.value = true
  try {
    const payload: ImageStorageUpdate = {
      ...baseConfig.value,
      watermark: { ...form }
    }
    await updateImageStorage(payload)
    message.success('保存成功')
    await load()
  } catch (error: any) {
    const msg = error?.data?.msg || '保存失败'
    message.error(msg)
    console.error('保存水印设置失败:', error)
  } finally {
    saving.value = false
  }
}

// 水印效果预览：按虚拟原图 800×600 绘制后等比缩放到画布
const PREVIEW_W = 800
const PREVIEW_H = 600
const PREVIEW_PADDING = 24
const previewCanvas = ref<HTMLCanvasElement | null>(null)

const drawPreview = () => {
  const canvas = previewCanvas.value
  if (!canvas) return
  const cssWidth = canvas.clientWidth || 360
  const dpr = window.devicePixelRatio || 1
  canvas.width = Math.round(cssWidth * dpr)
  canvas.height = Math.round((cssWidth * PREVIEW_H / PREVIEW_W) * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const scale = (cssWidth * dpr) / PREVIEW_W
  ctx.setTransform(scale, 0, 0, scale, 0, 0)

  // 内置示例底图：渐变 + 明暗几何色块
  const grad = ctx.createLinearGradient(0, 0, PREVIEW_W, PREVIEW_H)
  grad.addColorStop(0, '#dbeafe')
  grad.addColorStop(1, '#94a3b8')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.beginPath()
  ctx.arc(600, 140, 90, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = 'rgba(148, 163, 184, 0.5)'
  ctx.fillRect(80, 360, 300, 180)

  ctx.fillStyle = 'rgba(30, 41, 59, 0.55)'
  ctx.fillRect(420, 380, 360, 200)

  const wm = form
  const text = wm.text.trim()
  if (wm.enabled && text) {
    const opacity = Number.isFinite(wm.opacity) ? Math.min(100, Math.max(1, wm.opacity)) : 50
    const fontSize = Number.isFinite(wm.font_size) ? Math.min(72, Math.max(8, wm.font_size)) : 16
    ctx.save()
    ctx.globalAlpha = opacity / 100
    ctx.fillStyle = wm.color || '#FFFFFF'
    ctx.font = `${fontSize}px sans-serif`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillText(text, PREVIEW_W - PREVIEW_PADDING, PREVIEW_H - PREVIEW_PADDING)
    ctx.restore()
  } else {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
    ctx.font = 'bold 32px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(wm.enabled ? '请输入水印文字' : '水印未启用', PREVIEW_W / 2, PREVIEW_H / 2)
  }
}

watch(
  [
    previewCanvas,
    () => [form.enabled, form.text, form.font_size, form.opacity, form.color]
  ],
  () => {
    drawPreview()
  },
  { flush: 'post' }
)

onMounted(() => {
  window.addEventListener('resize', drawPreview)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', drawPreview)
})

onMounted(load)
</script>
