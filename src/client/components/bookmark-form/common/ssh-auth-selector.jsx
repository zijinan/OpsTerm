/**
 * bookmark form
 */
import {
  Button,
  Input,
  Form,
  Select
} from 'antd'
import { formItemLayout } from '../../../common/form-layout'
import Password from '../../common/password'
import Upload from '../../common/upload'

const { TextArea } = Input
const FormItem = Form.Item
const e = window.translate

export default function renderAuth (props) {
  const {
    store,
    form,
    authType,
    formItemName = 'password',
    profileFilter = (d) => d
  } = props
  const commonBeforeUpload = (fieldName) => async (file) => {
    const filePath = file.filePath
    const content = await window.fs.readFile(filePath)
    form.setFieldsValue({
      [fieldName]: content
    })
  }
  const renderKeyField = (key, label, desc) => (
    <FormItem
      {...formItemLayout}
      label={e(label)}
      hasFeedback
      key={key}
      className='mg1b'
      rules={[{
        max: 13000, message: '最多 13000 个字符'
      }]}
    >
      <FormItem noStyle name={key}>
        <TextArea
          placeholder={e(desc)}
          autoSize={{ minRows: 1 }}
          autoComplete='off'
          spellCheck={false}
        />
      </FormItem>
      <Upload
        beforeUpload={commonBeforeUpload(key)}
        fileList={[]}
      >
        <Button
          type='dashed'
          className='mg2b mg1t'
        >
          {e('importFromFile')}
        </Button>
      </Upload>
    </FormItem>
  )
  if (authType === 'password') {
    return (
      <FormItem
        {...formItemLayout}
        label={e('password')}
        name={formItemName}
        hasFeedback
        rules={[{
          max: 1024, message: '最多 1024 个字符'
        }]}
      >
        <Password
          placeholder={e('password')}
          autoComplete='new-password'
        />
      </FormItem>
    )
  }
  if (authType === 'profiles') {
    const opts = {
      options: store.profiles
        .filter(profileFilter)
        .map(d => {
          return {
            label: d.name,
            value: d.id
          }
        }),
      placeholder: e('profiles'),
      allowClear: true
    }
    return (
      <FormItem
        {...formItemLayout}
        label={e('profiles')}
        name='profile'
        hasFeedback
      >
        <Select
          {...opts}
        />
      </FormItem>
    )
  }
  return [
    renderKeyField('privateKey', 'privateKey', 'privateKeyDesc'),
    <FormItem
      key='passphrase'
      {...formItemLayout}
      label={e('passphrase')}
      name='passphrase'
      hasFeedback
      rules={[{
        max: 1024, message: '最多 1024 个字符'
      }]}
    >
      <Password
        placeholder={e('passphraseDesc')}
        autoComplete='new-password'
      />
    </FormItem>,
    renderKeyField('certificate', 'certificate', 'certificate')
  ]
}
