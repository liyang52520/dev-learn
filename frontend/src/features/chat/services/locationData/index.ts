import { CITY_NAMES as east } from './cities-east'
import { CITY_NAMES as central } from './cities-central'
import { CITY_NAMES as west } from './cities-west'
import { CITY_NAMES as gat } from './cities-gat'

export { provinceNames } from './provinces'
export { regionCodes, regionNameOverrides } from './regions'

export const cityNames: Record<string, string> = { ...east, ...central, ...west, ...gat }
