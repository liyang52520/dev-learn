import type { TtsVoice } from '@/features/chat/services/api/speech'
import { getRegionName, provinces, regionCodes } from '@/features/chat/services/location'
import {
  isChineseBrowser,
  setLocation,
  setTtsVoice,
  useSettings,
} from '@/features/chat/services/settings'

/** 对话偏好：朗读音色与位置，保存在当前浏览器。 */
export function ChatPreferenceForm() {
  const ttsVoice = useSettings((state) => state.ttsVoice)
  const location = useSettings((state) => state.location)
  const province =
    location?.region === 'CN'
      ? provinces.find((item) => item.code === location.province)
      : undefined

  return (
    <section className="chat-admin-card">
      <div className="chat-admin-card-head">
        <h2>对话偏好</h2>
        <p>保存在当前浏览器，只影响 AI 对话里的朗读音色与联网搜索的位置。</p>
      </div>

      <div className="chat-admin-field">
        <div>
          <span className="chat-admin-label">朗读音色</span>
          <p className="chat-admin-help">朗读回复时使用的声音。</p>
        </div>
        <select
          className="chat-admin-select"
          aria-label="朗读音色"
          value={ttsVoice}
          onChange={(event) => setTtsVoice(event.target.value as TtsVoice)}
        >
          <option value="stella">海星（女声）</option>
          <option value="tide">暗潮（男声）</option>
        </select>
      </div>

      <div className="chat-admin-field">
        <div>
          <span className="chat-admin-label">位置信息</span>
          <p className="chat-admin-help">用于让联网搜索了解你所在的位置。</p>
        </div>
        {isChineseBrowser() ? (
          <div className="chat-admin-selects">
            <select
              className="chat-admin-select"
              aria-label="省份/地区"
              value={province?.code ?? ''}
              onChange={(event) => {
                if (event.target.value) {
                  setLocation({ region: 'CN', province: event.target.value })
                }
              }}
            >
              <option value="">请选择省份/地区</option>
              {provinces.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              className="chat-admin-select"
              aria-label="市"
              value={province ? (location?.city ?? '') : ''}
              disabled={!province?.cities.length}
              onChange={(event) => {
                if (province && event.target.value) {
                  setLocation({ region: 'CN', province: province.code, city: event.target.value })
                }
              }}
            >
              <option value="">请选择市</option>
              {province?.cities.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <select
            className="chat-admin-select"
            aria-label="国家或地区"
            value={location?.region ?? ''}
            onChange={(event) => {
              if (event.target.value) {
                setLocation({ region: event.target.value })
              }
            }}
          >
            <option value="">请选择国家或地区</option>
            {regionCodes
              .map((code) => ({ value: code, label: getRegionName(code, 'zh-CN') }))
              .sort((a, b) => a.label.localeCompare(b.label, 'zh-CN'))
              .map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
          </select>
        )}
      </div>
    </section>
  )
}
