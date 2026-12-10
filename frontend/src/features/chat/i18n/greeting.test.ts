import { describe, expect, it } from 'vitest'

import { GREETINGS, greetingSlot, pickGreeting, type GreetingSlot } from './greeting'

const at = (hour: number, minute = 0) => new Date(2026, 0, 1, hour, minute, 0)

const SLOT_HOURS: Array<[GreetingSlot, number[]]> = [
  ['night', [0, 1, 4]],
  ['morning', [5, 7, 8]],
  ['forenoon', [9, 11]],
  ['noon', [12, 13]],
  ['afternoon', [14, 17]],
  ['evening', [18, 22]],
  ['night', [23]],
]

describe('新对话页问候语', () => {
  it('按时段切换开头，边界落在整点', () => {
    for (const [slot, hours] of SLOT_HOURS) {
      for (const hour of hours) {
        expect(greetingSlot(at(hour))).toBe(slot)
      }
    }
    expect(greetingSlot(at(4, 59))).toBe('night')
    expect(greetingSlot(at(5, 0))).toBe('morning')
    expect(greetingSlot(at(23, 59))).toBe('night')
  })

  it('每个时段都有几句可选，且文案不超过一行', () => {
    for (const slot of Object.keys(GREETINGS) as GreetingSlot[]) {
      expect(GREETINGS[slot].length).toBeGreaterThanOrEqual(3)
      for (const phrase of GREETINGS[slot]) {
        // 320px 宽的屏幕上问候语要与站点标记并排，超过 12 个字就会折行
        expect(phrase.length).toBeLessThanOrEqual(12)
        expect(phrase).toMatch(/[？吧]$/)
      }
    }
  })

  it('挑出的句子属于当前时段，并避开上一句', () => {
    const noon = GREETINGS.noon
    for (let i = 0; i < 20; i += 1) {
      const first = pickGreeting(at(12))
      expect(noon).toContain(first)
      const second = pickGreeting(at(12), first)
      expect(noon).toContain(second)
      expect(second).not.toBe(first)
    }
  })

  it('上一句不属于当前时段时照常从本时段挑', () => {
    const picked = pickGreeting(at(7), '欢迎回来，随时开始吧')
    expect(GREETINGS.morning).toContain(picked)
  })
})
