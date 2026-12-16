<template>
  <div class="p-5 min-h-screen">
    <!-- 页面标题 -->
    <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
      <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">告警设置</h2>
      <p class="text-gray-600 dark:text-gray-400 text-sm">
        配置飞书群自定义机器人的 Webhook 链接。服务异常时，系统会向该群发送告警消息；Webhook 加密存储，留空表示不修改。
      </p>
    </div>

    <n-form
      :model="form"
      label-placement="left"
      :label-width="160"
      :show-feedback="false"
    >
      <div class="mb-5 p-5 rounded-lg shadow-sm border" style="border-color: var(--app-border);">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">飞书群机器人</h3>
        <div class="grid grid-cols-1 gap-x-6 gap-y-4">
          <n-form-item label="启用告警" path="enabled">
            <n-switch v-model:value="form.enabled" />
          </n-form-item>
          <n-form-item label="Webhook 链接" path="webhook">
            <div class="w-full">
              <n-input
                v-model:value="form.webhook"
                type="password"
                show-password-on="click"
                placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
              />
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-2">
                在飞书群「设置 → 机器人 → 添加自定义机器人」中获取。
                <template v-if="webhookConfigured">当前已配置，留空表示不修改。</template>
                <template v-else>当前未配置，填写后保存即生效。</template>
                建议同时配置机器人安全设置（关键词/签名）。
              </p>
            </div>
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
  NSwitch,
  NButton,
  useMessage
} from 'naive-ui'
import {
  getLarkAlert,
  updateLarkAlert,
  type LarkAlertUpdate,
  type LarkAlertSetting
} from '../../api/setting'

const message = useMessage()

const loading = ref(false)
const saving = ref(false)
const webhookConfigured = ref(false)

const emptyForm = (): LarkAlertUpdate => ({
  enabled: false,
  webhook: ''
})

const form = reactive<LarkAlertUpdate>(emptyForm())

const load = async () => {
  loading.value = true
  try {
    const res = await getLarkAlert()
    const data = res.data as LarkAlertSetting
    Object.assign(form, emptyForm(), {
      enabled: data.enabled ?? false
    })
    webhookConfigured.value = data.webhook_configured ?? false
  } catch (error) {
    message.error('加载告警设置失败')
    console.error('加载告警设置失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  if (form.enabled && !webhookConfigured.value && !form.webhook.trim()) {
    message.warning('请先填写飞书机器人 Webhook 链接')
    return
  }
  if (form.webhook.trim() && !/^https?:\/\//.test(form.webhook.trim())) {
    message.warning('Webhook 链接格式不正确，应以 http:// 或 https:// 开头')
    return
  }

  saving.value = true
  try {
    await updateLarkAlert({
      enabled: form.enabled,
      webhook: form.webhook.trim()
    })
    message.success('保存成功')
    await load()
  } catch (error: any) {
    const msg = error?.data?.msg || '保存失败'
    message.error(msg)
    console.error('保存告警设置失败:', error)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
