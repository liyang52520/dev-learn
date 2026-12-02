/** 历史代际：整体替换或全部删除后自增，异步任务据此丢弃过期结果。 */
let epoch = 0

export const currentEpoch = () => epoch

export const bumpEpoch = () => {
  epoch += 1
  return epoch
}
