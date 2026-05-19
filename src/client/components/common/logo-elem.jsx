import {
  logoPath1,
  logoPath2,
  logoPath3,
  packInfo,
  productIdentity
} from '../../common/constants'
import { Tag } from 'antd'
import './logo.styl'

export default function LogoElem () {
  return (
    <h1 className='opsterm-logo-lockup mg3y'>
      <span className='iblock pd3 morph-shape mg1l mg1r'>
        <img src={logoPath2} className='iblock mwm-100 mg1l mg1r logo-img' alt='' />
      </span>
      <span className='opsterm-wordmark'>{productIdentity.productName}</span>
      <img src={logoPath3} className='hide logo-img' alt='' />
      <sup>
        <img src={logoPath1} className='iblock mwm-100 mg1r logo-img-small' alt='' />
      </sup>
      <Tag color='#08c' variant='solid'>{packInfo.version}</Tag>
    </h1>
  )
}
