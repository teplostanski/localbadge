import config from '../imports/config.json'
import { getLabel } from '../imports/helper.js'
import icon from '../imports/icon.svg' with { type: 'text' }
import message from '../imports/message.txt'
import bytes from '../imports/payload.bin' with { type: 'bytes' }
import classes from '../imports/theme.module.css'
import '../imports/theme.css'

export const fixture = { label: getLabel(), config, message, icon, bytes, classes }
