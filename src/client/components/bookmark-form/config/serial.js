import { formItemLayout } from '../../../common/form-layout.js'
import { terminalSerialType, commonBaudRates, commonDataBits, commonStopBits, commonParities } from '../../../common/constants.js'
import defaultSettings from '../../../common/default-setting.js'
import { createBaseInitValues, getTerminalBackgroundDefaults } from '../common/init-values.js'
import { commonFields } from './common-fields.js'

const e = window.translate

const serialConfig = {
  key: 'serial',
  type: terminalSerialType,
  initValues: (props) => {
    return createBaseInitValues(props, terminalSerialType, {
      baudRate: 9600,
      dataBits: 8,
      lock: true,
      stopBits: 1,
      parity: 'none',
      rtscts: false,
      xon: false,
      xoff: false,
      xany: false,
      term: defaultSettings.terminalType,
      displayRaw: false,
      runScripts: [{}],
      ignoreKeyboardInteractive: false,
      ...getTerminalBackgroundDefaults(defaultSettings)
    })
  },
  layout: formItemLayout,
  tabs: () => [
    {
      key: 'auth',
      label: e('auth'),
      fields: [
        commonFields.category,
        commonFields.colorTitle,
        { type: 'serialPathSelector', name: 'path', label: '串口路径', rules: [{ required: true, message: '请选择串口路径' }] },
        {
          type: 'autocomplete',
          name: 'baudRate',
          label: '波特率',
          options: commonBaudRates.map(d => ({ value: d.toString(), label: d.toString() })),
          normalize: (value) => {
            if (value === '' || value == null) {
              return undefined
            }
            const numValue = Number(value)
            return isNaN(numValue) ? undefined : numValue
          }
        },
        { type: 'select', name: 'dataBits', label: '数据位', options: commonDataBits.map(d => ({ value: d, label: d })) },
        { type: 'select', name: 'stopBits', label: '停止位', options: commonStopBits.map(d => ({ value: d, label: d })) },
        { type: 'select', name: 'parity', label: '校验位', options: commonParities.map(d => ({ value: d, label: d })) },
        { type: 'switch', name: 'lock', label: '锁定串口', valuePropName: 'checked' },
        { type: 'switch', name: 'rtscts', label: 'rtscts', valuePropName: 'checked' },
        { type: 'switch', name: 'xon', label: 'xon', valuePropName: 'checked' },
        { type: 'switch', name: 'xoff', label: 'xoff', valuePropName: 'checked' },
        { type: 'switch', name: 'xany', label: 'xany', valuePropName: 'checked' },
        commonFields.runScripts,
        commonFields.description,
        { type: 'input', name: 'type', label: 'type', hidden: true }
      ]
    },
    {
      key: 'settings',
      label: e('settings'),
      fields: [
        { type: 'terminalBackground', name: 'terminalBackground', label: () => e('terminalBackgroundImage') }
      ]
    },
    {
      key: 'quickCommands',
      label: e('quickCommands'),
      fields: [
        { type: 'quickCommands', name: '__quick__', label: '' }
      ]
    }
  ]
}

export default serialConfig
