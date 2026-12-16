import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { NMessageProvider } from 'naive-ui'
import AlertSetting from '../src/views/setting/alertSetting.vue'

const mocks = vi.hoisted(() => ({
  getLarkAlert: vi.fn(),
  updateLarkAlert: vi.fn()
}))

vi.mock('../src/api/setting', () => mocks)

const Wrapper = defineComponent({
  render() {
    return h(NMessageProvider, null, {
      default: () => h(AlertSetting)
    })
  }
})

function saveButton(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('button').find(b => b.text().includes('保存设置'))
}

describe('告警设置页', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getLarkAlert.mockResolvedValue({
      data: { enabled: false, webhook_configured: false }
    })
    mocks.updateLarkAlert.mockResolvedValue(undefined)
  })

  it('展示页面标题与未配置提示', async () => {
    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    expect(wrapper.text()).toContain('告警设置')
    expect(wrapper.text()).toContain('当前未配置')
    wrapper.unmount()
  })

  it('已配置时展示留空保留原值提示，保存时 webhook 传空', async () => {
    mocks.getLarkAlert.mockResolvedValue({
      data: { enabled: true, webhook_configured: true }
    })
    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    expect(wrapper.text()).toContain('当前已配置，留空表示不修改')

    await saveButton(wrapper)!.trigger('click')
    await flushPromises()

    expect(mocks.updateLarkAlert).toHaveBeenCalledWith({
      enabled: true,
      webhook: ''
    })
    wrapper.unmount()
  })

  it('启用但未配置且未填写 webhook 时不保存并提示', async () => {
    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    await wrapper.find('.n-switch').trigger('click')
    await flushPromises()
    await saveButton(wrapper)!.trigger('click')
    await flushPromises()

    expect(mocks.updateLarkAlert).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('请先填写飞书机器人 Webhook 链接')
    wrapper.unmount()
  })

  it('填写合法 webhook 后保存提交', async () => {
    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    await wrapper.find('.n-switch').trigger('click')
    await wrapper.find('input').setValue('https://open.feishu.cn/open-apis/bot/v2/hook/abc')
    await flushPromises()
    await saveButton(wrapper)!.trigger('click')
    await flushPromises()

    expect(mocks.updateLarkAlert).toHaveBeenCalledWith({
      enabled: true,
      webhook: 'https://open.feishu.cn/open-apis/bot/v2/hook/abc'
    })
    wrapper.unmount()
  })

  it('webhook 非法格式时提示且不提交', async () => {
    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    await wrapper.find('input').setValue('not-a-url')
    await flushPromises()
    await saveButton(wrapper)!.trigger('click')
    await flushPromises()

    expect(mocks.updateLarkAlert).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('Webhook 链接格式不正确')
    wrapper.unmount()
  })
})
