import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import OpsButton from '../ops/OpsButton.vue'
import OpsCheckbox from '../ops/OpsCheckbox.vue'
import OpsGlassSelect from '../ops/OpsGlassSelect.vue'
import OpsSearchField from '../ops/OpsSearchField.vue'

describe('运营后台统一控件', () => {
  it('统一搜索框保留单一输入与双向绑定语义', async () => {
    const wrapper = mount(OpsSearchField, {
      props: { modelValue: '', label: '搜索内容', placeholder: '搜索内容' },
    })

    const input = wrapper.get('input')
    expect(wrapper.classes()).toContain('ops-search-field')
    expect(input.attributes('aria-label')).toBe('搜索内容')
    await input.setValue('孕20周')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['孕20周'])
  })

  it('统一玻璃复选框保留原生输入和受控选中状态', async () => {
    const wrapper = mount(OpsCheckbox, { props: { modelValue: false, label: '仅显示缺失' } })

    const input = wrapper.get('input[type="checkbox"]')
    expect(wrapper.get('.ops-checkbox-mark')).toBeTruthy()
    await input.setValue(true)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true])
  })

  it('统一按钮明确区分实心、空心及宝宝妈妈色彩语义', () => {
    const solid = mount(OpsButton, { props: { variant: 'solid' }, slots: { default: '新建内容' } })
    const baby = mount(OpsButton, { props: { variant: 'outline', tone: 'baby' }, slots: { default: '宝宝操作' } })
    const mom = mount(OpsButton, { props: { variant: 'outline', tone: 'mom' }, slots: { default: '妈妈操作' } })

    expect(solid.classes()).toContain('ops-button--solid')
    expect(baby.classes()).toContain('ops-button--baby')
    expect(mom.classes()).toContain('ops-button--mom')
  })

  it('统一下拉使用成熟组件并指定玻璃弹层', () => {
    const wrapper = mount(OpsGlassSelect, {
      props: {
        modelValue: '',
        label: '状态',
        options: [{ label: '全部状态', value: '' }, { label: '草稿', value: 'DRAFT' }],
      },
    })

    expect(wrapper.classes()).toContain('ops-glass-select')
    expect(wrapper.classes()).toContain('ops-glass-select--single-frame')
    expect(wrapper.attributes('data-popup-class')).toBe('ops-glass-select-popup')
  })

  it('统一下拉把禁用状态透传给成熟组件', () => {
    const wrapper = mount(OpsGlassSelect, {
      props: {
        modelValue: 'DRAFT',
        label: '状态',
        disabled: true,
        options: [{ label: '草稿', value: 'DRAFT' }],
      },
    })

    expect(wrapper.getComponent({ name: 'TSelect' }).props('disabled')).toBe(true)
  })
})
