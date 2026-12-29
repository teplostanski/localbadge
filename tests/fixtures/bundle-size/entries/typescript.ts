import config from '../imports/config.json'
import { getLabel } from '../imports/helper.ts'
import icon from '../imports/icon.svg' with { type: 'text' }
import message from '../imports/message.txt'
import bytes from '../imports/payload.bin' with { type: 'bytes' }
import classes from '../imports/theme.module.css'
import '../imports/theme.css'

export const fixture: unknown = { label: getLabel(), config, message, icon, bytes, classes }
