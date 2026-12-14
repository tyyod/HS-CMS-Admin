import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import {
  NMessageProvider,
  NDialogProvider,
  NNotificationProvider,
  NDataTable,
  NSelect
} from 'naive-ui'
import ArticleList from '../src/views/article/articleList.vue'
import type { Article } from '../src/api/article'

const mocks = vi.hoisted(() => ({
  getArticleList: vi.fn(),
  deleteArticle: vi.fn(),
  getCategoryList: vi.fn()
}))

vi.mock('../src/api/article', () => mocks)

// articleList 只用到 router.resolve，这里打桩避免注入真实路由
vi.mock('vue-router', () => ({
  useRouter: () => ({ resolve: vi.fn(() => ({ href: '#' })), push: vi.fn() })
}))

const Wrapper = defineComponent({
  render() {
    return h(NMessageProvider, null, {
      default: () =>
        h(NDialogProvider, null, {
          default: () =>
            h(NNotificationProvider, null, {
              default: () => h(ArticleList)
            })
        })
    })
  }
})

function makeArticle(id: string, title: string): Article {
  return {
    id,
    title,
    abstract: '',
    cover_url: '',
    author: { id: 1, name: '张三', avatar: '' },
    category: { id: 1, name: '技术文章' },
    tags: [],
    post_type: 0,
    status: 1,
    view_count: 0,
    like_count: 0,
    published_at: '2026-01-15 10:30:00',
    created_at: '2026-01-15 10:30:00'
  }
}

function tableData(wrapper: ReturnType<typeof mount>): unknown {
  return wrapper.findComponent(NDataTable).props('data')
}

describe('文章管理列表', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getArticleList.mockResolvedValue({ data: { list: [], total: 0 } })
    mocks.getCategoryList.mockResolvedValue({ data: { list: [], total: 0 } })
  })

  it('接口返回 list 为 null 时归一化为空数组，表格不崩溃', async () => {
    mocks.getArticleList.mockResolvedValue({ data: { list: null, total: 0 } })
    mocks.getCategoryList.mockResolvedValue({ data: { list: null, total: 0 } })

    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    expect(wrapper.find('.n-data-table').exists()).toBe(true)
    expect(tableData(wrapper)).toEqual([])
    // 分类下拉在 list 为 null 时只剩「全部」，不因 .map 报错
    const categorySelect = wrapper
      .findAllComponents(NSelect)
      .find(s => (s.props('options') as unknown[]).length === 1)
    expect(categorySelect).toBeDefined()
    expect(categorySelect!.props('options')).toEqual([{ label: '全部', value: '' }])

    wrapper.unmount()
  })

  it('接口返回 list 为 undefined 时同样归一化为空数组', async () => {
    mocks.getArticleList.mockResolvedValue({ data: { total: 0 } })

    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    expect(tableData(wrapper)).toEqual([])
    wrapper.unmount()
  })

  it('正常返回数组时表格渲染对应行数', async () => {
    mocks.getArticleList.mockResolvedValue({
      data: {
        list: [
          makeArticle('1', '文章一'),
          makeArticle('2', '文章二'),
          makeArticle('3', '文章三')
        ],
        total: 3
      }
    })

    const wrapper = mount(Wrapper, { attachTo: document.body })
    await flushPromises()

    expect(tableData(wrapper)).toHaveLength(3)
    expect(document.querySelectorAll('tbody tr')).toHaveLength(3)
    wrapper.unmount()
  })
})
