import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import {
  NMessageProvider,
  NDialogProvider,
  NNotificationProvider
} from 'naive-ui'
import ArticleCategory from '../src/views/article/articleCategory.vue'
import type { ArticleCategory } from '../src/api/article'

const mocks = vi.hoisted(() => ({
  getCategoryList: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
  batchDeleteCategories: vi.fn(),
  batchUpdateCategoryStatus: vi.fn(),
  updateCategorySort: vi.fn()
}))

vi.mock('../src/api/article', () => mocks)

const Wrapper = defineComponent({
  render() {
    return h(NMessageProvider, null, {
      default: () =>
        h(NDialogProvider, null, {
          default: () =>
            h(NNotificationProvider, null, {
              default: () => h(ArticleCategory)
            })
        })
    })
  }
})

function makeCategory(id: number, name: string, sort: number): ArticleCategory {
  return {
    id,
    name,
    sort,
    status: 1,
    created_at: '2026-01-01 00:00:00',
    updated_at: '2026-01-01 00:00:00'
  }
}

function openModal(wrapper: ReturnType<typeof mount>) {
  const addBtn = wrapper.findAll('button').find(b => b.text().includes('新增分类'))
  return addBtn!.trigger('click')
}

describe('文章分类管理', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getCategoryList.mockResolvedValue({ data: { list: [], total: 0 } })
    mocks.createCategory.mockResolvedValue(makeCategory(1, '测试分类', 0))
    mocks.updateCategorySort.mockResolvedValue(undefined)
  })

  it('新增分类只需填写名称，默认正常状态且不再有排序/状态字段', async () => {
    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    await openModal(wrapper)
    await flushPromises()

    expect(
      document.querySelector('.n-modal input[placeholder="请输入排序值"]')
    ).toBeNull()
    expect(document.querySelector('.n-modal .n-radio-group')).toBeNull()

    const nameInput = document.querySelector(
      '.n-modal input[placeholder="请输入分类名称"]'
    ) as HTMLInputElement
    nameInput.value = '测试分类'
    nameInput.dispatchEvent(new Event('input'))
    await flushPromises()

    const saveBtn = Array.from(document.querySelectorAll('.n-modal button')).find(b =>
      b.textContent?.includes('保存')
    )
    await (saveBtn as HTMLButtonElement).click()
    await flushPromises()

    expect(mocks.createCategory).toHaveBeenCalledWith({
      name: '测试分类',
      sort: 0,
      status: 1
    })
    wrapper.unmount()
  })

  it('当前页内拖动后按全局索引保存排序', async () => {
    mocks.getCategoryList.mockResolvedValue({
      data: {
        list: [
          makeCategory(1, '一', 0),
          makeCategory(2, '二', 1),
          makeCategory(3, '三', 2)
        ],
        total: 3
      }
    })
    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    const handles = document.querySelectorAll('.category-drag-handle')
    expect(handles.length).toBe(3)

    const rows = () => Array.from(document.querySelectorAll('tbody tr'))
    // 将第一行拖到第三行位置
    handles[0].dispatchEvent(new Event('dragstart', { bubbles: true }))
    const target = rows()[2]
    target.dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }))
    target.dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(mocks.updateCategorySort).toHaveBeenCalledWith([
      { id: 2, sort: 0 },
      { id: 3, sort: 1 },
      { id: 1, sort: 2 }
    ])
    wrapper.unmount()
  })

  it('删除失败时展示后端返回的具体原因', async () => {
    mocks.getCategoryList.mockResolvedValue({
      data: {
        list: [makeCategory(1, '一', 0)],
        total: 1
      }
    })
    mocks.deleteCategory.mockRejectedValue({
      data: { msg: '该分类下还有文章，无法删除' }
    })
    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    const delBtn = wrapper.findAll('button').find(b => b.text() === '删除')
    await delBtn!.trigger('click')
    await flushPromises()

    const confirmBtn = Array.from(document.querySelectorAll('.n-dialog button')).find(b =>
      b.textContent?.includes('确定')
    )
    await (confirmBtn as HTMLButtonElement).click()
    await flushPromises()
    await flushPromises()

    expect(document.body.textContent).toContain('该分类下还有文章，无法删除')
    wrapper.unmount()
  })
})
