import { packInfo } from './constants'

export default packInfo.releases
  ? [
      {
        name: 'OpsTerm releases',
        url: packInfo.releases
      }
    ]
  : []
