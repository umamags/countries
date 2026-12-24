import Breadcrumb from '../components/Breadcrumb'
import CountryTable from '../components/CountryTable'

// Country List page, linked from the site header.
export default function CountryTablePage() {
  return (
    <div className="page">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Country List' }]} />
      <CountryTable />
    </div>
  )
}
