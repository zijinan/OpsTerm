import {
  Form,
  Input
} from 'antd'
import renderAuth from '../bookmark-form/common/render-auth-ssh'
import { formItemLayout } from '../../common/form-layout'

const FormItem = Form.Item
const e = window.translate

export default function ProfileFormSsh (props) {
  const { form, store = window.store } = props
  return (
    <>
      <FormItem
        {...formItemLayout}
        label={e('username')}
        hasFeedback
        name='username'
        rules={[{
          max: 128, message: '最多 128 个字符'
        }]}
      >
        <Input autoComplete='off' />
      </FormItem>
      {
        renderAuth({
          store,
          form,
          authType: 'password'
        })
      }
      {
        renderAuth({
          store,
          form
        })
      }
    </>
  )
}
