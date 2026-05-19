import OpsDashboard from '../dashboard/ops-dashboard.jsx'
import './no-session.styl'

export default function NoSessionPanel ({ height, onNewTab, onNewSsh, batch }) {
  return (
    <OpsDashboard
      height={height}
      onNewTab={onNewTab}
      onNewSsh={onNewSsh}
      batch={batch}
    />
  )
}
