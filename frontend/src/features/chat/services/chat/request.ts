import type { AssistantMessage, Message, UserMessage } from './types'

/** 一次生成请求的快照：历史轮次、本轮提问与可选的续写前缀。 */
export type Request = { history: Message[]; question: UserMessage; prefix?: AssistantMessage }
